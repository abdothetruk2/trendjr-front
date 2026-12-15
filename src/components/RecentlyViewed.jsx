import React, { useMemo } from 'react';
import { Clock } from 'lucide-react';
import ProductCard from './ProductCard';
import { getRecentlyViewed } from '../utils/recentlyViewed';
import useLanguage from '../i18n/useLanguage';

export default function RecentlyViewed({ excludeId = null }) {
  const { t } = useLanguage();
  const items = useMemo(() => getRecentlyViewed(excludeId).slice(0, 6), [excludeId]);
  if (!items.length) return null;

  return (
    <section className="mt-10 border-t border-slate-200/80 pt-8" aria-labelledby="recently-viewed-heading">
      <div className="mb-4 flex items-center gap-2">
        <Clock className="h-4.5 w-4.5 text-primary-600" aria-hidden="true" />
        <h2 id="recently-viewed-heading" className="text-lg font-extrabold tracking-tight text-secondary">
          {t('product.recentlyViewed', { defaultValue: 'Recently Viewed' })}
        </h2>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {items.map((product) => (
          <ProductCard key={product.id ?? product._id} product={product} />
        ))}
      </div>
    </section>
  );
}
