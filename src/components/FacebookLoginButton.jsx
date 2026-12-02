import React, { useEffect, useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useLanguage from '../i18n/useLanguage';
import { languageInfo } from '../i18n/languages';

// "Continue with Facebook" (Facebook JS SDK). The SDK gives an access token after the
// person agrees in Facebook's popup; the backend checks it (POST /api/auth/facebook).
// Shown when Facebook sign-in is on in Admin > Appearance > Advanced > Sign-in.

const SDK_VERSION = 'v23.0';
let sdkPromise = null;
let sdkAppId = null;

function loadFacebookSdk(appId, locale) {
  if (sdkPromise && sdkAppId === appId) return sdkPromise;
  sdkAppId = appId;
  sdkPromise = new Promise((resolve, reject) => {
    const init = () => {
      window.FB.init({ appId, version: SDK_VERSION, cookie: false, xfbml: false, status: false });
      resolve(window.FB);
    };
    if (window.FB) { init(); return; }
    window.fbAsyncInit = init;
    const script = document.createElement('script');
    script.src = `https://connect.facebook.net/${locale}/sdk.js`;
    script.async = true;
    script.defer = true;
    script.crossOrigin = 'anonymous';
    script.onerror = () => { sdkPromise = null; reject(new Error('Facebook could not load')); };
    document.head.appendChild(script);
  });
  return sdkPromise;
}

// Facebook locales look like en_US, ar_AR, de_DE
const fbLocale = (lang) => (lang === 'ar' ? 'ar_AR' : languageInfo(lang).locale.replace('-', '_').slice(0, 5));

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true" fill="currentColor">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
    </svg>
  );
}

export default function FacebookLoginButton({ appId, mode = 'signin', onSuccess }) {
  const { t, lang } = useLanguage();
  const { loginWithFacebook } = useAuth();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  // Load the SDK early, so the popup opens straight from the click (popup blockers)
  useEffect(() => {
    let alive = true;
    loadFacebookSdk(appId, fbLocale(lang))
      .then(() => { if (alive) setReady(true); })
      .catch(() => { if (alive) setError(t('auth.facebookUnavailable')); });
    return () => { alive = false; };
  }, [appId]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleClick() {
    if (!window.FB) return;
    setError('');
    window.FB.login((response) => {
      const token = response?.authResponse?.accessToken;
      if (!token) return; // closed the popup or said no
      setBusy(true);
      loginWithFacebook(token)
        .then((result) => onSuccess?.(result))
        .catch((err) => setError(getErrorMessage(err)))
        .finally(() => setBusy(false));
    }, { scope: 'public_profile,email', return_scopes: true });
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={!ready || busy}
        className="flex h-11 w-full max-w-[400px] mx-auto items-center justify-center gap-2.5 rounded-full bg-[#1877f2] px-5 text-sm font-bold text-white transition-colors hover:bg-[#166fe5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877f2] disabled:opacity-60"
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <FacebookIcon />}
        {mode === 'signup' ? t('auth.facebookSignup') : t('auth.facebookSignin')}
      </button>
      {error && (
        <p className="flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700" role="alert">
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
}
