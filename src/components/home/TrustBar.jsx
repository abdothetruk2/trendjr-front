import React from 'react';
import { Truck, RotateCcw, ShieldCheck, Headphones } from 'lucide-react';
import SectionHeader from '../SectionHeader';
import useLanguage from '../../i18n/useLanguage';
import { formatPrice } from '../../utils/product';
import { OFFERS } from '../../config/offers';

const ITEMS = [
  { key: 'shipping', Icon: Truck },
  { key: 'returns', Icon: RotateCcw },
  { key: 'payment', Icon: ShieldCheck },
  { key: 'support', Icon: Headphones },
];

// The homepage's four promises as one thin row under the heading "Why choose trend-gr?"
export default function TrustBar() {
  const { t } = useLanguage();
  const amount = formatPrice(OFFERS.freeShippingFrom, { whole: true });
  return (
    <section className="container-page render-later py-5 sm:py-6" aria-labelledby="trust-title">
      <SectionHeader title={t('trust.title')} id="trust-title" />
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-200/70 shadow-card sm:grid-cols-4">
        {ITEMS.map(({ key, Icon }) => (
          <li key={key} className="flex min-w-0 items-center gap-2.5 bg-white px-3.5 py-3.5 sm:justify-center sm:gap-3 sm:px-4 sm:py-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-primary-100/80" aria-hidden="true">
              <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            </span>
            <span className="text-xs font-bold leading-snug text-secondary sm:text-[13px]">{t(`trust.${key}`, { amount })}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
