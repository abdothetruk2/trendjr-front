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
  const button = 'btn shrink-0 rounded-2xl bg-secondary px-5 py-3 font-extrabold text-white shadow-lg shadow-secondary/20 hover:bg-secondary-800';
  const cta = <>{t('bogo.cta')} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></>;

  return (
    <section id="buy-one-get-one" className="container-page render-later scroll-mt-24 py-5" aria-labelledby="bogo-title">
      <div className="relative overflow-hidden rounded-3xl bg-white bg-gradient-to-br from-accent via-accent/80 to-accent/45 px-6 py-7 text-secondary ring-1 ring-black/5 sm:px-10 sm:py-9">
        {/* a big faded "1+1" behind the words */}
        <span className="pointer-events-none absolute -bottom-10 end-2 select-none text-[9rem] font-black leading-none text-white/35 sm:-bottom-14 sm:text-[13rem]" dir="ltr" aria-hidden="true">1+1</span>
        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-8">
          <span className="grid h-24 w-24 shrink-0 -rotate-6 place-content-center rounded-full bg-primary-500 text-center text-white shadow-xl shadow-primary-900/30 ring-4 ring-white/70 sm:h-28 sm:w-28" aria-hidden="true">
            <span className="text-3xl font-black leading-none sm:text-4xl" dir="ltr">1+1</span>
            <span className="mt-1 text-xs font-extrabold uppercase tracking-wider text-accent">{t('bogo.free')}</span>
          </span>
          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-1.5 rounded-full bg-white/75 px-3 py-1 text-xs font-extrabold text-primary-700">
              <Gift className="h-3.5 w-3.5" aria-hidden="true" /> {t('bogo.eyebrow')}
            </p>
            <h2 id="bogo-title" className="mt-2 text-2xl font-black leading-tight sm:text-3xl">{t('bogo.title')}</h2>
            <p className="mt-1.5 max-w-xl text-sm font-semibold leading-6 text-secondary/85 sm:text-base">{t('bogo.text')}</p>
            <p className="mt-1 text-xs font-medium text-secondary/70">{t('bogo.note')}</p>
          </div>
          {hasProducts ? (
            <button type="button" onClick={showProducts} className={button}>{cta}</button>
          ) : (
            <Link to="/shop" className={button}>{cta}</Link>
          )}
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
