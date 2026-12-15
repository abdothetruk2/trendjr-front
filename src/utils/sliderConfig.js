// Pure configuration & scroll-step helpers for homepage product sliders.
// Best sellers auto-slides by default; all other sections depend on the admin dashboard.

export const AUTO_SLIDE_SECTIONS = ['bestSellers', 'newArrivals', 'products', 'bogo', 'flashDeals'];
export const DEFAULT_AUTO_SLIDE_SECTIONS = ['bestSellers'];
export const DEFAULT_SLIDER_INTERVAL_SEC = 4;

/**
 * Returns whether a homepage section should auto-slide based on admin settings.
 * - If admin explicitly configured `home.autoSlideSections`, use that list.
 * - Otherwise default to auto-sliding ONLY `bestSellers`.
 */
export function isSectionAutoSlide(homeSettings, sectionId) {
  if (!sectionId) return false;
  const configured = homeSettings?.autoSlideSections;
  if (Array.isArray(configured)) {
    return configured.includes(sectionId);
  }
  return DEFAULT_AUTO_SLIDE_SECTIONS.includes(sectionId);
}

/**
 * Clamps the admin slider interval (seconds) to 2..15s and returns milliseconds.
 */
export function getSliderIntervalMs(homeSettings) {
  const raw = Number(homeSettings?.sliderInterval);
  const seconds = Number.isFinite(raw) && raw > 0
    ? Math.min(15, Math.max(2, Math.round(raw)))
    : DEFAULT_SLIDER_INTERVAL_SEC;
  return seconds * 1000;
}

/**
 * Computes the next horizontal scrollLeft offset for an auto-sliding track.
 * Loops cleanly back to 0 when within a small threshold of the end.
 */
export function computeNextScrollLeft({
  scrollLeft = 0,
  clientWidth = 0,
  scrollWidth = 0,
  stepWidth = 0,
  isRtl = false,
}) {
  const maxScroll = Math.max(0, scrollWidth - clientWidth);
  if (maxScroll <= 8) return 0;

  const step = stepWidth > 0 ? stepWidth : Math.max(160, Math.round(clientWidth * 0.5));
  const currentAbs = Math.abs(scrollLeft);

  if (currentAbs + 16 >= maxScroll) {
    return 0;
  }

  const nextAbs = Math.min(maxScroll, currentAbs + step);
  return isRtl ? -nextAbs : nextAbs;
}
