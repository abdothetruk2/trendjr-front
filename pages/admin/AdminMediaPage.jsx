import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2, Copy, ExternalLink, FileVideo, ImageOff, Images, Loader2, RefreshCw, Replace, ScanSearch, Search, Trash2,
  UploadCloud, Link2, CloudDownload, Square,
} from "lucide-react";
import { ALLOWED_MEDIA_TYPES, uploadMedia } from "../../src/components/admin/ImageField";
import api, { getErrorMessage } from "../../src/services/api";
import { PageHeader, Panel, EmptyState, ErrorState } from "../../src/components/admin/AdminUI";
import Modal from "../../src/components/admin/Modal";
import ImageField from "../../src/components/admin/ImageField";
import ProductImage from "../../src/components/ProductImage";
import VideoThumb from "../../src/components/VideoThumb";
import { useToast } from "../../src/context/ToastContext";
import { useConfirm } from "../../src/components/admin/ConfirmDialog";
import useLanguage from "../../src/i18n/useLanguage";
import { getImageUrl, getVideoPoster, isExternalUrl, isVideoPath } from "../../src/utils/product";
import { formatNumber } from "../../src/utils/format";
import { useSiteSettings } from "../../src/settings/SiteSettingsContext";
import { translateServerMessage } from "../../src/i18n/serverMessages";

const CONCURRENCY = 10;
const TIMEOUT = 15000;

// Can the visitor's browser show this path? Same order as the store: the local copy,
// then the original URL.
function canLoad(path) {
  const candidates = [getImageUrl(path), isExternalUrl(path) ? path : ""].filter(Boolean);
  const video = isVideoPath(path);
  return candidates.reduce((chain, url) => chain.then((ok) => ok || new Promise((resolve) => {
    const el = video ? document.createElement("video") : new Image();
    const timer = setTimeout(() => done(false), TIMEOUT);
    function done(result) {
      clearTimeout(timer);
      el.onload = el.onerror = el.onloadedmetadata = null;
      if (video) el.removeAttribute("src");
      resolve(result);
    }
    el.onerror = () => done(false);
    if (video) {
      el.preload = "metadata";
      el.onloadedmetadata = () => done(true);
    } else {
      el.onload = () => done(el.naturalWidth > 0);
    }
    el.src = url;
  })), Promise.resolve(false));
}

const formatSize = (bytes) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

export default function AdminMediaPage() {
  const { t } = useLanguage("admin");
  const [tab, setTab] = useState("broken");
  const [version, setVersion] = useState(0); // reloads the tab after images were moved
  return (
    <div className="max-w-6xl">
      <PageHeader title={t("layout.nav.media")} description={t("media.intro")} />
      <CloudinaryImport onMoved={() => setVersion((v) => v + 1)} />
      <div role="tablist" className="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-1">
        {[["broken", ScanSearch], ["files", Images]].map(([key, Icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold ${tab === key ? "bg-secondary text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" /> {t(`media.tabs.${key}`)}
          </button>
        ))}
      </div>
      {tab === "broken" ? <BrokenImages key={version} /> : <FileLibrary key={version} />}
    </div>
  );
}

// ---------- images still on Cloudinary ----------

const CLOUDINARY_FILE = /^https:\/\/res\.cloudinary\.com\/[^/\s]+\/(image|video)\/upload\/\S+$/i;

// Images the store uses that are still on Cloudinary (from before uploads were kept on
// this server): moved here a few at a time (POST /api/admin/media/import-cloudinary).
function CloudinaryImport({ onMoved }) {
  const { t } = useLanguage("admin");
  const toast = useToast();
  const { settings, refresh } = useSiteSettings();
  const [count, setCount] = useState(0);
  const [run, setRun] = useState(null); // { moved, failed: [{ from, message }], remaining, running }
  const stopRef = useRef(false);

  // Products and categories (references) plus the logo, favicon, sharing image and banner slides
  useEffect(() => {
    let alive = true;
    api.get("/api/admin/media/references").then((res) => {
      const urls = new Set(res.data.map((ref) => ref.path).filter((p) => CLOUDINARY_FILE.test(p || "")));
      const own = [settings.branding.logo, settings.branding.favicon, settings.seo.ogImage, ...settings.banner.slides.flatMap((slide) => [slide.image, slide.mobileImage])];
      own.forEach((p) => { if (CLOUDINARY_FILE.test(p || "")) urls.add(p); });
      if (alive) setCount(urls.size);
    }).catch(() => {});
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function start() {
    stopRef.current = false;
    const failed = [];
    let moved = 0;
    setRun({ moved, failed, remaining: count, running: true });
    try {
      for (;;) {
        const res = await api.post("/api/admin/media/import-cloudinary", { limit: 5, skip: failed.map((f) => f.from) }, { timeout: 600000 });
        moved += res.data.moved.length;
        failed.push(...res.data.failed);
        setRun({ moved, failed: [...failed], remaining: res.data.remaining, running: true });
        if (!res.data.remaining || stopRef.current || (!res.data.moved.length && !res.data.failed.length)) {
          setCount(res.data.remaining + failed.length);
          break;
        }
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
    setRun((r) => ({ ...r, running: false }));
    if (moved) {
      toast.success(t("media.cloudinary.done", { count: moved }));
      refresh(); // the logo or banner may have moved too
      onMoved();
    }
  }

  if (!count && !run) return null;
  const finished = run && !run.running;
  const left = run ? run.remaining + run.failed.length : count; // still on Cloudinary
  return (
    <div className="mb-5 rounded-2xl border border-sky-200 bg-sky-50/70 p-4" role="region" aria-label={t("media.cloudinary.title", { count })}>
      <div className="flex flex-wrap items-start gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white text-sky-600 ring-1 ring-sky-200">
          <CloudDownload className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1 basis-64">
          <p className="text-sm font-extrabold text-secondary">
            {finished && !left ? t("media.cloudinary.allMoved") : t("media.cloudinary.title", { count: left })}
          </p>
          <p className="mt-0.5 text-xs leading-5 text-slate-600">{t("media.cloudinary.text")}</p>
          {run && (
            <p className="mt-2 text-xs font-bold text-slate-700" aria-live="polite">
              {t("media.cloudinary.progress", { moved: formatNumber(run.moved), left: formatNumber(run.remaining) })}
              {run.failed.length > 0 && <span className="text-rose-600"> · {t("media.cloudinary.failed", { count: run.failed.length })}</span>}
            </p>
          )}
        </div>
        {run?.running ? (
          <button type="button" onClick={() => { stopRef.current = true; }} className="btn-outline btn-sm">
            <Square className="h-3.5 w-3.5" aria-hidden="true" /> {t("media.cloudinary.stop")}
          </button>
        ) : left > 0 && (
          <button type="button" onClick={start} className="btn-primary btn-sm">
            <CloudDownload className="h-4 w-4" aria-hidden="true" /> {run?.failed.length ? t("media.cloudinary.retry") : t("media.cloudinary.start")}
          </button>
        )}
      </div>
      {run?.running && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white" role="progressbar" aria-valuemin={0} aria-valuemax={run.moved + run.failed.length + run.remaining} aria-valuenow={run.moved + run.failed.length}>
          <div className="h-full bg-sky-500 transition-all" style={{ width: `${((run.moved + run.failed.length) / Math.max(1, run.moved + run.failed.length + run.remaining)) * 100}%` }} />
        </div>
      )}
      {finished && run.failed.length > 0 && (
        <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto rounded-xl bg-white p-3 text-[11px]">
          {run.failed.slice(0, 50).map((f) => (
            <li key={f.from} className="flex gap-2">
              <span className="min-w-0 flex-1 truncate font-mono text-slate-500" dir="ltr" title={f.from}>{f.from}</span>
              <span className="shrink-0 font-semibold text-rose-600">{translateServerMessage(f.message)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ---------- broken images ----------

function BrokenImages() {
  const { t } = useLanguage("admin");
  const toast = useToast();
  const confirm = useConfirm();
  const [refs, setRefs] = useState(null);
  const [status, setStatus] = useState({}); // path -> "ok" | "broken"
  const [scan, setScan] = useState(null); // { done, total } while scanning
  const [error, setError] = useState("");
  const [fixing, setFixing] = useState(null); // path being replaced
  const [missingMain, setMissingMain] = useState(false);
  const stopRef = useRef(false);

  const groups = useMemo(() => {
    const map = new Map();
    for (const ref of refs || []) {
      if (!ref.path) continue;
      if (!map.has(ref.path)) map.set(ref.path, []);
      map.get(ref.path).push(ref);
    }
    return map;
  }, [refs]);
  const noImage = useMemo(() => (refs || []).filter((r) => r.kind === "product" && r.field === "image" && !r.path), [refs]);

  const runScan = useCallback(async () => {
    setError("");
    stopRef.current = false;
    let list;
    try {
      const res = await api.get("/api/admin/media/references");
      list = res.data;
      setRefs(list);
    } catch (err) {
      setError(getErrorMessage(err));
      return;
    }
    const paths = [...new Set(list.map((r) => r.path).filter(Boolean))];
    setStatus({});
    setScan({ done: 0, total: paths.length });
    let next = 0;
    let done = 0;
    const results = {};
    async function worker() {
      while (next < paths.length && !stopRef.current) {
        const path = paths[next];
        next += 1;
        results[path] = (await canLoad(path)) ? "ok" : "broken";
        done += 1;
        if (done % 10 === 0 || done === paths.length) {
          setStatus({ ...results });
          setScan({ done, total: paths.length });
        }
      }
    }
    await Promise.all(Array.from({ length: CONCURRENCY }, worker));
    setStatus({ ...results });
    setScan(null);
  }, []);

  useEffect(() => {
    runScan();
    return () => { stopRef.current = true; };
  }, [runScan]);

  const broken = [...groups.entries()].filter(([path]) => status[path] === "broken");

  async function replace(from, to) {
    try {
      const res = await api.post("/api/admin/media/replace", { from, to });
      toast.success(to ? t("media.replaced", { count: res.data.products + res.data.categories }) : t("media.removed", { count: res.data.products + res.data.categories }));
      setRefs((list) => list.map((r) => (r.path === from ? { ...r, path: to } : r)).filter((r) => r.path || r.field === "image"));
      setStatus((s) => {
        const next = { ...s };
        delete next[from];
        if (to) next[to] = "ok";
        return next;
      });
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  }

  async function removeAll() {
    const ok = await confirm({ title: t("media.removeAllTitle"), message: t("media.removeAllText", { count: broken.length }), confirmLabel: t("media.removeAll"), tone: "danger" });
    if (!ok) return;
    for (const [path] of broken) await replace(path, "");
  }

  if (error) return <div className="card"><ErrorState message={error} onRetry={runScan} /></div>;

  return (
    <div className="space-y-5">
      <Panel
        title={scan ? t("media.scanning", { done: scan.done, total: scan.total }) : t("media.scanDone", { checked: Object.keys(status).length, broken: broken.length })}
        description={t("media.scanText")}
        actions={(
          <div className="flex gap-2">
            {broken.length > 0 && !scan && (
              <button type="button" onClick={removeAll} className="btn-outline btn-sm text-rose-600"><Trash2 className="h-4 w-4" aria-hidden="true" /> {t("media.removeAll")}</button>
            )}
            <button type="button" onClick={runScan} disabled={Boolean(scan)} className="btn-outline btn-sm">
              <RefreshCw className={`h-4 w-4 ${scan ? "animate-spin" : ""}`} aria-hidden="true" /> {t("media.rescan")}
            </button>
          </div>
        )}
        bodyClassName="px-5 pb-4"
      >
        {scan && (
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={scan.total} aria-valuenow={scan.done}>
            <div className="h-full bg-primary-500 transition-all" style={{ width: `${(scan.done / Math.max(1, scan.total)) * 100}%` }} />
          </div>
        )}
        {noImage.length > 0 && (
          <button type="button" onClick={() => setMissingMain((v) => !v)} className="mt-4 text-xs font-bold text-amber-700 hover:underline" aria-expanded={missingMain}>
            {t("media.noMainImage", { count: noImage.length })}
          </button>
        )}
        {missingMain && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {noImage.map((r) => (
              <li key={r.id}><Link to={`/admin/products/${r.id}/edit`} className="inline-block max-w-56 truncate rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200">{r.name || `#${r.id}`}</Link></li>
            ))}
          </ul>
        )}
      </Panel>

      {!scan && broken.length === 0 && Object.keys(status).length > 0 && (
        <div className="card"><EmptyState icon={CheckCircle2} title={t("media.allFine")} message={t("media.allFineText")} /></div>
      )}

      {broken.length > 0 && (
        <Panel title={t("media.brokenTitle", { count: broken.length })} bodyClassName="divide-y divide-slate-100">
          {broken.map(([path, list]) => (
            <div key={path} className="flex flex-wrap items-start gap-4 p-4">
              <span className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-400"><ImageOff className="h-6 w-6" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1">
                <p className="break-all font-mono text-xs text-slate-700" dir="ltr">{path}</p>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {list.slice(0, 8).map((ref) => (
                    <li key={`${ref.kind}-${ref.id}-${ref.field}-${ref.index}`}>
                      <Link
                        to={ref.kind === "product" ? `/admin/products/${ref.id}/edit` : "/admin/categories"}
                        className="inline-flex max-w-64 items-center gap-1 truncate rounded-lg bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        <span className="truncate">{ref.name || `#${ref.id}`}</span>
                        <span className="shrink-0 text-slate-400">· {t(`media.fields.${ref.kind === "category" ? "category" : ref.field}`)}</span>
                      </Link>
                    </li>
                  ))}
                  {list.length > 8 && <li className="px-2 py-1 text-[11px] text-slate-400">{t("media.more", { count: list.length - 8 })}</li>}
                </ul>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => setFixing(path)} className="btn-primary btn-sm"><Replace className="h-4 w-4" aria-hidden="true" /> {t("media.replace")}</button>
                <button type="button" onClick={() => replace(path, "")} className="btn-outline btn-sm text-rose-600" title={t("media.removeText")}><Trash2 className="h-4 w-4" aria-hidden="true" /> {t("media.remove")}</button>
              </div>
            </div>
          ))}
        </Panel>
      )}

      <ReplaceDialog path={fixing} onClose={() => setFixing(null)} onReplace={async (to) => { if (await replace(fixing, to)) setFixing(null); }} />
    </div>
  );
}

function ReplaceDialog({ path, onClose, onReplace }) {
  const { t } = useLanguage("admin");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [library, setLibrary] = useState(null);
  useEffect(() => {
    if (!path) return;
    setValue("");
    api.get("/api/admin/media").then((res) => setLibrary(res.data.files.filter((f) => f.kind === "image"))).catch(() => setLibrary([]));
  }, [path]);

  return (
    <Modal
      open={Boolean(path)}
      onClose={onClose}
      title={t("media.replaceTitle")}
      description={path}
      size="lg"
      busy={busy}
      footer={(
        <>
          <button type="button" onClick={onClose} className="btn-outline">{t("media.cancel")}</button>
          <button type="button" disabled={!value || busy} onClick={async () => { setBusy(true); await onReplace(value); setBusy(false); }} className="btn-primary">
            {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />} {t("media.replaceEverywhere")}
          </button>
        </>
      )}
    >
      <div className="space-y-5">
        <ImageField label={t("media.newImage")} value={value} onChange={setValue} />
        {library && library.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-bold text-slate-600">{t("media.orPick")}</p>
            <ul className="grid max-h-64 grid-cols-4 gap-2 overflow-auto sm:grid-cols-6">
              {library.map((file) => (
                <li key={file.path}>
                  <button
                    type="button"
                    onClick={() => setValue(file.path)}
                    aria-pressed={value === file.path}
                    className={`block w-full overflow-hidden rounded-lg border-2 ${value === file.path ? "border-primary-500" : "border-transparent hover:border-slate-300"}`}
                    title={file.name}
                  >
                    <ProductImage src={getImageUrl(file.path)} alt={file.name} fit="contain" className="aspect-square" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Modal>
  );
}

// ---------- file library ----------

function FileLibrary() {
  const { t } = useLanguage("admin");
  const toast = useToast();
  const confirm = useConfirm();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState(() => new Set()); // paths selected for deleting
  const [uploading, setUploading] = useState(null); // { done, total }
  const [attach, setAttach] = useState({ on: true, matchBy: "sku", replaceMain: false });
  const [attachResult, setAttachResult] = useState(null);
  const inputRef = useRef(null);

  async function uploadMany(fileList) {
    const files = [...(fileList || [])];
    if (!files.length) return;
    setUploading({ done: 0, total: files.length });
    setAttachResult(null);
    const uploaded = [];
    let failed = 0;
    for (const file of files) {
      try {
        uploaded.push({ path: await uploadMedia(file), name: file.name });
      } catch (err) {
        failed += 1;
        toast.error(err.message);
      }
      setUploading((u) => ({ ...u, done: u.done + 1 }));
    }
    if (uploaded.length && attach.on) {
      try {
        const res = await api.post("/api/admin/media/attach", { files: uploaded, matchBy: attach.matchBy, replaceMain: attach.replaceMain }, { timeout: 120000 });
        setAttachResult(res.data);
      } catch (err) {
        toast.error(getErrorMessage(err));
      }
    }
    toast.success(t("media.uploadedCount", { count: uploaded.length }));
    if (failed) toast.error(t("media.uploadFailed", { count: failed }));
    setUploading(null);
    if (inputRef.current) inputRef.current.value = "";
    load();
  }

  async function deletePicked() {
    const list = (data?.files || []).filter((f) => picked.has(f.path));
    const used = list.filter((f) => f.usedBy).length;
    const ok = await confirm({
      title: t("media.deleteSelectedTitle"),
      message: used ? t("media.deleteSelectedUsed", { count: list.length, used }) : t("media.deleteSelectedText", { count: list.length }),
      confirmLabel: t("media.delete"),
      tone: "danger",
    });
    if (!ok) return;
    try {
      const res = await api.post("/api/admin/media/delete", { paths: list.map((f) => f.path), force: true }, { timeout: 120000 });
      toast.success(t("media.deletedCount", { count: res.data.deleted.length }));
      for (const f of res.data.failed) toast.error(`${f.path}: ${f.message}`);
      setPicked(new Set());
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await api.get("/api/admin/media");
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const files = (data?.files || []).filter((f) => {
    if (filter === "unused" && f.usedBy) return false;
    if (filter === "images" && f.kind !== "image") return false;
    if (filter === "videos" && f.kind !== "video") return false;
    return !query || f.name.toLowerCase().includes(query.toLowerCase());
  });
  const unused = (data?.files || []).filter((f) => !f.usedBy);
  const totalSize = (data?.files || []).reduce((sum, f) => sum + (f.size || 0), 0);

  async function remove(file, { ask = true } = {}) {
    if (ask) {
      const ok = await confirm({
        title: t("media.deleteTitle"),
        message: file.usedBy ? t("media.deleteUsed", { count: file.usedBy }) : t("media.deleteText", { name: file.name }),
        confirmLabel: t("media.delete"),
        tone: "danger",
      });
      if (!ok) return false;
    }
    try {
      await api.delete("/api/admin/media", { params: { path: file.path, force: file.usedBy ? 1 : undefined } });
      setData((d) => ({ ...d, files: d.files.filter((f) => f.path !== file.path) }));
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  }

  async function removeUnused() {
    const ok = await confirm({ title: t("media.deleteUnusedTitle"), message: t("media.deleteUnusedText", { count: unused.length }), confirmLabel: t("media.delete"), tone: "danger" });
    if (!ok) return;
    let count = 0;
    for (const file of unused) if (await remove(file, { ask: false })) count += 1;
    toast.success(t("media.deletedCount", { count }));
  }

  function copy(path) {
    navigator.clipboard?.writeText(path).then(() => toast.success(t("media.copied")), () => toast.error(path));
  }

  if (error) return <div className="card"><ErrorState message={error} onRetry={load} /></div>;
  if (!data) return <div className="grid min-h-60 place-items-center"><Loader2 className="h-7 w-7 animate-spin text-primary-500" aria-label={t("media.loading")} /></div>;

  return (
    <Panel
      title={t("media.filesTitle", { count: data.files.length, size: formatSize(totalSize) })}
      description={data.storage === "cloudinary" ? t("media.storageCloud") : t("media.storageLocal")}
      actions={(
        <div className="flex flex-wrap items-center gap-2">
          {picked.size > 0 && (
            <button type="button" onClick={deletePicked} className="btn-primary btn-sm bg-rose-600 hover:bg-rose-700"><Trash2 className="h-4 w-4" aria-hidden="true" /> {t("media.deleteSelected", { count: picked.size })}</button>
          )}
          <label className="relative">
            <span className="sr-only">{t("media.search")}</span>
            <Search className="pointer-events-none absolute start-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("media.search")} className="input h-9 w-44 py-1 ps-8 text-xs" />
          </label>
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input h-9 w-auto py-1 text-xs" aria-label={t("media.filter")}>
            {["all", "unused", "images", "videos"].map((f) => <option key={f} value={f}>{t(`media.filters.${f}`)}</option>)}
          </select>
          {unused.length > 0 && (
            <button type="button" onClick={removeUnused} className="btn-outline btn-sm text-rose-600"><Trash2 className="h-4 w-4" aria-hidden="true" /> {t("media.deleteUnused", { count: unused.length })}</button>
          )}
        </div>
      )}
      bodyClassName="p-4"
    >
      {/* Bulk upload, optionally straight onto products by file name */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); uploadMany(e.dataTransfer.files); }}
        className="mb-4 flex flex-wrap items-center gap-4 rounded-2xl border-2 border-dashed border-slate-200 p-4"
      >
        <UploadCloud className="h-8 w-8 shrink-0 text-slate-400" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-secondary">{uploading ? t("media.uploadingCount", { done: uploading.done, total: uploading.total }) : t("media.bulkUpload")}</p>
          <label className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={attach.on} onChange={(e) => setAttach((a) => ({ ...a, on: e.target.checked }))} className="h-4 w-4 accent-[var(--color-primary-500)]" />
            <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> {t("media.attachByName")}
            {attach.on && (
              <select value={attach.matchBy} onChange={(e) => setAttach((a) => ({ ...a, matchBy: e.target.value }))} className="input h-8 w-auto py-0.5 text-xs" aria-label={t("media.matchBy")}>
                {["sku", "slug", "id"].map((m) => <option key={m} value={m}>{t(`media.match.${m}`)}</option>)}
              </select>
            )}
            {attach.on && (
              <span className="inline-flex items-center gap-1.5">
                <input type="checkbox" checked={attach.replaceMain} onChange={(e) => setAttach((a) => ({ ...a, replaceMain: e.target.checked }))} className="h-4 w-4 accent-[var(--color-primary-500)]" />
                {t("media.replaceMain")}
              </span>
            )}
          </label>
          {attach.on && <p className="mt-1 text-[11px] text-slate-400">{t("media.attachHint")}</p>}
        </div>
        <button type="button" onClick={() => inputRef.current?.click()} disabled={Boolean(uploading)} className="btn-primary btn-sm">
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UploadCloud className="h-4 w-4" aria-hidden="true" />} {t("media.chooseFiles")}
        </button>
        <input ref={inputRef} type="file" multiple accept={ALLOWED_MEDIA_TYPES.join(",")} className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => uploadMany(e.target.files)} />
        {uploading && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuemin={0} aria-valuemax={uploading.total} aria-valuenow={uploading.done}>
            <div className="h-full bg-primary-500 transition-all" style={{ width: `${(uploading.done / uploading.total) * 100}%` }} />
          </div>
        )}
        {attachResult && (
          <div className="w-full rounded-xl bg-slate-50 p-3 text-xs">
            <p className="font-bold text-emerald-700">{t("media.attached", { count: attachResult.matched.length })}</p>
            {attachResult.matched.length > 0 && (
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {attachResult.matched.slice(0, 30).map((m) => (
                  <li key={m.productId}><Link to={`/admin/products/${m.productId}/edit`} className="inline-block rounded-md bg-white px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200 hover:text-primary-600">{m.sku || m.name} · {m.files}</Link></li>
                ))}
              </ul>
            )}
            {attachResult.unmatched.length > 0 && (
              <p className="mt-2 text-amber-800">{t("media.unmatched", { count: attachResult.unmatched.length })} <span className="font-mono text-[10px]" dir="ltr">{attachResult.unmatched.slice(0, 20).join(", ")}</span></p>
            )}
          </div>
        )}
      </div>

      {files.length === 0 ? (
        <EmptyState icon={Images} title={t("media.noFiles")} message={t("media.noFilesText")} />
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {files.map((file) => (
            <li key={file.path} className={`relative overflow-hidden rounded-xl border bg-white ${picked.has(file.path) ? "border-primary-400 ring-2 ring-primary-200" : "border-slate-200"}`}>
              <input
                type="checkbox"
                checked={picked.has(file.path)}
                onChange={() => setPicked((prev) => { const next = new Set(prev); if (next.has(file.path)) next.delete(file.path); else next.add(file.path); return next; })}
                aria-label={t("media.selectFile", { name: file.name })}
                className="absolute start-2 top-2 z-10 h-4 w-4 cursor-pointer accent-[var(--color-primary-500)]"
              />
              {file.kind === "video"
                ? <VideoThumb src={getImageUrl(file.path)} poster={getVideoPoster(file.path)} className="aspect-square" />
                : <ProductImage src={getImageUrl(file.path)} alt={file.name} fit="contain" className="aspect-square" />}
              <div className="space-y-1.5 border-t border-slate-100 p-2">
                <p className="truncate font-mono text-[10px] text-slate-500" title={file.name} dir="ltr">{file.name}</p>
                <div className="flex items-center justify-between gap-1">
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold ${file.usedBy ? "bg-emerald-50 text-emerald-700" : "bg-amber-100 text-amber-800"}`}>
                    {file.usedBy ? t("media.usedBy", { count: file.usedBy }) : t("media.unused")}
                  </span>
                  <span className="text-[10px] text-slate-400">{formatSize(file.size || 0)}</span>
                </div>
                <div className="flex justify-end gap-1">
                  {file.kind === "video" && <FileVideo className="me-auto h-4 w-4 text-slate-400" aria-label={t("media.video")} />}
                  <button type="button" onClick={() => copy(file.path)} className="grid h-7 w-7 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title={t("media.copyPath")}><Copy className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only">{t("media.copyPath")}</span></button>
                  <a href={getImageUrl(file.path)} target="_blank" rel="noopener noreferrer" className="grid h-7 w-7 place-items-center rounded-lg text-slate-500 hover:bg-slate-100" title={t("media.open")}><ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only">{t("media.open")}</span></a>
                  <button type="button" onClick={() => remove(file)} className="grid h-7 w-7 place-items-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600" title={t("media.delete")}><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only">{t("media.delete")}</span></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 text-xs text-slate-400">{t("media.libraryNote", { count: formatNumber(data.files.length) })}</p>
    </Panel>
  );
}

