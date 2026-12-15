import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import useLanguage from '../../i18n/useLanguage';
import { useSiteSettings } from '../../settings/SiteSettingsContext';

// "Coming soon: the new trend-gr" - one headline, one short line, one button. The button
// leads to the footer's newsletter sign-up (or to the shop when the footer has none).
export default function TeaserBanner() {
  const { t } = useLanguage();
  const { settings } = useSiteSettings();
  const newsletter = settings.footer?.showNewsletter !== false;

  function notifyMe() {
    const field = document.getElementById('newsletter-email');
    if (!field) return;
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field.focus({ preventScroll: true });
  }

  const button = 'btn shrink-0 rounded-xl bg-[#e5b882] px-5 py-2.5 text-sm font-bold text-secondary shadow-sm hover:bg-[#ecc798]';
  return (
    <section className="container-page render-later py-5 sm:py-6" aria-labelledby="teaser-title">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-secondary via-[#211636] to-[#2c1545] px-5 py-7 text-white shadow-lg shadow-secondary/15 sm:rounded-3xl sm:px-9 sm:py-8">
        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 id="teaser-title" className="text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">
              {t('teaser.title')}
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-300">{t('teaser.text')}</p>
          </div>
          {newsletter ? (
            <button type="button" onClick={notifyMe} className={button}>{t('teaser.cta')}</button>
          ) : (
            <Link to="/shop" className={button}>{t('hero.shopNow')} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></Link>
          )}
        </div>
      </div>
    </section>
  );
}
