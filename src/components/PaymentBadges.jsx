import React from 'react';

// Payment brand marks (PayPal, Klarna, Apple Pay, Google Pay, Visa, Mastercard) as small
// inline SVG cards: no image requests, sharp at any size, readable on light and dark footers.
//
// Only the brands the checkout really takes are shown (Admin > Payments): showing a payment
// logo the shop does not accept is misleading advertising in Germany (§ 5 UWG).
//   paypal          -> PayPal
//   stripe / mollie -> Klarna, Apple Pay, Google Pay, Visa, Mastercard
// Turning Stripe or Mollie on in Admin > Payments makes the other marks appear by themselves.

const ORDER = ['paypal', 'klarna', 'applepay', 'googlepay', 'visa', 'mastercard'];
const BY_METHOD = {
  paypal: ['paypal'],
  stripe: ['klarna', 'applepay', 'googlepay', 'visa', 'mastercard'],
  mollie: ['klarna', 'applepay', 'googlepay', 'visa', 'mastercard'],
};

// Method ids from GET /api/payments/options -> the brand marks to show, in a fixed order
export function paymentBrands(methods = []) {
  const ids = new Set();
  for (const m of methods) for (const brand of BY_METHOD[m?.id || m] || []) ids.add(brand);
  return ORDER.filter((id) => ids.has(id));
}

const LABELS = {
  paypal: 'PayPal', klarna: 'Klarna', applepay: 'Apple Pay', googlepay: 'Google Pay', visa: 'Visa', mastercard: 'Mastercard',
};

const MARKS = {
  paypal: (
    <text x="24" y="20.5" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="11.5" fontWeight="700" fontStyle="italic">
      <tspan fill="#003087">Pay</tspan><tspan fill="#009CDE">Pal</tspan>
    </text>
  ),
  klarna: (
    <>
      <rect x="0" y="0" width="48" height="30" rx="5" fill="#FFB3C7" />
      <text x="24" y="20" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="11" fontWeight="700" fill="#0B051D">Klarna.</text>
    </>
  ),
  applepay: (
    <>
      <path fill="#000" d="M13.6 10.3c.5-.6.8-1.4.7-2.2-.7 0-1.6.5-2.1 1.1-.5.5-.9 1.3-.8 2.1.8.1 1.6-.4 2.2-1Zm.7 1.1c-1.2-.1-2.2.7-2.8.7-.6 0-1.4-.6-2.4-.6-1.2 0-2.3.7-2.9 1.8-1.3 2.2-.3 5.4.9 7.2.6.9 1.3 1.8 2.2 1.8.9 0 1.2-.6 2.3-.6 1.1 0 1.4.6 2.3.6 1 0 1.6-.9 2.2-1.8.7-1 1-2 1-2-.1 0-1.9-.7-1.9-2.8 0-1.8 1.4-2.6 1.5-2.7-.8-1.2-2.1-1.4-2.4-1.6Z" />
      <text x="31" y="20.3" textAnchor="middle" fontFamily="-apple-system, 'Helvetica Neue', Arial, sans-serif" fontSize="11.5" fontWeight="600" fill="#000">Pay</text>
    </>
  ),
  googlepay: (
    <>
      <text x="10" y="20.3" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="12.5" fontWeight="700" fill="#4285F4">G</text>
      <text x="29" y="20.3" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="11.5" fontWeight="500" fill="#5F6368">Pay</text>
    </>
  ),
  visa: (
    <text x="24" y="20.5" textAnchor="middle" fontFamily="Arial, Helvetica, sans-serif" fontSize="13" fontWeight="800" fontStyle="italic" letterSpacing="0.5" fill="#1A1F71">VISA</text>
  ),
  mastercard: (
    <>
      <circle cx="19.5" cy="15" r="8" fill="#EB001B" />
      <circle cx="28.5" cy="15" r="8" fill="#F79E1B" />
      <path fill="#FF5F00" d="M24 8.4a8 8 0 0 1 0 13.2 8 8 0 0 1 0-13.2Z" />
    </>
  ),
};

export function PaymentMark({ brand, className = '' }) {
  const mark = MARKS[brand];
  if (!mark) return null;
  return (
    <svg viewBox="0 0 48 30" width="48" height="30" role="img" aria-label={LABELS[brand]} className={`block h-[1.875rem] w-12 shrink-0 ${className}`}>
      <title>{LABELS[brand]}</title>
      {brand !== 'klarna' && <rect x="0.5" y="0.5" width="47" height="29" rx="4.5" fill="#fff" stroke="#E2E8F0" />}
      {mark}
    </svg>
  );
}

// A row of brand marks. brands: ids from paymentBrands(); nothing is rendered for an empty list.
export default function PaymentBadges({ brands = [], label, className = '' }) {
  if (!brands.length) return null;
  return (
    <ul className={`flex flex-wrap items-center gap-1.5 ${className}`} aria-label={label}>
      {brands.map((brand) => (
        <li key={brand}><PaymentMark brand={brand} /></li>
      ))}
    </ul>
  );
}
