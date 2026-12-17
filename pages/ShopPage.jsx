import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import useCategories from "../src/hooks/useCategories";
import useCategoryParam from "../src/hooks/useCategoryParam";
import CategoryStrip from "../src/components/CategoryStrip";
import CategorySidebar from "../src/components/CategorySidebar";
import ProductGrid from "../src/components/ProductGrid";
import RecentlyViewed from "../src/components/RecentlyViewed";
import { getCategoryLabel, getText } from "../src/utils/product";
import { getShopCategoryFilterStyle } from "../src/utils/categoryPhotos";
import { useSiteSettings } from "../src/settings/SiteSettingsContext";
import { useAuth } from "../src/context/AuthContext";
import useLanguage from "../src/i18n/useLanguage";
import { usePageMeta, toMetaDescription } from "../src/i18n/seo";
import { SITE } from "../src/config/site";
import { buildCollectionSchema } from "../src/utils/structuredData";
import { PluginSlot } from "../src/plugins";

const shopHref = (slug) => (slug === "all" ? "/shop" : `/shop?category=${encodeURIComponent(slug)}`);

// /shop?offer=1plus1: only the products in the "1+1 free" offer (the home page's 1+1 banner
// links here)
const BOGO_OFFER = "1plus1";

export default function ShopPage() {
  const { settings } = useSiteSettings();
  const { user } = useAuth();
  const categories = useCategories();
  const [category, setCategory] = useCategoryParam();
  const [params, setParams] = useSearchParams();
  const offer = params.get("offer") === BOGO_OFFER ? BOGO_OFFER : "";
  const defaultStyle = getShopCategoryFilterStyle(settings.product);
  const [modeOverride, setModeOverride] = useState(null);
  const activeMode = modeOverride || (defaultStyle === "classic" ? "filter_bar" : "photo_filter");
  // The "Photo circles / Filter bar" switch only previews the two styles: admins only (the
  // store's style is set in Admin > Appearance > Products)
  const canPreviewModes = user?.role === "admin";

  // Picking a category leaves the 1+1 view: the whole shop, in that category
  const selectCategory = useCallback((slug) => {
    if (!offer) {
      setCategory(slug);
      return;
    }
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("offer");
      next.delete("page");
      if (!slug || slug === "all") next.delete("category");
      else next.set("category", slug);
      return next;
    }, { replace: true });
  }, [offer, setCategory, setParams]);

  const current = Array.isArray(categories.data)
    ? categories.data.find((c) => c.slug === category)
    : null;
  const { t, lang } = useLanguage();
  const title = offer ? t("bogo.name") : current ? getCategoryLabel(current) : t("shop.title");
  const intro = offer ? t("bogo.text") : t("shop.text");
  const description = offer
    ? t("bogo.text")
    : current
      ? toMetaDescription(getText(current.description) || getText(current.subtitle) || t("shop.text"))
      : t("shop.metaDescription");
  const jsonLd = useMemo(
    () => buildCollectionSchema({
      base: SITE.url || (typeof window !== "undefined" ? window.location.origin : ""),
      title,
      description,
      path: current ? `/category/${encodeURIComponent(current.slug)}` : offer ? `/shop?offer=${offer}` : "/shop",
      homeLabel: t("nav.home"),
      lang,
    }),
    [title, description, current, offer, lang, t],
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
            {intro}
          </p>
        </div>

        {/* Visual circular lavender category filter (or the compact filter bar) */}
        <div className="mb-3">
          <CategoryStrip
            categories={categories.data}
            loading={categories.loading}
            error={categories.error}
            onRetry={categories.retry}
            cat={category}
            setCat={selectCategory}
            mode={activeMode}
            showAllBubble
            compact
            embedded
            allowModeToggle
            onModeChange={canPreviewModes ? setModeOverride : undefined}
          />
        </div>

        <PluginSlot name="shop.top" category={category} />
        <div className="mt-4 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <CategorySidebar active={category} hrefFor={shopHref} />
          <ProductGrid id="shop-products" category={category} offer={offer} embedded controls filters={false} />
        </div>
        <RecentlyViewed />
      </div>
    </main>
  );
}
