import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Gift, Minus, Plus, ShoppingBag, Trash2, Truck } from 'lucide-react';
import Drawer from './Drawer';
import ProductImage from './ProductImage';
import { useCart } from '../context/CartContext';
import useLanguage from '../i18n/useLanguage';
import { formatMoney, formatPrice, getText, productPath } from '../utils/product';
import { convertLines, displayCurrency } from '../currency';
import { OFFERS } from '../config/offers';

export default function CartDrawer({ open, onClose }) {
  const { t } = useLanguage();
  const {
    items,
    buyable,
    count,
    subtotal,
    freeShipping,
    freeShippingMissing,
    giftThreshold,
    giftEligible,
    giftMissing,
    setQuantity,
    removeItem,
    maxFor,
  } = useCart();

  const shippingProgress = Math.min(100, Math.round((subtotal / Math.max(1, OFFERS.freeShippingFrom)) * 100));
  const shownSubtotal = formatMoney(convertLines(buyable), displayCurrency());

  const header = (
    <div className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-50 text-primary-600" aria-hidden="true">
        <ShoppingBag className="h-4.5 w-4.5" />
      </span>
      <div>
        <p className="text-sm font-extrabold text-secondary">{t('nav.cart')}</p>
        <p className="text-xs text-slate-500 tabular-nums">
          {t('cart.itemsCount', { count, defaultValue: `${count} item${count === 1 ? '' : 's'}` })}
        </p>
      </div>
    </div>
  );

  const footer = items.length > 0 ? (
    <div className="space-y-3 bg-white p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-semibold text-slate-600">{t('cart.subtotal', { defaultValue: 'Subtotal' })}</span>
        <strong className="text-lg font-extrabold text-secondary tabular-nums">{shownSubtotal}</strong>
      </div>
      <p className="text-[11px] text-slate-500">
        {freeShipping
          ? t('cart.freeShippingUnlocked', { defaultValue: 'Free standard shipping unlocked.' })
          : t('cart.shippingCalculated', { defaultValue: 'Shipping & taxes confirmed at checkout.' })}
      </p>
      <div className="grid gap-2">
        <Link
          to="/checkout"
          onClick={onClose}
          className="btn-primary w-full rounded-xl py-3 text-sm"
        >
          <span>{t('cart.checkout', { defaultValue: 'Proceed to Checkout' })}</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          to="/cart"
          onClick={onClose}
          className="btn-outline w-full rounded-xl py-2.5 text-xs"
        >
          {t('cart.viewCart', { defaultValue: 'View Full Cart' })}
        </Link>
      </div>
    </div>
  ) : null;

  return (
    <Drawer
      open={open}
      onClose={onClose}
      side="right"
      id="quick-cart-drawer"
      title={t('nav.cart')}
      header={header}
      footer={footer}
      panelClassName="max-w-md"
    >
      {items.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400" aria-hidden="true">
            <ShoppingBag className="h-7 w-7" />
          </span>
          <p className="mt-4 text-base font-extrabold text-secondary">
            {t('cart.emptyTitle', { defaultValue: 'Your cart is empty' })}
          </p>
          <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500">
            {t('cart.emptyText', { defaultValue: 'Explore trending tech, skincare & home finds with fast delivery.' })}
          </p>
          <Link to="/shop" onClick={onClose} className="btn-primary mt-5 rounded-xl px-5 py-2.5 text-xs">
            {t('notFound.browse', { defaultValue: 'Start Shopping' })}
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {/* Free shipping + free gift progress bar */}
          <div className="space-y-2.5 bg-slate-50/90 px-4 py-3.5">
            <div className="flex items-center gap-2 text-xs font-semibold">
              {freeShipping ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                  <span className="text-emerald-700">
                    {t('cart.freeShippingUnlocked', { defaultValue: 'You unlocked FREE shipping!' })}
                  </span>
                </>
              ) : (
                <>
                  <Truck className="h-4 w-4 shrink-0 text-primary-600" aria-hidden="true" />
                  <span className="text-slate-700">
                    {t('cart.addMoreForFreeShipping', {
                      amount: formatPrice(freeShippingMissing),
                      defaultValue: `Add ${formatPrice(freeShippingMissing)} more for FREE shipping`,
                    })}
                  </span>
                </>
              )}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200" aria-hidden="true">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${freeShipping ? 'bg-emerald-500' : 'bg-primary-500'}`}
                style={{ width: `${shippingProgress}%` }}
              />
            </div>

            {giftThreshold !== null && (
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <Gift className={`h-3.5 w-3.5 shrink-0 ${giftEligible ? 'text-emerald-600' : 'text-primary-600'}`} aria-hidden="true" />
                {giftEligible ? (
                  <span className="text-emerald-700">
                    {t('giftPicker.unlockedShort', { defaultValue: 'Free gift unlocked with your order!' })}
                  </span>
                ) : (
                  <span className="text-slate-600">
                    {t('giftPicker.addMoreShort', {
                      amount: formatPrice(giftMissing),
                      defaultValue: `Add ${formatPrice(giftMissing)} more for a free gift`,
                    })}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Cart items */}
          <ul className="divide-y divide-slate-100 px-4">
            {items.map((item) => {
              const title = getText(item.name) || item.title;
              const max = Math.max(1, maxFor(item));
              const href = productPath({ id: item.id, slug: item.slug });
              return (
                <li key={item.key} className="flex gap-3 py-3.5">
                  <Link to={href} onClick={onClose} className="shrink-0">
                    <ProductImage
                      src={item.image}
                      fallbackSrc={item.imageFallback}
                      alt={title}
                      sizes="64px"
                      className="h-16 w-16 rounded-xl border border-slate-100"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={href}
                        onClick={onClose}
                        className="line-clamp-2 text-xs font-bold leading-snug text-slate-900 hover:text-primary-600"
                      >
                        <bdi>{title}</bdi>
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.key)}
                        aria-label={`${t('common.remove', { defaultValue: 'Remove' })} ${title}`}
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="inline-flex items-center overflow-hidden rounded-lg border border-slate-200 bg-white">
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label={t('product.decrease')}
                          className="grid h-7 w-7 place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <span className="min-w-7 px-1.5 text-center text-xs font-bold text-secondary tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQuantity(item.key, item.quantity + 1)}
                          disabled={item.quantity >= max}
                          aria-label={t('product.increase')}
                          className="grid h-7 w-7 place-items-center text-slate-600 hover:bg-slate-50 disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                      <span className="text-sm font-extrabold text-secondary tabular-nums">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Drawer>
  );
}
