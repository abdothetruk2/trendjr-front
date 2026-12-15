import { useEffect, useId, useState } from "react";
import { Gift, Loader2, Plus, Save, Trash2, Undo2, CheckCircle2, ExternalLink } from "lucide-react";
import api, { getErrorMessage } from "../../src/services/api";
import { useToast } from "../../src/context/ToastContext";
import { PageHeader, Panel, Toggle, ErrorState } from "../../src/components/admin/AdminUI";
import { Segmented } from "../../src/components/admin/SettingsForm";
import { formatPrice, getImageUrl, getText, isStockTracked, isVideoPath } from "../../src/utils/product";
import { formatDateTime } from "../../src/utils/format";
import { OFFERS } from "../../src/config/offers";
import { saveLocalExtPrefs, readLocalExtPrefs } from "../../src/settings/localPrefs";
import { useSiteSettings } from "../../src/settings/SiteSettingsContext";
import { GIFT_PLACEMENTS } from "../../src/utils/giftPlacement";
import useLanguage from "../../src/i18n/useLanguage";

// Admin > Free gifts: the store products a customer gets for free at checkout once the order
// reaches the gift's amount (settings section "gifts", backend/utils/gifts.js). When several are
// reached the customer chooses one; the order keeps it (Orders shows it). With no gift product,
// orders from OFFERS.giftFrom get a gift the packing team picks.
const MAX_GIFTS = 12;

const photoOf = (product) => {
  const list = [product?.image, ...(Array.isArray(product?.images) ? product.images : [])];
  return getImageUrl(list.find((path) => typeof path === "string" && path && !isVideoPath(path)) || "");
};
const isSoldOut = (product) => isStockTracked(product) && Number(product.stock) <= 0;

// Amounts stay text while typed; compared and saved as numbers
const normalize = (gifts) => {
  const localPlacement = readLocalExtPrefs()?.gifts?.placement;
  const rawPlacement = gifts?.placement ?? localPlacement ?? "checkout";
  const placement = GIFT_PLACEMENTS.includes(rawPlacement) ? rawPlacement : "checkout";
  return {
    enabled: gifts?.enabled !== false,
    placement,
    items: (gifts?.items || []).map((item) => ({ product: Number(item.product), minOrder: String(item.minOrder ?? "") })),
  };
};
const asSaved = (draft) => ({
  enabled: draft.enabled,
  placement: draft.placement || "checkout",
  items: draft.items.map((item) => ({ product: item.product, minOrder: Number(item.minOrder) })),
});
const amountOk = (value) => String(value).trim() !== "" && Number.isFinite(Number(value)) && Number(value) >= 0 && Number(value) <= 100000;

export default function AdminGiftsPage() {
  const { t } = useLanguage("admin");
  const toast = useToast();
  const site = useSiteSettings();
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [info, setInfo] = useState({}); // product id -> product (null: not found)
  const [stats, setStats] = useState({}); // product id -> { count, last }
  const [term, setTerm] = useState("");
  const [results, setResults] = useState(null);
  const [searching, setSearching] = useState(false);
  const searchId = useId();

  function load() {
    setLoadError("");
    api.get("/api/admin/settings")
      .then((res) => { const gifts = normalize(res.data?.gifts); setSaved(gifts); setDraft(gifts); })
      .catch((err) => setLoadError(getErrorMessage(err)));
    api.get("/api/admin/gifts/stats")
      .then((res) => setStats(Object.fromEntries((Array.isArray(res.data) ? res.data : []).map((row) => [String(row.productId), row]))))
      .catch(() => {});
  }
  useEffect(load, []);

  // Details of the gift products not seen yet (hidden ones too: the admin API has them all)
  const idsKey = (draft?.items || []).map((item) => item.product).join(",");
  useEffect(() => {
    const missing = (draft?.items || []).map((item) => String(item.product)).filter((id) => !(id in info));
    if (!missing.length) return;
    Promise.all(missing.map((id) => api.get(`/api/admin/products/${id}`).then((res) => [id, res.data]).catch(() => [id, null])))
      .then((pairs) => setInfo((cur) => ({ ...cur, ...Object.fromEntries(pairs) })));
  }, [idsKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Product search, a moment after typing stops
  useEffect(() => {
    const q = term.trim();
    if (!q) { setResults(null); return undefined; }
    setSearching(true);
    const timer = setTimeout(() => {
      api.get("/api/admin/products", { params: { search: q, limit: 8 } })
        .then((res) => {
          const list = Array.isArray(res.data) ? res.data : [];
          setResults(list);
          setInfo((cur) => ({ ...cur, ...Object.fromEntries(list.map((p) => [String(p.id), p])) }));
        })
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 300);
    return () => clearTimeout(timer);
  }, [term]);

  if (loadError && !draft) return <div className="card"><ErrorState message={loadError} onRetry={load} /></div>;
  if (!draft) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-primary-500" aria-label={t("gifts.loading")} /></div>;

  const dirty = JSON.stringify(asSaved(draft)) !== JSON.stringify(asSaved(saved));
  const invalid = draft.items.some((item) => !amountOk(item.minOrder));
  const full = draft.items.length >= MAX_GIFTS;
  const setItems = (items) => setDraft((d) => ({ ...d, items }));
  const add = (product) => {
    const id = Number(product.id);
    if (full || draft.items.some((item) => item.product === id)) return;
    setItems([...draft.items, { product: id, minOrder: String(OFFERS.giftFrom) }]);
  };

  async function submit() {
    if (invalid) { toast.error(t("gifts.badAmount")); return; }
    setSaving(true);
    try {
      const payload = asSaved(draft);
      saveLocalExtPrefs({ gifts: { placement: payload.placement } });
      const res = await api.put("/api/admin/settings", { gifts: payload });
      const gifts = normalize(res.data?.gifts ? { ...res.data.gifts, placement: res.data.gifts.placement ?? payload.placement } : payload);
      setSaved(gifts);
      setDraft(gifts);
      await site.refresh();
      toast.success(t("gifts.saved"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-6xl">
      <PageHeader
        title={t("layout.nav.gifts")}
        description={t("gifts.intro")}
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            {dirty && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">{t("appearance.unsaved")}</span>}
            <a href="/checkout" target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm"><ExternalLink className="h-4 w-4" aria-hidden="true" /> {t("gifts.openCheckout")}</a>
            <button type="button" onClick={() => setDraft(saved)} disabled={!dirty || saving} className="btn-outline btn-sm"><Undo2 className="h-4 w-4" aria-hidden="true" /> {t("appearance.discard")}</button>
            <button type="button" onClick={submit} disabled={!dirty || saving || invalid} className="btn-primary btn-sm">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />} {t("appearance.save")}
            </button>
          </div>
        )}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <Panel bodyClassName="space-y-5 p-5">
            <Toggle
              checked={draft.enabled}
              onChange={(enabled) => setDraft((d) => ({ ...d, enabled }))}
              label={t("gifts.enabled")}
              description={t("gifts.enabledHint")}
            />
            {draft.enabled && (
              <div className="border-t border-slate-100 pt-4">
                <Segmented
                  label={t("gifts.placementLabel", { defaultValue: "Gift button placement" })}
                  hint={t("gifts.placementHint", { defaultValue: "Choose whether customers pick and claim their free gift during checkout or on the order confirmation page right after checkout." })}
                  value={draft.placement}
                  onChange={(placement) => setDraft((d) => ({ ...d, placement }))}
                  options={[
                    { value: "checkout", label: t("gifts.placementCheckout", { defaultValue: "In checkout" }) },
                    { value: "after_checkout", label: t("gifts.placementAfter", { defaultValue: "After checkout" }) },
                  ]}
                />
              </div>
            )}
          </Panel>

          <Panel title={t("gifts.listTitle")} description={t("gifts.listHint", { max: MAX_GIFTS })} bodyClassName="space-y-4 p-5">
            {draft.items.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">{t("gifts.empty", { amount: formatPrice(OFFERS.giftFrom) })}</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
                {draft.items.map((item, index) => {
                  const id = String(item.product);
                  const product = info[id];
                  const stat = stats[id];
                  const bad = !amountOk(item.minOrder);
                  return (
                    <li key={id} className="flex flex-wrap items-center gap-3 p-3">
                      <span className="block h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200">
                        {product && photoOf(product) && <img src={photoOf(product)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                      </span>
                      {/* basis: on phones the amount moves to its own line instead of squeezing the name */}
                      <div className="min-w-0 flex-[1_1_9rem]">
                        <p className="line-clamp-2 text-sm font-bold text-slate-800 [overflow-wrap:anywhere]">
                          {product === undefined ? "…" : product === null ? t("gifts.missingProduct", { id }) : (getText(product.name) || `#${id}`)}
                        </p>
                        <p className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span dir="ltr">#{id}</span>
                          {product && <span>· {formatPrice(product.price)}</span>}
                          {product?.is_active === false && <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600">{t("gifts.hidden")}</span>}
                          {product && isSoldOut(product) && <span className="rounded-full bg-rose-50 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">{t("gifts.soldOut")}</span>}
                        </p>
                        <p className="mt-0.5 text-xs font-semibold text-primary-700">
                          {stat?.count ? `${t("gifts.chosenTimes", { count: stat.count })} · ${formatDateTime(stat.last)}` : t("gifts.neverChosen")}
                        </p>
                      </div>
                      <label className="flex shrink-0 flex-col text-xs font-bold text-slate-600">
                        {t("gifts.amount")}
                        <span className="relative mt-1">
                          <span className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-sm text-slate-400" aria-hidden="true">€</span>
                          <input
                            type="number"
                            min="0"
                            max="100000"
                            step="0.01"
                            inputMode="decimal"
                            value={item.minOrder}
                            onChange={(e) => setItems(draft.items.map((x, i) => (i === index ? { ...x, minOrder: e.target.value } : x)))}
                            aria-invalid={bad || undefined}
                            className={`input w-28 ps-7 tabular-nums ${bad ? "border-rose-400" : ""}`}
                            dir="ltr"
                          />
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setItems(draft.items.filter((_, i) => i !== index))}
                        className="grid h-9 w-9 shrink-0 place-items-center self-end rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={t("gifts.remove")}
                        title={t("gifts.remove")}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div>
              <label htmlFor={searchId} className="mb-1.5 block text-xs font-bold text-slate-600">{full ? t("gifts.full", { max: MAX_GIFTS }) : t("gifts.search")}</label>
              <div className="relative">
                <input id={searchId} type="search" value={term} onChange={(e) => setTerm(e.target.value)} disabled={full} className="input" autoComplete="off" />
                {searching && <Loader2 className="absolute end-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-slate-400" aria-hidden="true" />}
              </div>
              {results && (
                <ul className="mt-2 divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200" aria-live="polite">
                  {results.length === 0 && <li className="p-3 text-sm text-slate-500">{t("gifts.noResults")}</li>}
                  {results.map((p) => {
                    const added = draft.items.some((item) => item.product === Number(p.id));
                    return (
                      <li key={p.id} className="flex items-center gap-3 p-2.5">
                        <span className="block h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200">
                          {photoOf(p) && <img src={photoOf(p)} alt="" loading="lazy" className="h-full w-full object-cover" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 text-sm font-bold text-slate-800 [overflow-wrap:anywhere]">{getText(p.name) || `#${p.id}`}</p>
                          <p className="text-xs text-slate-500"><span dir="ltr">#{p.id}</span> · {formatPrice(p.price)}{isSoldOut(p) ? ` · ${t("gifts.soldOut")}` : ""}</p>
                        </div>
                        <button type="button" onClick={() => add(p)} disabled={added || full} className="btn-outline btn-sm">
                          {added ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />} {added ? t("gifts.added") : t("gifts.add")}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Panel>
        </div>

        <Panel title={t("gifts.howTitle")} bodyClassName="p-5">
          <ul className="space-y-3 text-sm text-slate-600">
            {["how1", "how2", "how3", "how4"].map((key) => (
              <li key={key} className="flex gap-2">
                <Gift className="mt-0.5 h-4 w-4 shrink-0 text-primary-500" aria-hidden="true" />
                <span>{t(`gifts.${key}`, { amount: formatPrice(OFFERS.giftFrom) })}</span>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  );
}
