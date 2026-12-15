import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Loader2, CheckCircle2, Banknote, Truck, Facebook, Instagram, Youtube, Linkedin, Twitter, Send, Music2, Pin, Ghost, Phone, MapPin, Landmark, FileX2, ArrowRight } from 'lucide-react';
import bagLogo from '../data/trend_gr_bag_icon.svg';
import { useAuth } from '../context/AuthContext';
import api, { getErrorMessage, getServerMessage } from '../services/api';
import useLanguage from '../i18n/useLanguage';
import { useSiteSettings, useStoreInfo } from '../settings/SiteSettingsContext';
import { getImageUrl } from '../utils/product';
import { PluginSlot } from '../plugins';
import { WhatsAppIcon, whatsappLink } from './BrandIcons';
import { logoWidthFor } from './BrandLogo';
import { usePaymentOptions, methodKey } from '../utils/payments';
import PaymentBadges, { paymentBrands } from './PaymentBadges';
import { adsenseClientOf, openCookieSettings } from '../utils/adsense';

// Social profiles (Admin > Appearance > Footer)
const SOCIAL = [
  ['facebook', Facebook, 'Facebook'], ['instagram', Instagram, 'Instagram'], ['tiktok', Music2, 'TikTok'],
  ['x', Twitter, 'X'], ['youtube', Youtube, 'YouTube'], ['linkedin', Linkedin, 'LinkedIn'],
  ['pinterest', Pin, 'Pinterest'], ['telegram', Send, 'Telegram'], ['snapchat', Ghost, 'Snapchat'],
];

function FooterLink({ link, className }) {
  if (/^(https?:|mailto:|tel:)/i.test(link.to)) {
    return <a href={link.to} className={className} {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{link.text}</a>;
  }
  return <Link to={link.to} className={className} {...(link.newTab ? { target: '_blank' } : {})}>{link.text}</Link>;
}

const SHOP_LINKS = [
  { to: '/shop', label: 'footer.allProducts' },
  { to: '/offers', label: 'footer.offersDeals' },
  { to: '/shop?sort=newest', label: 'footer.newArrivals' },
  { to: '/shop?sort=popular', label: 'footer.bestSelling' },
  { to: '/shop?sort=rating', label: 'footer.topRated' },
  { to: '/sitemap', label: 'footer.sitemap', fallback: 'All Categories & Sitemap' },
];

const CARE_LINKS = [
  { to: '/orders', label: 'footer.trackOrder' },
  { to: '/faq', label: 'footer.shippingInfo' },
  { to: '/faq#payments', label: 'footer.paymentProtection' },
  { to: '/contact', label: 'footer.helpReturns' },
];

// Methods without a brand mark (PaymentBadges shows PayPal, cards, wallets and Klarna)
const PAYMENT_ICONS = { cash: Banknote, bank_transfer: Landmark };

// Required on every page in Germany: imprint, privacy, terms, withdrawal policy, and the
// withdrawal function ("Withdraw from contract", § 356a BGB), which must stand out
const LEGAL_LINKS = [
  { to: '/imprint', label: 'footer.imprint' },
  { to: '/privacy', label: 'footer.privacy' },
  { to: '/terms', label: 'footer.terms' },
  { to: '/withdrawal', label: 'footer.withdrawalPolicy' },
  { to: '/shipping', label: 'footer.shippingPayment' },
];

// Top newsletter band (POST /api/newsletter)
function NewsletterBand() {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });

  async function handleSubmit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setState({ status: 'error', message: t('validation.email') });
      return;
    }
    setState({ status: 'sending', message: '' });
    try {
      const res = await api.post('/api/newsletter', { email: email.trim() });
      setState({ status: 'done', message: getServerMessage(res.data, t('footer.newsletterDone')) });
      setEmail('');
    } catch (err) {
      setState({ status: 'error', message: getErrorMessage(err) });
    }
  }

  return (
    <div className="border-b border-white/10 bg-white/[0.03]">
      <div className="container-page flex flex-col gap-5 py-7 lg:flex-row lg:items-center lg:justify-between lg:py-8">
        <div className="max-w-lg">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e5b882]">
            {t('footer.newsletterEyebrow', { defaultValue: 'Newsletter' })}
          </p>
          <h2 className="mt-1 text-lg font-extrabold tracking-tight text-white sm:text-xl">
            {t('footer.newsletterLabel')}
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-sm">
            {t('footer.newsletterSubline', { defaultValue: 'Exclusive member deals, new arrivals & seasonal drops straight to your inbox.' })}
          </p>
        </div>

        <form className="w-full max-w-md shrink-0" onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Mail className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="you@example.com"
                aria-label={t('footer.newsletterLabel')}
                aria-describedby="newsletter-status"
                className="h-11 w-full rounded-xl border border-white/15 bg-white/8 pe-4 ps-10 text-sm text-white placeholder:text-slate-400 transition-colors focus:border-[#e5b882] focus:bg-white/10 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={state.status === 'sending'}
              className="btn h-11 shrink-0 rounded-xl bg-[#e5b882] px-5 text-sm font-bold text-secondary shadow-sm hover:bg-[#ecc798]"
            >
              {state.status === 'sending' ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-label={t('common.sending')} />
              ) : (
                <>
                  <span>{t('footer.join')}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
          {state.message && (
            <p id="newsletter-status" className="mt-2 text-xs" aria-live="polite">
              {state.status === 'done' && (
                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> {state.message}
                </span>
              )}
              {state.status === 'error' && <span className="font-medium text-rose-300">{state.message}</span>}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export default function Footer() {
  const { user } = useAuth();
  const { t, text } = useLanguage();
  const { settings } = useSiteSettings();
  const store = useStoreInfo();
  const f = settings.footer;
  const { branding } = settings;
  const logoHeight = Math.min(56, branding.logoHeight || 40);
  const logoWidth = logoWidthFor(branding, logoHeight);
  const socials = SOCIAL.filter(([key]) => settings.social[key]);
  const extraLinks = (f.links || []).map((link) => ({ to: link.url, text: text(link.label), newTab: link.newTab }));
  const { options: payments } = usePaymentOptions();
  const methods = payments?.methods || [];
  const adsense = Boolean(adsenseClientOf(settings));
  const whatsapp = whatsappLink(store.whatsapp);
  const hasContact = Boolean(store.email || store.phone || whatsapp || store.address);

  const companyLinks = [
    { to: '/about', label: 'footer.aboutUs' },
    { to: '/contact', label: 'footer.contactUs' },
    user ? { to: '/profile', label: 'nav.myAccount' } : { to: '/login', label: 'nav.signIn' },
    user ? { to: '/orders', label: 'nav.myOrders' } : { to: '/register', label: 'footer.createAccount' },
    { to: '/wishlist', label: 'nav.wishlist' },
  ];

  const column = (title, links, span) => (
    <nav className={span} aria-label={title}>
      <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.14em] text-[#e5b882]">{title}</h2>
      <ul className="space-y-2.5 text-[13px] text-slate-300">
        {links.map((link) => (
          <li key={link.text || link.label}>
            <FooterLink
              link={{ ...link, text: link.text || t(link.label, link.fallback ? { defaultValue: link.fallback } : undefined) }}
              className="transition-colors hover:text-white"
            />
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <footer className="render-later mt-12 border-t border-white/10 bg-[var(--footer-bg,var(--color-secondary))] text-slate-300 pb-20 sm:pb-0">
      <PluginSlot name="footer.top" />

      {/* Dedicated Newsletter Band */}
      {f.showNewsletter && <NewsletterBand />}

      {/* Balanced Main Columns */}
      <div className="container-page py-11 lg:py-12">
        <div className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-4 lg:pe-6">
            <Link to="/" className="flex w-fit items-center gap-2.5">
              {branding.logo ? (
                <img
                  src={getImageUrl(branding.logo)}
                  alt=""
                  width={logoWidth}
                  height={logoWidth ? logoHeight : undefined}
                  style={{ height: logoHeight }}
                  className="w-auto max-w-[11rem] rounded-lg bg-white/95 object-contain p-1.5 shadow-sm"
                />
              ) : (
                <div className="logo-mark bg-white p-1">
                  <img src={bagLogo} alt="" className="h-full w-full" />
                </div>
              )}
              {(branding.showName || !branding.logo) && (
                <span className="text-xl font-extrabold tracking-tight text-white">
                  {branding.siteName?.trim() || 'trend-gr'}
                </span>
              )}
            </Link>

            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-slate-400 whitespace-pre-line">
              {text(f.about) || t('footer.about')}
            </p>

            {socials.length > 0 && f.showSocial && (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label={t('footer.followUs', { defaultValue: 'Follow us' })}>
                {socials.map(([key, Icon, label]) => (
                  <li key={key}>
                    <a
                      href={settings.social[key]}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      title={label}
                      className="grid h-9 w-9 place-items-center rounded-xl bg-white/8 text-slate-200 ring-1 ring-white/10 transition-all hover:-translate-y-0.5 hover:bg-primary-500 hover:text-white hover:ring-primary-400"
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {f.showShopLinks && column(t('footer.shop'), SHOP_LINKS, 'lg:col-span-2')}
          {f.showCareLinks && column(t('footer.customerCare'), CARE_LINKS, 'lg:col-span-2')}
          {f.showCompanyLinks && column(t('footer.companyAccount'), companyLinks, 'lg:col-span-2')}

          {/* Dedicated Contact / Extra Links Column */}
          {(hasContact || extraLinks.length > 0) && (
            <div className="lg:col-span-2 space-y-6">
              {hasContact && (
                <div>
                  <h2 className="mb-4 text-[11px] font-bold uppercase tracking-[0.14em] text-[#e5b882]">
                    {t('footer.contactTitle', { defaultValue: 'Contact' })}
                  </h2>
                  <ul className="space-y-2.5 text-[13px] text-slate-300">
                    {store.email && (
                      <li>
                        <a href={`mailto:${store.email}`} className="inline-flex items-center gap-2 transition-colors hover:text-white break-all">
                          <Mail className="h-4 w-4 shrink-0 text-[#e5b882]/80" aria-hidden="true" />
                          <span>{store.email}</span>
                        </a>
                      </li>
                    )}
                    {store.phone && (
                      <li>
                        <a href={`tel:${store.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-2 transition-colors hover:text-white" dir="ltr">
                          <Phone className="h-4 w-4 shrink-0 text-[#e5b882]/80" aria-hidden="true" />
                          <span>{store.phone}</span>
                        </a>
                      </li>
                    )}
                    {whatsapp && (
                      <li>
                        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition-colors hover:text-white">
                          <WhatsAppIcon size={15} />
                          <span>{t('footer.whatsapp')}</span>
                        </a>
                      </li>
                    )}
                    {store.address && (
                      <li className="inline-flex items-start gap-2 text-slate-400">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#e5b882]/80" aria-hidden="true" />
                        {store.mapUrl ? (
                          <a href={store.mapUrl} target="_blank" rel="noopener noreferrer" className="transition-colors hover:text-white">{store.address}</a>
                        ) : (
                          <span>{store.address}</span>
                        )}
                      </li>
                    )}
                  </ul>
                </div>
              )}

              {extraLinks.length > 0 && column(text(f.linksTitle) || t('footer.links', { defaultValue: 'Links' }), extraLinks, '')}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Legal, Copyright & Payments Bar */}
      <div className="border-t border-white/10 bg-black/20">
        <div className="container-page space-y-4 pb-16 pt-5 sm:pb-6 sm:pe-24">
          <nav aria-label={t('footer.legal')} className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2.5 text-xs sm:justify-start">
            <Link
              to="/withdrawal#withdraw"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/8 px-3 py-1.5 font-semibold text-white transition-colors hover:border-white hover:bg-white hover:text-secondary"
            >
              <FileX2 className="h-3.5 w-3.5" aria-hidden="true" /> {t('footer.withdraw')}
            </Link>
            {LEGAL_LINKS.map((link) => (
              <Link key={link.to} to={link.to} className="text-slate-400 transition-colors hover:text-white">
                {t(link.label)}
              </Link>
            ))}
            <Link to="/sitemap" className="text-slate-400 transition-colors hover:text-white">
              {t('footer.sitemapShort', { defaultValue: 'Sitemap' })}
            </Link>
            {adsense && (
              <button type="button" onClick={() => openCookieSettings(settings)} className="text-slate-400 transition-colors hover:text-white">
                {t('footer.cookieSettings')}
              </button>
            )}
          </nav>

          <div className="flex flex-col items-center justify-between gap-3 border-t border-white/8 pt-4 text-xs text-slate-400 sm:flex-row">
            <div>
              {text(f.copyright)
                ? text(f.copyright).replace('{{year}}', new Date().getFullYear())
                : t('footer.copyright', { year: new Date().getFullYear() })}
            </div>
            <PluginSlot name="footer.bottom" />
            {f.showPayments && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                <PaymentBadges brands={paymentBrands(methods)} label={t('footer.acceptedPayments')} />
                <ul className="flex flex-wrap items-center justify-center gap-1.5" aria-label={t('footer.paymentDelivery')}>
                  {methods.filter(({ id }) => PAYMENT_ICONS[id]).map(({ id }) => {
                    const Icon = PAYMENT_ICONS[id];
                    return (
                      <li key={id} className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/8 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                        <Icon className="h-3.5 w-3.5 text-[#e5b882]" aria-hidden="true" /> {t(`payment.short.${methodKey(id)}`)}
                      </li>
                    );
                  })}
                  <li className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/8 px-2.5 py-1 text-[11px] font-semibold text-slate-200">
                    <Truck className="h-3.5 w-3.5 text-[#e5b882]" aria-hidden="true" /> {t('footer.freeShipping')}
                  </li>
                </ul>
              </div>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
