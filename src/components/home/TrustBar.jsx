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
    <section className="container-page render-later py-5" aria-labelledby="trust-title">
      <SectionHeader title={t('trust.title')} id="trust-title" />
      <ul className="grid grid-cols-4 divide-x divide-slate-100 rounded-2xl border border-slate-200/80 bg-white py-2 rtl:divide-x-reverse sm:py-3">
        {ITEMS.map(({ key, Icon }) => (
          <li key={key} className="flex min-w-0 flex-col items-center gap-0.5 px-1 text-center sm:flex-row sm:justify-center sm:gap-2.5 sm:px-3">
            <Icon className="h-4 w-4 shrink-0 text-primary-600 sm:h-5 sm:w-5" aria-hidden="true" />
            <span className="text-[10px] font-bold leading-tight text-secondary sm:text-sm">{t(`trust.${key}`, { amount })}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
