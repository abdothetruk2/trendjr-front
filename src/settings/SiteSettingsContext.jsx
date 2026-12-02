import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api from '../services/api';
import { getImageUrl } from '../utils/product';
import { applyCustomCode, applyFavicon, applyTheme, mergeSettings } from './theme';
import { SITE } from '../config/site';
import { setSeoDefaults } from '../i18n/seo';
import { setTextOverrides } from '../i18n/overrides';

// Store appearance and plugin switches from GET /api/settings (edited in Admin > Appearance
// and Admin > Plugins). The last answer is kept in localStorage, so colors, fonts and the
// logo are right from the first paint on later visits.
//
// Live preview: the Appearance page shows the store in an <iframe> with ?preview=1.
// That frame takes the unsaved draft from the dashboard through postMessage.

const CACHE_KEY = 'trendjr_site_settings';
const PREVIEW_KEY = 'trendjr_preview';
const MSG_DRAFT = 'trendjr:preview-settings';
const MSG_READY = 'trendjr:preview-ready';

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isPreviewFrame() {
  if (typeof window === 'undefined' || window.parent === window) return false;
  try {
    if (new URLSearchParams(window.location.search).has('preview')) sessionStorage.setItem(PREVIEW_KEY, '1');
    return sessionStorage.getItem(PREVIEW_KEY) === '1';
  } catch {
    return false;
  }
}

const SiteSettingsContext = createContext(null);
const initial = mergeSettings(readCache());
// Before the first render: no flash of the default colors or texts
if (typeof document !== 'undefined') applyTheme(initial.theme);
setTextOverrides(initial.texts);

export function SiteSettingsProvider({ children }) {
  const preview = useMemo(isPreviewFrame, []);
  const [settings, setSettings] = useState(initial);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await api.get('/api/settings');
      const next = mergeSettings(res.data);
      localStorage.setItem(CACHE_KEY, JSON.stringify(res.data));
      if (!preview) setSettings(next);
      return next;
    } catch {
      return null; // keep the cached / default look
    } finally {
      setLoaded(true);
    }
  }, [preview]);

  useEffect(() => { refresh(); }, [refresh]);

  // Preview frame: follow the dashboard's draft
  useEffect(() => {
    if (!preview) return undefined;
    function onMessage(event) {
      if (event.origin !== window.location.origin || event.data?.type !== MSG_DRAFT) return;
      setSettings(mergeSettings(event.data.settings));
    }
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: MSG_READY }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, [preview]);

  useEffect(() => {
    applyTheme(settings.theme);
    setTextOverrides(settings.texts);
    applyFavicon(settings.branding.favicon, getImageUrl);
    applyCustomCode(settings.customCode, { allowScripts: !preview });
    setSeoDefaults({ ...settings.seo, siteName: settings.branding.siteName, image: settings.seo.ogImage ? new URL(getImageUrl(settings.seo.ogImage), window.location.origin).href : '' });
  }, [settings, preview]);

  const value = useMemo(() => ({ settings, loaded, preview, refresh }), [settings, loaded, preview, refresh]);
  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

// Store contact details: the dashboard values, else the build-time ones (src/config/site.js)
export function useStoreInfo() {
  const { settings } = useContext(SiteSettingsContext) || { settings: initial };
  const s = settings.store;
  return {
    name: settings.branding.siteName?.trim() || SITE.name,
    email: s.email || SITE.supportEmail,
    phone: s.phone || SITE.supportPhone,
    whatsapp: (s.whatsapp || SITE.whatsapp || '').replace(/[^\d]/g, ''),
    address: s.address || SITE.address,
    mapUrl: s.mapUrl || '',
    promoCode: (s.promoCode || SITE.promoCode || '').toUpperCase(),
  };
}

export function useSiteSettings() {
  return useContext(SiteSettingsContext) || { settings: initial, loaded: false, preview: false, refresh: async () => null };
}

// For the dashboard: send a draft to a preview <iframe>
export function postPreviewSettings(frame, settings) {
  frame?.contentWindow?.postMessage({ type: MSG_DRAFT, settings }, window.location.origin);
}
export const PREVIEW_READY = MSG_READY;
