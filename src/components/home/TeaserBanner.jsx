import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, ChevronRight } from 'lucide-react';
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

  const button = 'btn shrink-0 rounded-2xl bg-accent px-5 py-3 font-extrabold text-secondary hover:brightness-95';
  return (
    <section className="container-page render-later py-5" aria-labelledby="teaser-title">
      <div className="relative overflow-hidden rounded-3xl bg-secondary px-6 py-8 text-white sm:px-10 sm:py-10">
        <div className="pointer-events-none absolute -end-16 -top-16 h-56 w-56 rounded-full bg-primary-500/30 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <h2 id="teaser-title" className="flex items-start gap-2 text-2xl font-black leading-tight sm:text-3xl">
              <Sparkles className="mt-1 h-6 w-6 shrink-0 text-accent" aria-hidden="true" /> <span>{t('teaser.title')}</span>
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">{t('teaser.text')}</p>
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
