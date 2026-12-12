import React, { useEffect, useId, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Sparkles, Wand2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { Flag } from '../LanguageSwitcher';
import { LANGUAGES } from '../../i18n/languages';
import useLanguage from '../../i18n/useLanguage';

// Multilingual fields ({ en, de, ar, fr, es }) for products and categories.
//
//   fields:   [{ key, label, multiline, maxLength, required, placeholder, hint }]
//   values:   { [key]: { en, de, ar, fr, es } }
//   onChange(key, lang, value)
//   drafts:   Set of "key.lang" filled by AI and not reviewed yet
//   onDrafts(nextSet)
//   sourceVersion, sourceLang: text set from outside (e.g. "Fill from a product page"): each
//             new version shows that language's tab, and the text is auto-translated
//             like typed text
//
// Each language has its own tab with a "missing" indicator. A product may be written in
// Arabic first: every field is translated FROM the first language that has text
// (English, else Arabic, else the first filled language) into the empty languages.
// Machine translation (Claude, DeepL, or a free service when no API key is set) only
// fills EMPTY fields (existing translations are never overwritten) and marks them as
// drafts until the admin edits them or marks them as reviewed. With "Auto-translate"
// on, it runs by itself shortly after the source text changes, and refreshes drafts
// whose source changed.

export const LANGS = LANGUAGES.map((l) => l.code);
// A field is translated from the first of these languages that has text
const SOURCE_PRIORITY = ['en', 'ar'];
const SOURCE_ORDER = [...SOURCE_PRIORITY, ...LANGS.filter((code) => !SOURCE_PRIORITY.includes(code))];
export const emptyLocalized = () => Object.fromEntries(LANGS.map((code) => [code, '']));
export const toLocalized = (value) => Object.fromEntries(LANGS.map((code) => [
  code,
  typeof value === 'string' ? (code === 'en' ? value : '') : value?.[code] || '',
]));

// The language a field is translated from: English when written, else Arabic, else the
// first language with text (a product may be written in Arabic first). Null when empty.
export function fieldSource(values, key) {
  const entry = values?.[key];
  if (!entry || typeof entry !== 'object') return null;
  return SOURCE_ORDER.find((lang) => typeof entry[lang] === 'string' && entry[lang].trim()) || null;
}

// "name.de" style keys of the fields that are empty in a language while another
// language already has the text (i.e. what translating would fill in)
export function missingTranslations(fields, values, lang) {
  return fields.filter((f) => {
    if (f.translate === false) return false;
    if (values[f.key]?.[lang]?.trim()) return false;
    const from = fieldSource(values, f.key);
    return Boolean(from) && from !== lang;
  }).map((f) => f.key);
}

export const AUTO_KEY = 'trendgr_autotranslate'; // "off" when the admin turned auto-translate off

// Is translation available on the server, and which service? (asked once per page load)
let aiStatus = null;
// After the translation key changes (Admin > Sign-in & services)
export function resetTranslationStatus() {
  aiStatus = null;
}
export function useAiStatus() {
  const [status, setStatus] = useState(aiStatus);
  useEffect(() => {
    if (aiStatus) return undefined;
    let alive = true;
    api.get('/api/admin/translate/status')
      .then((res) => { aiStatus = { enabled: Boolean(res.data?.enabled), provider: res.data?.provider || null }; })
      .catch(() => { aiStatus = { enabled: false }; })
      .finally(() => { if (alive) setStatus(aiStatus); });
    return () => { alive = false; };
  }, []);
  return status;
}

export default function TranslationEditor({ fields, values, onChange, drafts, onDrafts, errors = {}, title, description, sourceVersion = 0, sourceLang = 'en' }) {
  const { t } = useLanguage('admin');
  const toast = useToast();
  const ai = useAiStatus();
  const baseId = useId();
  const [active, setActive] = useState('en');
  const [translating, setTranslating] = useState(false);
  const [auto, setAuto] = useState(() => localStorage.getItem(AUTO_KEY) !== 'off');
  const [edits, setEdits] = useState(0); // bumps on every edit, in any language
  const [autoError, setAutoError] = useState('');
  // Latest props for the async translation (the admin may keep typing meanwhile)
  const valuesRef = useRef(values);
  const draftsRef = useRef(drafts);
  valuesRef.current = values;
  draftsRef.current = drafts;
  const sourceRef = useRef({}); // "name.de" -> the source text that draft was made from
  const busyRef = useRef(false);
  const againRef = useRef(false);
  const pickedTabRef = useRef(false); // an existing text already chose the open tab, once

  const missing = Object.fromEntries(LANGS.map((lang) => [
    lang,
    lang === 'en' || lang === 'ar'
      ? [
        // Required but unwritten in every source language
        ...fields.filter((f) => f.required && !fieldSource(values, f.key)).map((f) => f.key),
        ...missingTranslations(fields, values, lang),
      ]
      : missingTranslations(fields, values, lang),
  ]));
  const draftsIn = (lang) => [...drafts].filter((d) => d.endsWith(`.${lang}`)).length;
  const totalMissing = LANGS.reduce((sum, code) => sum + missing[code].length, 0);

  // An existing product written in another language first opens on that language
  if (!pickedTabRef.current && fields.some((f) => fieldSource(values, f.key))) {
    pickedTabRef.current = true;
    const first = fields.map((f) => fieldSource(values, f.key)).find(Boolean);
    if (first && first !== active) setActive(first);
  }

  function edit(key, lang, value) {
    onChange(key, lang, value);
    setEdits((n) => n + 1);
    const id = `${key}.${lang}`;
    if (drafts.has(id)) {
      const next = new Set(drafts);
      next.delete(id); // edited by hand = reviewed
      onDrafts(next);
    }
  }

  function markReviewed(lang) {
    onDrafts(new Set([...drafts].filter((d) => !d.endsWith(`.${lang}`))));
  }

  function toggleAuto() {
    const next = !auto;
    setAuto(next);
    setAutoError('');
    localStorage.setItem(AUTO_KEY, next ? 'on' : 'off');
  }

  // Fields to translate per language: empty ones, and unreviewed drafts whose source
  // text changed. Each field is translated from its own source language (English when
  // written, else Arabic, else the first filled language).
  function pendingJobs() {
    const current = valuesRef.current;
    const jobs = {}; // lang -> [{ key, from }]
    for (const field of fields) {
      if (field.translate === false) continue;
      const from = fieldSource(current, field.key);
      if (!from) continue;
      const source = String(current[field.key][from]).trim();
      for (const lang of LANGS) {
        if (lang === from) continue;
        const id = `${field.key}.${lang}`;
        const empty = !current[field.key]?.[lang]?.trim();
        const stale = draftsRef.current.has(id) && sourceRef.current[id] !== undefined && sourceRef.current[id] !== source;
        if (empty || stale) (jobs[lang] ||= []).push({ key: field.key, from });
      }
    }
    return jobs;
  }

  // Fill the empty fields of the other languages from each field's source text (never
  // overwrites the admin's own text). isAuto: started by typing, so it stays quiet.
  // The API translates from a single language per call, so one request runs per source.
  async function translateMissing(isAuto = false) {
    if (busyRef.current) {
      againRef.current = true; // run once more when this one is done
      return;
    }
    const jobs = pendingJobs();
    const langs = Object.keys(jobs);
    if (langs.length === 0) {
      if (!isAuto) toast.info(t('translate.nothingMissing'));
      return;
    }
    const bySource = new Map(); // from -> [{ key, lang }]
    for (const lang of langs) {
      for (const { key, from } of jobs[lang]) {
        if (!bySource.has(from)) bySource.set(from, []);
        bySource.get(from).push({ key, lang });
      }
    }
    busyRef.current = true;
    setTranslating(true);
    try {
      let filled = 0;
      const filledLangs = [];
      for (const [from, list] of bySource) {
        const keys = [...new Set(list.map((job) => job.key))];
        const source = Object.fromEntries(keys.map((key) => [key, valuesRef.current[key][from].trim()]));
        const targets = [...new Set(list.map((job) => job.lang))];
        const res = await api.post('/api/admin/translate', { from, to: targets, fields: source }, { timeout: 90000 });
        const result = res.data?.translations || {};
        const next = new Set(draftsRef.current);
        for (const { key, lang } of list) {
          const text = result[lang]?.[key];
          const id = `${key}.${lang}`;
          // Re-check: the admin may have typed something while the request ran
          const current = valuesRef.current[key]?.[lang]?.trim();
          const stillOpen = !current || (draftsRef.current.has(id) && sourceRef.current[id] !== source[key]);
          if (typeof text === 'string' && text.trim() && stillOpen) {
            onChange(key, lang, text.trim());
            next.add(id);
            sourceRef.current[id] = source[key];
            filled += 1;
            if (!filledLangs.includes(lang)) filledLangs.push(lang);
          }
        }
        onDrafts(next);
      }
      setAutoError('');
      if (!isAuto) {
        if (filled) {
          toast.success(t('translate.filled', { count: filled }));
          setActive(filledLangs[0]);
        } else {
          toast.error(t('translate.noResult'));
        }
      }
    } catch (err) {
      if (isAuto) setAutoError(getErrorMessage(err));
      else toast.error(getErrorMessage(err));
    } finally {
      busyRef.current = false;
      setTranslating(false);
      if (againRef.current) {
        againRef.current = false;
        translateMissing(true);
      }
    }
  }

  // Text set from outside: show it, and translate it like typed text
  useEffect(() => {
    if (!sourceVersion) return;
    setActive(LANGS.includes(sourceLang) ? sourceLang : 'en');
    setEdits((n) => n + 1);
  }, [sourceVersion]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-translate 1.5 s after the admin stops typing
  useEffect(() => {
    if (!auto || !ai?.enabled || edits === 0) return undefined;
    const timer = setTimeout(() => translateMissing(true), 1500);
    return () => clearTimeout(timer);
  }, [edits, auto, ai?.enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const tabId = (lang) => `${baseId}-tab-${lang}`;
  const panelId = (lang) => `${baseId}-panel-${lang}`;
  const info = LANGUAGES.find((l) => l.code === active);

  return (
    <div className="rounded-2xl border border-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
        <div className="min-w-0">
          <p className="text-sm font-extrabold text-secondary">{title || t('translate.title')}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {description || (totalMissing
              ? t('translate.missingSummary', { count: totalMissing })
              : t('translate.complete'))}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {ai?.enabled && (
            <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-600" title={t('translate.autoHint')}>
              <input type="checkbox" role="switch" checked={auto} onChange={toggleAuto} className="peer sr-only" />
              <span className="relative h-5 w-9 rounded-full bg-slate-300 transition-colors peer-checked:bg-primary-500 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-300 after:absolute after:start-0.5 after:top-0.5 after:h-4 after:w-4 after:rounded-full after:bg-white after:shadow after:transition-[inset-inline-start] peer-checked:after:start-[1.125rem]" aria-hidden="true" />
              {t('translate.auto')}
            </label>
          )}
          <button
            type="button"
            onClick={() => translateMissing(false)}
            disabled={translating || !ai?.enabled || totalMissing === 0}
            title={ai && !ai.enabled ? t('translate.notConfigured') : undefined}
            className="btn-outline btn-sm"
          >
            {translating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Wand2 className="h-4 w-4 text-primary-500" aria-hidden="true" />}
            {translating ? t('translate.working') : t('translate.button')}
          </button>
        </div>
      </div>
      {ai?.enabled && (
        <p className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500" aria-live="polite">
          {autoError
            ? <span className="font-semibold text-rose-600">{t('translate.autoFailed', { message: autoError })}</span>
            : <>{auto ? t('translate.autoHint') : t('translate.manualHint')} · {t(`translate.provider.${ai.provider}`, { defaultValue: ai.provider || '' })}</>}
        </p>
      )}
      {ai && !ai.enabled && (
        <p className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-[11px] text-slate-500">{t('translate.notConfigured')}</p>
      )}

      <div role="tablist" aria-label={t('translate.languages')} className="flex gap-1 overflow-x-auto border-b border-slate-100 px-2 pt-2">
        {LANGUAGES.map((l) => {
          const count = missing[l.code].length;
          const pending = draftsIn(l.code);
          const selected = active === l.code;
          return (
            <button
              key={l.code}
              id={tabId(l.code)}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={panelId(l.code)}
              onClick={() => setActive(l.code)}
              className={`relative flex shrink-0 items-center gap-2 rounded-t-xl px-3.5 py-2.5 text-sm font-bold transition-colors ${
                selected ? 'bg-white text-primary-700 ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Flag code={l.code} />
              <span lang={l.code}>{l.name}</span>
              {count > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-800" title={t('translate.missingIn', { count })}>
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" /> {count}
                  <span className="sr-only">{t('translate.missingIn', { count })}</span>
                </span>
              ) : pending > 0 ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-1.5 py-0.5 text-[10px] font-extrabold text-violet-800" title={t('translate.toReview', { count: pending })}>
                  <Sparkles className="h-3 w-3" aria-hidden="true" /> {pending}
                  <span className="sr-only">{t('translate.toReview', { count: pending })}</span>
                </span>
              ) : (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-label={t('translate.done')} />
              )}
              {selected && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary-500" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div id={panelId(active)} role="tabpanel" aria-labelledby={tabId(active)} className="space-y-4 p-4">
        {draftsIn(active) > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-violet-50 px-3 py-2 text-xs text-violet-900">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="flex-1">{t('translate.reviewNote')}</span>
            <button type="button" onClick={() => markReviewed(active)} className="rounded-lg bg-white px-2.5 py-1 font-bold text-violet-700 ring-1 ring-violet-200 hover:bg-violet-100">
              {t('translate.markReviewed')}
            </button>
          </div>
        )}

        {fields.map((field) => {
          const value = values[field.key]?.[active] || '';
          const from = fieldSource(values, field.key);
          const fromText = from && from !== active ? values[field.key][from] || '' : '';
          const fromInfo = LANGUAGES.find((l) => l.code === from);
          const isDraft = drafts.has(`${field.key}.${active}`);
          const isMissing = field.translate !== false && from && from !== active && !value.trim();
          const inputId = `${baseId}-${field.key}-${active}`;
          const Tag = field.multiline ? 'textarea' : 'input';
          const error = !value.trim() ? errors[field.key] : undefined;
          return (
            <div key={field.key}>
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <label htmlFor={inputId} className="text-xs font-bold text-slate-600">
                  {field.label} <span className="font-semibold text-slate-400">({info.short})</span>
                  {field.required && (active === 'en' || active === 'ar') && <span className="text-rose-500"> *</span>}
                </label>
                {isMissing && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                    <AlertTriangle className="h-3 w-3" aria-hidden="true" /> {t('translate.missing')}
                  </span>
                )}
                {isDraft && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-extrabold text-violet-800">
                    <Sparkles className="h-3 w-3" aria-hidden="true" /> {t('translate.aiDraft')}
                  </span>
                )}
              </div>
              <Tag
                id={inputId}
                value={value}
                onChange={(e) => edit(field.key, active, e.target.value)}
                lang={active}
                dir={info.dir}
                maxLength={field.maxLength}
                placeholder={from && from !== active && fromText ? t('translate.translationOf', { text: fromText.slice(0, 60) }) : field.placeholder}
                aria-invalid={error ? true : undefined}
                className={`input ${field.multiline ? 'min-h-32' : ''} ${field.mono ? 'font-mono text-xs' : ''} ${isDraft ? 'border-violet-300 bg-violet-50/40' : isMissing ? 'border-amber-300' : ''}`}
              />
              {error ? (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">{error}</p>
              ) : from && from !== active && fromText ? (
                <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-400" dir={fromInfo?.dir || 'auto'} lang={from}>
                  <span className="font-bold">{from.toUpperCase()}:</span> {fromText}
                </p>
              ) : field.hint ? (
                <p className="mt-1.5 text-xs text-slate-400">{field.hint}</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// EN / DE / AR chips: which languages have a name
export function TranslationStatus({ value }) {
  const { t } = useLanguage('admin');
  const names = toLocalized(value);
  return (
    <div className="flex items-center gap-1">
      {LANGS.map((code) => (
        <span
          key={code}
          className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${names[code] ? "bg-emerald-50 text-emerald-700" : "bg-amber-100 text-amber-800"}`}
          title={names[code] ? names[code] : t("translate.missing")}
        >
          <Flag code={code} className="h-2.5 w-3.5" /> {code.toUpperCase()}
          <span className="sr-only">{names[code] ? t("translate.done") : t("translate.missing")}</span>
        </span>
      ))}
    </div>
  );
}
