import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import api, { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useLanguage from '../i18n/useLanguage';
import { useSiteSettings } from '../settings/SiteSettingsContext';

// "Sign in with Google" (Google Identity Services). Shown only when Google sign-in is
// turned on in Admin > Appearance > Advanced > Sign-in, with a client ID.
// The button gives an ID token; the backend checks it (POST /api/auth/google).

const GSI_SRC = 'https://accounts.google.com/gsi/client';
let scriptPromise = null;
let optionsPromise = null;
let activeCallback = null; // google.accounts.id.initialize is global: one callback at a time

function loadGoogleScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = GSI_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => { scriptPromise = null; reject(new Error('Google sign-in could not load')); };
      document.head.appendChild(script);
    });
  }
  return scriptPromise;
}

// { google: { clientId } | null, facebook: { appId } | null, allowRegistration }
// from GET /api/auth/options
export function loadAuthOptions(force = false) {
  if (!optionsPromise || force) {
    optionsPromise = api.get('/api/auth/options')
      .then((res) => res.data)
      .catch(() => { optionsPromise = null; return { google: null, facebook: null, allowRegistration: true }; });
  }
  return optionsPromise;
}

// The server decides (it knows the secrets and the .env values); the dashboard draft
// overrides it in the Appearance preview, so changes show before saving.
export function useAuthOptions() {
  const { settings } = useSiteSettings();
  const auth = settings.auth || {};
  const [server, setServer] = useState(null);
  const key = [auth.googleLogin, auth.googleClientId, auth.facebookLogin, auth.facebookAppId, auth.allowRegistration].join('|');
  useEffect(() => {
    let alive = true;
    loadAuthOptions(true).then((data) => { if (alive) setServer(data); });
    return () => { alive = false; };
  }, [key]);
  if (!server) return null;
  const out = { ...server, allowRegistration: auth.allowRegistration !== false };
  if (auth.googleClientId) out.google = auth.googleLogin ? { clientId: auth.googleClientId } : null;
  if (auth.facebookAppId) {
    // The public settings never hold the App Secret: the server says whether one is saved
    out.facebook = auth.facebookLogin && (auth.facebookAppSecret || server.facebook) ? { appId: auth.facebookAppId } : null;
  }
  return out;
}

export default function GoogleSignInButton({ mode = 'signin', onSuccess, divider = true }) {
  const { t, lang } = useLanguage();
  const { loginWithGoogle } = useAuth();
  const options = useAuthOptions();
  const boxRef = useRef(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const clientId = options?.google?.clientId;

  useEffect(() => {
    if (!clientId) return undefined;
    let alive = true;
    activeCallback = async ({ credential }) => {
      setError('');
      setBusy(true);
      try {
        const result = await loginWithGoogle(credential);
        onSuccess?.(result);
      } catch (err) {
        if (alive) setError(getErrorMessage(err));
      } finally {
        if (alive) setBusy(false);
      }
    };
    loadGoogleScript()
      .then(() => {
        if (!alive || !boxRef.current) return;
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => activeCallback?.(response),
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        boxRef.current.innerHTML = '';
        window.google.accounts.id.renderButton(boxRef.current, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: mode === 'signup' ? 'signup_with' : 'signin_with',
          logo_alignment: 'center',
          width: Math.min(400, boxRef.current.offsetWidth || 320),
          locale: lang,
        });
      })
      .catch(() => { if (alive) setError(t('auth.googleUnavailable')); });
    return () => { alive = false; };
  }, [clientId, mode, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!clientId) return null;

  return (
    <div className="space-y-3">
      <div className="relative flex min-h-11 items-center justify-center">
        <div ref={boxRef} className="flex w-full justify-center" />
        {busy && (
          <span className="absolute inset-0 grid place-items-center rounded-full bg-white/80">
            <Loader2 className="h-5 w-5 animate-spin text-primary-500" aria-label={t('login.signingIn')} />
          </span>
        )}
      </div>
      {error && (
        <p className="flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700" role="alert">
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" /> {error}
        </p>
      )}
      {divider && (
        <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          {t('auth.or')}
          <span className="h-px flex-1 bg-slate-200" />
        </div>
      )}
    </div>
  );
}
