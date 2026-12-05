import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, ExternalLink, ImageOff, Loader2, Plus, RotateCw, Search, SearchX, X } from 'lucide-react';
import { GoogleLogo } from '../SocialButtonFace';
import { EmptyState } from './AdminUI';
import { useToast } from '../../context/ToastContext';
import useLanguage from '../../i18n/useLanguage';
import useBodyScrollLock from '../../hooks/useBodyScrollLock';
import useFocusTrap from '../../hooks/useFocusTrap';
import { copyFromUrl, isWebUrl } from './ImageField';
import { MAX_GALLERY_IMAGES } from './GalleryField';
import { cleanWords, googleUrl, searchGoogle, searchWordsFor, useGoogleSearchStatus } from './googleSearch';

// "Find photos on Google" (product form > Images): searches Google Images for the product's
// name and copies the photos the admin ticks into the store (POST /api/admin/uploads/from-url),
// like photos from a product page: the main image while there is none, then the gallery.
// Without a search service (Admin > Sign-in & services), Google Images opens in a new tab and
// a photo's address can be pasted here.
//   form          the product form values (name, brand, image, images)
//   onPhoto(path) one copied photo
//   onBusy(bool)  true while photos are copied (saving waits)

// Wide phones and tablets get the on-screen keyboard when a field is focused, so the search
// box is focused on open only with a mouse or trackpad
const finePointer = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: fine)').matches);

export default function GooglePhotoSearch({ form, onPhoto, onBusy }) {
  const { t } = useLanguage('admin');
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="group flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-gradient-to-br from-sky-50 via-white to-amber-50 px-3.5 py-3 text-start shadow-sm transition hover:border-primary-300 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
      >
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
          <GoogleLogo className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-extrabold text-secondary">{t('googlePhotos.button')}</span>
          <span className="mt-0.5 block text-xs text-slate-500">{t('googlePhotos.buttonHint')}</span>
        </span>
        <Search className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-hover:text-primary-500" aria-hidden="true" />
      </button>
      {open && <PhotoDialog form={form} onPhoto={onPhoto} onBusy={onBusy} onClose={() => setOpen(false)} />}
    </>
  );
}

function PhotoDialog({ form, onPhoto, onBusy, onClose }) {
  const { t, lang: uiLang } = useLanguage('admin');
  const toast = useToast();
  const status = useGoogleSearchStatus();
  const panelRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();
  const searchId = useId();
  const pasteId = useId();
  const [start] = useState(() => searchWordsFor(form, uiLang)); // the product's name when the dialog opened
  const [query, setQuery] = useState(start.q);
  const [found, setFound] = useState(null); // { q, page, more, results }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState([]); // photo addresses, in the order they were ticked
  const [marks, setMarks] = useState({}); // photo address -> "added" | "failed"
  const [broken, setBroken] = useState(() => new Set()); // previews that did not load
  const [progress, setProgress] = useState(null); // { done, total } while photos are copied
  const [pasted, setPasted] = useState('');
  const lastPageRef = useRef(1);
  // False once the dialog is gone: a late answer must not touch it
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

  const enabled = status?.enabled === true;
  const busy = progress !== null;
  const words = cleanWords(query);
  const hasMain = Boolean(String(form.image || '').trim());
  // Room for photos in this product: the main image (if empty) and the gallery
  const room = (hasMain ? 0 : 1) + Math.max(0, MAX_GALLERY_IMAGES - form.images.length);
  const results = found?.results || [];

  // Closing in the middle of copying would leave the photos half added
  const close = () => { if (!busy) onClose(); };
  useBodyScrollLock(true);
  useFocusTrap(panelRef, true, close);

  async function search(page = 1, q = words) {
    if (!enabled || loading || busy) return;
    if (q.length < 2) {
      setError(t('googlePhotos.nameFirst'));
      return;
    }
    lastPageRef.current = page;
    setLoading(true);
    setError('');
    try {
      const data = await searchGoogle({ q, type: 'images', lang: start.lang, page });
      if (!aliveRef.current) return;
      setFound((prev) => {
        if (page > 1 && prev?.q === q) {
          const known = new Set(prev.results.map((p) => p.imageUrl));
          return { ...prev, page, more: data.more, results: [...prev.results, ...data.results.filter((p) => !known.has(p.imageUrl))] };
        }
        return { q, page, more: data.more, results: data.results };
      });
      if (page === 1) setPicked([]);
    } catch (err) {
      if (aliveRef.current) setError(err.message);
    } finally {
      if (aliveRef.current) setLoading(false);
    }
  }

  // Search for the product's name as soon as the search service is known
  useEffect(() => {
    if (enabled && cleanWords(start.q).length >= 2) search(1, cleanWords(start.q));
  }, [enabled]); // eslint-disable-line react-hooks/exhaustive-deps

  function toggle(address) {
    if (busy) return;
    if (picked.includes(address)) {
      setPicked(picked.filter((a) => a !== address));
      return;
    }
    if (picked.length >= room) return;
    setPicked([...picked, address]);
    if (marks[address] === 'failed') {
      setMarks((m) => {
        const next = { ...m };
        delete next[address];
        return next;
      });
    }
  }

  // Copies photos into the store one by one, in order -> how many were copied
  async function copy(list, { closeAfter = false } = {}) {
    if (!list.length || busy) return 0;
    let copied = 0;
    let failed = 0;
    setProgress({ done: 0, total: list.length });
    onBusy?.(true);
    try {
      for (const address of list) {
        let path = '';
        try {
          const result = await copyFromUrl(address, { max: 1 });
          path = result.uploads[0]?.path || '';
        } catch {
          path = '';
        }
        if (path) {
          onPhoto(path);
          copied += 1;
        } else {
          failed += 1;
        }
        if (aliveRef.current) {
          setMarks((m) => ({ ...m, [address]: path ? 'added' : 'failed' }));
          setProgress({ done: copied + failed, total: list.length });
        }
      }
    } finally {
      onBusy?.(false);
      if (aliveRef.current) {
        setProgress(null);
        setPicked([]);
      }
    }
    if (copied) toast.success(t('gallery.copied', { count: copied }));
    if (failed) toast.error(t('googlePhotos.failed', { count: failed }));
    if (closeAfter && copied && !failed && aliveRef.current) onClose();
    return copied;
  }

  const pastedText = pasted.trim();
  const pastedPreview = /^data:/i.test(pastedText); // Google's small preview, not the photo
  async function addPasted() {
    if (!isWebUrl(pastedText) || room === 0 || busy) return;
    const copied = await copy([pastedText]);
    if (copied && aliveRef.current) setPasted('');
  }

  function onSearchKeyDown(e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (enabled) search(1);
    else if (words.length >= 2) window.open(googleUrl(words, 'images'), '_blank', 'noopener,noreferrer');
  }

  let footerText = '';
  if (progress) footerText = t('fromPage.copyingPhotos', { done: progress.done, total: progress.total });
  else if (room === 0) footerText = t('fromPage.noRoom', { max: MAX_GALLERY_IMAGES });
  else if (enabled) footerText = `${t('googlePhotos.picked', { n: picked.length, room })}${!hasMain && picked.length ? ` · ${t('fromPage.firstIsMain')}` : ''}`;

  const pasteRow = (
    <div>
      <label htmlFor={pasteId} className="mb-1.5 block text-xs font-bold text-slate-600">
        {enabled ? t('googlePhotos.pasteOr') : t('googlePhotos.pasteLabel')}
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={pasteId}
          type="url"
          inputMode="url"
          dir="ltr"
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addPasted(); } }}
          placeholder="https://"
          disabled={busy}
          className="input min-w-0 flex-1"
          aria-describedby={pastedPreview ? `${pasteId}-hint` : undefined}
        />
        <button type="button" onClick={addPasted} disabled={busy || room === 0 || !isWebUrl(pastedText)} className="btn-outline shrink-0">
          <Plus className="h-4 w-4" aria-hidden="true" /> {t('googlePhotos.paste')}
        </button>
      </div>
      {pastedPreview && <p id={`${pasteId}-hint`} className="mt-1.5 text-xs font-semibold text-amber-800" role="alert">{t('googlePhotos.dataUrl')}</p>}
    </div>
  );

  let body;
  if (!status) {
    body = (
      <div className="grid h-full place-items-center" role="status">
        <Loader2 className="h-7 w-7 animate-spin text-primary-500" aria-hidden="true" />
        <span className="sr-only">{t('googlePhotos.searching')}</span>
      </div>
    );
  } else if (!enabled) {
    body = (
      <div className="mx-auto max-w-xl space-y-5 py-2">
        <ol className="list-decimal space-y-2 rounded-2xl bg-slate-50 p-4 ps-9 text-sm text-slate-600 marker:font-bold marker:text-slate-400">
          <li>{t('googlePhotos.manual1')}</li>
          <li>{t('googlePhotos.manual2')}</li>
          <li>{t('googlePhotos.manual3')}</li>
        </ol>
        {pasteRow}
        <p className="text-xs text-slate-500">
          {t('googlePhotos.setUpHint')}{' '}
          <a href="/admin/integrations" target="_blank" rel="noopener noreferrer" className="font-bold text-primary-600 hover:underline">{t('googlePhotos.setUp')}</a>
        </p>
      </div>
    );
  } else {
    let list = null;
    if (loading && !found) {
      list = (
        <div role="status">
          <span className="sr-only">{t('googlePhotos.searching')}</span>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5" aria-hidden="true">
            {Array.from({ length: 10 }, (_, i) => <li key={i} className="aspect-square animate-pulse rounded-xl bg-slate-100" />)}
          </ul>
        </div>
      );
    } else if (found && results.length === 0) {
      list = <EmptyState icon={SearchX} title={t('googlePhotos.noResults')} message={t('googlePhotos.noResultsText')} />;
    } else if (results.length > 0) {
      list = (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {results.map((photo, index) => {
            const order = picked.indexOf(photo.imageUrl);
            const on = order !== -1;
            const mark = marks[photo.imageUrl];
            const full = !on && picked.length >= room;
            const size = photo.width && photo.height ? `${photo.width} × ${photo.height}` : '';
            const state = mark === 'added' ? t('googlePhotos.addedMark') : mark === 'failed' ? t('googlePhotos.failedMark') : '';
            return (
              <li key={photo.imageUrl} className="min-w-0">
                <button
                  type="button"
                  onClick={() => toggle(photo.imageUrl)}
                  aria-pressed={on}
                  aria-label={[t('googlePhotos.photoN', { n: index + 1, site: photo.site }), size, state].filter(Boolean).join(', ')}
                  title={photo.title || undefined}
                  disabled={busy || mark === 'added' || full}
                  className={`relative block aspect-square w-full overflow-hidden rounded-xl border-2 bg-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed ${
                    on ? 'border-primary-500 shadow-md' : 'border-slate-100 hover:border-slate-300'
                  } ${full && !mark ? 'opacity-45' : ''}`}
                >
                  {broken.has(photo.imageUrl) ? (
                    <ImageOff className="absolute inset-0 m-auto h-6 w-6 text-slate-300" aria-hidden="true" />
                  ) : (
                    <img
                      src={photo.thumbnailUrl}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain p-1"
                      onError={() => setBroken((set) => new Set(set).add(photo.imageUrl))}
                    />
                  )}
                  {size && mark !== 'failed' && (
                    <span className="absolute bottom-1.5 start-1.5 rounded-md bg-secondary/75 px-1.5 py-0.5 text-[10px] font-bold text-white" dir="ltr" aria-hidden="true">
                      {photo.width}×{photo.height}
                    </span>
                  )}
                  {on && (
                    <span className="absolute end-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-primary-500 text-xs font-black text-white shadow" aria-hidden="true">
                      {order + 1}
                    </span>
                  )}
                  {mark === 'added' && (
                    <span className="absolute inset-0 grid place-items-center bg-white/70" aria-hidden="true">
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white">
                        <Check className="h-3.5 w-3.5" /> {t('googlePhotos.addedMark')}
                      </span>
                    </span>
                  )}
                  {mark === 'failed' && !on && (
                    <span className="absolute inset-x-0 bottom-0 bg-rose-600/90 px-2 py-1 text-center text-[10px] font-bold text-white" aria-hidden="true">
                      {t('googlePhotos.failedMark')}
                    </span>
                  )}
                </button>
                <a
                  href={photo.pageUrl || photo.imageUrl}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="mt-1 flex min-w-0 items-center gap-1 text-[11px] text-slate-500 hover:text-primary-600"
                  title={photo.title || photo.site}
                  aria-label={t('googlePhotos.openSite', { site: photo.site })}
                >
                  <span className="truncate" dir="auto">{photo.site}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ul>
      );
    }
    body = (
      <>
        {error && (
          <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-rose-100 bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0 flex-1">{error}</span>
            {words.length >= 2 && (
              <button
                type="button"
                onClick={() => search(lastPageRef.current, lastPageRef.current > 1 && found?.q ? found.q : words)}
                disabled={loading}
                className="inline-flex items-center gap-1 text-xs font-bold hover:underline"
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" /> {t('common.retry')}
              </button>
            )}
          </div>
        )}
        {list}
        {found?.more && results.length > 0 && (
          <div className="mt-4 flex justify-center">
            <button type="button" onClick={() => search(found.page + 1, found.q)} disabled={loading || busy} className="btn-outline btn-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />} {t('googlePhotos.more')}
            </button>
          </div>
        )}
        <div className="mt-6 border-t border-slate-100 pt-4">{pasteRow}</div>
      </>
    );
  }

  return createPortal(
    // Above other dialogs (z-70), below toasts (z-80)
    <div className="fixed inset-0 z-75 flex items-stretch justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-secondary/50 backdrop-blur-sm animate-[fade-in_150ms_ease-out]" aria-hidden="true" onClick={close} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-busy={loading || busy ? true : undefined}
        tabIndex={-1}
        // Full screen on phones, a large window elsewhere
        className="relative flex h-dvh w-full flex-col bg-white shadow-2xl outline-none animate-[dialog-in_200ms_ease-out] sm:h-[88vh] sm:max-w-5xl sm:rounded-3xl"
      >
        <div className="flex items-start gap-3 border-b border-slate-100 px-4 py-3 sm:px-6 sm:py-4">
          <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-xl bg-white shadow-sm ring-1 ring-slate-200 sm:grid">
            <GoogleLogo className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-black text-secondary">{t('googlePhotos.title')}</h2>
            <p id={descriptionId} className="mt-0.5 text-sm text-slate-500">
              {status && !enabled ? t('googlePhotos.notSetUp') : t('googlePhotos.intro')}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={busy}
            className="-me-2 grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
            aria-label={t('common.close')}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2.5 sm:px-6">
          <label htmlFor={searchId} className="sr-only">{t('googlePhotos.searchLabel')}</label>
          <div className="relative min-w-0 flex-1 basis-60">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              id={searchId}
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); if (error) setError(''); }}
              onKeyDown={onSearchKeyDown}
              placeholder={t('googlePhotos.searchLabel')}
              maxLength={200}
              dir="auto"
              disabled={busy}
              className="input h-10 py-1.5 ps-9"
              data-autofocus={finePointer() ? true : undefined}
            />
          </div>
          {enabled && (
            <button type="button" onClick={() => search(1)} disabled={loading || busy || words.length < 2} className="btn-primary btn-sm h-10">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />} {t('googlePhotos.search')}
            </button>
          )}
          <a
            href={googleUrl(words, 'images')}
            target="_blank"
            rel="noopener noreferrer"
            className={`${status && !enabled ? 'btn-primary' : 'btn-outline'} btn-sm h-10`}
          >
            <ExternalLink className="h-4 w-4" aria-hidden="true" /> {t('googlePhotos.openGoogle')}
          </a>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">{body}</div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 px-4 py-3 sm:px-6">
          <p className="flex min-w-0 flex-1 basis-72 items-start gap-1.5 text-[11px] leading-4 text-amber-800">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {t('googlePhotos.rights')}
          </p>
          <div className="ms-auto flex flex-wrap items-center justify-end gap-2">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-500" role="status">
              {progress && <Loader2 className="h-3.5 w-3.5 animate-spin text-primary-500" aria-hidden="true" />}
              {footerText}
            </span>
            <button type="button" onClick={close} disabled={busy} className="btn-outline btn-sm">
              {enabled ? t('common.cancel') : t('common.close')}
            </button>
            {enabled && (
              <button type="button" onClick={() => copy(picked, { closeAfter: true })} disabled={!picked.length || busy} className="btn-primary btn-sm">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
                {picked.length ? t('googlePhotos.add', { count: picked.length }) : t('googlePhotos.addNone')}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
