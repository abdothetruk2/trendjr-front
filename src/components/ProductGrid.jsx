import { useSiteSettings } from '../settings/SiteSettingsContext';
import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PackageSearch, RotateCw, ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import ProductCard, { ProductCardSkeleton } from './ProductCard';
import useApi from '../hooks/useApi';
import SectionHeader from './SectionHeader';
import useLanguage from '../i18n/useLanguage';
import { formatPrice } from '../utils/product';

export const PAGE_SIZE = 20; // default products per page (Admin > Appearance > Products can change it)

// Grid density from Admin > Appearance > Products. "Automatic" (the default) is 2 products
// per row on every screen (since 2026-12-17; it was 4 on computers), or 1 on phones when
// "1 per row" is chosen for phones.
function resolveGridClass(columns, phoneColumns, embedded) {
  const phone = phoneColumns === '1' ? 'grid-cols-1' : 'grid-cols-2';
  const map = {
    '3': `${phone} sm:grid-cols-3`,
    '4': `${phone} sm:grid-cols-3 ${embedded ? 'xl:grid-cols-4' : 'lg:grid-cols-4'}`,
    '5': `${phone} sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5`,
    '6': `${phone} sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6`,
    auto: `${phone} sm:grid-cols-2`,
  };
  return `grid ${map[String(columns)] || map.auto} gap-3 sm:gap-4`;
}

// How wide a card's photo is shown (the <img> sizes), for 2 per row
const twoPerRowSizes = (phoneColumns) =>
  `(max-width: 639px) ${phoneColumns === '1' ? 'calc(100vw - 32px)' : 'calc(50vw - 20px)'}, (max-width: 1023px) calc(50vw - 28px), 640px`;

// Tabs are quick sort presets; the dropdown offers every sort the API supports.
const TABS = [
  { label: 'grid.tabs.all', sort: 'featured' },
  { label: 'grid.tabs.popular', sort: 'popular' },
  { label: 'grid.tabs.newest', sort: 'newest' },
  { label: 'grid.tabs.rating', sort: 'rating' },
];

const SORT_OPTIONS = [
  { value: 'featured', label: 'grid.sort.featured' },
  { value: 'best-seller', label: 'grid.sort.bestSeller' },
  { value: 'popular', label: 'grid.sort.popular' },
  { value: 'newest', label: 'grid.sort.newest' },
  { value: 'rating', label: 'grid.sort.rating' },
  { value: 'price-asc', label: 'grid.sort.priceAsc' },
  { value: 'price-desc', label: 'grid.sort.priceDesc' },
  { value: 'discount', label: 'grid.sort.discount' },
];

// The catalog runs from about €2 to €100; at the top end the slider means "any price"
const PRICE_MIN = 5;
const PRICE_MAX = 100; // slider at max = no price filter

// Paginated product list (server-side filters, PAGE_SIZE per page).
// page, sort and price live in the URL (?page=2&sort=price-asc&maxPrice=50), so the
// Back button and bookmarks return to the same page.
// category: category slug ('all' = everything) · search: text · discounted: only offers
// offer: '1plus1' = only the products in the 1+1 offer (isBogo)
// onFirstLoad: called once when the first page has loaded (or failed)
// The cards show the photo and the price (the name is their link's accessible name).
export default function ProductGrid({
  id = 'discover-grid',
  category = 'all',
  search = '',
  discounted = false,
  offer = '',
  defaultSort = 'featured',
  onFirstLoad,
  embedded = false, // inside a page layout with a sidebar: no outer padding, fewer columns
  eyebrow = '',
  title = '', // optional section heading
  controls = true, // the toolbar: sort tabs, plus the filters below
  filters = true, // the price slider and the Sort menu (the shop and offers pages have none)
}) {
  const [params, setParams] = useSearchParams();
  const { t } = useLanguage();
  const { settings } = useSiteSettings();
  const PAGE_SIZE = settings.product.perPage || 20;

  const page = Math.max(1, parseInt(params.get('page'), 10) || 1);
  const sortParam = params.get('sort');
  const sort = SORT_OPTIONS.some((o) => o.value === sortParam) ? sortParam : defaultSort;
  const maxParam = Number(params.get('maxPrice'));
  // without the slider an old ?maxPrice= link must not hide products it can't show
  const maxPrice = filters && maxParam >= PRICE_MIN && maxParam < PRICE_MAX ? maxParam : PRICE_MAX;

  // Change URL params; null removes one. Filter changes replace history, page changes push.
  function updateParams(changes, options) {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(changes).forEach(([key, value]) => {
        if (value === null || value === undefined) next.delete(key);
        else next.set(key, String(value));
      });
      return next;
    }, options);
  }

  // The slider moves freely; the request waits until it stops for 300ms
  const [priceDraft, setPriceDraft] = useState(maxPrice);
  useEffect(() => { setPriceDraft(maxPrice); }, [maxPrice]); // Back/Forward
  useEffect(() => {
    if (priceDraft === maxPrice) return undefined;
    const timer = setTimeout(() => {
      updateParams({ maxPrice: priceDraft < PRICE_MAX ? priceDraft : null, page: null }, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }); // runs after every render; only acts while the slider differs from the URL

  const setSort = (value) => updateParams({ sort: value === defaultSort ? null : value, page: null }, { replace: true });

  const goToPage = (n) => {
    updateParams({ page: n > 1 ? n : null });
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // One request per page: GET /api/products?page=&limit=&category=...
  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (category && category !== 'all') query.set('category', category);
  if (search) query.set('search', search);
  if (discounted) query.set('discounted', 'true');
  if (offer) query.set('offer', offer);
  if (sort !== 'featured') query.set('sort', sort);
  if (maxPrice < PRICE_MAX) query.set('maxPrice', String(maxPrice));

  // live: a product hidden or changed in the dashboard leaves the open page too
  const { data, total, loading, error, retry } = useApi(`/api/products?${query}`, { live: true });
  const items = !loading && Array.isArray(data) ? data : [];
  const totalPages = total ? Math.ceil(total / PAGE_SIZE) : 1;
  const first = (page - 1) * PAGE_SIZE + 1;

  // Tell the page (once) that the first products are in
  const reported = useRef(false);
  useEffect(() => {
    if (!loading && !reported.current) {
      reported.current = true;
      onFirstLoad?.();
    }
  }, [loading, onFirstLoad]);

  const priceFiltered = maxPrice < PRICE_MAX;
  const gridClass = resolveGridClass(settings.product.gridColumns, settings.product.gridColumnsPhone, embedded);
  const columns = String(settings.product.gridColumns || 'auto');
  const cardSizes = ['3', '4', '5', '6'].includes(columns) ? undefined : twoPerRowSizes(settings.product.gridColumnsPhone);

  return (
    <section id={id} className={`${embedded ? '' : 'container-page render-later '}py-5 scroll-mt-24 min-w-0`}>
      {title && <SectionHeader eyebrow={eyebrow} title={title} id={`${id}-title`} />}

      {/* Control Toolbar */}
      {controls && (
      <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-[0_1px_3px_rgb(22_17_36/0.03)] sm:p-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {TABS.map((tab) => (
            <button
              key={tab.sort}
              type="button"
              onClick={() => setSort(tab.sort)}
              aria-pressed={sort === tab.sort}
              className={`tab ${sort === tab.sort ? 'tab-active' : 'tab-idle'}`}
            >
              {t(tab.label)}
            </button>
          ))}
        </div>

        {filters && (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <span className="whitespace-nowrap">
              {priceDraft < PRICE_MAX
                ? t('grid.upTo', { price: formatPrice(priceDraft, { whole: true }), defaultValue: `Up to ${formatPrice(priceDraft, { whole: true })}` })
                : `${t('grid.maxPrice', { defaultValue: 'Max price' })}:`}
            </span>
            <input
              type="range"
              min={PRICE_MIN}
              max={PRICE_MAX}
              step={5}
              value={priceDraft}
              onChange={(e) => setPriceDraft(Number(e.target.value))}
              aria-label={t('grid.maxPrice', { defaultValue: 'Maximum price' })}
              className="h-1.5 w-24 cursor-pointer accent-primary-600 sm:w-28"
            />
            {priceDraft >= PRICE_MAX && (
              <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                {t('grid.tabs.all', { defaultValue: 'All' })}
              </span>
            )}
          </label>

          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <span className="sr-only">{t('grid.sortBy', { defaultValue: 'Sort by' })}</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              aria-label={t('grid.sortBy', { defaultValue: 'Sort by' })}
              className="rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-bold text-slate-800 outline-none transition-colors hover:border-primary-300 focus:border-primary-500 focus:bg-white"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {t(opt.label)}
                </option>
              ))}
            </select>
          </label>
        </div>
        )}
      </div>
      )}

      {/* Results Count */}
      <div className="flex items-center justify-between mb-4 text-muted" aria-live="polite">
        <span>
          {loading ? t('grid.loading') : items.length > 0 ? (
            total !== null
              ? t('grid.showingOf', { from: first, to: first + items.length - 1, total })
              : t('grid.showing', { from: first, to: first + items.length - 1 })
          ) : null}
        </span>
        {!loading && totalPages > 1 && page <= totalPages && <span>{t('grid.pageOf', { page, total: totalPages })}</span>}
      </div>

      {loading ? (
        /* Skeletons: same size as the cards, so nothing jumps */
        <div className={gridClass} aria-busy="true">
          {Array.from({ length: PAGE_SIZE }, (_, i) => <ProductCardSkeleton key={i} minimal />)}
        </div>
      ) : error ? (
        <div className="card p-8 text-center" role="alert">
          <p className="font-bold text-slate-900">{t('grid.loadError')}</p>
          <p className="text-muted mt-1">{error}</p>
          <button type="button" onClick={retry} className="btn-primary btn-sm mt-4">
            <RotateCw className="w-3.5 h-3.5" /> {t('common.retry')}
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="card p-8 text-center">
          <PackageSearch className="w-10 h-10 mx-auto text-slate-300" aria-hidden="true" />
          {total > 0 ? (
            <>
              <p className="mt-3 font-bold text-slate-900">{t('grid.noPage', { page })}</p>
              <button type="button" onClick={() => goToPage(1)} className="btn-outline btn-sm mt-4">
                {t('grid.firstPage')}
              </button>
            </>
          ) : (
            <>
              <p className="mt-3 font-bold text-slate-900">{t('grid.empty')}</p>
              <p className="text-muted mt-1">
                {priceFiltered ? t('grid.emptyPrice', { price: formatPrice(maxPrice, { whole: true }) }) : t('grid.emptyHint')}
              </p>
              {priceFiltered && (
                <button type="button" onClick={() => setPriceDraft(PRICE_MAX)} className="btn-outline btn-sm mt-4">
                  {t('grid.clearPrice')}
                </button>
              )}
              {/* Admin > Appearance > Products: "Offer a Google search when nothing is found" */}
              {search && !priceFiltered && settings.product.searchGoogleLink && (
                <a
                  href={`https://www.google.com/search?q=${encodeURIComponent(search)}`}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="btn-outline btn-sm mt-4"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" /> {t('grid.searchGoogle', { q: search })}
                </a>
              )}
            </>
          )}
        </div>
      ) : (
        <div className={gridClass}>
          {items.map((product, index) => (
            // the first row's photos are the page's largest picture: load them at once
            <ProductCard key={product.id ?? product._id} product={product} minimal imageSizes={cardSizes} priority={index < 2} />
          ))}
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <Pagination page={page} totalPages={totalPages} onChange={goToPage} />
      )}
    </section>
  );
}

// 1 … 4 5 6 … 18  (first, last, and the current page ± 1)
export function pageList(current, total) {
  const pages = [];
  for (let p = 1; p <= total; p++) {
    if (p === 1 || p === total || Math.abs(p - current) <= 1) pages.push(p);
    else if (pages[pages.length - 1] !== '…') pages.push('…');
  }
  return pages;
}

// Also used by the admin tables
export function Pagination({ page, totalPages, onChange }) {
  const { t } = useLanguage();
  if (totalPages <= 1) return null;

  const arrow = 'inline-flex h-10 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-bold text-secondary transition-colors hover:border-primary-300 hover:text-primary-600 disabled:pointer-events-none disabled:opacity-40';

  return (
    <nav className="mt-8 flex flex-wrap items-center justify-center gap-2" aria-label={t('grid.pages')}>
      <button type="button" className={arrow} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft className="w-4 h-4" aria-hidden="true" /> {t('grid.prev')}
      </button>

      {pageList(page, totalPages).map((p, i) =>
        p === '…' ? (
          <span key={`gap-${i}`} className="px-1 text-slate-500" aria-hidden="true">…</span>
        ) : (
          <button
            key={p}
            type="button"
            onClick={() => onChange(p)}
            aria-label={t('grid.page', { page: p })}
            aria-current={p === page ? 'page' : undefined}
            className={`h-10 min-w-10 rounded-xl px-3 text-sm font-bold transition-colors ${
              p === page
                ? 'bg-primary-500 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:border-primary-300 hover:text-primary-600'
            }`}
          >
            {p}
          </button>
        )
      )}

      <button type="button" className={arrow} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        {t('grid.next')} <ChevronRight className="w-4 h-4" aria-hidden="true" />
      </button>
    </nav>
  );
}
