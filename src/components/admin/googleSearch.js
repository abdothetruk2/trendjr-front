import { useEffect, useState } from 'react';
import api, { getErrorMessage } from '../../services/api';
import { LANGS } from './TranslationEditor';

// Google search by a product's name in the product form: photos (GooglePhotoSearch) and
// product pages to fill the details from (ProductFromUrl). With a search service set up in
// Admin > Sign-in & services, the results come from the server (POST /api/admin/google-search);
// without one, Google opens in a new tab.

// { enabled, provider, name, from }, asked once per page load
let statusCache = null;
let statusRequest = null;

function loadStatus() {
  statusRequest ||= api.get('/api/admin/google-search/status')
    .then((res) => ({ enabled: res.data?.enabled === true, provider: res.data?.provider || null, name: res.data?.name || null, from: res.data?.from || null }))
    .catch(() => ({ enabled: false, provider: null, name: null, from: null }))
    .then((status) => {
      statusCache = status;
      statusRequest = null;
      return status;
    });
  return statusRequest;
}

// null while it is being asked
export function useGoogleSearchStatus() {
  const [status, setStatus] = useState(statusCache);
  useEffect(() => {
    if (statusCache) {
      setStatus(statusCache);
      return undefined;
    }
    let alive = true;
    loadStatus().then((value) => { if (alive) setStatus(value); });
    return () => { alive = false; };
  }, []);
  return status;
}

// After Admin > Sign-in & services was saved: ask again next time
export function resetGoogleSearchStatus() {
  statusCache = null;
}

// -> { results, more, page }   type "images" | "web". Throws an Error with a readable message.
export async function searchGoogle({ q, type, lang, page = 1 }) {
  try {
    const res = await api.post('/api/admin/google-search', { q, type, lang, page }, { timeout: 30000 });
    return { results: Array.isArray(res.data?.results) ? res.data.results : [], more: res.data?.more === true, page };
  } catch (err) {
    throw new Error(getErrorMessage(err));
  }
}

// Google itself, in a new tab (no search service, or to look further there)
export function googleUrl(q, type = 'web') {
  const params = new URLSearchParams({ q: q.trim() });
  if (type === 'images') params.set('tbm', 'isch');
  return `https://www.google.com/search?${params}`;
}

// Search words for a product: its name (in the dashboard's language when filled in, else
// English, else any language), with the brand in front when the name doesn't contain it.
//   -> { q, lang }   lang: the language of the name (Google's interface language)
export function searchWordsFor(form, preferred) {
  const names = form?.name || {};
  const lang = [preferred, 'en', ...LANGS].find((code) => code && String(names[code] || '').trim()) || (LANGS.includes(preferred) ? preferred : 'en');
  const name = String(names[lang] || '').replace(/\s+/g, ' ').trim();
  const brand = String(form?.brand || '').replace(/\s+/g, ' ').trim();
  const q = brand && name && !name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${name}` : name || brand;
  return { q: q.slice(0, 200), lang: LANGS.includes(lang) ? lang : 'en' };
}

// Same words, ignoring spaces at the ends and doubled spaces
export const cleanWords = (text) => String(text || '').replace(/\s+/g, ' ').trim();
