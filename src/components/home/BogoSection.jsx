import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Gift } from 'lucide-react';
import useApi from '../../hooks/useApi';
import useLanguage from '../../i18n/useLanguage';
import { CardRow } from './ProductRow';

const BOGO_BG = '/assets/aistudio/gift_af49a764.jpeg';

// "1+1 free": luxury gift-box banner backed by gift_af49a764.jpeg, then the products marked
// for the offer (Admin > Products, "1+1"). Products slider follows admin auto-slide settings.
export default function BogoSection({ autoSlide = false, intervalMs = 4000 }) {
  const { t } = useLanguage();
  const { data } = useApi('/api/products?bogo=true&page=1&limit=12', { live: true });
  // a server that doesn't know the mark yet answers with every product: keep only marked ones
  const items = (Array.isArray(data) ? data : []).filter((p) => p.bogo === true);
  const hasProducts = items.length > 0;

  const showProducts = () => document.getElementById('bogo-products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const button = 'btn shrink-0 rounded-xl bg-secondary px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-secondary/20 hover:bg-secondary-800 sm:px-5 sm:py-3 sm:text-sm';
  const cta = <>{t('bogo.cta')} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></>;

  return (
    <section id="buy-one-get-one" className="container-page render-later scroll-mt-24 py-5 sm:py-6" aria-labelledby="bogo-title">
      <div className="relative overflow-hidden rounded-2xl border border-primary-200/70 bg-[#f2e2fa] text-secondary shadow-card sm:rounded-3xl">
        {/* Background gift image: velvet purple & gold-ribbon gift boxes framed cleanly on the right */}
        <img
          src={BOGO_BG}
          width={1600}
          height={533}
          alt=""
          loading="lazy"
          decoding="async"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[76%_center] sm:object-[72%_center] lg:object-right"
        />
        {/* Soft left scrim ensures crisp contrast for the offer text while keeping the gift boxes bright */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#f5e7fc]/96 via-[#f5e7fc]/85 via-58% to-transparent sm:from-[#f5e7fc]/92 sm:via-[#f5e7fc]/72 sm:via-48% sm:to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 flex min-h-[200px] flex-col justify-center px-5 py-6 sm:min-h-[230px] sm:px-9 sm:py-8 lg:min-h-[250px] lg:px-11">
          <div className="flex max-w-[68%] flex-col items-start gap-3.5 sm:max-w-[58%] sm:flex-row sm:items-center sm:gap-6 lg:max-w-[54%]">
            <span className="grid h-16 w-16 shrink-0 place-content-center rounded-2xl bg-gradient-to-br from-primary-600 to-primary-800 text-center text-white shadow-lg shadow-primary-900/25 ring-1 ring-[#e5b882]/50 sm:h-22 sm:w-22" aria-hidden="true">
              <span className="text-xl font-black leading-none tracking-tight sm:text-3xl" dir="ltr">1+1</span>
              <span className="mt-0.5 text-[9px] font-extrabold uppercase tracking-[0.14em] text-[#f3c892] sm:mt-1 sm:text-[10px]">{t('bogo.free')}</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-primary-700 sm:text-[11px]">
                <Gift className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" /> {t('bogo.eyebrow')}
              </p>
              <h2 id="bogo-title" className="mt-1 text-lg font-extrabold leading-tight tracking-tight text-secondary sm:text-2xl lg:text-[1.75rem]">{t('bogo.title')}</h2>
              <p className="mt-1 text-xs font-medium leading-relaxed text-secondary/85 sm:text-sm">{t('bogo.text')}</p>
              <p className="mt-0.5 text-[11px] font-medium text-secondary/70 sm:text-xs">{t('bogo.note')}</p>
              <div className="mt-3.5 sm:mt-4">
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
}
