// Persists extended admin storefront preferences locally as a resilience layer
// alongside PUT /api/admin/settings so newly added admin options (slider auto-slide
// controls and gift placement) take effect immediately even if the remote backend
// strips unrecognized schema keys.

const STORAGE_KEY = 'trendgr_admin_ext_prefs';

function canUseStorage() {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

export function readLocalExtPrefs() {
  if (!canUseStorage()) return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalExtPrefs(patch) {
  if (!canUseStorage() || !patch || typeof patch !== 'object') return;
  try {
    const current = readLocalExtPrefs();
    const next = { ...current };
    for (const [section, values] of Object.entries(patch)) {
      if (values && typeof values === 'object' && !Array.isArray(values)) {
        next[section] = { ...(current[section] || {}), ...values };
      }
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage quota or privacy mode: ignore silently
  }
}

/**
 * Fills extended admin keys into merged settings ONLY when the server payload
 * did not explicitly provide those keys.
 */
export function applyLocalExtPrefs(merged, rawServerPayload) {
  const local = readLocalExtPrefs();
  if (!local || typeof local !== 'object') return merged;

  if (local.home && merged.home) {
    if (rawServerPayload?.home?.categoryDisplayMode === undefined && typeof local.home.categoryDisplayMode === 'string') {
      merged.home.categoryDisplayMode = local.home.categoryDisplayMode;
    }
    if (rawServerPayload?.home?.autoSlideSections === undefined && Array.isArray(local.home.autoSlideSections)) {
      merged.home.autoSlideSections = [...local.home.autoSlideSections];
    }
    if (rawServerPayload?.home?.sliderInterval === undefined && Number.isFinite(Number(local.home.sliderInterval))) {
      merged.home.sliderInterval = Number(local.home.sliderInterval);
    }
  }

  if (local.product && merged.product) {
    if (rawServerPayload?.product?.shopCategoryFilterStyle === undefined && typeof local.product.shopCategoryFilterStyle === 'string') {
      merged.product.shopCategoryFilterStyle = local.product.shopCategoryFilterStyle;
    }
  }

  if (local.gifts && merged.gifts) {
    if (rawServerPayload?.gifts?.placement === undefined && typeof local.gifts.placement === 'string') {
      merged.gifts.placement = local.gifts.placement;
    }
  }

  if (local.seo && merged.seo) {
    if (rawServerPayload?.seo?.googleSiteVerification === undefined && typeof local.seo.googleSiteVerification === 'string') {
      merged.seo.googleSiteVerification = local.seo.googleSiteVerification;
    }
  }

  if (local.sitemap && merged.sitemap && rawServerPayload?.sitemap === undefined) {
    merged.sitemap = { ...merged.sitemap, ...local.sitemap };
  }

  if (local.sectionStyles && typeof local.sectionStyles === 'object' && rawServerPayload?.sectionStyles === undefined) {
    merged.sectionStyles = { ...(merged.sectionStyles || {}), ...local.sectionStyles };
  }

  return merged;
}
