import { useCallback, useEffect, useState } from 'react';
import api from '../services/api';

// Checkout payment methods (Admin > Payments), from GET /api/payments/options:
//   { methods: [{ id, currencies, test? }], bankTransfer: { holder, iban, bic, bank, days } | null, holdMinutes }
// Method ids: cash, bank_transfer, stripe, paypal, mollie ("card" only on old orders).

export const ONLINE_METHODS = ['stripe', 'paypal', 'mollie'];
export const isOnlineMethod = (id) => ONLINE_METHODS.includes(id);

// An online method may take only some currencies (null = any)
export const takesCurrency = (method, currency) => !method?.currencies || method.currencies.includes(String(currency || '').toUpperCase());

// Label key in common.json (payment.methods.<key>)
export const methodKey = (id) => ({ cash: 'cash', card: 'card', bank_transfer: 'bankTransfer', stripe: 'stripe', paypal: 'paypal', mollie: 'mollie' }[id] || 'other');

const TTL = 60 * 1000;
let cache = null; // { promise, at }

export function loadPaymentOptions(force = false) {
  if (!cache || force || Date.now() - cache.at > TTL) {
    const promise = api.get('/api/payments/options').then((res) => res.data);
    cache = { promise, at: Date.now() };
    promise.catch(() => { if (cache?.promise === promise) cache = null; });
  }
  return cache.promise;
}

// { options, loading, error, retry }
export function usePaymentOptions() {
  const [state, setState] = useState({ options: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    loadPaymentOptions(attempt > 0)
      .then((options) => { if (alive) setState({ options, loading: false, error: null }); })
      .catch((error) => { if (alive) setState({ options: null, loading: false, error }); });
    return () => { alive = false; };
  }, [attempt]);
  const retry = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: null }));
    setAttempt((n) => n + 1);
  }, []);
  return { ...state, retry };
}

// Which kinds of payment the shop offers; everything while unknown (the legal texts then
// describe all of them rather than leave one out)
export function offeredPayments(options) {
  const ids = options ? options.methods.map((m) => m.id) : ['cash', 'bank_transfer', ...ONLINE_METHODS];
  const has = (id) => ids.includes(id);
  return {
    cod: has('cash'),
    bank: has('bank_transfer'),
    stripe: has('stripe'),
    paypal: has('paypal'),
    mollie: has('mollie'),
    online: ONLINE_METHODS.some(has),
    offline: has('cash') || has('bank_transfer'),
  };
}

// Opens the provider's payment page for an order (method: switch to another online method).
// No page (url null) means nothing is left to pay: an earlier attempt went through meanwhile,
// or the total is 0. Then the order page opens and shows it as paid.
export async function startOnlinePayment(orderId, method) {
  const res = await api.post(`/api/payments/orders/${orderId}/checkout`, method ? { method } : {});
  window.location.assign(res.data?.url || `/orders/${orderId}?payment=return`);
  return res.data;
}

// Back from the payment page: the server asks the provider and answers with the order
export async function verifyPayment(orderId) {
  const res = await api.post(`/api/payments/orders/${orderId}/verify`);
  return res.data;
}
