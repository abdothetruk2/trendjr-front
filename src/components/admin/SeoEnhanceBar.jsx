import React, { useMemo } from 'react';
import { Sparkles, CheckCircle2, Globe2, TrendingUp } from 'lucide-react';
import { analyzeSeoCopy, enhanceSeoCopy } from '../../utils/seoEnhancer';
import { SITE } from '../../config/site';

/**
 * Reusable SEO Enhance widget with live 0–100 SERP score, Google snippet preview,
 * focus keyword extraction, and one-click word/copy optimization.
 */
export default function SeoEnhanceBar({
  title = '',
  description = '',
  category = '',
  brand = SITE.name || 'trend-gr',
  lang = 'en',
  path = '/',
  onApply,
  compact = false,
}) {
  const analysis = useMemo(
    () => analyzeSeoCopy({ title, description, lang }),
    [title, description, lang],
  );

  const handleEnhance = () => {
    const result = enhanceSeoCopy({
      title,
      description,
      category,
      brand,
      lang,
    });
    onApply?.(result);
  };

  const scoreTone = analysis.score >= 85
    ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
    : analysis.score >= 60
      ? 'bg-amber-100 text-amber-800 border-amber-200'
      : 'bg-rose-100 text-rose-800 border-rose-200';

  const displayUrl = `${(SITE.url || 'https://www.trend-gr.de').replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
  const previewTitle = (title || '').trim() || `${brand} – Shop Best Deals Online`;
  const previewDesc = (description || '').trim() || `Discover curated essentials at ${brand} with fast 2–4 day shipping across Europe.`;

  return (
    <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-purple-50/40 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-xl bg-amber-500 text-white shadow-xs">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-extrabold text-slate-900">Google SERP Optimizer &amp; Word Enhancer</p>
            <p className="text-[11px] text-slate-500">
              Title: {analysis.titleLength}/60 chars · Meta: {analysis.descriptionLength}/158 chars
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-extrabold ${scoreTone}`}>
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            SEO {analysis.score}/100
          </span>
          <button
            type="button"
            onClick={handleEnhance}
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition-colors hover:bg-primary-700"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>SEO Enhance</span>
          </button>
        </div>
      </div>

      {!compact && (
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Globe2 className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span className="truncate font-mono">{displayUrl}</span>
          </div>
          <p className="mt-1 truncate text-[15px] font-semibold text-[#1a0dab]">{previewTitle}</p>
          <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600">{previewDesc}</p>
        </div>
      )}

      {analysis.tips?.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 text-[11px] text-slate-600">
          {analysis.tips.slice(0, 3).map((tip) => (
            <li key={tip} className="rounded-md bg-white/90 px-2 py-0.5 border border-slate-200">
              {tip}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
