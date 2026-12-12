import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RotateCw } from 'lucide-react';
import ProductCard, { ProductCardSkeleton } from '../ProductCard';
import SectionHeader from '../SectionHeader';
import useApi from '../../hooks/useApi';
import useLanguage from '../../i18n/useLanguage';

// A homepage section: its title, then one row of product cards. Two cards fill the row's
// width at every screen size (the photo fills each card); more scroll sideways, so no row
// ends with an empty column. The section stays hidden with fewer than `minItems` products.
// path: the API list (GET /api/products?...). keep: optional test on each product (a list
// the server can't filter yet stays empty instead of showing every product).
export default function ProductRow({ id, title, text = '', path, keep, viewAllHref = '', minItems = 2 }) {
  const { t } = useLanguage();
  const { data, loading, error, retry } = useApi(path, { live: true });
  const items = (Array.isArray(data) ? data : []).filter((p) => !keep || keep(p));

  if (!loading && !error && items.length < minItems) return null;

  return (
    <section id={id} className="container-page render-later scroll-mt-24 py-5" aria-labelledby={`${id}-title`}>
      <SectionHeader
        title={title}
        id={`${id}-title`}
        action={viewAllHref && items.length > 0 ? (
          <Link to={viewAllHref} className="link-primary py-1 text-xs sm:text-sm">
            {t('home.viewAll')} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
          </Link>
        ) : null}
      />
      {text && <p className="-mt-2 mb-4 text-sm text-slate-500">{text}</p>}

      {loading && !data ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-4" aria-busy="true">
          <ProductCardSkeleton />
          <ProductCardSkeleton />
        </div>
      ) : error && !data ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
          <span>{t('grid.loadError')}</span>
          <button type="button" onClick={retry} className="btn-outline btn-sm">
            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> {t('common.retry')}
          </button>
        </div>
      ) : (
        <CardRow items={items} />
      )}
    </section>
  );
}

// The cards themselves: two fill the width, more scroll sideways (arrows from tablet up)
export function CardRow({ items }) {
  const { t } = useLanguage();
  const scroller = useRef(null);

  // One screen of cards per click; in Arabic the row runs right to left
  const scroll = (step) => {
    const el = scroller.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === 'rtl';
    el.scrollBy({ left: step * (rtl ? -1 : 1) * el.clientWidth, behavior: 'smooth' });
  };
  const arrow = 'absolute top-[38%] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-slate-200 bg-white/95 text-secondary shadow-md transition hover:border-primary-300 hover:text-primary-600 sm:grid';

  return (
    <div className="relative">
      <ul ref={scroller} className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-1 pb-3 pt-1 sm:gap-4">
        {items.map((product) => (
          <li key={product.id ?? product._id} className="flex w-[calc(50%-6px)] shrink-0 snap-start sm:w-[calc(50%-8px)] [&>*]:w-full">
            <ProductCard product={product} />
          </li>
        ))}
      </ul>
      {items.length > 2 && (
        <>
          <button type="button" onClick={() => scroll(-1)} className={`${arrow} -start-3`} aria-label={t('home.previous')}>
            <ChevronLeft className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
          </button>
          <button type="button" onClick={() => scroll(1)} className={`${arrow} -end-3`} aria-label={t('home.next')}>
            <ChevronRight className="h-5 w-5 rtl:rotate-180" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}
