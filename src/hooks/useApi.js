import { startTransition, useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import api, { getErrorMessage } from '../services/api';
import { onCatalogChange } from '../utils/catalogSync';
import { apiCache } from '../utils/apiCache';

// GET one backend path with SWR in-memory caching & in-flight deduplication.
// `total` comes from the X-Total-Count header of paginated lists (null otherwise).
const sameAnswer = (a, b) => !a.loading && !a.error && a.status === b.status && a.total === b.total
    && JSON.stringify(a.data) === JSON.stringify(b.data);

export default function useApi(path, { live = false } = {}) {
    const [state, setState] = useState(() => {
        if (!path) return { data: null, total: null, loading: false, error: '', status: 0 };
        const cached = apiCache.peek(path);
        if (cached) {
            return {
                data: cached.value.data,
                total: cached.value.total,
                loading: false,
                error: '',
                status: cached.value.status || 200,
            };
        }
        return { data: null, total: null, loading: true, error: '', status: 0 };
    });
    const [attempt, setAttempt] = useState(0);
    const quietRef = useRef(false); // the next request is a background refresh

    useEffect(() => {
        if (!path) {
            setState({ data: null, total: null, loading: false, error: '', status: 0 });
            return undefined;
        }

        const quiet = quietRef.current;
        quietRef.current = false;

        // Instant zero-flicker paint from SWR cache
        const cached = attempt === 0 && !quiet ? apiCache.peek(path) : null;
        if (cached) {
            const cachedState = {
                data: cached.value.data,
                total: cached.value.total,
                loading: false,
                error: '',
                status: cached.value.status || 200,
            };
            setState((prev) => (sameAnswer(prev, cachedState) ? prev : cachedState));
            if (cached.fresh) return undefined;
        } else if (!quiet) {
            setState((prev) => (prev.loading && !prev.error ? prev : { ...prev, loading: true, error: '' }));
        }

        const controller = new AbortController();
        const isBackground = quiet || Boolean(cached);
        const useSharedDedupe = !quiet && attempt === 0;

        const fetchPayload = (signal) => api.get(path, signal ? { signal } : undefined).then((res) => {
            const total = Number(res.headers['x-total-count']);
            return {
                data: res.data,
                total: res.headers['x-total-count'] != null && Number.isFinite(total) ? total : null,
                status: res.status,
            };
        });

        // Shared deduplicated GETs must not be aborted by one subscriber unmounting
        // (e.g. React StrictMode double-mount or two components sharing the same endpoint).
        const request = useSharedDedupe
            ? apiCache.dedupe(path, () => fetchPayload(null))
            : fetchPayload(controller.signal).then((payload) => {
                apiCache.set(path, payload);
                return payload;
            });

        let active = true;
        request
            .then((payload) => {
                if (!active) return;
                const next = {
                    data: payload.data,
                    total: payload.total,
                    loading: false,
                    error: '',
                    status: payload.status || 200,
                };
                startTransition(() => setState((prev) => (isBackground && sameAnswer(prev, next) ? prev : next)));
            })
            .catch((err) => {
                if (!active || axios.isCancel(err)) return;
                startTransition(() => setState((prev) => (isBackground && !prev.loading
                    ? prev
                    : { data: null, total: null, loading: false, error: getErrorMessage(err), status: err.response?.status || 0 })));
            });

        return () => {
            active = false;
            if (!useSharedDedupe) controller.abort();
        };
    }, [path, attempt]);

    useEffect(() => {
        if (!live || !path) return undefined;
        return onCatalogChange(() => {
            apiCache.invalidatePrefix('/api/products');
            apiCache.invalidatePrefix('/api/categories');
            quietRef.current = true;
            setAttempt((n) => n + 1);
        });
    }, [live, path]);

    const retry = useCallback(() => {
        if (path) apiCache.invalidatePrefix(path);
        setAttempt((n) => n + 1);
    }, [path]);

    return { ...state, retry };
}
