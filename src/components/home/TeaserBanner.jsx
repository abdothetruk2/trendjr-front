import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import useLanguage from '../../i18n/useLanguage';
import { useSiteSettings } from '../../settings/SiteSettingsContext';
import SectionIcon from '../SectionIcon';
import { getSectionStyle, getSectionWrapperStyle, resolveSectionText } from '../../utils/sectionStyles';

// "Coming soon: the new trend-gr" - one headline, one short line, one button.
export default function TeaserBanner() {
  const { t, lang } = useLanguage();
  const { settings } = useSiteSettings();
  const sec = getSectionStyle(settings, 'teaser');
  if (sec.hidden) return null;
  const newsletter = settings.footer?.showNewsletter !== false;
  const wrapperStyle = getSectionWrapperStyle(sec, lang);
  const titleText = resolveSectionText(sec, 'title', lang, t('teaser.title'));
  const subtitleText = resolveSectionText(sec, 'subtitle', lang, t('teaser.text'));
  const iconName = sec.icon && sec.icon !== 'none' ? sec.icon : '';

  function notifyMe() {
    const field = document.getElementById('newsletter-email');
    if (!field) return;
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    field.focus({ preventScroll: true });
  }

  const button = 'btn shrink-0 rounded-full bg-[#e5b882] px-4 py-2 text-xs font-extrabold text-secondary shadow-sm transition-colors hover:bg-[#ecc798] sm:rounded-xl sm:px-5 sm:py-2.5 sm:text-sm';
  return (
    <section style={wrapperStyle} className="container-page render-later py-4 sm:py-6" aria-labelledby="teaser-title">
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-secondary via-[#211636] to-[#2c1545] px-4 py-5 text-white shadow-[0_18px_38px_-16px_rgba(17,26,46,0.34)] sm:rounded-3xl sm:px-9 sm:py-8">
        <div className="relative flex flex-col items-start gap-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              {iconName && (
                <SectionIcon name={iconName} size={Number(sec.iconSize) || 22} color={sec.iconColor || '#e5b882'} />
              )}
              <h2 id="teaser-title" style={sec.titleColor ? { color: sec.titleColor } : undefined} className="text-[17px] font-extrabold leading-tight tracking-tight sm:text-2xl">
                {titleText}
              </h2>
            </div>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-300 sm:mt-1.5 sm:text-sm">{subtitleText}</p>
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
