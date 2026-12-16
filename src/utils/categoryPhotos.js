// Pure helpers for resolving circular category photos, display modes,
// and reference-accurate homepage section ordering.

export const CATEGORY_DISPLAY_MODES = ['photo_filter', 'photo_links', 'filter_bar'];
export const SHOP_CATEGORY_FILTER_STYLES = ['photo_circles', 'classic'];

export function getCategoryDisplayMode(homeSettings) {
  const mode = homeSettings?.categoryDisplayMode;
  return CATEGORY_DISPLAY_MODES.includes(mode) ? mode : 'photo_filter';
}

export function getShopCategoryFilterStyle(productSettings) {
  const style = productSettings?.shopCategoryFilterStyle;
  return SHOP_CATEGORY_FILTER_STYLES.includes(style) ? style : 'photo_circles';
}

export function extractProductImage(product) {
  if (!product || typeof product !== 'object') return '';
  if (typeof product.image === 'string' && product.image.trim()) return product.image.trim();
  if (Array.isArray(product.images)) {
    const first = product.images.find((src) => typeof src === 'string' && src.trim());
    if (first) return first.trim();
  }
  if (typeof product.thumbnail === 'string' && product.thumbnail.trim()) return product.thumbnail.trim();
  return '';
}

function productMatchesCategory(product, slugSet, idSet) {
  if (!product || typeof product !== 'object') return false;
  const slugs = [
    product.category,
    product.categorySlug,
    product.category_slug,
    ...(Array.isArray(product.categories) ? product.categories : []),
  ]
    .filter((v) => typeof v === 'string' && v.trim())
    .map((v) => v.trim().toLowerCase());

  for (const s of slugs) {
    if (slugSet.has(s)) return true;
  }

  const ids = [product.categoryId, product.category_id]
    .filter((v) => v !== null && v !== undefined && v !== '')
    .map((v) => String(v));

  for (const id of ids) {
    if (idSet.has(id)) return true;
  }
  return false;
}

/**
 * Resolves the best real photo for a category circle:
 * 1. Explicit admin-uploaded `category.image`
 * 2. Already-cached `category.resolvedImage`
 * 3. First active product photo belonging to this category or any of its subcategories
 */
export function resolveCategoryImage(category, allCategories = [], products = []) {
  if (!category || typeof category !== 'object') return '';
  if (typeof category.image === 'string' && category.image.trim()) {
    return category.image.trim();
  }
  if (typeof category.resolvedImage === 'string' && category.resolvedImage.trim()) {
    return category.resolvedImage.trim();
  }

  const list = Array.isArray(allCategories) ? allCategories : [];
  const productList = Array.isArray(products) ? products : [];
  if (!productList.length) return '';

  const slugSet = new Set();
  const idSet = new Set();

  if (typeof category.slug === 'string' && category.slug.trim()) {
    slugSet.add(category.slug.trim().toLowerCase());
  }
  if (category.id !== null && category.id !== undefined && category.id !== '') {
    idSet.add(String(category.id));
  }

  // Include direct and nested children so parent categories inherit a representative photo
  let added = true;
  while (added) {
    added = false;
    for (const c of list) {
      if (c && c.parent_id !== null && c.parent_id !== undefined && idSet.has(String(c.parent_id))) {
        const cid = c.id !== null && c.id !== undefined ? String(c.id) : '';
        const cslug = typeof c.slug === 'string' ? c.slug.trim().toLowerCase() : '';
        if (cid && !idSet.has(cid)) {
          idSet.add(cid);
          added = true;
        }
        if (cslug && !slugSet.has(cslug)) {
          slugSet.add(cslug);
          added = true;
        }
      }
    }
  }

  for (const product of productList) {
    if (!productMatchesCategory(product, slugSet, idSet)) continue;
    const img = extractProductImage(product);
    if (img) return img;
  }

  return '';
}

export function enrichCategoriesWithPhotos(categories = [], products = []) {
  const list = Array.isArray(categories) ? categories : [];
  return list.map((category) => ({
    ...category,
    resolvedImage: resolveCategoryImage(category, list, products),
  }));
}

export function getCategoryTotalCount(category, allCategories = []) {
  if (!category) return 0;
  const list = Array.isArray(allCategories) ? allCategories : [];
  const own = Number(category.productCount) || 0;
  const childrenSum = list
    .filter((c) => c && c.parent_id != null && c.parent_id === category.id)
    .reduce((sum, c) => sum + (Number(c.productCount) || 0), 0);
  return own + childrenSum;
}

export function getVisibleTopCategories(
  categories = [],
  activeSlug = 'all',
  labelOf = (c) => (typeof c?.name === 'string' ? c.name : c?.name?.en || c?.slug || ''),
) {
  const list = Array.isArray(categories) ? categories : [];
  const hasCounts = list.some((c) => typeof c?.productCount === 'number');
  return list
    .filter((category) => category && category.parent_id == null)
    .filter((category) => !hasCounts || getCategoryTotalCount(category, list) > 0 || category.slug === activeSlug)
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || labelOf(a).localeCompare(labelOf(b)));
}

/**
 * In circular photo mode (photo_filter / photo_links), ensures the category photo row
 * sits cleanly below the Hero Banner (and Trust Bar if enabled directly after the banner)
 * even when existing databases still have the legacy "categories first" order.
 * In filter_bar mode, keeps the exact configured section order.
 */
export function orderHomepageSections(sections = [], categoryDisplayMode = 'photo_filter') {
  const list = Array.isArray(sections) ? [...sections] : [];
  if (categoryDisplayMode === 'filter_bar') return list;

  const catIdx = list.findIndex((s) => s?.id === 'categories');
  const bannerIdx = list.findIndex((s) => s?.id === 'banner');
  if (catIdx === -1 || bannerIdx === -1 || catIdx > bannerIdx) {
    return list;
  }

  const [catSection] = list.splice(catIdx, 1);
  const newBannerIdx = list.findIndex((s) => s?.id === 'banner');
  const nextAfterBanner = list[newBannerIdx + 1];
  const insertAt = nextAfterBanner?.id === 'trust' && nextAfterBanner?.enabled
    ? newBannerIdx + 2
    : newBannerIdx + 1;

  list.splice(insertAt, 0, catSection);
  return list;
}

/**
 * Extracts a compact { [slug]: resolvedImage } map for lightweight localStorage caching
 * so subsequent page visits render circular category photos immediately with 0 extra API calls.
 */
export function buildCategoryPhotoMap(categories = []) {
  const map = {};
  for (const cat of Array.isArray(categories) ? categories : []) {
    const slug = typeof cat?.slug === 'string' ? cat.slug.trim() : '';
    const img = (typeof cat?.image === 'string' && cat.image.trim())
      || (typeof cat?.resolvedImage === 'string' && cat.resolvedImage.trim())
      || '';
    if (slug && img) map[slug] = img;
  }
  return map;
}

export function applyCachedPhotoMap(categories = [], photoMap = {}) {
  const map = photoMap && typeof photoMap === 'object' ? photoMap : {};
  return (Array.isArray(categories) ? categories : []).map((cat) => {
    const existing = (typeof cat?.image === 'string' && cat.image.trim())
      || (typeof cat?.resolvedImage === 'string' && cat.resolvedImage.trim())
      || '';
    if (existing) return { ...cat, resolvedImage: existing };
    const cached = typeof map[cat?.slug] === 'string' ? map[cat.slug].trim() : '';
    return { ...cat, resolvedImage: cached };
  });
}

