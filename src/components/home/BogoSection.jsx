import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Gift } from 'lucide-react';
import useApi from '../../hooks/useApi';
import useLanguage from '../../i18n/useLanguage';
import { CardRow } from './ProductRow';

// "1+1 free": a bright offer banner, then the products marked for the offer (Admin > Products,
// "1+1"). The banner shows even before any product is marked; its button then leads to the
// shop instead of to the offer's products.
export default function BogoSection() {
  const { t } = useLanguage();
  const { data } = useApi('/api/products?bogo=true&page=1&limit=12', { live: true });
  // a server that doesn't know the mark yet answers with every product: keep only marked ones
  const items = (Array.isArray(data) ? data : []).filter((p) => p.bogo === true);
  const hasProducts = items.length > 0;

  const showProducts = () => document.getElementById('bogo-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const button = 'btn w-full justify-center rounded-xl bg-secondary px-3 py-1.5 text-sm font-extrabold text-white shadow-lg shadow-secondary/20 hover:bg-secondary-800 sm:w-auto sm:shrink-0 sm:rounded-2xl sm:px-4 sm:py-2 sm:text-base';
  const cta = <>{t('bogo.cta')} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></>;

  return (
    <section id="buy-one-get-one" className="container-page render-later scroll-mt-24 py-2 sm:py-3" aria-labelledby="bogo-title">
      <div className="relative overflow-hidden rounded-2xl bg-white bg-gradient-to-br from-accent via-accent/80 to-accent/45 px-4 py-3 text-secondary ring-1 ring-black/5 sm:rounded-3xl sm:px-8 sm:py-5">
        {/* a big faded "1+1" behind the words */}
        <span className="pointer-events-none absolute -bottom-4 end-2 select-none text-[4rem] font-black leading-none text-white/35 sm:-bottom-8 sm:text-[8rem]" dir="ltr" aria-hidden="true">1+1</span>
        <div className="relative flex flex-row flex-wrap items-center gap-3 sm:flex-nowrap sm:gap-5">
          <span className="grid h-12 w-12 shrink-0 -rotate-6 place-content-center rounded-full bg-primary-500 text-center text-white shadow-xl shadow-primary-900/30 ring-2 ring-white/70 sm:h-20 sm:w-20 sm:ring-4" aria-hidden="true">
            <span className="text-lg font-black leading-none sm:text-3xl" dir="ltr">1+1</span>
            <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-wider text-accent sm:text-[10px]">{t('bogo.free')}</span>
          </span>
          <div className="min-w-0 flex-1 basis-0">
            <p className="inline-flex items-center gap-1 rounded-full bg-white/75 px-2.5 py-0.5 text-[11px] font-extrabold text-primary-700 sm:gap-1.5 sm:px-3 sm:text-xs">
              <Gift className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden="true" /> {t('bogo.eyebrow')}
            </p>
            <h2 id="bogo-title" className="mt-1 text-base font-black leading-tight sm:mt-1.5 sm:text-2xl">{t('bogo.title')}</h2>
            <p className="mt-0.5 line-clamp-2 max-w-xl text-xs font-semibold leading-4 text-secondary/85 sm:mt-1 sm:text-sm sm:leading-5 sm:line-clamp-none">{t('bogo.text')}</p>
            <p className="mt-0.5 hidden text-xs font-medium text-secondary/70 sm:block">{t('bogo.note')}</p>
          </div>
          <div className="mt-1 w-full sm:mt-0 sm:w-auto">
            {hasProducts ? (
              <button type="button" onClick={showProducts} className={button}>{cta}</button>
            ) : (
              <Link to="/shop" className={button}>{cta}</Link>
            )}
          </div>
        </div>
      </div>
      {hasProducts && (
        <div id="bogo-products" className="mt-4 scroll-mt-24">
          <CardRow items={items} />
        </div>
      )}
    </section>
  );
}
