import React from 'react';
import GoogleSignInButton, { useAuthOptions } from './GoogleSignInButton';
import FacebookLoginButton from './FacebookLoginButton';
import useLanguage from '../i18n/useLanguage';

// Google and Facebook buttons for the sign-in and sign-up pages, each shown when it is
// turned on in Admin > Appearance > Advanced > Sign-in, then an "or" line above the form.
export default function SocialLogin({ mode = 'signin', onSuccess }) {
  const { t } = useLanguage();
  const options = useAuthOptions();
  const google = options?.google;
  const facebook = options?.facebook;
  if (!google && !facebook) return null;
  return (
    <div className="space-y-3">
      {google && <GoogleSignInButton mode={mode} onSuccess={onSuccess} divider={false} />}
      {facebook && <FacebookLoginButton appId={facebook.appId} mode={mode} onSuccess={onSuccess} />}
      <div className="flex items-center gap-3 pt-1 text-xs font-bold uppercase tracking-wider text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        {t('auth.or')}
        <span className="h-px flex-1 bg-slate-200" />
      </div>
    </div>
  );
}
