import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, ChevronRight, Globe2, Tag, Layers, Sparkles, ShieldCheck,
  HelpCircle, FileText, ArrowUpRight, Compass, Store, Package,
} from 'lucide-react';
import api from '../src/services/api';
import useLanguage from '../src/i18n/useLanguage';
import { usePageMeta } from '../src/i18n/seo';
import { LANGUAGES } from '../src/i18n/languages';
import { getText } from '../src/utils/product';
import { useSiteSettings } from '../src/settings/SiteSettingsContext';
import { SITE } from '../src/config/site';

// Professional Amazon-style Storefront Directory & HTML Sitemap (/sitemap).
// Lists every Trend Gr department, subcategory, live product count, shopping guide,
// legal page, and multilingual URL — with SiteNavigationElement + BreadcrumbList JSON-LD.

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'.split('');

function letterOf(name) {
  const ch = String(name || '').trim().charAt(0).toUpperCase();
  return /^[A-Z]$/.test(ch) ? ch : '#';
}

export default function SitemapPage() {
  const { t, lang } = useLanguage();
  const { settings } = useSiteSettings();
  const [categories, setCategories] = useState([]);
  const [productCounts, setProductCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeLetter, setActiveLetter] = useState('');

  const brand = settings.branding?.siteName?.trim() || SITE.name || 'trend-gr';
  const baseUrl = SITE.url || (typeof window !== 'undefined' ? window.location.origin : 'https://www.trend-gr.de');

  useEffect(() => {
    let alive = true;
    setLoading(true);
    Promise.all([
      api.get('/api/categories').catch(() => ({ data: [] })),
      api.get('/api/products?limit=250').catch(() => ({ data: { products: [] } })),
    ]).then(([catRes, prodRes]) => {
      if (!alive) return;
      const list = Array.isArray(catRes.data) ? catRes.data : catRes.data?.categories || [];
      setCategories(list.filter((c) => c && c.slug && c.isActive !== false && c.is_active !== false));

      const products = Array.isArray(prodRes.data) ? prodRes.data : prodRes.data?.products || [];
      const counts = {};
      for (const p of products) {
        const slug = p?.category;
        if (slug) counts[slug] = (counts[slug] || 0) + 1;
      }
      setProductCounts(counts);
      setLoading(false);
    });
    return () => { alive = false; };
  }, []);

  // Build Amazon-style Department Tree (top-level departments -> subcategories)
  const tree = useMemo(() => {
    const byId = new Map();
    for (const c of categories) {
      byId.set(c.id ?? c._id ?? c.slug, { ...c, children: [] });
    }
    const roots = [];
    for (const node of byId.values()) {
      if (node.parent_id != null && byId.has(node.parent_id)) {
        byId.get(node.parent_id).children.push(node);
      } else {
        roots.push(node);
      }
    }
    const sortByName = (a, b) =>
      String(getText(a.name, lang) || a.slug).localeCompare(String(getText(b.name, lang) || b.slug));
    roots.sort(sortByName);
    for (const root of roots) root.children.sort(sortByName);
    return roots;
  }, [categories, lang]);

  const filteredTree = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tree
      .map((dept) => {
        const deptName = String(getText(dept.name, lang) || dept.slug);
        const deptMatches = !q || deptName.toLowerCase().includes(q) || dept.slug.toLowerCase().includes(q);
        const matchingChildren = dept.children.filter((sub) => {
          const subName = String(getText(sub.name, lang) || sub.slug);
          return !q || subName.toLowerCase().includes(q) || sub.slug.toLowerCase().includes(q);
        });
        if (!deptMatches && matchingChildren.length === 0) return null;
        if (activeLetter && letterOf(deptName) !== activeLetter) return null;
        return {
          ...dept,
          displayName: deptName,
          children: deptMatches ? dept.children : matchingChildren,
        };
      })
      .filter(Boolean);
  }, [tree, query, activeLetter, lang]);

  const availableLetters = useMemo(() => {
    const set = new Set();
    for (const dept of tree) {
      set.add(letterOf(getText(dept.name, lang) || dept.slug));
    }
    return set;
  }, [tree, lang]);

  const totalProductsIndexed = useMemo(
    () => Object.values(productCounts).reduce((sum, n) => sum + n, 0),
    [productCounts],
  );

  const jsonLd = useMemo(() => {
    const navItems = tree.slice(0, 40).map((dept, i) => ({
      '@type': 'SiteNavigationElement',
      position: i + 1,
      name: getText(dept.name, lang) || dept.slug,
      url: `${baseUrl}/category/${encodeURIComponent(dept.slug)}`,
    }));
    return [
      {
        '@type': 'WebPage',
        '@id': `${baseUrl}/sitemap#webpage`,
        name: `${brand} Site Directory & All Categories`,
        url: `${baseUrl}/sitemap`,
        description: `Browse every department, category, deal hub, and customer service page on ${brand}.`,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t('nav.home', { defaultValue: 'Home' }), item: `${baseUrl}/` },
          { '@type': 'ListItem', position: 2, name: t('sitemap.title', { defaultValue: 'Site Directory & Sitemap' }) },
        ],
      },
      ...(navItems.length ? [{ '@type': 'ItemList', name: `${brand} Departments`, itemListElement: navItems }] : []),
    ];
  }, [tree, lang, baseUrl, brand, t]);

  usePageMeta({
    title: t('sitemap.metaTitle', { defaultValue: 'Site Directory & All Categories' }),
    description: t('sitemap.metaDescription', {
      defaultValue: `Explore all ${brand} departments, subcategories, special offers, and customer care pages in one organized directory.`,
    }),
    path: '/sitemap',
    jsonLd,
  });

  const shoppingCollections = [
    { to: '/shop', label: t('footer.allProducts', { defaultValue: 'All Products' }), desc: 'Browse our complete catalog' },
    { to: '/offers', label: t('footer.offersDeals', { defaultValue: 'Offers & Flash Deals' }), desc: 'Limited-time discounts & bundles' },
    { to: '/shop?sort=popular', label: t('footer.bestSelling', { defaultValue: 'Best Sellers' }), desc: 'Most-loved customer picks' },
    { to: '/shop?sort=newest', label: t('footer.newArrivals', { defaultValue: 'New Arrivals' }), desc: 'Latest additions to trend-gr' },
    { to: '/shop?sort=rating', label: t('footer.topRated', { defaultValue: 'Top Rated' }), desc: 'Highest-reviewed essentials' },
    { to: '/search', label: t('nav.search', { defaultValue: 'Catalog Search' }), desc: 'Find products by keyword or brand' },
  ];

  const customerCarePages = [
    { to: '/about', label: t('footer.aboutUs', { defaultValue: 'About Us' }) },
    { to: '/contact', label: t('footer.contactUs', { defaultValue: 'Contact & Support' }) },
    { to: '/faq', label: t('nav.faq', { defaultValue: 'FAQ & Help Center' }) },
    { to: '/shipping', label: t('footer.shippingPayment', { defaultValue: 'Shipping & Payment' }) },
    { to: '/withdrawal', label: t('footer.withdrawalPolicy', { defaultValue: 'Returns & Withdrawal Policy' }) },
    { to: '/terms', label: t('footer.terms', { defaultValue: 'Terms & Conditions' }) },
    { to: '/privacy', label: t('footer.privacy', { defaultValue: 'Privacy Policy' }) },
    { to: '/imprint', label: t('footer.imprint', { defaultValue: 'Legal Notice (Imprint)' }) },
  ];

  const offeredLangs = Array.isArray(settings.localization?.languages) && settings.localization.languages.length
    ? LANGUAGES.filter((l) => settings.localization.languages.includes(l.code))
    : LANGUAGES;

  return (
    <div className="bg-[var(--color-surface,#f6f7fb)] pb-16">
      {/* Amazon-style Directory Hero Banner */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1.5 text-xs text-slate-500">
            <Link to="/" className="hover:text-primary-600">{t('nav.home', { defaultValue: 'Home' })}</Link>
            <ChevronRight className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
            <span className="font-semibold text-slate-800">{t('sitemap.title', { defaultValue: 'Site Directory & All Categories' })}</span>
          </nav>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-primary-600">
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>{brand} Storefront Directory</span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {t('sitemap.heading', { defaultValue: 'Shop All Departments & Site Map' })}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {t('sitemap.subtitle', {
                  defaultValue: `Navigate every ${brand} department, subcategory, deal collection, and customer service guide — structured for fast discovery and search engine clarity.`,
                })}
              </p>
            </div>

            {/* Live Directory Metrics + Search */}
            <div className="w-full max-w-md space-y-3">
              <div className="relative">
                <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t('sitemap.searchPlaceholder', { defaultValue: 'Filter departments & subcategories…' })}
                  aria-label="Filter departments and subcategories"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pe-4 ps-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-primary-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <Layers className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
                  {tree.length} {t('sitemap.departments', { defaultValue: 'Departments' })}
                </span>
                <span aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                  <Tag className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
                  {categories.length} {t('sitemap.totalCategories', { defaultValue: 'Categories' })}
                </span>
                {totalProductsIndexed > 0 && (
                  <>
                    <span aria-hidden="true">•</span>
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <Package className="h-3.5 w-3.5 text-primary-600" aria-hidden="true" />
                      {totalProductsIndexed}+ {t('sitemap.products', { defaultValue: 'Active Products' })}
                    </span>
                  </>
                )}
                <a
                  href="/sitemap.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ms-auto inline-flex items-center gap-1 font-semibold text-primary-600 hover:underline"
                >
                  XML Sitemap <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* A-Z Department Jump Strip */}
          <div className="mt-6 flex flex-wrap items-center gap-1 border-t border-slate-100 pt-4" role="navigation" aria-label="Filter departments alphabetically">
            <button
              type="button"
              onClick={() => setActiveLetter('')}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                activeLetter === '' ? 'bg-primary-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t('common.all', { defaultValue: 'All' })}
            </button>
            {LETTERS.map((letter) => {
              const has = availableLetters.has(letter);
              const active = activeLetter === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={!has}
                  onClick={() => setActiveLetter(active ? '' : letter)}
                  className={`h-7 w-7 rounded-lg text-xs font-bold transition-colors ${
                    active
                      ? 'bg-primary-600 text-white'
                      : has
                        ? 'bg-slate-100 text-slate-700 hover:bg-primary-50 hover:text-primary-700'
                        : 'cursor-not-allowed text-slate-300'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <div className="container-page mt-8 space-y-10">
        {/* All Departments Directory Grid (Amazon-style) */}
        <section aria-labelledby="sitemap-departments-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="sitemap-departments-heading" className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <Store className="h-5 w-5 text-primary-600" aria-hidden="true" />
              {t('sitemap.allDepartments', { defaultValue: 'All Store Departments' })}
            </h2>
            {(query || activeLetter) && (
              <button
                type="button"
                onClick={() => { setQuery(''); setActiveLetter(''); }}
                className="text-xs font-semibold text-primary-600 hover:underline"
              >
                {t('common.reset', { defaultValue: 'Clear filter' })}
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-5" />
              ))}
            </div>
          ) : filteredTree.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                {t('sitemap.noMatch', { defaultValue: 'No departments match your current filter.' })}
              </p>
              <button
                type="button"
                onClick={() => { setQuery(''); setActiveLetter(''); }}
                className="mt-3 rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700"
              >
                Show all departments
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filteredTree.map((dept) => {
                const subCount = dept.children.reduce((acc, sub) => acc + (productCounts[sub.slug] || 0), 0);
                const directCount = productCounts[dept.slug] || 0;
                const totalCount = directCount + subCount;

                const subtitleText = dept.subtitle ? String(getText(dept.subtitle, lang) || '').trim() : '';
                const showSubtitle = Boolean(
                  subtitleText && subtitleText.toLowerCase() !== String(dept.displayName || '').trim().toLowerCase(),
                );

                return (
                  <article
                    key={dept.slug}
                    className="flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                      <Link
                        to={`/category/${encodeURIComponent(dept.slug)}`}
                        className="group inline-flex items-center gap-1.5 text-base font-extrabold text-slate-900 hover:text-primary-600"
                      >
                        <span>{dept.displayName}</span>
                        <ChevronRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-primary-600 rtl:rotate-180" aria-hidden="true" />
                      </Link>
                      {totalCount > 0 && (
                        <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600">
                          {totalCount}
                        </span>
                      )}
                    </div>

                    {showSubtitle && (
                      <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                        {subtitleText}
                      </p>
                    )}

                    <ul className="mt-3 flex-1 space-y-1.5 text-[13px]">
                      <li>
                        <Link
                          to={`/category/${encodeURIComponent(dept.slug)}`}
                          className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline"
                        >
                          <span>Shop all {dept.displayName}</span>
                        </Link>
                      </li>
                      {dept.children.map((sub) => {
                        const subName = getText(sub.name, lang) || sub.slug;
                        const c = productCounts[sub.slug] || 0;
                        return (
                          <li key={sub.slug} className="flex items-center justify-between gap-2">
                            <Link
                              to={`/category/${encodeURIComponent(sub.slug)}`}
                              className="truncate text-slate-600 transition-colors hover:text-primary-600 hover:underline"
                            >
                              {subName}
                            </Link>
                            {c > 0 && <span className="text-[11px] text-slate-400">({c})</span>}
                          </li>
                        );
                      })}
                    </ul>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Secondary Structured Sitemap Columns: Shopping Hubs, Care & Legal, Multilingual */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Featured Shopping Collections */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-900">
              <Sparkles className="h-4 w-4 text-primary-600" aria-hidden="true" />
              {t('sitemap.shoppingHubs', { defaultValue: 'Featured Shopping Hubs' })}
            </h2>
            <ul className="mt-4 divide-y divide-slate-100">
              {shoppingCollections.map((item) => (
                <li key={item.to} className="py-2.5 first:pt-0 last:pb-0">
                  <Link to={item.to} className="group flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 group-hover:text-primary-600">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-primary-600 rtl:rotate-180" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Care & Legal Directory */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-900">
              <ShieldCheck className="h-4 w-4 text-primary-600" aria-hidden="true" />
              {t('sitemap.helpAndLegal', { defaultValue: 'Customer Care & Legal' })}
            </h2>
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {customerCarePages.map((item) => (
                <li key={item.to}>
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-2 text-sm text-slate-700 transition-colors hover:text-primary-600 hover:underline"
                  >
                    <FileText className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* International Storefront Editions & Search Engine Feeds */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-slate-900">
              <Globe2 className="h-4 w-4 text-primary-600" aria-hidden="true" />
              {t('sitemap.international', { defaultValue: 'International Editions' })}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">
              Every {brand} category and product is indexed with full hreflang support across our regional store editions:
            </p>
            <ul className="mt-4 space-y-2">
              {offeredLangs.map((info) => (
                <li key={info.code}>
                  <a
                    href={`/?lang=${info.code}`}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-primary-200 hover:bg-primary-50/40 hover:text-primary-700"
                  >
                    <span>{info.name} ({info.code.toUpperCase()})</span>
                    <span className="text-[11px] font-mono text-slate-400">hreflang=&quot;{info.hreflang}&quot;</span>
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4 text-xs">
              <a
                href="/sitemap.xml"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:border-primary-300 hover:text-primary-700"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                sitemap.xml
              </a>
              <a
                href="/robots.txt"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:border-primary-300 hover:text-primary-700"
              >
                robots.txt
              </a>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
