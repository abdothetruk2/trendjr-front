import React from 'react';
import { Link } from 'react-router-dom';
import { Gift, ChevronRight } from 'lucide-react';
import useLanguage from '../../i18n/useLanguage';
import { formatPrice } from '../../utils/product';
import { useSiteSettings } from '../../settings/SiteSettingsContext';
import { giftFrom } from '../../config/offers';

// "Spend 19.99 € and get a gift": the lowest amount of Admin > Free gifts. The gift is never a
// cart line: the customer picks it at checkout (or the packing team does) and it is packed free.
export default function PromoGiftBanner() {
  const { t } = useLanguage();
  const { settings } = useSiteSettings();
  const from = giftFrom(settings);
  if (from === null) return null; // gifts switched off
  const amount = formatPrice(from);
  return (
    <section className="container-page render-later py-5 sm:py-6" aria-labelledby="promo-gift-title">
      <div className="relative flex flex-col items-start gap-4 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#380954] via-[#4e0d6c] to-[#28063c] px-5 py-6 text-white shadow-lg shadow-primary-900/15 sm:flex-row sm:items-center sm:gap-6 sm:rounded-3xl sm:px-9 sm:py-7">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/10 text-[#f3c892] ring-1 ring-[#f3c892]/30 sm:h-14 sm:w-14" aria-hidden="true">
          <Gift className="h-6 w-6 sm:h-7 sm:w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="promo-gift-title" className="text-lg font-extrabold leading-snug tracking-tight sm:text-2xl">{t('promoGift.title', { amount })}</h2>
          <p className="mt-1 max-w-xl text-sm leading-relaxed text-purple-100/90">{t('promoGift.text')}</p>
        </div>
        <Link to="/shop" className="btn shrink-0 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-primary-700 shadow-sm hover:bg-[#faf5fc]">
          {t('hero.shopNow')} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
