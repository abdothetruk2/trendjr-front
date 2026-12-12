// Store-wide offers, in euros. The server applies the same numbers (backend/config/offers.js):
// keep both in step.
export const OFFERS = {
  // Shown in the announcement bar and the trust row (the checkout charges no shipping today)
  freeShippingFrom: 49,
  // Without gift products in Admin > Free gifts: an order whose products cost at least this
  // much (after a coupon) gets a gift, picked by the packing team (backend/utils/gifts.js).
  giftFrom: 19.99,
};

// The order amount from which a free gift is given: the lowest amount of Admin > Free gifts,
// or OFFERS.giftFrom when no gift product is set up. null: gifts are switched off.
// (The server has the last word: backend/utils/gifts.js also skips sold-out gift products.)
export function giftFrom(settings) {
  const gifts = settings?.gifts;
  if (gifts?.enabled === false) return null;
  const amounts = (gifts?.items || []).map((item) => Number(item.minOrder)).filter(Number.isFinite);
  return amounts.length ? Math.min(...amounts) : OFFERS.giftFrom;
}
