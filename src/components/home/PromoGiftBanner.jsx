import React from 'react';
import { Link } from 'react-router-dom';
import { Gift, ChevronRight } from 'lucide-react';
import useLanguage from '../../i18n/useLanguage';
import { formatPrice } from '../../utils/product';
import { OFFERS } from '../../config/offers';

// "Spend 19.99 € and get a gift". The gift is never a cart line: once the order is placed,
// the server marks it (freeGift) and the packing team adds the gift to the parcel.
export default function PromoGiftBanner() {
  const { t } = useLanguage();
  const amount = formatPrice(OFFERS.giftFrom);
  return (
    <section className="container-page render-later py-5" aria-labelledby="promo-gift-title">
      <div className="relative flex flex-col items-start gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-primary-600 to-primary-800 px-6 py-7 text-white sm:flex-row sm:items-center sm:gap-6 sm:px-10">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-accent ring-1 ring-white/20" aria-hidden="true">
          <Gift className="h-7 w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="promo-gift-title" className="text-xl font-black leading-snug sm:text-2xl">{t('promoGift.title', { amount })}</h2>
          <p className="mt-1.5 max-w-xl text-sm leading-6 text-primary-100">{t('promoGift.text')}</p>
        </div>
        <Link to="/shop" className="btn shrink-0 rounded-2xl bg-white px-5 py-3 font-extrabold text-primary-700 hover:bg-primary-50">
          {t('hero.shopNow')} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
