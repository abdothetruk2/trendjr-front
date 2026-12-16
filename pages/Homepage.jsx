import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { X } from 'lucide-react';

import TopPromoBar from '../src/components/TopPromoBar';
import CategoryStrip from '../src/components/CategoryStrip';
import HeroBanner from '../src/components/HeroBanner';
import FlashDeals from '../src/components/FlashDeals';
import TrustBar from '../src/components/home/TrustBar';
import ProductRow from '../src/components/home/ProductRow';
import PromoGiftBanner from '../src/components/home/PromoGiftBanner';
import BogoSection from '../src/components/home/BogoSection';
import TeaserBanner from '../src/components/home/TeaserBanner';
import { PluginSlot, PluginSection, withPluginSections } from '../src/plugins';
import { useSiteSettings } from '../src/settings/SiteSettingsContext';
import useApi from '../src/hooks/useApi';
import useCategories from '../src/hooks/useCategories';
import useCategoryParam from '../src/hooks/useCategoryParam';
import useLanguage from '../src/i18n/useLanguage';
import { usePageMeta } from '../src/i18n/seo';
import { SITE } from '../src/config/site';
import { buildHomeSchema } from '../src/utils/structuredData';
import { getSliderIntervalMs, isSectionAutoSlide } from '../src/utils/sliderConfig';
import { getCategoryLabel } from '../src/utils/product';
import { getCategoryDisplayMode, orderHomepageSections } from '../src/utils/categoryPhotos';

export default function Homepage() {

    const navigate = useNavigate();
    const { t, text, lang } = useLanguage();
    const { settings } = useSiteSettings();
    const homeJsonLd = useMemo(
        () => buildHomeSchema({
            base: SITE.url || (typeof window !== 'undefined' ? window.location.origin : ''),
            siteName: settings.branding?.siteName || SITE.name,
            lang,
            settings,
        }),
        [lang, settings],
    );
    usePageMeta({ jsonLd: homeJsonLd });
    const { header, home } = settings;
    const categoryDisplayMode = getCategoryDisplayMode(home);
    // Built-in sections + those of plugins (in the order chosen in the dashboard)
    const sections = useMemo(
        () => orderHomepageSections(withPluginSections(home.sections, settings.plugins), categoryDisplayMode),
        [home.sections, settings.plugins, categoryDisplayMode],
    );
    // Categories and flash deals from the API (each requested once)
    const categories = useCategories();
    const flash = useApi('/api/products/flash', { live: true });

    // Selected category slug, kept in the URL (?category=...); 'all' = every product
    const [cat, setCat] = useCategoryParam();

    const activeCategory = useMemo(
        () => (cat && cat !== 'all' && Array.isArray(categories.data)
            ? categories.data.find((c) => c.slug === cat) || null
            : null),
        [cat, categories.data],
    );

    const scrollToProducts = () => {
        document.getElementById('best-sellers')?.scrollIntoView({ behavior: 'smooth' });
    };

    // Rows of product cards: Best sellers auto-slides by default; other sections follow Admin > Layout.
    const ROW = 10;
    const inCategory = cat && cat !== 'all' ? `&category=${encodeURIComponent(cat)}` : '';
    const sliderIntervalMs = getSliderIntervalMs(home);

    const renderFilteredRow = () => {
        if (!cat || cat === 'all') return null;
        const label = activeCategory ? getCategoryLabel(activeCategory) : cat;
        return (
            <div data-testid="homepage-filtered-category" className="pb-1">
                <div className="container-page flex flex-wrap items-center gap-2.5 pt-1">
                    <div className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 ring-1 ring-primary-200/70">
                        <span className="h-2 w-2 rounded-full bg-primary-600" aria-hidden="true" />
                        <span>{t('categories.categoryLabel')} {label}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setCat('all')}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-primary-300 hover:text-primary-700"
                    >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                        {t('categories.allProducts')}
                    </button>
                </div>
                <ProductRow
                    key={`filtered-${cat}`}
                    id="filtered-category-products"
                    title={label}
                    path={`/api/products?sort=newest&page=1&limit=${ROW}${inCategory}`}
                    viewAllHref={`/shop?category=${encodeURIComponent(cat)}`}
                    minItems={1}
                    autoSlide={false}
                    intervalMs={sliderIntervalMs}
                />
            </div>
        );
    };

    return (
        <div className="min-h-screen flex flex-col bg-surface">

            {header.showPromoBar && <TopPromoBar />}

            <main className="flex-1">
                {(() => {
                    const enabledSections = sections.filter((sec) => sec.enabled);
                    const hasExplicitTrust = enabledSections.some((s) => s.id === 'trust');
                    const trustHidden = settings.sectionStyles?.trust?.hidden === true;
                    return enabledSections.map((sec) => {
                        switch (sec.id) {
                            case 'categories':
                                return (
                                    <React.Fragment key="categories">
                                        <CategoryStrip
                                            categories={categories.data}
                                            loading={categories.loading}
                                            error={categories.error}
                                            onRetry={categories.retry}
                                            setCat={setCat}
                                            cat={cat}
                                            mode={categoryDisplayMode}
                                            showAllBubble={false}
                                        />
                                        {categoryDisplayMode !== 'photo_links' && renderFilteredRow()}
                                    </React.Fragment>
                                );
                            case 'banner':
                                return (
                                    <React.Fragment key="banner">
                                        <div className="container-page pt-3 sm:pt-5">
                                            <HeroBanner
                                                onShopNow={scrollToProducts}
                                                onBrowseOffers={() => navigate('/offers')}
                                            />
                                        </div>
                                        {!hasExplicitTrust && !trustHidden && <TrustBar />}
                                        <PluginSlot name="home.afterHero" />
                                    </React.Fragment>
                                );
                            case 'flashDeals':
                                return (
                                    <FlashDeals
                                        key="flash"
                                        products={flash.data}
                                        loading={flash.loading}
                                        error={flash.error}
                                        onRetry={flash.retry}
                                        autoSlide={isSectionAutoSlide(home, 'flashDeals')}
                                        intervalMs={sliderIntervalMs}
                                    />
                                );
                            case 'trust':
                                return trustHidden ? null : <TrustBar key="trust" />;
                            case 'bestSellers':
                                return (
                                    <ProductRow
                                        key="bestSellers"
                                        id="best-sellers"
                                        sectionId="bestSellers"
                                        title={t('home.bestSellers')}
                                        path="/api/products/best-sellers"
                                        viewAllHref="/shop"
                                        autoSlide={isSectionAutoSlide(home, 'bestSellers')}
                                        intervalMs={sliderIntervalMs}
                                    />
                                );
                            case 'newArrivals':
                                return (
                                    <ProductRow
                                        key="newArrivals"
                                        id="new-arrivals"
                                        sectionId="newArrivals"
                                        title={t('home.newArrivals')}
                                        path={`/api/products?sort=newest&page=1&limit=${ROW}${inCategory}`}
                                        viewAllHref="/shop"
                                        autoSlide={isSectionAutoSlide(home, 'newArrivals')}
                                        intervalMs={sliderIntervalMs}
                                    />
                                );
                            case 'products':
                                return (
                                    <ProductRow
                                        key="products"
                                        id="latest-products"
                                        sectionId="products"
                                        title={text(home.productsTitle) || t('home.latest')}
                                        path={`/api/products?sort=newest&page=2&limit=${ROW}${inCategory}`}
                                        viewAllHref="/shop"
                                        autoSlide={isSectionAutoSlide(home, 'products')}
                                        intervalMs={sliderIntervalMs}
                                    />
                                );
                            case 'promoGift':
                                return <PromoGiftBanner key="promoGift" />;
                            case 'bogo':
                                // "1+1 free": the offer banner, then the products marked for it
                                return (
                                    <BogoSection
                                        key="bogo"
                                        autoSlide={isSectionAutoSlide(home, 'bogo')}
                                        intervalMs={sliderIntervalMs}
                                    />
                                );
                            case 'teaser':
                                return <TeaserBanner key="teaser" />;
                            default:
                                return sec.id.startsWith('plugin:') ? <PluginSection key={sec.id} id={sec.id} /> : null;
                        }
                    });
                })()}
                <PluginSlot name="home.end" />
            </main>

        </div>
    );
}
