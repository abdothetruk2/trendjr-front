import React from 'react';
import { useNavigate } from 'react-router-dom';

import TopPromoBar from '../src/components/TopPromoBar';
import CategoryStrip from '../src/components/CategoryStrip';
import HeroBanner from '../src/components/HeroBanner';
import FlashDeals from '../src/components/FlashDeals';
import TrustBar from '../src/components/home/TrustBar';
import ProductRow from '../src/components/home/ProductRow';
import PromoGiftBanner from '../src/components/home/PromoGiftBanner';
import BogoSection from '../src/components/home/BogoSection';
import TeaserBanner from '../src/components/home/TeaserBanner';
import { SectionBanners } from '../src/components/home/SectionBanner';
import { PluginSlot, PluginSection, withPluginSections } from '../src/plugins';
import { useSiteSettings } from '../src/settings/SiteSettingsContext';
import useApi from '../src/hooks/useApi';
import useCategories from '../src/hooks/useCategories';
import useCategoryParam from '../src/hooks/useCategoryParam';
import useLanguage from '../src/i18n/useLanguage';
import { usePageMeta } from '../src/i18n/seo';








export default function Homepage() {

    const navigate = useNavigate();
    const { t, text } = useLanguage();
    usePageMeta();
    const { settings } = useSiteSettings();
    const { header, home } = settings;
    // Built-in sections + those of plugins (in the order chosen in the dashboard)
    const sections = withPluginSections(home.sections, settings.plugins);
    // Admin-made promo banners pinned before/after a section (Admin > Appearance > Section banners)
    const sectionBanners = settings.sectionBanners?.items || [];
    // Categories and flash deals from the API (each requested once)
    const categories = useCategories();
    const flash = useApi('/api/products/flash', { live: true });

    // Selected category slug, kept in the URL (?category=...); 'all' = every product
    const [cat, setCat] = useCategoryParam();

    const scrollToProducts = () => {
        document.getElementById('best-sellers')?.scrollIntoView({ behavior: 'smooth' });
    };

    // Rows of product cards (two per row, more scroll sideways). "Newly arrived" shows the 10
    // newest products, "Latest products" the 10 after them, so no product is shown twice.
    const ROW = 10;
    const inCategory = cat && cat !== 'all' ? `&category=${encodeURIComponent(cat)}` : '';

    return (
        <div className="min-h-screen flex flex-col bg-surface">

            {header.showPromoBar && <TopPromoBar />}

            {/* Sections in the order chosen in Admin > Appearance > Layout */}
            {sections.filter((sec) => sec.enabled && sec.id === 'categories').map(() => (
                <React.Fragment key="categories">
                    <SectionBanners items={sectionBanners} target="categories" position="before" />
                    <CategoryStrip
                        categories={categories.data}
                        loading={categories.loading}
                        error={categories.error}
                        onRetry={categories.retry}
                        setCat={setCat}
                        cat={cat}
                    />
                    <SectionBanners items={sectionBanners} target="categories" position="after" />
                </React.Fragment>
            ))}

            <main className="flex-1">
                {sections.filter((sec) => sec.enabled && sec.id !== 'categories').map((sec) => {
                    let node = null;
                    switch (sec.id) {
                        case 'banner':
                            node = (
                                <React.Fragment>
                                    <div className="container-page pt-3 sm:pt-5">
                                        <HeroBanner
                                            onShopNow={scrollToProducts}
                                            onBrowseOffers={() => navigate('/offers')}
                                        />
                                    </div>
                                    <PluginSlot name="home.afterHero" />
                                </React.Fragment>
                            );
                            break;
                        case 'flashDeals':
                            node = (
                                <FlashDeals
                                    products={flash.data}
                                    loading={flash.loading}
                                    error={flash.error}
                                    onRetry={flash.retry}
                                />
                            );
                            break;
                        case 'trust':
                            node = <TrustBar />;
                            break;
                        case 'bestSellers':
                            node = (
                                <ProductRow
                                    id="best-sellers"
                                    title={t('home.bestSellers')}
                                    path="/api/products/best-sellers"
                                    viewAllHref="/shop"
                                />
                            );
                            break;
                        case 'newArrivals':
                            node = (
                                <ProductRow
                                    id="new-arrivals"
                                    title={t('home.newArrivals')}
                                    path={`/api/products?sort=newest&page=1&limit=${ROW}${inCategory}`}
                                    viewAllHref="/shop"
                                />
                            );
                            break;
                        case 'products':
                            node = (
                                <ProductRow
                                    id="latest-products"
                                    title={text(home.productsTitle) || t('home.latest')}
                                    path={`/api/products?sort=newest&page=2&limit=${ROW}${inCategory}`}
                                    viewAllHref="/shop"
                                />
                            );
                            break;
                        case 'promoGift':
                            node = <PromoGiftBanner />;
                            break;
                        case 'bogo':
                            // "1+1 free": the offer banner, then the products marked for it
                            node = <BogoSection />;
                            break;
                        case 'teaser':
                            node = <TeaserBanner />;
                            break;
                        default:
                            node = sec.id.startsWith('plugin:') ? <PluginSection id={sec.id} /> : null;
                            break;
                    }
                    if (!node) return null;
                    return (
                        <React.Fragment key={sec.id}>
                            <SectionBanners items={sectionBanners} target={sec.id} position="before" />
                            {node}
                            <SectionBanners items={sectionBanners} target={sec.id} position="after" />
                        </React.Fragment>
                    );
                })}
                <PluginSlot name="home.end" />
            </main>

        </div>
    );
}
