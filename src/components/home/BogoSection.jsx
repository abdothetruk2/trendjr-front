import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import useApi from '../../hooks/useApi';
import useLanguage from '../../i18n/useLanguage';
import { useSiteSettings } from '../../settings/SiteSettingsContext';
import SectionIcon from '../SectionIcon';
import { getSectionStyle, getSectionWrapperStyle, resolveSectionText } from '../../utils/sectionStyles';
import { CardRow } from './ProductRow';

const BOGO_WEBP = '/assets/aistudio/bogo-gift.webp';
const BOGO_FALLBACK = '/assets/aistudio/gift_af49a764.jpeg';

// "1+1 free": luxury gift-box banner with responsive mobile proportions, smooth shadows,
// WebP artwork, and products slider following admin auto-slide settings.
const BogoSection = memo(function BogoSection({ autoSlide = false, intervalMs = 4000 }) {
  const { t, lang } = useLanguage();
  const { settings } = useSiteSettings();
  const sec = getSectionStyle(settings, 'bogo');
  const wrapperStyle = getSectionWrapperStyle(sec, lang);
  const { data } = useApi('/api/products?bogo=true&page=1&limit=12', { live: true });
  // a server that doesn't know the mark yet answers with every product: keep only marked ones
  const items = (Array.isArray(data) ? data : []).filter((p) => p.bogo === true);
  const hasProducts = items.length > 0;

  if (sec.hidden) return null;

  const eyebrowText = resolveSectionText(sec, 'badge', lang, t('bogo.eyebrow'));
  const titleText = resolveSectionText(sec, 'title', lang, t('bogo.title'));
  const subtitleText = resolveSectionText(sec, 'subtitle', lang, t('bogo.text'));
  const iconName = sec.icon || 'gift';
  const iconColor = sec.iconColor || '';

  const showProducts = () => document.getElementById('bogo-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const button = 'btn shrink-0 rounded-full bg-secondary px-4 py-2 text-xs font-bold text-white shadow-[0_8px_18px_-6px_rgba(22,17,36,0.45)] transition-all hover:-translate-y-0.5 hover:bg-primary-700 hover:shadow-[0_12px_24px_-6px_rgba(78,13,108,0.4)] sm:rounded-xl sm:px-5 sm:py-2.5 sm:text-sm';
  const cta = <>{t('bogo.cta')} <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 rtl:rotate-180" aria-hidden="true" /></>;

  return (
    <section id="buy-one-get-one" style={wrapperStyle} className="container-page render-later scroll-mt-24 py-4 sm:py-6" aria-labelledby="bogo-title">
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

        <div className="relative z-10 flex min-h-[172px] flex-col justify-center px-4 py-4.5 sm:min-h-[224px] sm:px-9 sm:py-8 lg:min-h-[248px] lg:px-11">
          <div className="grid max-w-[63%] grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2.5 gap-y-2 sm:max-w-[58%] sm:gap-x-6 sm:gap-y-1 lg:max-w-[54%]">
            <span
              className="grid h-12 w-12 shrink-0 place-content-center rounded-2xl bg-gradient-to-br from-primary-600 to-primary-800 text-center text-white shadow-[0_10px_22px_-6px_rgba(78,13,108,0.45)] ring-1 ring-[#e5b882]/60 sm:row-span-2 sm:h-22 sm:w-22"
              aria-hidden="true"
            >
              <span className="text-[17px] font-black leading-none tracking-tight sm:text-3xl" dir="ltr">1+1</span>
              <span className="mt-0.5 text-[8px] font-extrabold uppercase tracking-[0.14em] text-[#f3c892] sm:mt-1 sm:text-[10px]">{t('bogo.free')}</span>
            </span>

            <div className="min-w-0">
              <p
                style={iconColor ? { color: iconColor } : undefined}
                className="inline-flex items-center gap-1 text-[9.5px] font-extrabold uppercase tracking-[0.12em] text-primary-700 sm:gap-1.5 sm:text-[11px] sm:tracking-[0.14em]"
              >
                <SectionIcon name={iconName} size={Number(sec.iconSize) || 14} color={iconColor || '#4e0d6c'} /> {eyebrowText}
              </p>
              <h2
                id="bogo-title"
                style={sec.titleColor ? { color: sec.titleColor } : undefined}
                className="mt-0.5 text-[16px] font-extrabold leading-tight tracking-tight text-secondary sm:mt-1 sm:text-2xl lg:text-[1.75rem]"
              >
                {titleText}
              </h2>
            </div>

            <div className="col-span-2 min-w-0 sm:col-span-1 sm:col-start-2">
              <p className="max-w-[205px] text-[11.5px] font-medium leading-[1.38] text-secondary/85 sm:max-w-md sm:text-sm sm:leading-relaxed">
                {subtitleText}
              </p>
              <p className="mt-0.5 hidden text-xs font-medium text-secondary/70 sm:block">{t('bogo.note')}</p>
              <div className="mt-2.5 sm:mt-4">
                {hasProducts ? (
                  <button type="button" onClick={showProducts} className={button}>{cta}</button>
                ) : (
                  <Link to="/shop" className={button}>{cta}</Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {hasProducts && (
        <div id="bogo-products" className="mt-4 scroll-mt-24">
          <CardRow items={items} autoSlide={autoSlide} intervalMs={intervalMs} />
        </div>
      )}
    </section>
  );
});

export default BogoSection;
