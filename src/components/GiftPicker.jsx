import React from 'react';
import { CheckCircle2, Gift, Lock } from 'lucide-react';
import ProductImage from './ProductImage';
import useLanguage from '../i18n/useLanguage';
import { formatMoney, getImageUrl, getText, isExternalUrl } from '../utils/product';
import { BASE_CURRENCY } from '../currency';

// The free gift part of the checkout summary (backend/utils/gifts.js, Admin > Free gifts).
// gifts: the quote's `gifts` (null: switched off). The products the order reaches can be
// chosen (one); the others show how much is still missing. Without gift products: one line
// ("a free gift is packed" / "spend X more for a free gift").
// chosen: the gift that goes with the order (the page passes it with the order)
export default function GiftPicker({ gifts, chosen, onChoose, displayCode }) {
  const { t } = useLanguage();
  if (!gifts) return null;

  // Amounts in the currency the customer sees, when the server converted them
  const money = (base, shown) => (shown !== undefined && shown !== null && displayCode
    ? formatMoney(shown, displayCode)
    : formatMoney(base, BASE_CURRENCY));
  const options = gifts.options || [];
  const reached = options.filter((o) => o.eligible);

  return (
    <div className="mt-5 border-t border-slate-100 pt-5">
      <p id="checkout-gift" className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
        <Gift className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" /> {t('giftPicker.title')}
      </p>

      {options.length === 0 ? (
        gifts.eligible ? (
          <p className="mt-2 flex items-center gap-2 rounded-xl bg-primary-50 px-3 py-2 text-xs font-semibold text-primary-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" /> {t('giftPicker.included')}
          </p>
        ) : (
          <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
            {t('giftPicker.unlock', { amount: money(gifts.missing, gifts.shown?.missing) })}
          </p>
        )
      ) : (
        <>
          <p className="mt-1 text-xs text-slate-500">
            {reached.length > 1
              ? t('giftPicker.choose')
              : reached.length === 1
                ? t('giftPicker.yours')
                : t('giftPicker.unlock', { amount: money(gifts.missing, gifts.shown?.missing) })}
          </p>
          <div role="radiogroup" aria-labelledby="checkout-gift" className="mt-2 space-y-2">
            {options.map((o) => {
              const selected = chosen?.id === o.id;
              const name = getText(o.name) || `#${o.id}`;
              const fallback = o.image && isExternalUrl(o.image) ? o.image : '';
              return (
                <label
                  key={o.id}
                  className={`flex items-center gap-3 rounded-xl border p-2.5 transition-colors ${
                    !o.eligible
                      ? 'cursor-not-allowed border-slate-200 bg-slate-50 opacity-75'
                      : selected
                        ? 'cursor-pointer border-primary-400 bg-primary-50 ring-1 ring-primary-300'
                        : 'cursor-pointer border-slate-200 hover:border-primary-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="checkout-gift"
                    value={o.id}
                    checked={selected}
                    disabled={!o.eligible}
                    onChange={() => onChoose(o.id)}
                    className="h-4 w-4 shrink-0 accent-primary-600"
                  />
                  <ProductImage src={o.image ? getImageUrl(o.image) : ''} fallbackSrc={fallback} alt="" fit="contain" className="h-12 w-12 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 text-sm font-bold text-secondary"><bdi>{name}</bdi></span>
                    {o.eligible ? (
                      <span className="mt-0.5 block text-xs font-extrabold text-emerald-700">{t('giftPicker.free')}</span>
                    ) : (
                      <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-500">
                        <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                        {t('giftPicker.addMore', { amount: money(o.missing, o.shown?.missing) })}
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
