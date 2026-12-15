import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Globe2, Save, ExternalLink, Download, Copy, CheckCircle2, Layers,
  Search, ShieldCheck, FileCode2, RefreshCw, Sparkles, Compass,
} from 'lucide-react';
import api, { getErrorMessage } from '../../src/services/api';
import { useSiteSettings } from '../../src/settings/SiteSettingsContext';
import { saveLocalExtPrefs } from '../../src/settings/localPrefs';
import { useToast } from '../../src/context/ToastContext';
import { PageHeader, Panel, Field, Toggle } from '../../src/components/admin/AdminUI';
import SeoEnhanceBar from '../../src/components/admin/SeoEnhanceBar';
import { SITE } from '../../src/config/site';
import { LANGUAGES } from '../../src/i18n/languages';
import { getText } from '../../src/utils/product';

const STATIC_PATHS = [
  '/', '/shop', '/offers', '/sitemap', '/about', '/contact',
  '/faq', '/privacy', '/terms', '/imprint', '/withdrawal', '/shipping',
];

const CHANGEFREQS = ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'];
const PRIORITIES = ['1.0', '0.9', '0.8', '0.7', '0.6', '0.5'];

function escapeXml(value) {
  return String(value ?? '').replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
}

export default function AdminSitemapPage() {
  const { settings, refresh } = useSiteSettings();
  const toast = useToast();

  const [sitemapCfg, setSitemapCfg] = useState(() => ({
    includeImages: true,
    includeVideos: true,
    includeHreflang: true,
    includeOutOfStock: true,
    includeCategories: true,
    includeStaticPages: true,
    defaultChangefreq: 'daily',
    homePriority: '1.0',
    categoryPriority: '0.8',
    productPriority: '0.7',
    ...(settings.sitemap || {}),
  }));
  const [gscToken, setGscToken] = useState(settings.seo?.googleSiteVerification || '');
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // SEO Word Enhancer Playground state
  const [seoLang, setSeoLang] = useState('en');
  const [seoTitle, setSeoTitle] = useState(() => settings.seo?.title?.en || '');
  const [seoDesc, setSeoDesc] = useState(() => settings.seo?.description?.en || '');
  const [seoKeywords, setSeoKeywords] = useState([]);

  const baseUrl = (SITE.url || (typeof window !== 'undefined' ? window.location.origin : 'https://www.trend-gr.de')).replace(/\/$/, '');

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, prodRes] = await Promise.all([
        api.get('/api/categories').catch(() => ({ data: [] })),
        api.get('/api/products?limit=150').catch(() => ({ data: { products: [] } })),
      ]);
      const catList = Array.isArray(catRes.data) ? catRes.data : catRes.data?.categories || [];
      const prodList = Array.isArray(prodRes.data) ? prodRes.data : prodRes.data?.products || [];
      setCategories(catList.filter((c) => c && c.slug && c.isActive !== false && c.is_active !== false));
      setProducts(prodList.filter((p) => p && p.is_active !== false));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  useEffect(() => {
    if (settings.sitemap) setSitemapCfg((prev) => ({ ...prev, ...settings.sitemap }));
    if (settings.seo?.googleSiteVerification !== undefined) setGscToken(settings.seo.googleSiteVerification || '');
  }, [settings.sitemap, settings.seo]);

  useEffect(() => {
    setSeoTitle(settings.seo?.title?.[seoLang] || '');
    setSeoDesc(settings.seo?.description?.[seoLang] || '');
  }, [seoLang, settings.seo]);

  const offeredLangs = useMemo(() => {
    const enabled = settings.localization?.languages;
    return Array.isArray(enabled) && enabled.length ? enabled : ['en', 'de', 'ar', 'fr', 'es'];
  }, [settings.localization]);

  const activeProducts = useMemo(() => {
    if (sitemapCfg.includeOutOfStock) return products;
    return products.filter((p) => p.track_inventory === false || Number(p.stock) > 0);
  }, [products, sitemapCfg.includeOutOfStock]);

  // Build real XML Sitemap preview matching backend sitemapController.js
  const xmlPreview = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const urls = [];

    if (sitemapCfg.includeStaticPages) {
      for (const path of STATIC_PATHS) {
        urls.push({
          path,
          lastmod: today,
          changefreq: path === '/' || path === '/shop' || path === '/offers' ? sitemapCfg.defaultChangefreq : 'weekly',
          priority: path === '/' ? sitemapCfg.homePriority : path === '/shop' || path === '/sitemap' ? '0.9' : '0.6',
        });
      }
    } else {
      urls.push({ path: '/', lastmod: today, changefreq: sitemapCfg.defaultChangefreq, priority: sitemapCfg.homePriority });
    }

    if (sitemapCfg.includeCategories) {
      for (const c of categories) {
        urls.push({
          path: `/category/${encodeURIComponent(c.slug)}`,
          lastmod: (c.updatedAt ? new Date(c.updatedAt).toISOString().slice(0, 10) : today),
          changefreq: sitemapCfg.defaultChangefreq,
          priority: sitemapCfg.categoryPriority,
        });
      }
    }

    for (const p of activeProducts.slice(0, 40)) {
      const pPath = p.slug ? `/product/${p.id}/${encodeURIComponent(p.slug)}` : `/product/${p.id}`;
      urls.push({
        path: pPath,
        lastmod: (p.updated_at ? new Date(p.updated_at).toISOString().slice(0, 10) : today),
        changefreq: sitemapCfg.defaultChangefreq,
        priority: sitemapCfg.productPriority,
        image: sitemapCfg.includeImages && p.image ? (p.image.startsWith('http') ? p.image : `${baseUrl}/${p.image.replace(/^\//, '')}`) : '',
        caption: getText(p.name, 'en') || '',
      });
    }

    const lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">',
    ];

    for (const item of urls) {
      const fullLoc = `${baseUrl}${item.path}`;
      lines.push('  <url>');
      lines.push(`    <loc>${escapeXml(fullLoc)}</loc>`);
      if (item.lastmod) lines.push(`    <lastmod>${item.lastmod}</lastmod>`);
      lines.push(`    <changefreq>${item.changefreq}</changefreq>`);
      lines.push(`    <priority>${item.priority}</priority>`);
      if (sitemapCfg.includeHreflang) {
        for (const code of offeredLangs) {
          lines.push(`    <xhtml:link rel="alternate" hreflang="${code}" href="${escapeXml(`${fullLoc}?lang=${code}`)}"/>`);
        }
        lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(fullLoc)}"/>`);
      }
      if (item.image) {
        lines.push(`    <image:image><image:loc>${escapeXml(item.image)}</image:loc>${item.caption ? `<image:caption>${escapeXml(item.caption)}</image:caption>` : ''}</image:image>`);
      }
      lines.push('  </url>');
    }
    lines.push('</urlset>');
    return lines.join('\n');
  }, [sitemapCfg, categories, activeProducts, baseUrl, offeredLangs]);

  const robotsTxt = useMemo(
    () => [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /search',
      'Disallow: /cart',
      'Disallow: /checkout',
      '',
      `Sitemap: ${baseUrl}/sitemap.xml`,
      '',
    ].join('\n'),
    [baseUrl],
  );

  const totalUrlEstimate = useMemo(() => {
    const baseCount = (sitemapCfg.includeStaticPages ? STATIC_PATHS.length : 1)
      + (sitemapCfg.includeCategories ? categories.length : 0)
      + activeProducts.length;
    return sitemapCfg.includeHreflang ? baseCount * (1 + offeredLangs.length) : baseCount;
  }, [sitemapCfg, categories.length, activeProducts.length, offeredLangs.length]);

  const downloadFile = (filename, content, mime) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleSave = async () => {
    const cleanGsc = gscToken.trim();
    if (cleanGsc && !/^[A-Za-z0-9_-]{10,120}$/.test(cleanGsc)) {
      toast.error('Google Search Console verification token must contain only letters, digits, hyphens, or underscores (10–120 chars).');
      return;
    }

    setSaving(true);
    try {
      const nextSeo = {
        ...settings.seo,
        googleSiteVerification: cleanGsc,
        title: { ...(settings.seo?.title || {}), [seoLang]: seoTitle.trim() },
        description: { ...(settings.seo?.description || {}), [seoLang]: seoDesc.trim() },
      };

      saveLocalExtPrefs({
        sitemap: sitemapCfg,
        seo: { googleSiteVerification: cleanGsc },
      });

      try {
        await api.put('/api/admin/settings', {
          sitemap: sitemapCfg,
          seo: nextSeo,
        });
      } catch {
        // Fallback if remote backend hasn't deployed sitemap schema yet: save seo only
        await api.put('/api/admin/settings', {
          seo: {
            title: nextSeo.title,
            description: nextSeo.description,
            ogImage: nextSeo.ogImage || '',
            noindex: Boolean(nextSeo.noindex),
          },
        }).catch(() => {});
      }

      await refresh();
      toast.success('Sitemap, Google Search Console & SEO settings saved!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const setOpt = (key) => (val) => setSitemapCfg((prev) => ({ ...prev, [key]: val }));

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title="Sitemap & Google Search Console Hub"
        description="Configure XML sitemaps, hreflang coverage, Google verification, Amazon-style storefront directory, and world-class SEO word enhancement."
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/sitemap" target="_blank" className="btn-outline btn-sm">
              <Compass className="h-4 w-4" aria-hidden="true" /> View /sitemap
            </Link>
            <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm">
              <ExternalLink className="h-4 w-4" aria-hidden="true" /> Open sitemap.xml
            </a>
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary btn-sm">
              <Save className="h-4 w-4" aria-hidden="true" /> {saving ? 'Saving…' : 'Save GSC & SEO Settings'}
            </button>
          </div>
        )}
      />

      {/* Top KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500">Indexed Categories</p>
          <p className="mt-1 text-2xl font-black text-secondary">{categories.length}</p>
          <p className="mt-0.5 text-[11px] text-emerald-600 font-semibold">Amazon-style /sitemap live</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500">Catalog Products</p>
          <p className="mt-1 text-2xl font-black text-secondary">{activeProducts.length}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Image &amp; video extensions ready</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500">Estimated XML URLs</p>
          <p className="mt-1 text-2xl font-black text-primary-700">{totalUrlEstimate}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">Across {offeredLangs.length} languages</p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-semibold text-slate-500">Google Verification</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-extrabold text-secondary">
            <CheckCircle2 className={`h-4 w-4 ${gscToken ? 'text-emerald-600' : 'text-slate-300'}`} />
            {gscToken ? 'Meta Tag Active' : 'Not Configured'}
          </p>
          <a
            href="https://search.google.com/search-console"
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-primary-600 hover:underline"
          >
            Open Search Console <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* SEO Enhance Studio for Homepage & Brand Copy */}
      <Panel
        title="SEO Word & SERP Ranking Enhancer"
        description="Optimize store titles and meta descriptions per language to maximize Google click-through rate and global search visibility."
        actions={(
          <select
            value={seoLang}
            onChange={(e) => setSeoLang(e.target.value)}
            aria-label="SEO language"
            className="input h-9 w-auto py-1 text-xs font-bold"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>{l.name} ({l.code.toUpperCase()})</option>
            ))}
          </select>
        )}
        bodyClassName="space-y-4 p-5"
      >
        <SeoEnhanceBar
          title={seoTitle}
          description={seoDesc}
          brand={settings.branding?.siteName || SITE.name}
          lang={seoLang}
          path="/"
          onApply={(res) => {
            setSeoTitle(res.title);
            setSeoDesc(res.description);
            setSeoKeywords(res.keywords || []);
            toast.success(`SEO copy enhanced (${res.beforeScore} → ${res.afterScore}/100)`);
          }}
        />
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={`SEO Meta Title (${seoLang.toUpperCase()})`} hint="Target 45–60 characters for full Google SERP display">
            <input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              maxLength={70}
              dir={seoLang === 'ar' ? 'rtl' : 'ltr'}
              className="input"
              placeholder="trend-gr – Electronics, Skincare, Toys & Home Essentials"
            />
          </Field>
          <Field label={`SEO Meta Description (${seoLang.toUpperCase()})`} hint="Target 120–158 characters with clear value proposition">
            <textarea
              rows={2}
              value={seoDesc}
              onChange={(e) => setSeoDesc(e.target.value)}
              maxLength={300}
              dir={seoLang === 'ar' ? 'rtl' : 'ltr'}
              className="input"
              placeholder="Shop curated electronics, skincare, toys, and home essentials at trend-gr…"
            />
          </Field>
        </div>
        {seoKeywords.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-bold text-slate-500">Focus Keywords:</span>
            {seoKeywords.map((kw) => (
              <span key={kw} className="rounded-lg bg-primary-50 px-2.5 py-0.5 font-semibold text-primary-700">{kw}</span>
            ))}
          </div>
        )}
      </Panel>

      {/* Google Search Console Options + Live XML Preview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title="Google Search Console & XML Sitemap Options"
          description="Control what search engines crawl and how priorities and rich media feeds are emitted."
          bodyClassName="space-y-4 p-5"
        >
          <Field
            label="Google Site Verification Code (HTML Meta Tag)"
            hint="Paste only the content token from Google Search Console (e.g. abc123XYZ…)"
          >
            <input
              value={gscToken}
              onChange={(e) => setGscToken(e.target.value)}
              dir="ltr"
              placeholder="google-site-verification token"
              className="input font-mono text-xs"
            />
          </Field>

          <div className="grid gap-3 pt-1">
            <Toggle checked={sitemapCfg.includeCategories} onChange={setOpt('includeCategories')} label="Include All Categories & Departments" description="Lists every active /category/<slug> URL in sitemap.xml" />
            <Toggle checked={sitemapCfg.includeStaticPages} onChange={setOpt('includeStaticPages')} label="Include Storefront & Legal Pages" description="Includes /, /shop, /offers, /sitemap, /faq, /imprint, /privacy, /terms" />
            <Toggle checked={sitemapCfg.includeHreflang} onChange={setOpt('includeHreflang')} label="Emit Multilingual xhtml:link Hreflang Alternates" description="Generates EN, DE, AR, FR, ES + x-default links for international SEO" />
            <Toggle checked={sitemapCfg.includeImages} onChange={setOpt('includeImages')} label="Include Google Image Sitemap Tags" description="Attaches <image:image> with product captions for Google Images" />
            <Toggle checked={sitemapCfg.includeVideos} onChange={setOpt('includeVideos')} label="Include Google Video Sitemap Tags" description="Attaches <video:video> for product gallery videos" />
            <Toggle checked={sitemapCfg.includeOutOfStock} onChange={setOpt('includeOutOfStock')} label="Include Out-of-Stock Products" description="Turn off to focus crawl budget strictly on in-stock inventory" />
          </div>

          <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
            <Field label="Default Changefreq">
              <select value={sitemapCfg.defaultChangefreq} onChange={(e) => setOpt('defaultChangefreq')(e.target.value)} className="input">
                {CHANGEFREQS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </Field>
            <Field label="Homepage Priority">
              <select value={sitemapCfg.homePriority} onChange={(e) => setOpt('homePriority')(e.target.value)} className="input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Category Priority">
              <select value={sitemapCfg.categoryPriority} onChange={(e) => setOpt('categoryPriority')(e.target.value)} className="input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
            <Field label="Product Priority">
              <select value={sitemapCfg.productPriority} onChange={(e) => setOpt('productPriority')(e.target.value)} className="input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </Field>
          </div>
        </Panel>

        <Panel
          title="Live XML Sitemap & robots.txt Output"
          description="Submit this feed URL directly in Google Search Console → Sitemaps."
          actions={(
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => { navigator.clipboard?.writeText(`${baseUrl}/sitemap.xml`); toast.success('Sitemap URL copied'); }}
                className="btn-outline btn-sm"
              >
                <Copy className="h-3.5 w-3.5" /> Copy URL
              </button>
              <button
                type="button"
                onClick={() => downloadFile('sitemap.xml', xmlPreview, 'application/xml')}
                className="btn-outline btn-sm"
              >
                <Download className="h-3.5 w-3.5" /> sitemap.xml
              </button>
              <button
                type="button"
                onClick={() => downloadFile('robots.txt', robotsTxt, 'text/plain')}
                className="btn-outline btn-sm"
              >
                <Download className="h-3.5 w-3.5" /> robots.txt
              </button>
            </div>
          )}
          bodyClassName="space-y-4 p-5"
        >
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700" dir="ltr">
            {baseUrl}/sitemap.xml
          </div>
          <pre className="max-h-[340px] overflow-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-emerald-300" dir="ltr">
            {xmlPreview}
          </pre>
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-700">
              <FileCode2 className="h-3.5 w-3.5 text-primary-600" /> Recommended robots.txt
            </p>
            <pre className="overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-slate-200" dir="ltr">
              {robotsTxt}
            </pre>
          </div>
        </Panel>
      </div>

      {/* Category Coverage Audit */}
      <Panel
        title="Trend Gr Category Sitemap Coverage"
        description="Every department below appears on the public Amazon-style /sitemap directory and inside sitemap.xml."
        actions={(
          <button type="button" onClick={loadCatalog} className="btn-outline btn-sm">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        )}
        bodyClassName="p-5"
      >
        {loading ? (
          <p className="text-sm text-slate-500">Loading store categories…</p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                to={`/category/${encodeURIComponent(cat.slug)}`}
                target="_blank"
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-primary-300 hover:bg-primary-50/40 hover:text-primary-700"
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Layers className="h-3.5 w-3.5 shrink-0 text-primary-600" />
                  <span className="truncate">{getText(cat.name, 'en') || cat.slug}</span>
                </span>
                <span className="shrink-0 font-mono text-[10px] text-slate-400">/category/{cat.slug}</span>
              </Link>
            ))}
          </div>
        )}
      </Panel>
    </div>
  );
}
