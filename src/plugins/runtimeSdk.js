import React from 'react';
import { createRoot } from 'react-dom/client';
import api from '../services/api';
import { formatPrice, formatMoney, getImageUrl } from '../utils/product';
import { sanitizeSelector } from '../utils/visualEditor';

// Global Trend Gr Runtime Developer SDK (window.TrendGr).
// Allows any developer or live Visual Editor script (React, jQuery, or Vanilla JS)
// to mount React components into any CSS selector, register runtime PluginSlot widgets
// without rebuilding, emit/subscribe to storefront events, or call Trend Gr APIs.

const slotRegistry = new Map(); // slotName -> Map<id, { id, Component }>
const slotListeners = new Set();
const eventListeners = new Map(); // eventName -> Set<fn>
const mountedRoots = new Map(); // mountId -> { root, host }

let jqueryPromise = null;

function notifySlots() {
  for (const fn of slotListeners) {
    try {
      fn();
    } catch {
      // keep subscribers isolated
    }
  }
}

export function registerRuntimeSlot(slotName, id, Component) {
  if (!slotName || !id || typeof Component !== 'function') return () => {};
  if (!slotRegistry.has(slotName)) slotRegistry.set(slotName, new Map());
  slotRegistry.get(slotName).set(String(id), { id: String(id), Component });
  notifySlots();
  return () => unregisterRuntimeSlot(slotName, id);
}

export function unregisterRuntimeSlot(slotName, id) {
  const bucket = slotRegistry.get(slotName);
  if (!bucket) return;
  if (bucket.delete(String(id))) notifySlots();
}

export function getRuntimeSlotEntries(slotName) {
  const bucket = slotRegistry.get(slotName);
  return bucket ? Array.from(bucket.values()) : [];
}

export function subscribeRuntimeSlots(listener) {
  slotListeners.add(listener);
  return () => slotListeners.delete(listener);
}

export const pluginEvents = {
  on(event, fn) {
    if (!event || typeof fn !== 'function') return () => {};
    if (!eventListeners.has(event)) eventListeners.set(event, new Set());
    eventListeners.get(event).add(fn);
    return () => eventListeners.get(event)?.delete(fn);
  },
  off(event, fn) {
    eventListeners.get(event)?.delete(fn);
  },
  emit(event, payload) {
    const set = eventListeners.get(event);
    if (!set) return;
    for (const fn of set) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`TrendGr event "${event}" listener failed:`, err);
      }
    }
  },
};

export async function loadJQuery() {
  if (typeof window !== 'undefined' && window.jQuery) return window.jQuery;
  if (!jqueryPromise) {
    jqueryPromise = import('jquery').then((mod) => {
      const jq = mod.default || mod;
      if (typeof window !== 'undefined') {
        window.$ = window.jQuery = jq;
      }
      return jq;
    });
  }
  return jqueryPromise;
}

/**
 * Mounts a React component cleanly relative to any DOM element selected by CSS selector.
 * position: 'after' | 'before' | 'prepend' | 'append' | 'replace'
 */
export function mountReact(selector, Component, options = {}) {
  const safeSel = sanitizeSelector(selector);
  if (!safeSel || typeof document === 'undefined' || typeof Component !== 'function') return null;
  const target = document.querySelector(safeSel);
  if (!target || !target.parentElement) return null;

  const position = ['after', 'before', 'prepend', 'append', 'replace'].includes(options.position)
    ? options.position
    : 'after';
  const mountId = String(options.id || `tgr_mount_${safeSel.replace(/[^\w-]/g, '_')}_${position}`);

  // Clean up any previous mount with the same ID
  if (mountedRoots.has(mountId)) {
    const prev = mountedRoots.get(mountId);
    try { prev.root.unmount(); } catch { /* ignore */ }
    prev.host?.remove();
    mountedRoots.delete(mountId);
  }

  const host = document.createElement('div');
  host.setAttribute('data-trendgr-react-mount', mountId);
  host.style.display = options.inline ? 'inline-block' : 'block';
  if (options.className) host.className = String(options.className);

  if (position === 'before') target.parentElement.insertBefore(host, target);
  else if (position === 'after') target.parentElement.insertBefore(host, target.nextSibling);
  else if (position === 'prepend') target.prepend(host);
  else if (position === 'replace') {
    target.style.display = 'none';
    target.parentElement.insertBefore(host, target.nextSibling);
  } else {
    target.appendChild(host);
  }

  const root = createRoot(host);
  root.render(React.createElement(Component, options.props || {}));
  mountedRoots.set(mountId, { root, host, replacedTarget: position === 'replace' ? target : null });

  return () => {
    const entry = mountedRoots.get(mountId);
    if (!entry) return;
    try { entry.root.unmount(); } catch { /* ignore */ }
    entry.host?.remove();
    if (entry.replacedTarget) entry.replacedTarget.style.display = '';
    mountedRoots.delete(mountId);
  };
}

export function unmountAllReact() {
  for (const [id, entry] of mountedRoots.entries()) {
    try { entry.root.unmount(); } catch { /* ignore */ }
    entry.host?.remove();
    if (entry.replacedTarget) entry.replacedTarget.style.display = '';
    mountedRoots.delete(id);
  }
}

export function initTrendGrRuntimeSdk() {
  if (typeof window === 'undefined') return null;
  const sdk = {
    version: '2.0.0',
    React,
    createRoot,
    loadJQuery,
    mountReact,
    unmountAllReact,
    registerSlot: registerRuntimeSlot,
    unregisterSlot: unregisterRuntimeSlot,
    events: pluginEvents,
    api,
    formatPrice,
    formatMoney,
    getImageUrl,
    select: (selector) => {
      const safe = sanitizeSelector(selector);
      return safe ? document.querySelector(safe) : null;
    },
    selectAll: (selector) => {
      const safe = sanitizeSelector(selector);
      return safe ? Array.from(document.querySelectorAll(safe)) : [];
    },
  };
  window.TrendGr = sdk;
  return sdk;
}
