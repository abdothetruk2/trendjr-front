// Persists recently viewed products in localStorage for storefront recommendation rails.

const KEY = 'trendgr_recently_viewed';
const MAX_ITEMS = 12;

export function getRecentlyViewed(excludeId = null) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return excludeId != null
      ? list.filter((p) => String(p?.id ?? p?._id) !== String(excludeId))
      : list;
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(product) {
  if (!product || (product.id == null && !product._id)) return;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const id = String(product.id ?? product._id);
    const current = getRecentlyViewed();
    const compact = {
      id: product.id ?? product._id,
      slug: product.slug || '',
      name: product.name,
      price: product.price,
      old_price: product.old_price,
      image: product.image || '',
      images: Array.isArray(product.images) ? product.images.slice(0, 2) : [],
      brand: product.brand || '',
      rating: product.rating || 0,
      reviews_count: product.reviews_count || 0,
      stock: product.stock,
      track_inventory: product.track_inventory,
    };
    const next = [compact, ...current.filter((p) => String(p?.id ?? p?._id) !== id)].slice(0, MAX_ITEMS);
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}
