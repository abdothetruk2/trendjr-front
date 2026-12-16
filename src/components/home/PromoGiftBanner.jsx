import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import useLanguage from '../../i18n/useLanguage';
import { formatPrice } from '../../utils/product';
import { useSiteSettings } from '../../settings/SiteSettingsContext';
import { giftFrom } from '../../config/offers';
import SectionIcon from '../SectionIcon';
import { getSectionStyle, getSectionWrapperStyle, resolveSectionText } from '../../utils/sectionStyles';

// "Spend 19.99 € and get a gift": the lowest amount of Admin > Free gifts.
export default function PromoGiftBanner() {
  const { t, lang } = useLanguage();
  const { settings } = useSiteSettings();
  const sec = getSectionStyle(settings, 'promoGift');
  if (sec.hidden) return null;
  const from = giftFrom(settings);
  if (from === null) return null; // gifts switched off
  const amount = formatPrice(from);
  const wrapperStyle = getSectionWrapperStyle(sec, lang);
  const titleText = resolveSectionText(sec, 'title', lang, t('promoGift.title', { amount }));
  const subtitleText = resolveSectionText(sec, 'subtitle', lang, t('promoGift.text'));
  const iconName = sec.icon || 'gift';
  const iconColor = sec.iconColor || '#f3c892';

  return (
    <section style={wrapperStyle} className="container-page render-later py-4 sm:py-6" aria-labelledby="promo-gift-title">
      <div className="relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5 gap-y-3 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#380954] via-[#4e0d6c] to-[#28063c] px-4 py-4.5 text-white shadow-[0_18px_38px_-16px_rgba(78,13,108,0.42),0_4px_12px_-4px_rgba(17,26,46,0.16)] sm:flex sm:flex-row sm:items-center sm:gap-6 sm:rounded-3xl sm:px-9 sm:py-7">
        {iconName !== 'none' && (
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/12 ring-1 ring-[#f3c892]/30 sm:h-14 sm:w-14" aria-hidden="true">
            <SectionIcon name={iconName} size={Number(sec.iconSize) || 24} color={iconColor} />
          </span>
        )}
        <div className="min-w-0 sm:flex-1">
          <h2 id="promo-gift-title" style={sec.titleColor ? { color: sec.titleColor } : undefined} className="text-[16px] font-extrabold leading-snug tracking-tight sm:text-2xl">{titleText}</h2>
          <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-purple-100/90 sm:mt-1 sm:text-sm">{subtitleText}</p>
        </div>
        <Link to="/shop" className="btn col-span-2 w-fit shrink-0 rounded-full bg-white px-4 py-2 text-xs font-extrabold text-primary-700 shadow-sm transition-colors hover:bg-[#faf5fc] sm:w-auto sm:rounded-xl sm:px-5 sm:py-2.5 sm:text-sm">
          {t('hero.shopNow')} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
