// Lightweight in-memory SWR cache + in-flight request deduplication for storefront GET APIs.

const TTL_MS = 60 * 1000;
const STALE_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 120;

const store = new Map(); // key -> { value, at }
const inflight = new Map(); // key -> Promise

export const apiCache = {
  peek(key) {
    if (!key) return null;
    const hit = store.get(key);
    if (!hit) return null;
    const age = Date.now() - hit.at;
    if (age > STALE_MS) {
      store.delete(key);
      return null;
    }
    return { value: hit.value, fresh: age <= TTL_MS };
  },

  set(key, value) {
    if (!key) return;
    if (store.size >= MAX_ENTRIES && !store.has(key)) {
      const oldest = store.keys().next().value;
      if (oldest !== undefined) store.delete(oldest);
    }
    store.set(key, { value, at: Date.now() });
  },

  dedupe(key, fetcher) {
    if (inflight.has(key)) return inflight.get(key);
    const promise = Promise.resolve()
      .then(fetcher)
      .then((value) => {
        apiCache.set(key, value);
        return value;
      })
      .finally(() => {
        inflight.delete(key);
      });
    inflight.set(key, promise);
    return promise;
  },

  invalidatePrefix(prefix) {
    if (!prefix) return;
    for (const key of store.keys()) {
      if (key.startsWith(prefix)) store.delete(key);
    }
  },

  clear() {
    store.clear();
    inflight.clear();
  },
};

export default apiCache;
