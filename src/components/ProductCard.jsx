import { useSiteSettings } from '../settings/SiteSettingsContext';
import React, { memo, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Eye, Heart, PackageX, ShoppingBag, Star, TrendingUp, Truck, Zap } from 'lucide-react';
import ProductImage from './ProductImage';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useQuickView } from '../context/QuickViewContext';
import { formatPrice, getProductImages, getProductView, webpCopies } from '../utils/product';
import { prefetchProduct } from '../utils/prefetch';
import useLanguage from '../i18n/useLanguage';
import { formatNumber } from '../utils/format';

// Every card image is square with object-fit: cover, so all cards in a row
// have the same height (the photo fills the card width, cropped to a square)

// "€1,234.56" shown as "€1,234" + smaller ".56"; screen readers get the plain price
export function PriceTag({ value, className = '' }) {
  const text = formatPrice(value);
  // the decimal separator of the visitor's language ("." or ",")
  const sep = formatPrice(1.5).replace(/[^.,]/g, '').slice(-1) || '.';
  const dot = text.lastIndexOf(sep);
  return (
    <span className={`font-extrabold tracking-tight tabular-nums text-slate-950 ${className}`} dir="ltr">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {dot === -1 ? text : text.slice(0, dot)}
        {dot !== -1 && <span className="text-[0.65em] font-bold">{text.slice(dot)}</span>}
      </span>
    </span>
  );
}

// Five stars filled to the rating (e.g. 4.3 = four full stars and a third of the fifth)
export function CardStars({ rating }) {
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100));
  const row = (cls) => (
    <span className="flex gap-px">
      {[0, 1, 2, 3, 4].map((i) => <Star key={i} className={`h-3 w-3 shrink-0 ${cls}`} aria-hidden="true" />)}
    </span>
  );
  return (
    <span className="relative inline-flex" aria-hidden="true">
      {row('fill-slate-200 text-slate-200')}
      <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${pct}%` }}>
        {row('fill-amber-400 text-amber-400')}
      </span>
    </span>
  );
}

const CARD_IMAGE_SIZES = '(max-width: 639px) calc(50vw - 20px), (max-width: 1023px) 33vw, 25vw';

// The product's second photo, shown over the first while the card is hovered.
// Stays invisible until it has loaded, so there is never a grey flash.
// Tries the small WebP copies, then the original, then the supplier's copy.
function HoverPhoto({ photo }) {
  const copies = webpCopies(photo.src);
  const chain = [
    copies && { src: copies.src, srcSet: copies.srcSet },
    photo.src && { src: photo.src },
    photo.fallbackSrc && { src: photo.fallbackSrc },
  ].filter(Boolean);
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const current = chain[step];
  if (!current) return null;
  return (
    <img
      key={current.src}
      src={current.src}
      srcSet={current.srcSet}
      sizes={current.srcSet ? CARD_IMAGE_SIZES : undefined}
      alt=""
      decoding="async"
      onLoad={() => setLoaded(true)}
      onError={() => setStep((s) => s + 1)}
      className={`absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500 motion-reduce:transition-none ${
        loaded ? 'group-hover:opacity-100' : ''
      }`}
    />
  );
}

// minimal: the product grid's card (shop, offers, category and search pages): the photo and
// the price only; the name is not shown but stays the link's accessible name. No Add to cart.
// imageSizes: how wide the photo is shown (the <img> sizes), when not the default 2–5 per row.
const ProductCard = memo(function ProductCard({
  product,
  language,
  onToggleWishlist,
  priority = false,
  minimal = false,
  imageSizes,
}) {

  const { t, lang } = useLanguage();
  const wishlist = useWishlist();
  const { addItem } = useCart();
  const { openQuickView } = useQuickView();
  const { settings } = useSiteSettings();
  const o = settings.product; // card options from Admin > Appearance > Products
  const smallBusiness = Boolean(settings.legal?.smallBusiness);
  const deliveryMin = o?.deliveryMin ?? 2;
  const deliveryMax = o?.deliveryMax ?? 4;
  const [pop, setPop] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [hovered, setHovered] = useState(false); // load the 2nd photo only once someone hovers
  const popTimer = useRef(null);
  const addTimer = useRef(null);

  useEffect(() => () => {
    clearTimeout(popTimer.current);
    clearTimeout(addTimer.current);
  }, []);

  if (!product) return null;

  const view = getProductView(product, language || lang);
  const { id, title, image, imageFallback, price, oldPrice, discount, rating, reviews, sold, brand, url } = view;
  const secondPhoto = getProductImages(product)[1];
  const saved = wishlist.has(id);
  const soldOut = !view.inStock;

  function handleWishlist() {
    if (onToggleWishlist) onToggleWishlist(product);
    else wishlist.toggle(product);
    setPop(true);
    clearTimeout(popTimer.current);
    popTimer.current = setTimeout(() => setPop(false), 250);
  }

  function handleQuickAdd(e) {
    e.preventDefault();
    e.stopPropagation();
    if (soldOut) return;
    if (addItem(product, 1)) {
      setAddedFeedback(true);
      clearTimeout(addTimer.current);
      addTimer.current = setTimeout(() => setAddedFeedback(false), 1400);
    }
  }

  function handlePrefetch() {
    prefetchProduct(id);
  }

  return (

    <article
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') {
          setHovered(true);
          handlePrefetch();
        }
      }}
      onFocus={handlePrefetch}
      className="
        group relative flex flex-col overflow-hidden
        rounded-2xl border border-slate-200/75 bg-white
        shadow-[0_1px_3px_rgb(22_17_36/0.04)]
        transition-[transform,box-shadow,border-color] duration-200 ease-out
        hover:-translate-y-0.5 hover:border-primary-200
        hover:shadow-[0_18px_36px_-18px_rgb(78_13_108/0.24)]
        focus-within:border-primary-300
        motion-reduce:transition-none motion-reduce:hover:translate-y-0
      "
    >

      {/* IMAGE (square studio frame) */}

      <div className="relative bg-[#f6f4f9]">

        <Link to={url} tabIndex={-1} aria-hidden="true" className="block">
          <ProductImage
            src={image}
            fallbackSrc={imageFallback}
            alt={title}
            priority={priority}
            sizes={imageSizes || CARD_IMAGE_SIZES}
            fit="cover"
            className="aspect-square"
            imgClassName={`transition-transform duration-500 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${soldOut ? 'opacity-60' : ''}`}
          />
          {/* Second photo fades in on hover (mouse only; fetched on first hover) */}
          {o.cardHoverPhoto && secondPhoto && hovered && <HoverPhoto photo={secondPhoto} />}
        </Link>

        {/* Single primary status marker (avoid stacked badge clutter) */}
        <div className="pointer-events-none absolute start-2.5 top-2.5 flex items-center gap-1.5">
          {soldOut ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-secondary/90 px-2 py-1 text-[10px] font-bold leading-none text-white backdrop-blur-sm">
              <PackageX className="h-3 w-3" aria-hidden="true" /> {t('product.soldOut')}
            </span>
          ) : product.isBogo === true ? (
            <span className="inline-flex items-center rounded-md bg-primary-500 px-2 py-1 text-[10px] font-extrabold leading-none text-white shadow-sm" title={t('bogo.name')}>
              <bdi dir="ltr">1+1</bdi><span className="sr-only"> {t('bogo.name')}</span>
            </span>
          ) : o.cardShowDiscount && discount > 0 ? (
            <span className="inline-flex items-center rounded-md bg-sale px-2 py-1 text-[11px] font-extrabold leading-none tracking-tight tabular-nums text-white shadow-sm">
              <bdi dir="ltr">−{discount}%</bdi>
            </span>
          ) : product.flash_sale ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-1 text-[10px] font-extrabold leading-none text-amber-950 shadow-sm">
              <Zap className="h-3 w-3 fill-current" aria-hidden="true" /> {t('product.flash')}
            </span>
          ) : product.best_seller ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-secondary/90 px-2 py-1 text-[10px] font-bold leading-none text-white backdrop-blur-sm">
              <TrendingUp className="h-3 w-3 text-[#e5b882]" aria-hidden="true" /> {t('product.bestSeller')}
            </span>
          ) : product.isNew ? (
            <span className="inline-flex items-center rounded-md bg-secondary/90 px-2 py-1 text-[10px] font-bold leading-none text-white backdrop-blur-sm">
              {t('product.new')}
            </span>
          ) : null}
        </div>

        {/* WISHLIST & QUICK VIEW */}

        <div className="absolute end-2.5 top-2.5 z-10 flex flex-col gap-1.5">
          {o.cardShowWishlist && (
          <button
            type="button"
            onClick={handleWishlist}
            aria-pressed={saved}
            aria-label={saved ? t('product.removeFromWishlistNamed', { name: title }) : t('product.saveToWishlistNamed', { name: title })}
            title={saved ? t('product.removeFromWishlist') : t('product.saveToWishlist')}
            className={`
              grid h-8 w-8 place-items-center rounded-full
              shadow-sm ring-1 backdrop-blur-sm transition-all duration-200 active:scale-90
              focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500
              ${saved ? 'bg-rose-50/95 ring-rose-200' : 'bg-white/90 ring-slate-200/70 hover:bg-white hover:ring-primary-200'}
            `}
          >
            <Heart
              className={`h-4 w-4 transition-transform duration-200 ${pop ? 'scale-125' : 'scale-100'} ${
                saved ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
              }`}
              aria-hidden="true"
            />
          </button>
          )}

          {o.cardShowQuickView !== false && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              openQuickView(product);
            }}
            aria-label={`${t('product.quickView', { defaultValue: 'Quick view' })}: ${title}`}
            title={t('product.quickView', { defaultValue: 'Quick view' })}
            className="
              hidden sm:grid h-8 w-8 place-items-center rounded-full
              bg-white/90 text-slate-600 shadow-sm ring-1 ring-slate-200/70 backdrop-blur-sm
              opacity-0 translate-y-1 transition-all duration-200
              group-hover:opacity-100 group-hover:translate-y-0
              focus-visible:opacity-100 focus-visible:translate-y-0
              hover:bg-white hover:text-primary-600 hover:ring-primary-200
              focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500
            "
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
          )}
        </div>

      </div>

      {/* DETAILS */}

      {minimal ? (
        <div className="px-3 py-2.5 sm:px-4 sm:py-3">
          {/* The name is not shown, but it is the link's accessible name; the link covers the
              whole card. (No heading: the grid sits right under the page's h1.) */}
          <Link
            to={url}
            className="absolute inset-0 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
          >
            <span className="sr-only"><bdi>{title}</bdi></span>
          </Link>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <PriceTag value={price} className="text-base sm:text-lg" />
            {oldPrice > 0 && (
              <span className="text-xs font-medium text-slate-400 line-through tabular-nums">
                <span className="sr-only">{t('product.was')} </span>{formatPrice(oldPrice)}
              </span>
            )}
          </div>
        </div>
      ) : (
      <div className="flex flex-1 flex-col p-3 sm:p-4">

        {o.cardShowBrand && brand && (
          <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
            {brand}
          </p>
        )}

        <h3 className="mt-0.5 text-start text-[13px] sm:text-sm font-semibold leading-snug text-slate-900">
          {/* Stretched over the whole card: the image, title and price all link to the product */}
          <Link
            to={url}
            className="line-clamp-2 min-h-[2.35rem] transition-colors after:absolute after:inset-0 after:content-[''] hover:text-primary-600 focus-visible:underline focus-visible:outline-none"
          >
            <bdi>{title}</bdi>
          </Link>
        </h3>

        {/* RATING & SALES (quiet inline metadata) */}

        {o.cardShowRating && (rating > 0 || reviews > 0 || sold > 0) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-500 tabular-nums">

            {rating > 0 && (
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                <CardStars rating={rating} />
                <span className="sr-only">{t('product.rated')}</span>
                {rating.toFixed(1)}
              </span>
            )}

            {reviews > 0 && <span>({t('product.reviewsCount', { count: reviews, formatted: formatNumber(reviews) })})</span>}

            {sold > 0 && <span>{rating > 0 || reviews > 0 ? '· ' : ''}{t('product.soldCount', { count: sold, formatted: formatNumber(sold) })}</span>}

          </div>
        )}

        {/* PRICE (pinned to bottom so every card in a row lines up) */}

        <div className="mt-auto pt-3">

          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <PriceTag value={price} className="text-base sm:text-lg" />
            {oldPrice > 0 && (
              <span className="text-xs font-medium text-slate-400 line-through tabular-nums">
                <span className="sr-only">{t('product.was')} </span>{formatPrice(oldPrice)}
              </span>
            )}
          </div>

          <div className="mt-0.5 flex min-h-4 flex-wrap items-center gap-x-2 text-[11px] font-semibold">
            {oldPrice > 0 && <span className="text-emerald-700">{t('product.save', { amount: formatPrice(oldPrice - price) })}</span>}
            {view.lowStock && <span className="text-amber-700">{t('product.onlyLeft', { count: view.stock })}</span>}
          </div>

          {/* Price information required in Germany (PAngV): VAT note and delivery time */}
          {/* Two short lines so narrow cards never break mid-phrase; the full wording
              ("Lieferzeit: …") is read out and shown on hover, and on the product page. */}
    

          {o.cardShowAddToCart !== false && (
            <button
              type="button"
              onClick={handleQuickAdd}
              disabled={soldOut}
              aria-label={`${soldOut ? t('product.soldOut') : t('product.addToCart')}: ${title}`}
              className={`relative z-10 mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-all duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${
                soldOut
                  ? 'cursor-not-allowed bg-slate-100 text-slate-400'
                  : addedFeedback
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-primary-50 text-primary-700 hover:bg-primary-600 hover:text-white'
              }`}
            >
              {addedFeedback ? (
                <>
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t('cart.added', { defaultValue: 'Added' })}</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{soldOut ? t('product.soldOut') : t('product.addToCart')}</span>
                </>
              )}
            </button>
          )}

        </div>

      </div>
      )}

    </article>

  );

});

export default ProductCard;

// Placeholder with the same layout as a product card (used while products load). One
// pulse for the whole card: every animated element costs the browser work of its own.
export function ProductCardSkeleton({ minimal = false }) {
  if (minimal) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden animate-pulse" aria-hidden="true">
        <div className="aspect-square bg-slate-200" />
        <div className="px-3 py-2.5 sm:px-4 sm:py-3">
          <div className="h-6 w-20 rounded bg-slate-200 sm:h-7" />
        </div>
      </div>
    );
  }
  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col animate-pulse" aria-hidden="true">
      <div className="aspect-square bg-slate-200" />
      <div className="p-3 sm:p-3.5 flex-1 flex flex-col">
        <div className="h-2.5 w-1/3 rounded bg-slate-200" />
        <div className="mt-2 space-y-2">
          <div className="h-3.5 w-11/12 rounded bg-slate-200" />
          <div className="h-3.5 w-2/3 rounded bg-slate-200" />
        </div>
        <div className="mt-auto pt-3">
          <div className="h-6 w-20 rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}
