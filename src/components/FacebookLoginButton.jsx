import React, { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { getErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import useLanguage from '../i18n/useLanguage';
import { languageInfo } from '../i18n/languages';
import { useSiteSettings } from '../settings/SiteSettingsContext';
import SocialButtonFace, { LastUsedBadge, googleShape } from './SocialButtonFace';

// "Continue with Facebook" (Facebook JS SDK). The SDK gives an access token after the
// person agrees in Facebook's popup; the backend checks it (POST /api/auth/facebook).
// Shown when Facebook sign-in is on in Admin > Sign-in & services. Drawn like Google's
// button next to it (SocialButtonFace).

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

export default function FacebookLoginButton({ appId, mode = 'signin', onSuccess, lastUsed = false }) {
  const { t, lang } = useLanguage();
  const { loginWithFacebook } = useAuth();
  const { settings } = useSiteSettings();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(Boolean(window.FB && sdkAppId === appId));
  const [failed, setFailed] = useState(false);

  // Load the SDK early, so the popup opens straight from the click (popup blockers)
  useEffect(() => {
    let alive = true;
    loadFacebookSdk(appId, fbLocale(lang))
      .then(() => { if (alive) setReady(true); })
      .catch(() => {
        if (!alive) return;
        setFailed(true);
        setError(t('auth.facebookUnavailable'));
      });
    return () => { alive = false; };
  }, [appId]); // eslint-disable-line react-hooks/exhaustive-deps

  function handleClick() {
    if (!window.FB || busy) return;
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
      <div className="relative">
        {lastUsed && <LastUsedBadge label={t('auth.lastUsed')} />}
        <SocialButtonFace
          provider="facebook"
          shape={googleShape(settings.theme?.buttonShape)}
          label={busy ? t('login.signingIn') : t(mode === 'signup' ? 'auth.facebookSignup' : 'auth.facebookSignin')}
          busy={busy || (!ready && !failed)}
          onClick={handleClick}
          disabled={!ready || busy}
          aria-busy={busy || !ready ? true : undefined}
        />
      </div>
      {error && (
        <p className="flex items-start gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700" role="alert">
          <AlertCircle size={17} className="mt-0.5 shrink-0" aria-hidden="true" /> {error}
        </p>
      )}
    </div>
  );
}
