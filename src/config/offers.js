// Store-wide offers, in euros. The server applies the same numbers (backend/config/offers.js):
// keep both in step.
const round2 = (n) => Math.round(n * 100) / 100;

export const OFFERS = {
  // Free shipping applies ONLY when cart subtotal > 49 EUR.
  freeShippingFrom: 49,
  standardShippingFee: 4.99,
  // Orders strictly > 19.99 EUR (after coupon) qualify for a free gift.
  giftFrom: 19.99,
};

export function isFreeShipping(subtotal) {
  return Number(subtotal) > OFFERS.freeShippingFrom;
}

export function shippingFeeFor(subtotal) {
  const amount = Number(subtotal) || 0;
  if (amount <= 0) return 0;
  return isFreeShipping(amount) ? 0 : OFFERS.standardShippingFee;
}

export function shippingMissingFor(subtotal) {
  const amount = Number(subtotal) || 0;
  if (isFreeShipping(amount)) return 0;
  return Math.max(0.01, round2(OFFERS.freeShippingFrom - amount + 0.01));
}

// The order amount above which a free gift is given: the lowest amount of Admin > Free gifts,
// or OFFERS.giftFrom when no gift product is set up. null: gifts are switched off.
export function giftFrom(settings) {
  const gifts = settings?.gifts;
  if (gifts?.enabled === false) return null;
  const amounts = (gifts?.items || []).map((item) => Number(item.minOrder)).filter(Number.isFinite);
  return amounts.length ? Math.min(...amounts) : OFFERS.giftFrom;
}

export function isGiftEligible(subtotal, settings) {
  const threshold = giftFrom(settings);
  if (threshold === null) return false;
  return Number(subtotal) > threshold;
}

export function giftMissingFor(subtotal, settings) {
  const threshold = giftFrom(settings);
  if (threshold === null) return 0;
  const amount = Number(subtotal) || 0;
  if (amount > threshold) return 0;
  return Math.max(0.01, round2(threshold - amount + 0.01));
}
