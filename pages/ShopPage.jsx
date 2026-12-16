import { useMemo, useState } from "react";
import useCategories from "../src/hooks/useCategories";
import useCategoryParam from "../src/hooks/useCategoryParam";
import CategoryStrip from "../src/components/CategoryStrip";
import CategorySidebar from "../src/components/CategorySidebar";
import ProductGrid from "../src/components/ProductGrid";
import RecentlyViewed from "../src/components/RecentlyViewed";
import { getCategoryLabel, getText } from "../src/utils/product";
import { getShopCategoryFilterStyle } from "../src/utils/categoryPhotos";
import { useSiteSettings } from "../src/settings/SiteSettingsContext";
import useLanguage from "../src/i18n/useLanguage";
import { usePageMeta, toMetaDescription } from "../src/i18n/seo";
import { SITE } from "../src/config/site";
import { buildCollectionSchema } from "../src/utils/structuredData";
import { PluginSlot } from "../src/plugins";

const shopHref = (slug) => (slug === "all" ? "/shop" : `/shop?category=${encodeURIComponent(slug)}`);

export default function ShopPage() {
  const { settings } = useSiteSettings();
  const categories = useCategories();
  const [category, setCategory] = useCategoryParam();
  const defaultStyle = getShopCategoryFilterStyle(settings.product);
  const [modeOverride, setModeOverride] = useState(null);
  const activeMode = modeOverride || (defaultStyle === "classic" ? "filter_bar" : "photo_filter");

  const current = Array.isArray(categories.data)
    ? categories.data.find((c) => c.slug === category)
    : null;
  const { t, lang } = useLanguage();
  const title = current ? getCategoryLabel(current) : t("shop.title");
  const description = current
    ? toMetaDescription(getText(current.description) || getText(current.subtitle) || t("shop.text"))
    : t("shop.metaDescription");
  const jsonLd = useMemo(
    () => buildCollectionSchema({
      base: SITE.url || (typeof window !== "undefined" ? window.location.origin : ""),
      title,
      description,
      path: current ? `/category/${encodeURIComponent(current.slug)}` : "/shop",
      homeLabel: t("nav.home"),
      lang,
    }),
    [title, description, current, lang, t],
  );
  usePageMeta({ title, description, jsonLd });

  return (
    <main className="min-h-screen bg-surface pb-10">
      <div className="container-page pt-5 sm:pt-7">
        <div className="mb-4 rounded-3xl bg-gradient-to-br from-[#2a0944] via-secondary to-[#161124] px-6 py-7 text-white sm:px-9 sm:py-8">
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            {title}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300">
            {t("shop.text")}
          </p>
        </div>

        {/* Visual circular lavender category filter (or compact filter bar when toggled) */}
        <div className="mb-3">
          <CategoryStrip
            categories={categories.data}
            loading={categories.loading}
            error={categories.error}
            onRetry={categories.retry}
            cat={category}
            setCat={setCategory}
            mode={activeMode}
            showAllBubble
            compact
            embedded
            allowModeToggle
            onModeChange={setModeOverride}
          />
        </div>

        <PluginSlot name="shop.top" category={category} />
        <div className="mt-4 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <CategorySidebar active={category} hrefFor={shopHref} />
          <ProductGrid id="shop-products" category={category} embedded controls />
        </div>
        <RecentlyViewed />
      </div>
    </main>
  );
}
