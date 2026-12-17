import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import ProductCard, { ProductCardSkeleton } from '../ProductCard';
import SectionHeader from '../SectionHeader';
import useApi from '../../hooks/useApi';
import useLanguage from '../../i18n/useLanguage';
import { useSiteSettings } from '../../settings/SiteSettingsContext';
import { computeNextScrollLeft } from '../../utils/sliderConfig';
import { observeResize } from '../../utils/safeResizeObserver';
import {
  getSectionStyle,
  getSectionWrapperStyle,
  resolveSectionText,
} from '../../utils/sectionStyles';

// A homepage section: its title, then one horizontal slider of product cards.
// On phones, 2 cards sit cleanly with a subtle peek of the next card plus tap controls and dots.
// Best sellers auto-slides by default; other sections follow Admin > Appearance > Layout.
export default function ProductRow({
  id,
  sectionId = '',
  title,
  text = '',
  path,
  keep,
  viewAllHref = '',
  minItems = 2,
  autoSlide = false,
  intervalMs = 4000,
}) {
  const { t, lang } = useLanguage();
  const { settings } = useSiteSettings();
  const sec = sectionId ? getSectionStyle(settings, sectionId) : {};
  const wrapperStyle = getSectionWrapperStyle(sec, lang);
  const resolvedTitle = resolveSectionText(sec, 'title', lang, title);
  const resolvedSubtitle = resolveSectionText(sec, 'subtitle', lang, text);
  const resolvedEyebrow = resolveSectionText(sec, 'badge', lang, '');
  const { data, loading, error, retry } = useApi(path, { live: true });
  const items = (Array.isArray(data) ? data : []).filter((p) => !keep || keep(p));

  if (sec.hidden) return null;
  if (!loading && !error && items.length < minItems) return null;

  return (
    <section id={id} style={wrapperStyle} className="container-page render-later scroll-mt-24 py-5" aria-labelledby={`${id}-title`}>
      <SectionHeader
        eyebrow={resolvedEyebrow}
        title={resolvedTitle}
        subtitle={resolvedSubtitle}
        icon={sec.icon}
        iconColor={sec.iconColor}
        iconSize={Number(sec.iconSize) || 22}
        titleColor={sec.titleColor}
        id={`${id}-title`}
        action={viewAllHref && items.length > 0 ? (
          <Link to={viewAllHref} className="link-primary py-1 text-xs sm:text-sm">
            {t('home.viewAll')} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        ) : null}
      />

      {loading && !data ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:gap-5" aria-busy="true">
          <ProductCardSkeleton />
          <ProductCardSkeleton />
          <div className="hidden sm:block"><ProductCardSkeleton /></div>
          <div className="hidden lg:block"><ProductCardSkeleton /></div>
        </div>
      ) : error && !data ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          <span>{t('grid.loadError')}</span>
          <button type="button" onClick={retry} className="btn-outline btn-sm">
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> {t('common.retry')}
          </button>
        </div>
      ) : (
        <CardRow items={items} autoSlide={autoSlide} intervalMs={intervalMs} />
      )}
    </section>
  );
}

// Responsive product slider:
// - Mobile: 2 clean cards with natural right-edge peek of card 3 + compact mobile nav controls & dots
// - Tablet: 3 cards · Desktop: 4 cards · Wide: 5 cards
// - Optional smooth looping auto-slide that pauses on touch, hover, focus, or offscreen
export function CardRow({ items, autoSlide = false, intervalMs = 4000 }) {
  const { t } = useLanguage();
  const { settings } = useSiteSettings();
  const scroller = useRef(null);
  const pausedUntil = useRef(0);
  const hovering = useRef(false);
  const visible = useRef(true);
  const [nav, setNav] = useState({ canPrev: false, canNext: false, page: 0, pages: 1 });

  const syncNav = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const pos = Math.abs(el.scrollLeft);
    const pages = maxScroll <= 8 ? 1 : Math.min(8, Math.max(2, Math.ceil(el.scrollWidth / Math.max(1, el.clientWidth * 0.85))));
    const ratio = maxScroll > 0 ? Math.min(1, pos / maxScroll) : 0;
    const page = pages > 1 ? Math.min(pages - 1, Math.round(ratio * (pages - 1))) : 0;
    const next = {
      canPrev: pos > 8,
      canNext: pos < maxScroll - 8,
      page,
      pages,
    };
    setNav((prev) => (
      prev.canPrev === next.canPrev
      && prev.canNext === next.canNext
      && prev.page === next.page
      && prev.pages === next.pages
        ? prev
        : next
    ));
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    syncNav();
    const stopResize = observeResize(el, syncNav);
    let io;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([entry]) => { visible.current = Boolean(entry?.isIntersecting); }, { threshold: 0.15 });
      io.observe(el);
    }
    return () => {
      stopResize();
      io?.disconnect();
    };
  }, [syncNav, items.length]);

  const pauseBriefly = (ms = 5000) => {
    pausedUntil.current = Date.now() + ms;
  };

  const scrollStep = useCallback((direction) => {
    const el = scroller.current;
    if (!el) return;
    pauseBriefly();
    const rtl = getComputedStyle(el).direction === 'rtl';
    const firstCard = el.querySelector('li');
    const cardW = firstCard ? firstCard.getBoundingClientRect().width + 12 : el.clientWidth * 0.85;
    const delta = window.innerWidth < 640 ? cardW : el.clientWidth * 0.82;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const pos = Math.abs(el.scrollLeft);

    if (direction > 0 && pos >= maxScroll - 8) {
      el.scrollTo({ left: 0, behavior: 'smooth' });
      return;
    }
    if (direction < 0 && pos <= 8) {
      el.scrollTo({ left: rtl ? -maxScroll : maxScroll, behavior: 'smooth' });
      return;
    }
    el.scrollBy({ left: direction * (rtl ? -1 : 1) * delta, behavior: 'smooth' });
  }, []);

  const scrollToPage = (index) => {
    const el = scroller.current;
    if (!el || nav.pages <= 1) return;
    pauseBriefly();
    const rtl = getComputedStyle(el).direction === 'rtl';
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const targetAbs = (index / (nav.pages - 1)) * maxScroll;
    el.scrollTo({ left: rtl ? -targetAbs : targetAbs, behavior: 'smooth' });
  };

  // Smooth auto-slide (Best sellers by default; other sections controlled by Admin > Appearance > Layout)
  useEffect(() => {
    if (!autoSlide || items.length < 3 || settings?.theme?.reduceMotion) return undefined;
    const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return undefined;

    const timer = window.setInterval(() => {
      const el = scroller.current;
      if (!el || document.hidden || !visible.current || hovering.current) return;
      if (Date.now() < pausedUntil.current) return;

      const rtl = getComputedStyle(el).direction === 'rtl';
      const firstCard = el.querySelector('li');
      const cardStep = firstCard ? Math.round(firstCard.getBoundingClientRect().width + 14) : 0;
      const targetLeft = computeNextScrollLeft({
        scrollLeft: el.scrollLeft,
        clientWidth: el.clientWidth,
        scrollWidth: el.scrollWidth,
        stepWidth: cardStep,
        isRtl: rtl,
      });
      el.scrollTo({ left: targetLeft, behavior: 'smooth' });
    }, Math.max(2000, intervalMs));

    return () => window.clearInterval(timer);
  }, [autoSlide, intervalMs, items.length, settings?.theme?.reduceMotion]);

  const desktopArrow =
    'absolute top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-slate-200/90 bg-white/95 text-secondary shadow-lg shadow-secondary/10 backdrop-blur-sm transition-all hover:scale-105 hover:border-primary-300 hover:text-primary-600 sm:grid';
  const mobileArrow =
    'grid h-8 w-8 place-items-center rounded-full border border-slate-200 bg-white text-secondary shadow-sm transition-colors active:scale-95 hover:border-primary-300 hover:text-primary-600';

  return (
    <div
      className="relative"
      data-autoslide={autoSlide ? 'on' : 'off'}
      onMouseEnter={() => { hovering.current = true; }}
      onMouseLeave={() => { hovering.current = false; }}
      onFocusCapture={() => { hovering.current = true; }}
      onBlurCapture={() => { hovering.current = false; }}
    >
      <ul
        ref={scroller}
        onScroll={syncNav}
        onTouchStart={() => pauseBriefly(6000)}
        onPointerDown={() => pauseBriefly(6000)}
        className="no-scrollbar -mx-1 flex touch-manipulation snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth px-1 pb-3 pt-1 sm:gap-4 lg:gap-5"
      >
        {items.map((product) => (
          <li
            key={product.id ?? product._id}
            className="flex w-[46.5%] shrink-0 snap-start sm:w-[calc(33.333%-11px)] lg:w-[calc(25%-15px)] 2xl:w-[calc(20%-16px)] [&>*]:w-full"
          >
            <ProductCard product={product} />
          </li>
        ))}
      </ul>

      {/* Desktop floating edge arrows */}
      {nav.pages > 1 && (
        <>
          <button
            type="button"
            onClick={() => scrollStep(-1)}
            className={`${desktopArrow} -start-3 ${!nav.canPrev && !autoSlide ? 'opacity-40' : ''}`}
            aria-label={t('home.previous')}
          >
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollStep(1)}
            className={`${desktopArrow} -end-3 ${!nav.canNext && !autoSlide ? 'opacity-40' : ''}`}
            aria-label={t('home.next')}
          >
            <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </>
      )}

      {/* Mobile tap controls + pagination dots (also clean dots on desktop when auto-sliding) */}
      {nav.pages > 1 && (
        <div className="mt-1 flex items-center justify-between gap-3 sm:justify-center">
          <div className="flex items-center" role="tablist" aria-label={t('home.slides', { defaultValue: 'Slides' })}>
            {Array.from({ length: nav.pages }, (_, i) => (
              // 24 px tap area around the small dot (touch-target size)
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={nav.page === i}
                aria-label={`${t('home.slide', { defaultValue: 'Slide' })} ${i + 1}`}
                onClick={() => scrollToPage(i)}
                className="group/dot grid h-6 min-w-6 place-items-center"
              >
                <span
                  aria-hidden="true"
                  className={`block h-1.5 rounded-full transition-all ${
                    nav.page === i ? 'w-5 bg-primary-600' : 'w-1.5 bg-slate-300 group-hover/dot:bg-primary-300'
                  }`}
                />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 sm:hidden">
            <button type="button" onClick={() => scrollStep(-1)} className={mobileArrow} aria-label={t('home.previous')}>
              <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => scrollStep(1)} className={mobileArrow} aria-label={t('home.next')}>
              <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
