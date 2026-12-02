// Per-page SEO in the active language: <title>, meta description, Open Graph
// locale, canonical link and hreflang alternates (?lang=en|de|ar).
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
let defaults = { title: {}, description: {}, image: '', noindex: false, siteName: '' };
let lastPage = {};
const pick = (value) => (value && typeof value === 'object' ? value[currentLanguage()] || value.en || '' : '');
const siteName = () => defaults.siteName?.trim() || SITE.name;

const defaultTitle = () => pick(defaults.title) || i18n.t('seo.defaultTitle', { ns: 'common' });
const defaultDescription = () => pick(defaults.description) || i18n.t('seo.defaultDescription', { ns: 'common' });

export function setSeoDefaults(next) {
  defaults = { ...defaults, ...next };
  apply(lastPage);
}

function apply(page) {
  lastPage = page;
  const { title, description, image } = page;
  const fullTitle = title ? `${title} | ${siteName()}` : defaultTitle();
  const desc = description || defaultDescription();
  setMeta('name', 'robots', defaults.noindex ? 'noindex, nofollow' : '');
  document.title = fullTitle;
  setMeta('name', 'description', desc);
  setMeta('property', 'og:title', fullTitle);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:site_name', siteName());
  setMeta('property', 'og:locale', languageInfo(currentLanguage()).locale.split('-u-')[0].replace('-', '_'));
  setMeta('property', 'og:image', image || defaults.image || '');
}

// Plain-text summary for meta descriptions
export const toMetaDescription = (text, max = 160) => {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
};

// usePageMeta({ title, description }) - leaves the defaults back when the page closes
export function usePageMeta({ title = '', description = '', image = '' } = {}) {
  const lang = currentLanguage();
  useEffect(() => {
    apply({ title, description, image });
    return () => apply({});
  }, [title, description, image, lang]);
}

// Canonical + hreflang alternates for the current URL (rendered once in each layout), for
// the languages the store offers. The address without ?lang= is the store's main language.
// localization: settings.localization (Admin > Currency & language)
export function useAlternateLinks(localization) {
  const { pathname, search } = useLocation();
  const lang = currentLanguage();
  const { languages, main } = storeLanguages(localization);
  const offered = languages.join(',');
  useEffect(() => {
    const base = SITE.url || window.location.origin;
    const params = new URLSearchParams(search);
    params.delete('lang');
    const urlFor = (code) => {
      const p = new URLSearchParams(params);
      if (code) p.set('lang', code);
      const qs = p.toString();
      return `${base}${pathname}${qs ? `?${qs}` : ''}`;
    };
    setLink('link[rel="canonical"]', { rel: 'canonical', href: urlFor(lang === main ? '' : lang) });
    const shown = LANGUAGES.filter(({ code }) => offered.split(',').includes(code));
    document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => {
      const code = el.getAttribute('hreflang');
      if (code !== 'x-default' && !shown.some((l) => l.hreflang === code)) el.remove();
    });
    shown.forEach(({ code, hreflang }) => {
      setLink(`link[rel="alternate"][hreflang="${hreflang}"]`, { rel: 'alternate', hreflang, href: urlFor(code) });
    });
    setLink('link[rel="alternate"][hreflang="x-default"]', { rel: 'alternate', hreflang: 'x-default', href: urlFor('') });
  }, [pathname, search, lang, offered, main]);
}
