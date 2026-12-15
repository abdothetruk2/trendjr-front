const LOCAL_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/i;
const PREVIEW_HOST_RE = /(^localhost$|^127\.0\.0\.1$|\.run\.app$)/i;

export function normalizeApiUrl(value, fallback = 'http://localhost:3000') {
  return String(value || fallback).trim().replace(/\/+$/, '').replace(/\/api$/, '');
}

export function isRemoteApiUrl(url) {
  return /^https?:\/\//i.test(url) && !LOCAL_ORIGIN_RE.test(url);
}

// Route browser requests through same-origin relative URLs ('') when running under
// Vite dev server or AI Studio preview hosts so Vite's proxy forwards /api and /uploads
// without triggering cross-origin (CORS) blocks.
export function resolveApiUrl({ envApiUrl, isDev = false, hostname = '' } = {}) {
  const normalized = normalizeApiUrl(envApiUrl);
  if (isRemoteApiUrl(normalized) && (isDev || PREVIEW_HOST_RE.test(hostname))) {
    return '';
  }
  return normalized;
}

const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
export const API_URL = resolveApiUrl({
  envApiUrl: import.meta.env?.VITE_API_URL,
  isDev: Boolean(import.meta.env?.DEV),
  hostname: currentHost,
});
