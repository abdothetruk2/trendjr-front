import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  CircleDot,
  LayoutGrid,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Watch,
  Smartphone,
  Car,
  Heart,
  Home,
  Cpu,
  ShoppingBag,
  Tag,
} from 'lucide-react';
import { getCategoryLabel, getImageUrl, webpCopies } from '../utils/product';
import { getVisibleTopCategories } from '../utils/categoryPhotos';
import { observeResize } from '../utils/safeResizeObserver';
import useLanguage from '../i18n/useLanguage';
import { useSiteSettings } from '../settings/SiteSettingsContext';
import SectionIcon from './SectionIcon';
import { getSectionStyle, getSectionWrapperStyle, resolveSectionText } from '../utils/sectionStyles';

// Pick a tasteful fallback icon only when a category has no uploaded photo AND no product photo
function fallbackIconFor(slug = '') {
  const s = String(slug).toLowerCase();
  if (s.includes('watch') || s.includes('eyewear') || s.includes('glass')) return Watch;
  if (s.includes('phone') || s.includes('mobile')) return Smartphone;
  if (s.includes('car') || s.includes('auto')) return Car;
  if (s.includes('beauty') || s.includes('skin') || s.includes('nail') || s.includes('health')) return Sparkles;
  if (s.includes('home') || s.includes('kitchen') || s.includes('appliance')) return Home;
  if (s.includes('electr') || s.includes('tech')) return Cpu;
  if (s.includes('bag') || s.includes('shoe') || s.includes('fashion')) return ShoppingBag;
  if (s.includes('pet')) return Heart;
  return Tag;
}

const CategoryPhotoCircle = memo(function CategoryPhotoCircle({ item, selected, size = 'md', priority = false }) {
  const [step, setStep] = useState(0);
  const rawSrc = item.image || item.resolvedImage || '';
  const resolved = rawSrc ? getImageUrl(rawSrc) : '';
  const webp = resolved ? webpCopies(resolved) : null;
  const candidates = [
    webp && { src: webp.src, srcSet: webp.srcSet },
    resolved && { src: resolved },
  ].filter(Boolean);
  const current = candidates[step] || null;
  const FallbackIcon = fallbackIconFor(item.slug);

  const dims = size === 'sm'
    ? 'h-[68px] w-[68px] sm:h-[84px] sm:w-[84px]'
    : 'h-[76px] w-[76px] sm:h-[100px] sm:w-[100px] lg:h-[114px] lg:w-[114px]';

  return (
    <span
      className={`relative grid ${dims} shrink-0 place-items-center overflow-hidden rounded-full bg-gradient-to-b from-[#f6effd] via-[#efe3fa] to-[#e6d5f6] transition-[transform,box-shadow,border-color] duration-300 ease-out motion-reduce:transition-none ${
        selected
          ? '-translate-y-0.5 scale-[1.03] ring-2 ring-primary-600 ring-offset-2 ring-offset-surface shadow-[0_14px_28px_-6px_rgba(78,13,108,0.32),0_4px_10px_-2px_rgba(78,13,108,0.16)]'
          : 'ring-1 ring-[#e2d0f4]/90 shadow-[0_8px_20px_-6px_rgba(78,13,108,0.16),0_2px_6px_-2px_rgba(22,17,36,0.08)] group-hover:-translate-y-1 group-hover:scale-[1.03] group-hover:ring-primary-300 group-hover:shadow-[0_16px_30px_-8px_rgba(78,13,108,0.26),0_4px_12px_-3px_rgba(78,13,108,0.12)]'
      }`}
    >
      {/* Subtle inner highlight halo for silky depth */}
      <span
        className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/75"
        aria-hidden="true"
      />
      {/* alt="": the category name is written under the photo, in the same link or button */}
      {current ? (
        <img
          key={current.src}
          src={current.src}
          srcSet={current.srcSet}
          sizes={current.srcSet ? '(max-width: 639px) 84px, 120px' : undefined}
          width={114}
          height={114}
          alt=""
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setStep((s) => s + 1)}
          className="h-full w-full object-cover mix-blend-multiply transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transition-none"
        />
      ) : (
        <FallbackIcon
          className="h-7 w-7 text-primary-600/75 transition-transform duration-200 group-hover:scale-110 sm:h-9 sm:w-9"
          strokeWidth={1.6}
          aria-hidden="true"
        />
      )}
    </span>
  );
});

// Categories strip supporting 3 modes:
// - 'photo_filter': Soft-lavender circular category photos with smooth shadows acting as a live product filter
// - 'photo_links':  Soft-lavender circular category photos navigating directly to /category/:slug
// - 'filter_bar':   Compact horizontal pill filter bar (classic filter replacement)
const CategoryStrip = memo(function CategoryStrip({
  categories = [],
  loading = false,
  error = '',
  onRetry,
  setCat = () => {},
  cat = 'all',
  mode = 'photo_filter',
  showAllBubble = false,
  compact = false,
  allowModeToggle = false,
  onModeChange,
  embedded = false,
}) {
  const scroller = useRef(null);
  const { t, isRtl, lang } = useLanguage();
  const { settings } = useSiteSettings();
  const sec = embedded ? {} : getSectionStyle(settings, 'categories');
  const wrapperStyle = getSectionWrapperStyle(sec, lang);
  const customTitle = resolveSectionText(sec, 'title', lang, '');
  const customSubtitle = resolveSectionText(sec, 'subtitle', lang, '');
  const [edges, setEdges] = useState({ start: false, end: false });

  const isPhotoMode = mode === 'photo_filter' || mode === 'photo_links';
  const list = Array.isArray(categories) ? categories : [];

  const visibleCategories = useMemo(
    () =>
      getVisibleTopCategories(list, cat, getCategoryLabel).map((category) => ({
        id: category.slug,
        slug: category.slug,
        label: getCategoryLabel(category),
        image: category.image || '',
        resolvedImage: category.resolvedImage || '',
        productCount: category.productCount,
      })),
    [list, cat],
  );

  const pills = useMemo(
    () => [
      { id: 'all', label: t('categories.all') },
      ...visibleCategories.map((c) => ({ id: c.slug, label: c.label })),
    ],
    [visibleCategories, t],
  );

  // Which ends of the row still have items out of view
  const updateEdges = useCallback(() => {
    const el = scroller.current;
    if (!el) return;
    const pos = Math.abs(el.scrollLeft);
    const start = pos > 4;
    const end = pos + el.clientWidth < el.scrollWidth - 4;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return undefined;
    updateEdges();
    return observeResize(el, updateEdges);
  }, [updateEdges, visibleCategories.length, loading, mode]);

  // Keep the selected item in view horizontally without scrolling the page vertically
  useEffect(() => {
    const el = scroller.current;
    const active = el?.querySelector('[aria-pressed="true"], [aria-current="page"]');
    if (!el || !active) return;
    const box = el.getBoundingClientRect();
    const rect = active.getBoundingClientRect();
    if (rect.left < box.left || rect.right > box.right) {
      active.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [cat, loading, mode]);

  const scrollBy = (direction) =>
    scroller.current?.scrollBy({
      left: (isRtl ? -direction : direction) * scroller.current.clientWidth * 0.7,
      behavior: 'smooth',
    });

  const fade = edges.start || edges.end
    ? `linear-gradient(to ${isRtl ? 'left' : 'right'}, ${edges.start ? 'transparent, black 28px' : 'black, black'}, ${edges.end ? 'black calc(100% - 28px), transparent' : 'black, black'})`
    : undefined;

  const arrow =
    'absolute top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-slate-600 shadow-[0_6px_16px_-4px_rgba(22,17,36,0.18)] ring-1 ring-slate-200/90 transition-all hover:scale-105 hover:text-primary-600 hover:ring-primary-200';

  // allowModeToggle: the "Product categories" row above the strip; with onModeChange it also
  // has the Photo circles / Filter bar switch (the shop page gives that to admins only)
  const modeSwitcher = allowModeToggle ? (
    <div className="mb-2 flex items-center justify-between gap-2">
      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
        {t('categories.productCategories')}
      </span>
      {typeof onModeChange === 'function' && (
      <div
        className="inline-flex items-center rounded-xl border border-slate-200/90 bg-white p-0.5 shadow-2xs"
        role="group"
        aria-label={t('categories.filter')}
      >
        <button
          type="button"
          onClick={() => onModeChange('photo_filter')}
          aria-pressed={isPhotoMode}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
            isPhotoMode
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-primary-700'
          }`}
        >
          <CircleDot className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('categories.photoView', { defaultValue: 'Photo circles' })}</span>
        </button>
        <button
          type="button"
          onClick={() => onModeChange('filter_bar')}
          aria-pressed={!isPhotoMode}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
            !isPhotoMode
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-primary-700'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('categories.filterBarView', { defaultValue: 'Filter bar' })}</span>
        </button>
      </div>
      )}
    </div>
  ) : null;

  // ---- Mode: Compact Filter Bar (replaces photo circles when requested) ----
  if (!isPhotoMode) {
    return (
      <div
        data-testid="category-strip"
        data-mode="filter_bar"
        className={embedded ? '' : 'bg-white/95 border-b border-slate-200/70'}
      >
        <div className={embedded ? 'relative' : 'container-page relative'}>
          {modeSwitcher}
          <div className="relative">
            {edges.start && (
              <button
                type="button"
                onClick={() => scrollBy(-1)}
                className={`${arrow} start-1 sm:start-2`}
                aria-label={t('categories.scrollBack')}
              >
                <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </button>
            )}

            <div
              ref={scroller}
              onScroll={updateEdges}
              className={`flex touch-manipulation items-center gap-1.5 overflow-x-auto no-scrollbar ${
                embedded ? 'py-1.5' : 'py-2.5'
              } snap-x scroll-px-4 ${loading ? 'animate-pulse' : ''}`}
              style={fade ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
              role="toolbar"
              aria-label={t('categories.filter')}
            >
              {loading ? (
                Array.from({ length: 8 }, (_, i) => (
                  <div
                    key={i}
                    className={`h-8 shrink-0 rounded-lg bg-slate-200/80 ${i === 0 ? 'w-12' : 'w-28'}`}
                    aria-hidden="true"
                  />
                ))
              ) : (
                <>
                  {pills.map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setCat(pill.id)}
                      aria-pressed={pill.id === cat}
                      className={`snap-start shrink-0 px-3.5 py-1.5 rounded-lg text-xs sm:text-[13px] font-semibold whitespace-nowrap transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${
                        pill.id === cat
                          ? 'bg-primary-600 text-white shadow-[0_6px_14px_-4px_rgba(78,13,108,0.35)]'
                          : 'bg-white text-slate-700 ring-1 ring-slate-200/80 shadow-[0_2px_6px_-2px_rgba(22,17,36,0.06)] hover:text-primary-700 hover:bg-primary-50/70 hover:ring-primary-200'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}

                  {error && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="ms-1 inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs font-semibold text-rose-600 hover:text-rose-700"
                    >
                      <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                      {t('categories.loadError')}
                    </button>
                  )}
                </>
              )}
            </div>

            {edges.end && (
              <button
                type="button"
                onClick={() => scrollBy(1)}
                className={`${arrow} end-1 sm:end-2`}
                aria-label={t('categories.scrollMore')}
              >
                <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ---- Mode: Circular Soft-Lavender Photo Row (photo_filter / photo_links) ----
  const handleSelect = (slug) => {
    setCat(slug === cat ? 'all' : slug);
  };

  const circleSize = compact ? 'sm' : 'md';
  const itemWidth = compact
    ? 'w-[76px] sm:w-[92px]'
    : 'w-[84px] sm:w-[112px] lg:w-[124px]';
  const allCircleDims = compact
    ? 'h-[68px] w-[68px] sm:h-[84px] sm:w-[84px]'
    : 'h-[76px] w-[76px] sm:h-[100px] sm:w-[100px] lg:h-[114px] lg:w-[114px]';

  if (!embedded && sec.hidden) return null;

  return (
    <section
      data-testid="category-strip"
      data-mode={mode}
      style={wrapperStyle}
      aria-label={customTitle || t('categories.productCategories')}
      className={embedded ? 'py-1.5' : 'container-page py-3 sm:py-4'}
    >
      {!embedded && (customTitle || (sec.icon && sec.icon !== 'none')) && (
        <div className="mb-1 flex items-center justify-center gap-2 text-center sm:mb-2">
          {sec.icon && sec.icon !== 'none' && (
            <SectionIcon name={sec.icon} size={Number(sec.iconSize) || 20} color={sec.iconColor || '#4e0d6c'} />
          )}
          {customTitle && (
            <h2 style={sec.titleColor ? { color: sec.titleColor } : undefined} className="text-base font-extrabold tracking-tight text-secondary sm:text-xl">
              {customTitle}
            </h2>
          )}
        </div>
      )}
      {!embedded && customSubtitle && (
        <p className="mb-2 text-center text-xs font-medium text-slate-500 sm:text-sm">{customSubtitle}</p>
      )}
      {modeSwitcher}
      <div className="relative">
        {edges.start && (
          <button
            type="button"
            onClick={() => scrollBy(-1)}
            className={`${arrow} start-0 -ms-1 top-[42%] hidden sm:grid`}
            aria-label={t('categories.scrollBack')}
          >
            <ChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        )}

        <div
          ref={scroller}
          onScroll={updateEdges}
          className={`flex touch-manipulation items-start gap-3.5 overflow-x-auto no-scrollbar px-2 py-4 snap-x scroll-px-4 sm:gap-5 lg:gap-7 ${
            visibleCategories.length <= 6 && !showAllBubble ? 'lg:justify-between' : ''
          } ${loading ? 'animate-pulse' : ''}`}
          style={fade ? { maskImage: fade, WebkitMaskImage: fade } : undefined}
          role={mode === 'photo_filter' ? 'toolbar' : 'navigation'}
          aria-label={t('categories.filter')}
        >
          {loading ? (
            Array.from({ length: 7 }, (_, i) => (
              <div key={i} className={`flex ${itemWidth} shrink-0 flex-col items-center gap-2`} aria-hidden="true">
                <div className={`${allCircleDims} rounded-full bg-[#efe4f7] shadow-[0_8px_20px_-6px_rgba(78,13,108,0.12)]`} />
                {/* as high as a two-line name (labelClass) */}
                <div className="flex h-[2.75em] items-start text-[11.5px] leading-snug sm:text-[13px]">
                  <div className="mt-[0.25em] h-3 w-14 rounded-md bg-slate-200/80" />
                </div>
              </div>
            ))
          ) : (
            <>
              {showAllBubble && mode === 'photo_filter' && (
                <button
                  type="button"
                  onClick={() => setCat('all')}
                  aria-pressed={cat === 'all'}
                  className={`group flex ${itemWidth} shrink-0 snap-start flex-col items-center text-center focus-visible:outline-none`}
                >
                  <span
                    className={`relative grid ${allCircleDims} shrink-0 place-items-center rounded-full bg-gradient-to-b from-[#f6effd] via-[#efe3fa] to-[#e6d5f6] transition-[transform,box-shadow,border-color] duration-300 ease-out motion-reduce:transition-none ${
                      cat === 'all'
                        ? '-translate-y-0.5 scale-[1.03] ring-2 ring-primary-600 ring-offset-2 ring-offset-surface shadow-[0_14px_28px_-6px_rgba(78,13,108,0.32),0_4px_10px_-2px_rgba(78,13,108,0.16)]'
                        : 'ring-1 ring-[#e2d0f4]/90 shadow-[0_8px_20px_-6px_rgba(78,13,108,0.16),0_2px_6px_-2px_rgba(22,17,36,0.08)] group-hover:-translate-y-1 group-hover:scale-[1.03] group-hover:ring-primary-300 group-hover:shadow-[0_16px_30px_-8px_rgba(78,13,108,0.26)]'
                    }`}
                  >
                    <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/75" aria-hidden="true" />
                    <LayoutGrid
                      className={`h-6 w-6 sm:h-7 sm:w-7 transition-colors ${
                        cat === 'all' ? 'text-primary-700' : 'text-primary-600/80 group-hover:text-primary-700'
                      }`}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  </span>
                  <span
                    className={`mt-2 line-clamp-2 min-h-[2.75em] text-[11.5px] sm:text-[13px] leading-snug transition-colors ${
                      cat === 'all'
                        ? 'font-bold text-primary-700'
                        : 'font-semibold text-secondary group-hover:text-primary-700'
                    }`}
                  >
                    {t('categories.all')}
                  </span>
                </button>
              )}

              {visibleCategories.map((item, idx) => {
                const selected = item.slug === cat;
                // min-h: two lines kept free, so the row doesn't grow when the names arrive (layout shift)
                const labelClass = `mt-2 line-clamp-2 min-h-[2.75em] text-[11.5px] sm:text-[13px] leading-snug transition-colors ${
                  selected
                    ? 'font-bold text-primary-700'
                    : 'font-semibold text-secondary group-hover:text-primary-700'
                }`;

                if (mode === 'photo_links') {
                  return (
                    <Link
                      key={item.slug}
                      to={`/category/${encodeURIComponent(item.slug)}`}
                      aria-current={selected ? 'page' : undefined}
                      className={`group flex ${itemWidth} shrink-0 snap-start flex-col items-center text-center focus-visible:outline-none`}
                    >
                      <CategoryPhotoCircle item={item} selected={selected} size={circleSize} priority={idx < 4} />
                      <span className={labelClass}>{item.label}</span>
                    </Link>
                  );
                }

                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => handleSelect(item.slug)}
                    aria-pressed={selected}
                    className={`group flex ${itemWidth} shrink-0 snap-start flex-col items-center text-center focus-visible:outline-none`}
                  >
                    <CategoryPhotoCircle item={item} selected={selected} size={circleSize} priority={idx < 4} />
                    <span className={labelClass}>{item.label}</span>
                  </button>
                );
              })}

              {error && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="ms-2 inline-flex shrink-0 items-center gap-1.5 self-center whitespace-nowrap rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-100"
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  {t('categories.loadError')}
                </button>
              )}
            </>
          )}
        </div>

        {edges.end && (
          <button
            type="button"
            onClick={() => scrollBy(1)}
            className={`${arrow} end-0 -me-1 top-[42%] hidden sm:grid`}
            aria-label={t('categories.scrollMore')}
          >
            <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
});

export default CategoryStrip;
