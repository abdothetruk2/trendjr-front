// Store-wide offers, in euros. The server applies the same numbers (backend/config/offers.js):
// keep both in step.
export const OFFERS = {
  // Shown in the announcement bar and the trust row (the checkout charges no shipping today)
  freeShippingFrom: 49,
  // An order whose products cost at least this much (after a coupon) gets a gift. It is not a
  // cart line: the server marks the order (freeGift) and the packing team adds the gift.
  giftFrom: 19.99,
};
