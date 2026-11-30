// Everything a React plugin usually needs, from one import:
//
//   import { definePlugin, usePluginApi, usePluginConfig, useCart, formatPrice } from '../sdk';
//
// See PLUGINS.md. Create a new plugin with:  npm run plugin:new -- my-plugin
import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { getErrorMessage } from '../services/api';
import { useSiteSettings } from '../settings/SiteSettingsContext';

export { default as api, getErrorMessage } from '../services/api';
export { useCart } from '../context/CartContext';
export { useAuth } from '../context/AuthContext';
export { useWishlist } from '../context/WishlistContext';
export { useToast } from '../context/ToastContext';
export { useSiteSettings, useStoreInfo } from '../settings/SiteSettingsContext';
export { default as useLanguage } from '../i18n/useLanguage';
export { formatPrice, formatMoney, getText, getImageUrl, getProductView, productPath } from '../utils/product';

const NAME = /^[a-z0-9][a-z0-9-]{0,48}$/;
const FIELD_TYPES = ['text', 'textarea', 'url', 'color', 'number', 'boolean', 'select'];

// Checks a plugin definition and fills in the defaults. Mistakes are reported in the
// browser console (development) instead of breaking the store.
export function definePlugin(def) {
  const problems = [];
  if (!def || typeof def !== 'object') throw new Error('definePlugin needs an object');
  if (!NAME.test(def.name || '')) problems.push('name must be lowercase letters, digits and hyphens');
  for (const field of def.settings || []) {
    if (!field.key) problems.push('every setting needs a key');
    if (field.type && !FIELD_TYPES.includes(field.type)) problems.push(`setting "${field.key}": unknown type "${field.type}"`);
  }
  for (const route of def.routes || []) {
    if (!/^\/[\w\-/]*$/.test(route.path || '')) problems.push(`route "${route.path}": the path must start with /`);
    if (typeof route.element !== 'function') problems.push(`route "${route.path}": element must be a component`);
  }
  if (problems.length && import.meta.env.DEV) console.warn(`Plugin "${def.name}":\n- ${problems.join('\n- ')}`);
  return {
    title: def.name,
    description: '',
    version: '1.0.0',
    enabledByDefault: false,
    settings: [],
    slots: {},
    routes: [],
    ...def,
  };
}

// The plugin's settings (from Admin > Plugins), defaults filled in by the caller
export function usePluginConfig(name, defaults = {}) {
  const { settings } = useSiteSettings();
  return { ...defaults, ...(settings.plugins?.[name]?.config || {}) };
}

export function usePluginEnabled(name) {
  const { settings } = useSiteSettings();
  return settings.plugins?.[name]?.enabled === true;
}

// Calls the plugin's own backend routes:
//   const pluginApi = usePluginApi('my-plugin');
//   await pluginApi.get('/hello')               -> GET  /api/plugins/my-plugin/hello
//   await pluginApi.admin.post('/run', { … })   -> POST /api/admin/plugins/my-plugin/api/run
// Each call returns the response body (axios errors are thrown).
export function usePluginApi(name) {
  return useMemo(() => {
    const make = (base) => ({
      get: (path = '', config) => api.get(`${base}${path}`, config).then((r) => r.data),
      post: (path = '', body, config) => api.post(`${base}${path}`, body, config).then((r) => r.data),
      put: (path = '', body, config) => api.put(`${base}${path}`, body, config).then((r) => r.data),
      patch: (path = '', body, config) => api.patch(`${base}${path}`, body, config).then((r) => r.data),
      del: (path = '', config) => api.delete(`${base}${path}`, config).then((r) => r.data),
    });
    return { ...make(`/api/plugins/${name}`), admin: make(`/api/admin/plugins/${name}/api`) };
  }, [name]);
}

// Loads data once (and again on reload()):  const { data, loading, error, reload } = usePluginData(() => pluginApi.get('/x'))
export function usePluginData(load, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: '' });
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((n) => n + 1), []);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: '' }));
    Promise.resolve()
      .then(load)
      .then((data) => { if (alive) setState({ data, loading: false, error: '' }); })
      .catch((err) => { if (alive) setState({ data: null, loading: false, error: getErrorMessage(err) }); });
    return () => { alive = false; };
  }, [tick, ...deps]); // eslint-disable-line react-hooks/exhaustive-deps
  return { ...state, reload };
}
