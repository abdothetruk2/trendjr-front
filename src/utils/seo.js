// SEO title/description suggestions for the product form, written from the product's
// own data (name, brand, description, price) per language. Same rules as the bulk
// "Fill missing SEO texts" action (backend/utils/productSeo.js): short titles (60),
// short descriptions (155), brand named once, never overwrites the admin's own text.

export const SEO_TITLE_MAX = 60;
export const SEO_DESCRIPTION_MAX = 220; // ideal 155–250 chars, strictly <= 300

const oneLine = (value) => String(value ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const has = (value) => typeof value === "string" && value.trim() !== "";

// The longest SEO texts the API stores (backend productController: seo.title 120, seo.description 300)
export const SEO_TITLE_LIMIT = 120;
export const SEO_DESCRIPTION_LIMIT = 300;

// Cut at a word boundary, without a trailing separator
export function clip(text, max) {
  const s = String(text || "");
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  const at = cut.lastIndexOf(" ");
  return (at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,–—:·-]+$/, "");
}

function priceText(price) {
  const amount = Number(price);
  if (!Number.isFinite(amount) || amount <= 0) return "";
  try {
    return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(amount);
  } catch {
    return `${amount} EUR`;
  }
}

// "{name} – {brand}" (the brand only when the name does not already say it)
export function seoTitleFor({ name, brand }, lang) {
  const clean = oneLine(name?.[lang]);
  if (!clean) return null;
  const brandName = oneLine(brand);
  const title = brandName && !clean.toLowerCase().includes(brandName.toLowerCase())
    ? `${clean} – ${brandName}`
    : clean;
  return clip(title, SEO_TITLE_MAX) || null;
}

const DESC_WITH_BRAND = {
  en: (name, brand, base) => `${name} by ${brand}: ${base}`,
  de: (name, brand, base) => `${name} von ${brand}: ${base}`,
  fr: (name, brand, base) => `${name} de ${brand} : ${base}`,
  es: (name, brand, base) => `${name} de ${brand}: ${base}`,
  ar: (name, brand, base) => `${name} من ${brand}: ${base}`,
};
const DESC_FALLBACK = {
  en: (name, brand, price) => `Buy ${name}${brand ? ` by ${brand}` : ""} online${price ? ` for ${price}` : ""}.`,
  de: (name, brand, price) => `${name}${brand ? ` von ${brand}` : ""} online kaufen${price ? ` für ${price}` : ""}.`,
  fr: (name, brand, price) => `Achetez ${name}${brand ? ` de ${brand}` : ""} en ligne${price ? ` pour ${price}` : ""}.`,
  es: (name, brand, price) => `Compra ${name}${brand ? ` de ${brand}` : ""} en línea${price ? ` por ${price}` : ""}.`,
  ar: (name, brand, price) => `اشترِ ${name}${brand ? ` من ${brand}` : ""} عبر الإنترنت${price ? ` بسعر ${price}` : ""}.`,
};

// "{name} by {brand}: <first words of the description>", or a short buying sentence
export function seoDescriptionFor({ name, brand, description, price }, lang) {
  const clean = oneLine(name?.[lang]);
  if (!clean) return null;
  const brandName = oneLine(brand);
  const brandPart = brandName && !clean.toLowerCase().includes(brandName.toLowerCase()) ? brandName : "";
  const base = oneLine(description?.[lang]);
  const withBrand = DESC_WITH_BRAND[lang] || DESC_WITH_BRAND.en;
  const fallback = DESC_FALLBACK[lang] || DESC_FALLBACK.en;
  const text = base
    ? (brandPart ? withBrand(clean, brandPart, base) : `${clean}: ${base}`)
    : fallback(clean, brandPart, priceText(price));
  return clip(text, SEO_DESCRIPTION_MAX) || null;
}

// Languages where the product has a name but no SEO description yet: those are
// "required" before publishing (the admin either enhances them or publishes anyway).
export function missingSeoDescriptionLangs(form, langs) {
  return langs.filter((lang) => has(form?.name?.[lang]) && !has(form?.seoDescription?.[lang]));
}

// Languages where any SEO text (title or description) is still missing while a name
// exists: the Enhance button stays enabled for these, even when the descriptions
// (the publish gate) are already complete.
export function missingSeoLangs(form, langs) {
  return langs.filter((lang) => has(form?.name?.[lang])
    && (!has(form?.seoTitle?.[lang]) || !has(form?.seoDescription?.[lang])));
}

// Fill every empty SEO title/description that has a name to build on.
// Returns how many fields were filled. Existing texts are never overwritten.
export function enhanceSeo(form, langs) {
  const source = { name: form.name, brand: form.brand, description: form.description, price: form.price };
  const patch = { seoTitle: { ...form.seoTitle }, seoDescription: { ...form.seoDescription } };
  let filled = 0;
  for (const lang of langs) {
    if (!has(patch.seoTitle[lang])) {
      const title = seoTitleFor(source, lang);
      if (title) { patch.seoTitle[lang] = title; filled += 1; }
    }
    if (!has(patch.seoDescription[lang])) {
      const description = seoDescriptionFor(source, lang);
      if (description) { patch.seoDescription[lang] = description; filled += 1; }
    }
  }
  return { patch, filled };
}
