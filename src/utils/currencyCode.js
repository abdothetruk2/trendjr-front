const CURRENCY_ALIASES = {
  EURO: 'EUR',
  EUROS: 'EUR',
  '€': 'EUR',
  DOLLAR: 'USD',
  DOLLARS: 'USD',
  '$': 'USD',
  POUND: 'GBP',
  POUNDS: 'GBP',
  '£': 'GBP',
  FRANC: 'CHF',
  DIRHAM: 'MAD',
};

// Normalize common currency names/symbols and guarantee a valid ISO-4217 code
// accepted by Intl.NumberFormat (never throws RangeError on invalid env values).
export function normalizeCurrencyCode(value, fallback = 'EUR') {
  const raw = typeof value === 'string' ? value.trim() : '';
  const upper = raw.toUpperCase();
  const candidate = CURRENCY_ALIASES[upper] || upper;

  if (/^[A-Z]{3}$/.test(candidate)) {
    try {
      new Intl.NumberFormat('en-US', { style: 'currency', currency: candidate });
      return candidate;
    } catch {
      // Invalid 3-letter code; fall through to fallback
    }
  }

  return fallback;
}

export function getCurrencySymbol(locale, currency) {
  const code = normalizeCurrencyCode(currency);
  try {
    return (
      new Intl.NumberFormat(locale || 'en-US', { style: 'currency', currency: code })
        .formatToParts(0)
        .find((part) => part.type === 'currency')?.value || code
    );
  } catch {
    return code;
  }
}
