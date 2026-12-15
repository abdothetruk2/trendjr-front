// Deterministic, multilingual SEO Copy & SERP Enhancer for Trend Gr.
// Optimizes page titles (48–60 chars), meta descriptions (130–158 chars),
// storefront headings, CTA buttons, URL slugs, and focus keywords for top search CTR.

const LOCALE_COPY = {
  en: {
    actionWords: ['Shop', 'Buy', 'Discover', 'Order', 'Explore', 'Save', 'Get'],
    valueHook: 'Direct EU prices, fast 2–4 day shipping & free delivery over €49',
    shortBenefit: 'Fast EU Delivery & Best Price',
    ctaSuffix: 'Shop now at',
    titleFallback: 'Trending Electronics, Skincare & Home Deals',
    ctaUpgrade: 'Shop Now — Fast Delivery',
  },
  de: {
    actionWords: ['Jetzt kaufen', 'Entdecken', 'Bestellen', 'Sparen', 'Shoppen'],
    valueHook: 'Faire Preise inkl. MwSt., schneller 2–4 Tage Versand & gratis ab 49 €',
    shortBenefit: 'Schneller Versand & Top-Preis',
    ctaSuffix: 'Jetzt online bestellen bei',
    titleFallback: 'Elektronik, Skincare & Home Bestseller',
    ctaUpgrade: 'Jetzt entdecken & sparen',
  },
  ar: {
    actionWords: ['تسوق', 'اشترِ', 'اكتشف', 'اطلب', 'وفّر'],
    valueHook: 'أسعار مباشرة وشحن سريع خلال 2–4 أيام وتوصيل مجاني فوق 49 يورو',
    shortBenefit: 'توصيل سريع وأفضل سعر',
    ctaSuffix: 'تسوق الآن من',
    titleFallback: 'إلكترونيات ومنتجات عناية ومنزل بأسعار مباشرة',
    ctaUpgrade: 'تسوق الآن — شحن سريع',
  },
  fr: {
    actionWords: ['Achetez', 'Découvrez', 'Commandez', 'Profitez'],
    valueHook: 'Prix directs, livraison rapide 2–4 jours et offerte dès 49 €',
    shortBenefit: 'Livraison Rapide & Prix Direct',
    ctaSuffix: 'Commandez sur',
    titleFallback: 'High-Tech, Beauté & Maison aux Meilleurs Prix',
    ctaUpgrade: 'Découvrir les offres',
  },
  es: {
    actionWords: ['Compra', 'Descubre', 'Pide', 'Ahorra'],
    valueHook: 'Precios directos, envío rápido 2–4 días y gratis desde 49 €',
    shortBenefit: 'Envío Rápido y Mejor Precio',
    ctaSuffix: 'Compra ahora en',
    titleFallback: 'Tecnología, Belleza y Hogar al Mejor Precio',
    ctaUpgrade: 'Comprar ahora',
  },
};

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'for', 'of', 'in', 'to', 'with', 'on', 'at', 'by', 'is', 'are', 'your', 'our',
  'der', 'die', 'das', 'und', 'mit', 'für', 'von', 'im', 'in', 'zu', 'auf',
  'le', 'la', 'les', 'de', 'du', 'et', 'pour', 'avec',
  'el', 'la', 'los', 'las', 'de', 'y', 'para', 'con',
]);

function pickLocale(lang) {
  return LOCALE_COPY[lang] || LOCALE_COPY.en;
}

export function cleanSpaces(str) {
  return String(str || '').replace(/\s+/g, ' ').trim();
}

export function toTitleCase(str, lang = 'en') {
  const clean = cleanSpaces(str);
  if (!clean) return '';
  if (lang === 'ar') return clean;
  return clean
    .split(' ')
    .map((word, idx) => {
      if (/^[A-Z0-9]{2,5}$/.test(word) && !/^[A-Z]{6,}$/.test(word)) return word; // keep LED, USB, AI, EU, VIP
      const lower = word.toLowerCase();
      if (idx > 0 && STOP_WORDS.has(lower) && lower.length <= 3) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

export function toSeoSlug(text) {
  return cleanSpaces(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

export function extractFocusKeywords(text, extra = []) {
  const combined = [text, ...(Array.isArray(extra) ? extra : [])].filter(Boolean).join(' ');
  const tokens = cleanSpaces(combined)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  const counts = new Map();
  for (const t of tokens) counts.set(t, (counts.get(t) || 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([word]) => word)
    .slice(0, 6);
}

function fitLength(str, max) {
  const clean = cleanSpaces(str);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > max * 0.65 ? cut.slice(0, lastSpace) : cut).replace(/[.,;:|\-–—]+$/, '').trim()}…`;
}

/**
 * Scores a title + description pair on Google SERP best practices (0..100).
 */
export function analyzeSeoCopy({ title = '', description = '', brand = 'trend-gr', lang = 'en' } = {}) {
  const t = cleanSpaces(title);
  const d = cleanSpaces(description);
  const lc = pickLocale(lang);
  const checks = [];
  let score = 0;

  const titleGood = t.length >= 35 && t.length <= 62;
  if (titleGood) score += 28;
  else if (t.length >= 20 && t.length <= 70) score += 16;
  else if (t.length > 0) score += 6;
  checks.push({ id: 'titleLength', ok: titleGood, label: `Title length (${t.length}/60 chars)` });

  const descGood = d.length >= 120 && d.length <= 160;
  if (descGood) score += 28;
  else if (d.length >= 80 && d.length <= 185) score += 16;
  else if (d.length > 0) score += 6;
  checks.push({ id: 'descLength', ok: descGood, label: `Meta description (${d.length}/158 chars)` });

  const hasBrand = brand ? `${t} ${d}`.toLowerCase().includes(brand.toLowerCase()) : true;
  if (hasBrand) score += 14;
  checks.push({ id: 'brand', ok: hasBrand, label: `Brand mention (${brand})` });

  const hasAction = lc.actionWords.some((w) => `${t} ${d}`.toLowerCase().includes(w.toLowerCase()));
  if (hasAction) score += 15;
  checks.push({ id: 'cta', ok: hasAction, label: 'Actionable search CTA word' });

  const keywords = extractFocusKeywords(`${t} ${d}`);
  const hasKeywords = keywords.length >= 3;
  if (hasKeywords) score += 15;
  else if (keywords.length >= 1) score += 7;
  checks.push({ id: 'keywords', ok: hasKeywords, label: `${keywords.length} distinct search keywords` });

  return {
    score: Math.min(100, score),
    grade: score >= 90 ? 'A+' : score >= 75 ? 'A' : score >= 55 ? 'B' : 'C',
    checks,
    keywords,
  };
}

/**
 * Enhances raw product/page title & description into high-CTR Google-ready metadata.
 */
export function enhanceSeoCopy({
  title = '',
  description = '',
  category = '',
  brand = 'trend-gr',
  price = '',
  lang = 'en',
} = {}) {
  const lc = pickLocale(lang);
  const rawTitle = cleanSpaces(title);
  const rawDesc = cleanSpaces(description);
  const cleanCat = cleanSpaces(category);

  // 1) Build crisp 42–60 char SERP title
  let baseTitle = toTitleCase(rawTitle || cleanCat || lc.titleFallback, lang);
  // Strip repeated brand suffix before rebuilding cleanly
  const brandEsc = brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  baseTitle = baseTitle.replace(new RegExp(`\\s*[|–—-]\\s*${brandEsc}$`, 'i'), '').trim();

  if (baseTitle.length < 24 && cleanCat && !baseTitle.toLowerCase().includes(cleanCat.toLowerCase())) {
    baseTitle = `${baseTitle} – ${toTitleCase(cleanCat, lang)}`;
  }
  if (baseTitle.length < 28) {
    baseTitle = `${baseTitle} – ${lc.shortBenefit}`;
  }
  const suffix = ` | ${brand}`;
  const enhancedTitle = baseTitle.length + suffix.length <= 60
    ? `${baseTitle}${suffix}`
    : `${fitLength(baseTitle, 60 - suffix.length)}${suffix}`;

  // 2) Build compelling 130–158 char meta description with action + value + CTA
  const action = lc.actionWords[0];
  const coreSubject = toTitleCase(rawTitle || cleanCat || lc.titleFallback, lang);
  const priceBit = price ? ` (${price})` : '';
  const descBody = rawDesc && rawDesc.length >= 35
    ? `${rawDesc.replace(/[.!?\s]+$/, '')}. ${lc.valueHook}.`
    : `${action} ${coreSubject}${priceBit} — ${lc.valueHook}. ${lc.ctaSuffix} ${brand}.`;

  let enhancedDescription = fitLength(descBody, 158);
  if (enhancedDescription.length < 120) {
    enhancedDescription = fitLength(`${enhancedDescription.replace(/[.\s]+$/, '')}. ${lc.ctaSuffix} ${brand}.`, 158);
  }

  const keywords = extractFocusKeywords(`${enhancedTitle} ${enhancedDescription}`, [cleanCat, brand]);
  const slug = toSeoSlug(rawTitle || cleanCat || brand);
  const before = analyzeSeoCopy({ title: rawTitle, description: rawDesc, brand, lang });
  const after = analyzeSeoCopy({ title: enhancedTitle, description: enhancedDescription, brand, lang });

  return {
    title: enhancedTitle,
    description: enhancedDescription,
    slug,
    keywords,
    before,
    after,
  };
}

/**
 * Enhances a single storefront copy snippet inside the Visual Editor (heading, paragraph, or button).
 */
export function enhanceElementText(rawText, { kind = 'text', brand = 'trend-gr', lang = 'en' } = {}) {
  const lc = pickLocale(lang);
  const clean = cleanSpaces(rawText);
  if (!clean) {
    return kind === 'button' ? lc.ctaUpgrade : `${lc.titleFallback} – ${brand}`;
  }

  if (kind === 'button') {
    const titled = toTitleCase(clean, lang);
    if (titled.length <= 10) return `${titled} →`;
    return titled.slice(0, 36);
  }

  if (kind === 'heading') {
    const titled = toTitleCase(clean, lang);
    if (titled.length < 22) return `${titled} – ${lc.shortBenefit}`;
    return fitLength(titled, 62);
  }

  // Paragraph / promo text
  const polished = clean.charAt(0).toUpperCase() + clean.slice(1);
  if (polished.length < 60 && !polished.toLowerCase().includes(brand.toLowerCase())) {
    return `${polished.replace(/[.!\s]+$/, '')}. ${lc.valueHook}.`;
  }
  return fitLength(polished, 180);
}
