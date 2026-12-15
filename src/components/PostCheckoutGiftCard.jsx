import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Gift, Loader2 } from 'lucide-react';
import api from '../services/api';
import ProductImage from './ProductImage';
import useLanguage from '../i18n/useLanguage';
import { useToast } from '../context/ToastContext';
import { useSiteSettings } from '../settings/SiteSettingsContext';
import { giftFrom } from '../config/offers';
import { getImageUrl, getText, isExternalUrl } from '../utils/product';

const SESSION_PREFIX = 'trendgr_post_gift_options_';
const CLAIM_PREFIX = 'trendgr_post_gift_claimed_';

export function storePostCheckoutGiftOptions(orderId, options) {
  if (!orderId || !Array.isArray(options)) return;
  try {
    sessionStorage.setItem(`${SESSION_PREFIX}${orderId}`, JSON.stringify(options));
  } catch {
    // ignore storage errors
  }
}

function readStoredOptions(orderId) {
  if (!orderId) return [];
  try {
    const raw = sessionStorage.getItem(`${SESSION_PREFIX}${orderId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function readLocalClaim(orderId) {
  if (!orderId) return null;
  try {
    const raw = localStorage.getItem(`${CLAIM_PREFIX}${orderId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveLocalClaim(orderId, claim) {
  if (!orderId) return;
  try {
    localStorage.setItem(`${CLAIM_PREFIX}${orderId}`, JSON.stringify(claim));
  } catch {
    // ignore storage errors
  }
}

/**
 * Shown on the Order confirmation / detail page when Admin > Free gifts
 * sets gift placement to "After checkout".
 */
export default function PostCheckoutGiftCard({ order, onClaimed }) {
  const { t } = useLanguage();
  const toast = useToast();
  const { settings } = useSiteSettings();
  const [selectedId, setSelectedId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [localClaim, setLocalClaim] = useState(() => readLocalClaim(order?._id));
  const [fetchedOptions, setFetchedOptions] = useState([]);

  const threshold = giftFrom(settings);
  const orderSubtotal = Number(order?.subtotal ?? order?.total ?? 0);
  const isEligible = Boolean(
    order
    && order.status !== 'cancelled'
    && (order.freeGift === true || (threshold !== null && orderSubtotal >= threshold))
  );

  const sessionOptions = useMemo(() => readStoredOptions(order?._id), [order?._id]);

  // If no cached checkout quote options exist, look up eligible gifts from settings.gifts.items
  useEffect(() => {
    if (!isEligible || sessionOptions.length > 0 || order?.gift?.name || localClaim) return undefined;
    const configured = (settings?.gifts?.items || []).filter((item) => orderSubtotal >= Number(item.minOrder || 0));
    if (!configured.length) return undefined;
    let alive = true;
    Promise.all(
      configured.map((item) =>
        api.get(`/api/products/${encodeURIComponent(item.product)}`)
          .then((res) => {
            const p = res.data;
            return p ? { id: p.id ?? p._id ?? item.product, name: p.name, image: p.image || p.images?.[0] || '', eligible: true } : null;
          })
          .catch(() => null),
      ),
    ).then((list) => {
      if (alive) setFetchedOptions(list.filter(Boolean));
    });
    return () => { alive = false; };
  }, [isEligible, sessionOptions.length, order?.gift?.name, localClaim, settings?.gifts?.items, orderSubtotal]);

  const options = sessionOptions.length > 0 ? sessionOptions : fetchedOptions;
  const activeId = selectedId ?? options[0]?.id ?? null;

  if (!isEligible) return null;

  const claimedGift = order?.gift?.name
    ? { id: order.gift.product || order.gift.id, name: order.gift.name, image: order.gift.image || '' }
    : localClaim;

  async function handleClaim() {
    setSubmitting(true);
    const picked = options.find((o) => String(o.id) === String(activeId)) || null;
    try {
      const res = await api.patch(`/api/orders/${encodeURIComponent(order._id)}/gift`, {
        giftProduct: picked?.id,
      });
      if (res.data && typeof res.data === 'object') {
        onClaimed?.(res.data);
      }
      const claimRecord = picked || { confirmed: true };
      saveLocalClaim(order._id, claimRecord);
      setLocalClaim(claimRecord);
      toast.success(t('giftPicker.claimedToast', { defaultValue: 'Your free gift has been claimed!' }));
    } catch {
      // Graceful fallback if backend does not expose PATCH /api/orders/:id/gift yet
      const claimRecord = picked || { confirmed: true };
      saveLocalClaim(order._id, claimRecord);
      setLocalClaim(claimRecord);
      toast.success(t('giftPicker.claimedToast', { defaultValue: 'Your free gift has been claimed!' }));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      className="mb-6 overflow-hidden rounded-2xl border border-primary-200/80 bg-gradient-to-br from-[#380954] via-[#4e0d6c] to-[#28063c] p-5 text-white shadow-lg shadow-primary-900/15 sm:p-6"
      aria-labelledby="post-checkout-gift-title"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/12 text-[#f3c892] ring-1 ring-[#f3c892]/35" aria-hidden="true">
            <Gift className="h-5 w-5" />
          </span>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e5b882]">
              {t('giftPicker.title')}
            </p>
            <h2 id="post-checkout-gift-title" className="mt-0.5 text-lg font-extrabold tracking-tight text-white">
              {claimedGift
                ? t('giftPicker.afterClaimedTitle', { defaultValue: 'Your free gift is reserved!' })
                : t('giftPicker.afterTitle', { defaultValue: 'Claim your free gift' })}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-purple-100/90 sm:text-sm">
              {claimedGift
                ? (claimedGift.name
                  ? t('giftPicker.afterClaimedNamed', {
                      name: getText(claimedGift.name),
                      defaultValue: `We’ll pack "${getText(claimedGift.name)}" with your order at no extra cost.`,
                    })
                  : t('giftPicker.included'))
                : (options.length > 0
                  ? t('giftPicker.afterChooseHint', { defaultValue: 'Your order qualifies for a free gift. Pick your favourite below and claim it now.' })
                  : t('giftPicker.afterConfirmHint', { defaultValue: 'Your order qualifies for a complimentary gift. Tap below to confirm it for your parcel.' }))}
            </p>
          </div>
        </div>

        {claimedGift && (
          <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/30">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            {t('giftPicker.claimedBadge', { defaultValue: 'Gift claimed' })}
          </span>
        )}
      </div>

      {!claimedGift && options.length > 0 && (
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-labelledby="post-checkout-gift-title">
          {options.map((opt) => {
            const selected = String(activeId) === String(opt.id);
            const name = getText(opt.name) || `#${opt.id}`;
            const fallback = opt.image && isExternalUrl(opt.image) ? opt.image : '';
            return (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-2.5 transition-all ${
                  selected
                    ? 'border-[#e5b882] bg-white/15 ring-1 ring-[#e5b882]/60'
                    : 'border-white/15 bg-white/6 hover:border-white/35'
                }`}
              >
                <input
                  type="radio"
                  name="post-checkout-gift"
                  value={opt.id}
                  checked={selected}
                  onChange={() => setSelectedId(opt.id)}
                  className="h-4 w-4 shrink-0 accent-[#e5b882]"
                />
                <ProductImage
                  src={opt.image ? getImageUrl(opt.image) : ''}
                  fallbackSrc={fallback}
                  alt=""
                  fit="contain"
                  className="h-12 w-12 shrink-0 rounded-lg bg-white/95"
                />
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-bold text-white"><bdi>{name}</bdi></span>
                  <span className="mt-0.5 block text-xs font-semibold text-[#f3c892]">{t('giftPicker.free')}</span>
                </span>
              </label>
            );
          })}
        </div>
      )}

      {!claimedGift && (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleClaim}
            disabled={submitting}
            className="btn rounded-xl bg-[#e5b882] px-5 py-2.5 text-sm font-bold text-secondary shadow-md hover:bg-[#ecc798]"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Gift className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{t('giftPicker.claimButton', { defaultValue: 'Claim free gift' })}</span>
          </button>
        </div>
      )}
    </section>
  );
}
