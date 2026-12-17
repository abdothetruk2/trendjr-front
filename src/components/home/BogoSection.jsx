import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import useApi from '../../hooks/useApi';
import useLanguage from '../../i18n/useLanguage';
import { useSiteSettings } from '../../settings/SiteSettingsContext';
import SectionIcon from '../SectionIcon';
import { getSectionStyle, getSectionWrapperStyle, resolveSectionText } from '../../utils/sectionStyles';
import { CardRow } from './ProductRow';
import { ProductCardSkeleton } from '../ProductCard';

const BOGO_WEBP = '/bogo-gift.webp';
const BOGO_FALLBACK = '/gift_af49a764.jpeg';

// "1+1 free": luxury gift-box banner with responsive mobile proportions, smooth shadows,
// WebP artwork, and products slider following admin auto-slide settings.
const BogoSection = memo(function BogoSection({ autoSlide = false, intervalMs = 4000 }) {
  const { t, lang } = useLanguage();
  const { settings } = useSiteSettings();
  const sec = getSectionStyle(settings, 'bogo');
  const wrapperStyle = getSectionWrapperStyle(sec, lang);
  const { data, loading } = useApi('/api/products?offer=1plus1&page=1&limit=12', { live: true });
  // a server that doesn't know the mark yet answers with every product: keep only marked ones
  const items = (Array.isArray(data) ? data : []).filter((p) => p.isBogo === true);
  const hasProducts = items.length > 0;

  if (sec.hidden) return null;

  const eyebrowText = resolveSectionText(sec, 'badge', lang, t('bogo.eyebrow'));
  const titleText = resolveSectionText(sec, 'title', lang, t('bogo.title'));
  const subtitleText = resolveSectionText(sec, 'subtitle', lang, t('bogo.text'));
  const iconName = sec.icon || 'gift';
  const iconColor = sec.iconColor || '';

  const button = 'btn shrink-0 rounded-full bg-secondary px-3 py-1.5 text-[11px] font-bold text-white shadow-[0_8px_18px_-6px_rgba(22,17,36,0.45)] transition-all hover:-translate-y-0.5 hover:bg-primary-700 hover:shadow-[0_12px_24px_-6px_rgba(78,13,108,0.4)] sm:rounded-xl sm:px-5 sm:py-2.5 sm:text-sm';
  const cta = <>{t('bogo.cta')} <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 rtl:rotate-180" aria-hidden="true" /></>;

  return (
    <section id="buy-one-get-one" style={wrapperStyle} className="container-page render-later scroll-mt-24 py-2 sm:py-2" aria-labelledby="bogo-title">
      <div className="relative overflow-hidden rounded-2xl border border-primary-200/80 bg-[#f2e2fa] text-secondary shadow-[0_14px_34px_-14px_rgba(78,13,108,0.22),0_4px_12px_-4px_rgba(22,17,36,0.08)] transition-shadow duration-300 hover:shadow-[0_20px_42px_-16px_rgba(78,13,108,0.28),0_6px_16px_-6px_rgba(22,17,36,0.1)] sm:rounded-3xl">
        {/* Background gift image: velvet purple & gold-ribbon gift boxes framed cleanly on the right */}
        <picture>
          <source type="image/webp" srcSet={BOGO_WEBP} />
          <img
            src={BOGO_FALLBACK}
            width={1600}
            height={533}
            alt=""
            loading="lazy"
            decoding="async"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[86%_center] sm:object-[72%_center] lg:object-right"
          />
        </picture>
        {/* Soft left scrim ensures crisp contrast for the offer text while keeping the gift boxes bright */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#f7ecfe]/98 via-[#f5e7fc]/92 via-58% to-transparent sm:from-[#f5e7fc]/94 sm:via-[#f5e7fc]/76 sm:via-50% sm:to-transparent"
          aria-hidden="true"
        />

        {/* Phones: a compact strip (badge, title, button); the eyebrow and the text lines start at sm */}
        <div className="relative z-10 flex min-h-[92px] flex-col justify-center px-2.5 py-2.5 sm:min-h-[224px] sm:px-2 sm:py-0 lg:min-h-[248px]">
          <div className="grid max-w-[72%] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1 sm:max-w-[58%] sm:gap-x-6 sm:gap-y-1 lg:max-w-[54%]">
            <span
              className="grid h-10 w-10 shrink-0 place-content-center rounded-xl bg-gradient-to-br from-primary-600 to-primary-800 text-center text-white shadow-[0_8px_18px_-6px_rgba(78,13,108,0.45)] ring-1 ring-[#e5b882]/60 sm:row-span-2 sm:h-22 sm:w-22 sm:rounded-2xl"
              aria-hidden="true"
            >
              <span className="text-[14px] font-black leading-none tracking-tight sm:text-3xl" dir="ltr">1+1</span>
              <span className="mt-0.5 text-[7px] font-extrabold uppercase tracking-[0.12em] text-[#f3c892] sm:mt-1 sm:text-[10px] sm:tracking-[0.14em]">{t('bogo.free')}</span>
            </span>

            <div className="min-w-0">
              <p
                style={iconColor ? { color: iconColor } : undefined}
                className="hidden items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary-700 sm:inline-flex"
              >
                <SectionIcon name={iconName} size={Number(sec.iconSize) || 14} color={iconColor || '#4e0d6c'} /> {eyebrowText}
              </p>
              <h2
                id="bogo-title"
                style={sec.titleColor ? { color: sec.titleColor } : undefined}
                className="text-[14px] font-extrabold leading-tight tracking-tight text-secondary sm:mt-1 sm:text-2xl lg:text-[1.75rem]"
              >
                {titleText}
              </h2>
            </div>

            <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
              <p className="hidden text-sm font-medium leading-relaxed text-secondary/85 sm:block">
                {subtitleText}
              </p>
              <p className="mt-0.5 hidden text-xs font-medium text-secondary/70 sm:block">{t('bogo.note')}</p>
              <div className="sm:mt-4">
                {/* the shop showing only the products marked 1+1 (isBogo) */}
                <Link to="/shop?offer=1plus1" className={button}>{cta}</Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {hasProducts ? (
        <div id="bogo-products" className="mt-3 scroll-mt-24 sm:mt-4">
          <CardRow items={items} autoSlide={autoSlide} intervalMs={intervalMs} />
        </div>
      ) : loading && !data ? (
        // While the 1+1 products load: placeholder cards as wide as CardRow's, so the sections
        // below don't jump when the row arrives (layout shift)
        <div className="mt-3 sm:mt-4" aria-hidden="true">
          <ul className="-mx-1 flex gap-2.5 overflow-hidden px-1 pb-3 pt-1 sm:gap-4 lg:gap-5">
            {[0, 1, 2, 3, 4].map((i) => (
              <li key={i} className={`w-[46.5%] shrink-0 sm:w-[calc(33.333%-11px)] lg:w-[calc(25%-15px)] 2xl:w-[calc(20%-16px)] ${i > 1 ? 'hidden sm:block' : ''}`}>
                <ProductCardSkeleton />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
});

export default BogoSection;
