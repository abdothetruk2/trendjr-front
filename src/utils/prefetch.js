import api from '../services/api';
import { apiCache } from './apiCache';

const seen = new Set();

export function prefetchProduct(id) {
  if (!id) return;
  const key = `/api/products/${encodeURIComponent(id)}`;
  if (seen.has(key) || apiCache.peek(key)?.fresh) return;
  seen.add(key);
  apiCache.dedupe(key, () =>
    api.get(key).then((res) => ({ data: res.data, total: null })),
  ).catch(() => {
    seen.delete(key);
  });
}
