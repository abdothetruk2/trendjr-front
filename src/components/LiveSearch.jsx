import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Clock, FolderOpen, Loader2, Search, X } from 'lucide-react';
import api from '../services/api';
import useCategories from '../hooks/useCategories';
import useDebouncedValue from '../hooks/useDebouncedValue';
import useLanguage from '../i18n/useLanguage';
import ProductImage from './ProductImage';
import { formatPrice, getCategoryLabel, getProductView } from '../utils/product';
import { apiCache } from '../utils/apiCache';

const RECENT_KEY = 'trendgr_recent_searches';
const MAX_RECENT = 5;

function readRecent() {
  try {
    const parsed = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string' && s.trim()).slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function saveRecent(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return readRecent();
  const next = [q, ...readRecent().filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

function removeRecent(query) {
  const next = readRecent().filter((item) => item !== query);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
  return next;
}

export default function LiveSearch() {
  const { t, lang } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const listboxId = useId();
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  const urlQuery = location.pathname === '/search'
    ? new URLSearchParams(location.search).get('q') || ''
    : '';
  const [term, setTerm] = useState(urlQuery);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recent, setRecent] = useState(readRecent);

  const trimmed = term.trim();
  const debounced = useDebouncedValue(trimmed, 200);
  const { data: categories } = useCategories();

  useEffect(() => {
    setTerm(urlQuery);
  }, [urlQuery]);

  // Close dropdown on route change
  useEffect(() => {
    setOpen(false);
    setActiveIndex(-1);
  }, [location.pathname, location.search]);

  // Close on outside click
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  // Instant product suggestions with SWR cache & AbortController
  useEffect(() => {
    if (debounced.length < 2) {
      setResults([]);
      setLoading(false);
      return undefined;
    }
    const path = `/api/products?search=${encodeURIComponent(debounced)}&page=1&limit=6`;
    const cached = apiCache.peek(path);
    if (cached?.fresh) {
      setResults(Array.isArray(cached.value.data) ? cached.value.data : []);
      setLoading(false);
      return undefined;
    }

    let alive = true;
    setLoading(true);
    apiCache
      .dedupe(path, () =>
        api.get(path).then((res) => ({
          data: res.data,
          total: null,
          status: res.status,
        })),
      )
      .then((payload) => {
        if (!alive) return;
        setResults(Array.isArray(payload.data) ? payload.data.slice(0, 6) : []);
        setLoading(false);
      })
      .catch(() => {
        if (!alive) return;
        setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [debounced]);

  const matchedCategories = useMemo(() => {
    if (trimmed.length < 2 || !Array.isArray(categories)) return [];
    const needle = trimmed.toLowerCase();
    return categories
      .filter((c) => {
        const label = getCategoryLabel(c).toLowerCase();
        return label.includes(needle) || String(c.slug || '').toLowerCase().includes(needle);
      })
      .slice(0, 3);
  }, [categories, trimmed, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const productViews = useMemo(
    () => results.map((p) => ({ raw: p, view: getProductView(p, lang) })),
    [results, lang],
  );

  // Flat list of keyboard-navigable entries
  const navItems = useMemo(() => {
    if (trimmed.length < 2) {
      return recent.map((q) => ({ type: 'recent', label: q, to: `/search?q=${encodeURIComponent(q)}` }));
    }
    return [
      ...matchedCategories.map((c) => ({ type: 'category', label: getCategoryLabel(c), to: `/category/${encodeURIComponent(c.slug)}` })),
      ...productViews.map(({ view }) => ({ type: 'product', label: view.title, to: view.url })),
      { type: 'all', label: trimmed, to: `/search?q=${encodeURIComponent(trimmed)}` },
    ];
  }, [trimmed, recent, matchedCategories, productViews]);

  const showDropdown = open && (trimmed.length >= 2 || recent.length > 0);

  function submitQuery(q) {
    const clean = String(q || '').trim();
    if (!clean) return;
    setRecent(saveRecent(clean));
    setOpen(false);
    setActiveIndex(-1);
    navigate(`/search?q=${encodeURIComponent(clean)}`);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (activeIndex >= 0 && navItems[activeIndex]) {
      const target = navItems[activeIndex];
      if (target.type === 'recent' || target.type === 'all') setRecent(saveRecent(target.label));
      setOpen(false);
      navigate(target.to);
      return;
    }
    submitQuery(term);
  }

  function handleKeyDown(e) {
    if (!showDropdown) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % Math.max(1, navItems.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? navItems.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
      setActiveIndex(-1);
    }
  }

  let optionCursor = 0;

  return (
    <div ref={containerRef} className="relative min-w-0 flex-1 max-w-2xl">
      <form className="relative flex items-center" role="search" onSubmit={handleSubmit}>
        <Search className="input-icon text-slate-400" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={showDropdown ? listboxId : undefined}
          aria-activedescendant={showDropdown && activeIndex >= 0 ? `${listboxId}-opt-${activeIndex}` : undefined}
          value={term}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setTerm(e.target.value);
            setOpen(true);
            setActiveIndex(-1);
          }}
          onKeyDown={handleKeyDown}
          placeholder={t('header.searchPlaceholder')}
          aria-label={t('header.searchLabel')}
          enterKeyHint="search"
          autoComplete="off"
          className="input-with-icon pe-24 rounded-full bg-slate-100/85 border border-slate-200/70 py-2 sm:py-2.5 text-xs sm:text-sm focus:bg-white focus:border-primary-400 focus:ring-2 focus:ring-primary-100 [&::-webkit-search-cancel-button]:hidden"
        />
        {term && (
          <button
            type="button"
            onClick={() => {
              setTerm('');
              setResults([]);
              setActiveIndex(-1);
              inputRef.current?.focus();
            }}
            aria-label={t('common.clear', { defaultValue: 'Clear search' })}
            className="absolute end-[4.35rem] grid h-6 w-6 place-items-center rounded-full text-slate-400 transition-colors hover:bg-slate-200/80 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        <button
          type="submit"
          className="btn-primary btn-sm absolute end-1 px-4 py-1.5 rounded-full text-xs shadow-none"
        >
          {t('header.go')}
        </button>
      </form>

      {showDropdown && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={t('header.searchSuggestions', { defaultValue: 'Search suggestions' })}
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_20px_50px_-18px_rgb(22_17_36/0.25)]"
        >
          {trimmed.length < 2 ? (
            <div className="p-2">
              <p className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {t('header.recentSearches', { defaultValue: 'Recent searches' })}
              </p>
              {recent.map((q) => {
                const idx = optionCursor++;
                const active = idx === activeIndex;
                return (
                  <div
                    key={q}
                    id={`${listboxId}-opt-${idx}`}
                    role="option"
                    aria-selected={active}
                    className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm transition-colors ${
                      active ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => submitQuery(q)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-start font-medium"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span className="truncate">{q}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecent(removeRecent(q))}
                      aria-label={`${t('common.remove', { defaultValue: 'Remove' })} ${q}`}
                      className="ms-2 grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="max-h-[70vh] overflow-y-auto divide-y divide-slate-100">
              {matchedCategories.length > 0 && (
                <div className="p-2">
                  <p className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    {t('nav.categories')}
                  </p>
                  {matchedCategories.map((c) => {
                    const idx = optionCursor++;
                    const active = idx === activeIndex;
                    return (
                      <Link
                        key={c.slug}
                        id={`${listboxId}-opt-${idx}`}
                        role="option"
                        aria-selected={active}
                        to={`/category/${encodeURIComponent(c.slug)}`}
                        onClick={() => setOpen(false)}
                        className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                          active ? 'bg-primary-50 text-primary-700' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <FolderOpen className="h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" />
                        <span className="truncate">{getCategoryLabel(c)}</span>
                      </Link>
                    );
                  })}
                </div>
              )}

              <div className="p-2">
                {loading && productViews.length === 0 ? (
                  <div className="flex items-center justify-center gap-2 py-6 text-xs font-semibold text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin text-primary-500" aria-hidden="true" />
                    <span>{t('grid.loading')}</span>
                  </div>
                ) : productViews.length === 0 ? (
                  <p className="px-3 py-4 text-center text-xs text-slate-500">
                    {t('grid.empty')}
                  </p>
                ) : (
                  <div className="space-y-0.5">
                    {productViews.map(({ view }) => {
                      const idx = optionCursor++;
                      const active = idx === activeIndex;
                      return (
                        <Link
                          key={view.id}
                          id={`${listboxId}-opt-${idx}`}
                          role="option"
                          aria-selected={active}
                          to={view.url}
                          onClick={() => {
                            setRecent(saveRecent(trimmed));
                            setOpen(false);
                          }}
                          className={`flex items-center gap-3 rounded-xl px-2.5 py-2 transition-colors ${
                            active ? 'bg-primary-50' : 'hover:bg-slate-50'
                          }`}
                        >
                          <ProductImage
                            src={view.image}
                            fallbackSrc={view.imageFallback}
                            alt=""
                            sizes="48px"
                            className="h-11 w-11 shrink-0 rounded-lg border border-slate-100"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-slate-900">
                              <bdi>{view.title}</bdi>
                            </p>
                            <div className="mt-0.5 flex items-center gap-2 text-xs tabular-nums">
                              <span className="font-extrabold text-primary-600">{formatPrice(view.price)}</span>
                              {view.oldPrice > 0 && (
                                <span className="text-slate-400 line-through">{formatPrice(view.oldPrice)}</span>
                              )}
                              {view.discount > 0 && (
                                <span className="font-bold text-sale">−{view.discount}%</span>
                              )}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="bg-slate-50/80 p-2">
                {(() => {
                  const idx = optionCursor++;
                  const active = idx === activeIndex;
                  return (
                    <button
                      type="button"
                      id={`${listboxId}-opt-${idx}`}
                      role="option"
                      aria-selected={active}
                      onClick={() => submitQuery(trimmed)}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                        active ? 'bg-primary-600 text-white' : 'text-primary-700 hover:bg-primary-50'
                      }`}
                    >
                      <span className="truncate">
                        {t('header.viewAllResults', {
                          query: trimmed,
                          defaultValue: `View all results for "${trimmed}"`,
                        })}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </button>
                  );
                })()}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
