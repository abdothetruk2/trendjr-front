// Pure helpers for Admin > Free gifts placement ('checkout' vs 'after_checkout').

export const GIFT_PLACEMENTS = ['checkout', 'after_checkout'];
export const DEFAULT_GIFT_PLACEMENT = 'checkout';

/**
 * Normalizes the admin gift placement setting to 'checkout' or 'after_checkout'.
 */
export function getGiftPlacement(settings) {
  const value = settings?.gifts?.placement;
  return GIFT_PLACEMENTS.includes(value) ? value : DEFAULT_GIFT_PLACEMENT;
}

/**
 * True when free gifts are enabled AND configured to show during checkout.
 */
export function showGiftInCheckout(settings) {
  if (settings?.gifts?.enabled === false) return false;
  return getGiftPlacement(settings) === 'checkout';
}

/**
 * True when free gifts are enabled AND configured to show after checkout (order confirmation).
 */
export function showGiftAfterCheckout(settings) {
  if (settings?.gifts?.enabled === false) return false;
  return getGiftPlacement(settings) === 'after_checkout';
}
