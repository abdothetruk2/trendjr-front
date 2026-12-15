// Per-page SEO in the active language: <title>, meta description, robots, Open Graph,
// canonical link and hreflang alternates (?lang=en|de|ar|fr|es).
//
// The API writes the same tags into the page's HTML before the app starts, for search engines
// and link previews (backend/controllers/seoPageController.js, along with the structured data
// in script#seo-jsonld): keep the two in step. The app keeps the tags up to date while the
// visitor browses.
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import i18n, { currentLanguage } from './index';
import { LANGUAGES, languageInfo, storeLanguages } from './languages';
import { SITE } from '../config/site';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setLink(selector, attrs) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('link');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
}

// Store-wide defaults from Admin > Appearance > Store info (set by SiteSettingsProvider)
let defaults = { title: {}, description: {}, image: '', noindex: false, siteName: '', googleSiteVerification: '' };
let lastPage = {};
// The address shown and the store's languages (set by useAlternateLinks)
let place = null;
const pick = (value) => (value && typeof value === 'object' ? value[currentLanguage()] || value.en || '' : '');
const normalizeBrand = (name) => (!name || /^\s*t?rend\s?-?gr\s*$/i.test(name) ? SITE.name : name.trim());
const siteName = () => normalizeBrand(defaults.siteName);

const DEFAULT_SHARE_IMAGE_PATH = '/assets/aistudio/WhatsApp_Image_2026-12-14_at_8.43.34_PM_4817c900.jpeg';
const INDEX_ROBOTS = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

const defaultTitle = () => {
  const custom = pick(defaults.title).trim();
  const brand = siteName();
  // Avoid collapsing the homepage <title> to just the bare brand name (e.g. "trend-gr")
  if (custom && custom.toLowerCase() !== brand.toLowerCase() && custom.length >= 16) return custom;
  return i18n.t('seo.defaultTitle', { ns: 'common' }) || `${brand} – Electronics, Skincare, Toys & Home Essentials`;
};
const defaultDescription = () => pick(defaults.description) || i18n.t('seo.defaultDescription', { ns: 'common' });

function fallbackOgImage() {
  const base = SITE.url || (typeof window !== 'undefined' ? window.location.origin : '');
  return base ? `${base.replace(/\/$/, '')}${DEFAULT_SHARE_IMAGE_PATH}` : DEFAULT_SHARE_IMAGE_PATH;
}

export function setSeoDefaults(next) {
  defaults = { ...defaults, ...next };
  apply(lastPage);
}

function applyJsonLd(graph, disabled) {
  const existing = document.getElementById('seo-jsonld');
  if (disabled || !graph) {
    if (disabled || (place && entryPath !== null && place.pathname !== entryPath)) {
      existing?.remove();
    }
    return;
  }
  const list = Array.isArray(graph) ? graph.filter(Boolean) : [graph];
  if (!list.length) return;
  let el = existing;
  if (!el) {
    el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = 'seo-jsonld';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': list });
}

function apply(page) {
  lastPage = page;
  const { title, description, image, type, jsonLd } = page;
  const fullTitle = title ? `${title} | ${siteName()}` : defaultTitle();
  const rawDesc = description || defaultDescription();
  const desc = toMetaDescription(rawDesc, 158);
  const noindex = Boolean(defaults.noindex || page.noindex);
  setMeta('name', 'robots', noindex ? 'noindex, nofollow' : INDEX_ROBOTS);
  const gsc = typeof defaults.googleSiteVerification === 'string' ? defaults.googleSiteVerification.trim() : '';
  setMeta('name', 'google-site-verification', /^[A-Za-z0-9_-]{10,120}$/.test(gsc) ? gsc : '');
  document.title = fullTitle;
  setMeta('name', 'description', desc);
  setMeta('property', 'og:type', type || 'website');
  setMeta('property', 'og:title', fullTitle);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:site_name', siteName());
  setMeta('property', 'og:locale', languageInfo(currentLanguage()).locale.split('-u-')[0].replace('-', '_'));
  // og:locale:alternate for the other offered languages (as the API writes them; kept
  // from the server page until the layout has told us the offered languages)
  if (place) {
    document.head.querySelectorAll('meta[property="og:locale:alternate"]').forEach((el) => el.remove());
    for (const info of LANGUAGES.filter((l) => place.languages.includes(l.code) && l.code !== currentLanguage())) {
      const el = document.createElement('meta');
      el.setAttribute('property', 'og:locale:alternate');
      el.setAttribute('content', info.locale.split('-u-')[0].replace('-', '_'));
      document.head.appendChild(el);
    }
  }
  const ogImage = image || defaults.image || fallbackOgImage();
  setMeta('property', 'og:image', ogImage);
  setMeta('property', 'og:image:alt', ogImage ? fullTitle : '');
  setMeta('name', 'twitter:card', ogImage ? 'summary_large_image' : 'summary');
  setMeta('name', 'twitter:title', fullTitle);
  setMeta('name', 'twitter:description', desc);
  setMeta('name', 'twitter:image', ogImage);
  applyJsonLd(jsonLd, noindex);
  applyLinks();
}

// Plain-text summary for meta descriptions (Google 120–160 char SERP sweet spot)
export const toMetaDescription = (text, max = 158) => {
  const limit = Math.min(300, Math.max(50, Number(max) || 158));
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > limit ? `${clean.slice(0, limit - 1).trimEnd()}…` : clean;
};

// usePageMeta({ title, description, image, path, type, noindex, jsonLd }) - leaves the defaults back
// when the page closes.
export function usePageMeta({ title = '', description = '', image = '', path = '', type = '', noindex = false, jsonLd = null } = {}) {
  const lang = currentLanguage();
  const jsonLdKey = jsonLd ? JSON.stringify(jsonLd) : '';
  useEffect(() => {
    apply({ title, description, image, path, type, noindex, jsonLd });
    return () => apply({});
  }, [title, description, image, path, type, noindex, jsonLdKey, lang]); // eslint-disable-line react-hooks/exhaustive-deps
}

// The ?lang= the page was opened with (read before main.jsx takes it out of the address bar)
const ENTRY_LANG = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('lang') : null;

// Canonical link, hreflang alternates and og:url for the address shown, for the languages the
// store offers. Each language has its own address (?lang=xx); the address without ?lang= is
// the x-default one, shown in the visitor's own language. Every language address is its own
// canonical: a page opened with ?lang=de says ?lang=de, one opened without says so too (a
// canonical pointing at another language version tells search engines to drop this one).
// The address that counts is the page's own path (/category/x for /shop?category=x) with
// ?page= beyond the first; sorting, filters and tracking parameters are left out
// (canonicalPath in seoPageController.js). A page that does not exist gets none of them.
function applyLinks() {
  if (!place) return;
  const { pathname, search, languages } = place;
  const lang = currentLanguage();
  if (defaults.noindex || lastPage.noindex) {
    document.head.querySelectorAll('link[rel="canonical"], link[rel="alternate"][hreflang]').forEach((el) => el.remove());
    setMeta('property', 'og:url', '');
    return;
  }
  const params = new URLSearchParams(search);
  const category = params.get('category');
  let path = lastPage.path || pathname;
  if (!lastPage.path && pathname === '/shop' && category && category !== 'all') path = `/category/${encodeURIComponent(category)}`;
  const number = Number.parseInt(params.get('page'), 10);
  const query = number > 1 ? `?page=${number}` : '';
  const base = SITE.url || window.location.origin;
  const urlFor = (code) => `${base}${path}${query}${code ? `${query ? '&' : '?'}lang=${code}` : ''}`;
  const shown = LANGUAGES.filter(({ code }) => languages.includes(code));
  const explicit = ENTRY_LANG && ENTRY_LANG === lang && shown.some(({ code }) => code === lang) ? lang : '';
  setLink('link[rel="canonical"]', { rel: 'canonical', href: urlFor(explicit) });
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => {
    const code = el.getAttribute('hreflang');
    if (code !== 'x-default' && !shown.some((l) => l.hreflang === code)) el.remove();
  });
  shown.forEach(({ code, hreflang }) => {
    setLink(`link[rel="alternate"][hreflang="${hreflang}"]`, { rel: 'alternate', hreflang, href: urlFor(code) });
  });
  setLink('link[rel="alternate"][hreflang="x-default"]', { rel: 'alternate', hreflang: 'x-default', href: urlFor('') });
  setMeta('property', 'og:url', urlFor(explicit));
}

// The first address the app showed: the structured data the API wrote into the page
// (script#seo-jsonld) describes it, and only it
let entryPath = null;

// Rendered once in the store layout. localization: settings.localization (Admin > Currency & language)
export function useAlternateLinks(localization) {
  const { pathname, search } = useLocation();
  const lang = currentLanguage();
  const { languages } = storeLanguages(localization);
  const offered = languages.join(',');
  useEffect(() => {
    if (entryPath === null) entryPath = pathname;
    else if (pathname !== entryPath && !lastPage.jsonLd) document.getElementById('seo-jsonld')?.remove();
    place = { pathname, search, languages: offered.split(',') };
    applyLinks();
  }, [pathname, search, lang, offered]);
}
