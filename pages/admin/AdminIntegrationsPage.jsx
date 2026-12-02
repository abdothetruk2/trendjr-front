import React, { useCallback, useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, ExternalLink, FlaskConical, Languages, Loader2, Save, Undo2, UserPlus, XCircle } from "lucide-react";
import api, { getErrorMessage } from "../../src/services/api";
import { PageHeader, Panel, Toggle, Field, ErrorState } from "../../src/components/admin/AdminUI";
import { useToast } from "../../src/context/ToastContext";
import useLanguage from "../../src/i18n/useLanguage";
import { useSiteSettings } from "../../src/settings/SiteSettingsContext";
import { mergeSettings } from "../../src/settings/theme";
import { resetTranslationStatus } from "../../src/components/admin/TranslationEditor";

// Admin > Sign-in & services: Google and Facebook sign-in, new accounts, DeepL translation.
// Saved in settings.auth and settings.integrations (PUT /api/admin/settings). Secrets (the
// Facebook App Secret, the DeepL key) come back as "••••••"; sending that back keeps them.

const pick = (s) => ({ auth: s.auth, integrations: s.integrations });
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const isMask = (v) => /^•+$/.test(v || "");

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="h-6 w-6" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-[#1877f2]" aria-hidden="true" fill="currentColor">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
    </svg>
  );
}

function StatusBadge({ state }) {
  const { t } = useLanguage("admin");
  const styles = {
    on: "bg-emerald-50 text-emerald-700",
    off: "bg-slate-100 text-slate-500",
    setup: "bg-amber-50 text-amber-800",
  };
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold ${styles[state]}`}>{t(`integrations.status.${state}`)}</span>;
}

function CopyValue({ value }) {
  const { t } = useLanguage("admin");
  const [copied, setCopied] = useState(false);
  return (
    <span className="mt-1 flex items-center gap-2">
      <code className="min-w-0 flex-1 truncate rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-xs text-slate-700" dir="ltr">{value}</code>
      <button
        type="button"
        onClick={() => navigator.clipboard?.writeText(value).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); })}
        className="btn-outline btn-sm shrink-0 px-2.5"
        title={t("integrations.copy")}
      >
        {copied ? <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
        <span className="sr-only">{t("integrations.copy")}</span>
      </button>
    </span>
  );
}

function Steps({ items }) {
  return (
    <ol className="list-decimal space-y-1.5 ps-5 text-xs leading-5 text-slate-600 marker:font-bold marker:text-slate-400">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ol>
  );
}

function SecretInput({ value, onChange, placeholder }) {
  return (
    <input
      type="password"
      value={value || ""}
      onFocus={(e) => { if (isMask(e.target.value)) e.target.select(); }}
      onChange={(e) => onChange(e.target.value.trim())}
      autoComplete="new-password"
      spellCheck={false}
      maxLength={200}
      dir="ltr"
      placeholder={placeholder}
      className="input font-mono"
    />
  );
}

export default function AdminIntegrationsPage() {
  const { t } = useLanguage("admin");
  const toast = useToast();
  const site = useSiteSettings();
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [translation, setTranslation] = useState(null); // GET /api/admin/translate/status
  const [test, setTest] = useState({ busy: false, result: null, error: "" });

  const load = useCallback(async () => {
    setError("");
    try {
      const [settings, status] = await Promise.all([
        api.get("/api/admin/settings"),
        api.get("/api/admin/translate/status").catch(() => ({ data: null })),
      ]);
      const value = pick(mergeSettings(settings.data));
      setSaved(value);
      setDraft(value);
      setTranslation(status.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const dirty = saved && draft && !same(saved, draft);
  const setAuth = (patch) => setDraft((d) => ({ ...d, auth: { ...d.auth, ...patch } }));
  const setKey = (deeplApiKey) => { setDraft((d) => ({ ...d, integrations: { ...d.integrations, deeplApiKey } })); setTest({ busy: false, result: null, error: "" }); };

  async function save() {
    setSaving(true);
    try {
      const res = await api.put("/api/admin/settings", draft);
      const value = pick(mergeSettings(res.data));
      setSaved(value);
      setDraft(value);
      resetTranslationStatus();
      api.get("/api/admin/translate/status").then((r) => setTranslation(r.data)).catch(() => {});
      await site.refresh(); // the sign-in buttons follow at once
      toast.success(t("integrations.saved"));
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function runTest() {
    setTest({ busy: true, result: null, error: "" });
    try {
      const res = await api.post("/api/admin/translate/test", { key: draft.integrations.deeplApiKey || "" });
      setTest({ busy: false, result: res.data, error: "" });
    } catch (err) {
      setTest({ busy: false, result: null, error: getErrorMessage(err) });
    }
  }

  if (error && !draft) return <div className="card"><ErrorState message={error} onRetry={load} /></div>;
  if (!draft) return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="h-8 w-8 animate-spin text-primary-500" aria-label={t("integrations.loading")} /></div>;

  const { auth, integrations } = draft;
  const origin = window.location.origin;
  const host = window.location.hostname;
  const googleState = auth.googleLogin ? (auth.googleClientId ? "on" : "setup") : "off";
  const facebookState = auth.facebookLogin ? (auth.facebookAppId && auth.facebookAppSecret ? "on" : "setup") : "off";
  const deeplSaved = Boolean(saved.integrations.deeplApiKey);
  const deeplFromEnv = !deeplSaved && translation?.provider === "deepl";
  const deeplState = deeplSaved || deeplFromEnv ? "on" : "off";
  const usage = test.result?.usage;

  return (
    <div className="max-w-4xl">
      <PageHeader
        title={t("layout.nav.integrations")}
        description={t("integrations.intro")}
        actions={(
          <div className="flex flex-wrap items-center gap-2">
            {dirty && <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800">{t("appearance.unsaved")}</span>}
            <a href="/login" target="_blank" rel="noopener noreferrer" className="btn-outline btn-sm"><ExternalLink className="h-4 w-4" aria-hidden="true" /> {t("integrations.openLogin")}</a>
            <button type="button" onClick={() => setDraft(saved)} disabled={!dirty || saving} className="btn-outline btn-sm"><Undo2 className="h-4 w-4" aria-hidden="true" /> {t("appearance.discard")}</button>
            <button type="button" onClick={save} disabled={!dirty || saving} className="btn-primary btn-sm">
              {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />} {t("appearance.save")}
            </button>
          </div>
        )}
      />

      <div className="space-y-4">
        {/* Google */}
        <Panel
          title={<span className="flex items-center gap-2.5"><GoogleIcon /> {t("integrations.google.title")}</span>}
          description={t("integrations.google.text")}
          actions={<StatusBadge state={googleState} />}
          bodyClassName="grid gap-5 p-5 md:grid-cols-2"
        >
          <div className="space-y-4">
            <Toggle checked={auth.googleLogin} onChange={(googleLogin) => setAuth({ googleLogin })} label={t("integrations.google.toggle")} />
            <Field label={t("builder.auth.googleClientId")}>
              <input value={auth.googleClientId || ""} onChange={(e) => setAuth({ googleClientId: e.target.value.trim() })} dir="ltr" maxLength={200} placeholder="1234-abc.apps.googleusercontent.com" className="input font-mono text-xs" />
            </Field>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="mb-2 text-xs font-extrabold text-secondary">{t("integrations.howTo")}</p>
            <Steps items={[
              <>{t("integrations.google.step1")} <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" className="font-bold text-primary-600 hover:underline">Google Cloud Console</a></>,
              t("integrations.google.step2"),
              <>{t("integrations.google.step3")}<CopyValue value={origin} /></>,
              t("integrations.google.step4"),
            ]} />
          </div>
        </Panel>

        {/* Facebook */}
        <Panel
          title={<span className="flex items-center gap-2.5"><FacebookIcon /> {t("integrations.facebook.title")}</span>}
          description={t("integrations.facebook.text")}
          actions={<StatusBadge state={facebookState} />}
          bodyClassName="grid gap-5 p-5 md:grid-cols-2"
        >
          <div className="space-y-4">
            <Toggle checked={auth.facebookLogin} onChange={(facebookLogin) => setAuth({ facebookLogin })} label={t("integrations.facebook.toggle")} />
            <Field label={t("builder.auth.facebookAppId")}>
              <input value={auth.facebookAppId || ""} onChange={(e) => setAuth({ facebookAppId: e.target.value.replace(/\D/g, "") })} dir="ltr" inputMode="numeric" maxLength={20} placeholder="1234567890123456" className="input font-mono text-xs" />
            </Field>
            <Field label={t("builder.auth.facebookAppSecret")} hint={t("integrations.secretHint")}>
              <SecretInput value={auth.facebookAppSecret} onChange={(facebookAppSecret) => setAuth({ facebookAppSecret })} />
            </Field>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="mb-2 text-xs font-extrabold text-secondary">{t("integrations.howTo")}</p>
            <Steps items={[
              <>{t("integrations.facebook.step1")} <a href="https://developers.facebook.com/apps" target="_blank" rel="noopener noreferrer" className="font-bold text-primary-600 hover:underline">developers.facebook.com</a></>,
              t("integrations.facebook.step2"),
              <>{t("integrations.facebook.step3")}<CopyValue value={host} /></>,
              t("integrations.facebook.step4"),
            ]} />
          </div>
        </Panel>

        {/* New accounts */}
        <Panel title={<span className="flex items-center gap-2.5"><UserPlus className="h-5 w-5 text-primary-600" aria-hidden="true" /> {t("builder.auth.allowRegistration")}</span>} bodyClassName="p-5">
          <Toggle checked={auth.allowRegistration} onChange={(allowRegistration) => setAuth({ allowRegistration })} label={t("builder.auth.allowRegistration")} description={t("builder.auth.allowRegistrationHint")} />
        </Panel>

        {/* DeepL */}
        <Panel
          title={<span className="flex items-center gap-2.5"><Languages className="h-5 w-5 text-[#0f2b46]" aria-hidden="true" /> {t("integrations.deepl.title")}</span>}
          description={t("integrations.deepl.text")}
          actions={<StatusBadge state={deeplState} />}
          bodyClassName="space-y-4 p-5"
        >
          <Field label={t("integrations.deepl.key")} hint={deeplFromEnv ? t("integrations.deepl.fromEnv") : t("integrations.secretHint")}>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex-1"><SecretInput value={integrations.deeplApiKey} onChange={setKey} placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx:fx" /></div>
              <button type="button" onClick={runTest} disabled={test.busy || (!integrations.deeplApiKey && !deeplFromEnv)} className="btn-outline shrink-0">
                {test.busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <FlaskConical className="h-4 w-4" aria-hidden="true" />} {t("integrations.deepl.test")}
              </button>
            </div>
          </Field>
          {test.error && (
            <p className="flex items-start gap-2 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700" role="alert"><XCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" /> {test.error}</p>
          )}
          {test.result && (
            <div className="space-y-2 rounded-xl bg-emerald-50 p-3 text-sm" role="status">
              <p className="flex items-center gap-2 font-bold text-emerald-800"><CheckCircle2 className="h-4 w-4" aria-hidden="true" /> {t("integrations.deepl.works", { plan: usage?.plan === "free" ? "Free" : "Pro" })}</p>
              <p className="text-xs text-slate-600" dir="ltr">EN: {test.result.sample}</p>
              <p className="text-xs text-slate-600" dir="rtl">AR: {test.result.translations.ar}</p>
              <p className="text-xs text-slate-600" dir="ltr">DE: {test.result.translations.de}</p>
              {usage?.limit > 0 && (
                <div>
                  <div className="mb-1 flex justify-between text-[11px] font-bold text-slate-600">
                    <span>{t("integrations.deepl.usage")}</span>
                    <span dir="ltr">{usage.used.toLocaleString()} / {usage.limit.toLocaleString()}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white">
                    <div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(1, Math.min(100, (usage.used / usage.limit) * 100))}%` }} />
                  </div>
                </div>
              )}
              {!deeplSaved && integrations.deeplApiKey && !isMask(integrations.deeplApiKey) && <p className="text-xs font-semibold text-amber-800">{t("integrations.deepl.saveToUse")}</p>}
            </div>
          )}
          {translation?.provider && (
            <p className="text-xs text-slate-500">{t("integrations.deepl.current", { provider: t(`translate.provider.${translation.provider}`, { defaultValue: translation.provider }) })}</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
