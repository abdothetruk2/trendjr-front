import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Headphones, RotateCcw, ShieldCheck, Truck } from "lucide-react";

import { useSiteSettings, useStoreInfo } from "../settings/SiteSettingsContext";
import { whatsappLink } from "./BrandIcons";
import useLanguage from "../i18n/useLanguage";
import { OFFERS } from "../config/offers";
import { formatPrice } from "../utils/product";

// Hero banner image placed in /public/assets/aistudio (1600 x 615, ratio ~2.6:1).
// Products sit on the right ~60% of the frame; text stays in the left purple satin zone.
const HERO_IMAGE = {
  src: "/assets/aistudio/WhatsApp_Image_2026-12-14_at_8.43.34_PM_4817c900.jpeg",
  width: 1600,
  height: 615,
};

// Kept exported so existing admin/settings imports do not break
export const HERO_TEXT_KEYS = [
  "hero.srTitle",
  "hero.badge",
  "hero.subtitle",
  "hero.shopNow",
  "hero.browseOffers",
  ...["shipping", "returns", "payment", "support"].flatMap((key) => [
    `hero.features.${key}.title`,
    `hero.features.${key}.subtitle`,
  ]),
];

// English text is the default; translations live in src/locales/<lang>/common.json under hero.default.*
const HERO_COPY = {
  headline: "Trending Tech & Beauty",
  subline: "Smart gadgets, skincare & home finds at direct prices.",
  cta: "Shop Now",
  imageAlt: "trend-gr showcase featuring rose-gold headphones, smartwatch, earbuds, ambient lamp, skincare tools, and portable blender",
};

const TRUST_ITEMS = [
  {
    key: "shipping",
    icon: Truck,
    title: "Free shipping on orders over {{amount}}",
    subtitle: "Worldwide tracked delivery",
    to: "/faq#shipping",
  },
  {
    key: "returns",
    icon: RotateCcw,
    // Must match the legal texts (Widerrufsbelehrung: 14 days). Do not advertise a longer
    // return period here unless it is also granted in the AGB.
    title: "14-day statutory right of withdrawal",
    subtitle: "Easy return by post",
    to: "/withdrawal",
  },
  {
    key: "payment",
    icon: ShieldCheck,
    title: "Secure Payment",
    subtitle: "Cash on delivery & PayPal",
    to: "/faq#payments",
  },
  {
    key: "support",
    icon: Headphones,
    title: "24/7 Support",
    subtitle: "Fast customer care",
    to: "/contact",
  },
];

function ActionLink({ to, className, children, ariaLabel }) {
  if (/^https?:\/\//i.test(to)) {
    return (
      <a
        href={to}
        className={className}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={ariaLabel}
      >
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className} aria-label={ariaLabel}>
      {children}
    </Link>
  );
}

function DefaultBanner({ onShopNow, style }) {
  const storeInfo = useStoreInfo();
  const { t, lang } = useLanguage();
  const copy = Object.fromEntries(
    Object.entries(HERO_COPY).map(([key, value]) => [key, t(`hero.default.${key}`, { defaultValue: value })])
  );
  const freeShippingAmount = formatPrice(OFFERS.freeShippingFrom, { whole: true });
  const trustItems = TRUST_ITEMS.map((item) => ({
    ...item,
    title: t(`hero.default.trust.${item.key}.title`, { defaultValue: item.title, amount: freeShippingAmount }),
    subtitle: t(`hero.default.trust.${item.key}.subtitle`, { defaultValue: item.subtitle }),
  }));
  const chatLink = whatsappLink(
    storeInfo?.whatsapp,
    "Hello! I have a question about an order:"
  );
  const focus =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500";

  const ctaClass = `pointer-events-auto inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-extrabold text-[#4e0d6c] shadow-md transition-colors hover:bg-purple-50 sm:gap-2 sm:px-5 sm:py-2 sm:text-xs lg:px-6 lg:py-2.5 lg:text-sm ${focus}`;

  const picture = (
    <span className="relative block h-full w-full overflow-hidden bg-[#3a0757]">
      <img
        src={HERO_IMAGE.src}
        width={HERO_IMAGE.width}
        height={HERO_IMAGE.height}
        alt={copy.imageAlt}
        loading="eager"
        fetchpriority="high"
        decoding="async"
        className="block h-full w-full object-cover object-[80%_center] transition-transform duration-700 ease-out group-hover:scale-[1.02] sm:object-[66%_center] lg:object-center"
      />
    </span>
  );

  return (
    <section
      dir="ltr"
      lang={lang}
      style={style}
      className="mx-auto w-[var(--hero-w-m,100%)] overflow-hidden rounded-2xl bg-white shadow-[0_24px_48px_-24px_rgb(78_13_108/0.4),0_8px_20px_-12px_rgb(17_26_46/0.18)] ring-1 ring-purple-900/10 sm:rounded-3xl sm:w-[var(--hero-w-t,100%)] lg:w-[var(--hero-w-l,100%)] xl:w-[var(--hero-w-d,100%)]"
      aria-labelledby="hero-title"
    >
      {/* Hero Banner */}
      <div className="group relative h-[var(--hero-h-m,200px)] w-full overflow-hidden sm:h-[var(--hero-h-t,280px)] lg:h-[var(--hero-h-l,360px)] xl:h-[var(--hero-h-d,440px)]">
        {onShopNow ? (
          <button
            type="button"
            onClick={onShopNow}
            className={`block h-full w-full cursor-pointer ${focus}`}
            aria-label={copy.cta}
          >
            {picture}
          </button>
        ) : (
          <Link
            to="/shop"
            className={`block h-full w-full ${focus}`}
            aria-label={copy.cta}
          >
            {picture}
          </Link>
        )}

        {/* Left-only scrim keeps text crisp while leaving the right product podium bright */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#240338]/92 via-[#380754]/70 via-50% to-transparent sm:from-[#240338]/75 sm:via-[#3d085b]/30 sm:via-38% sm:to-transparent"
          aria-hidden="true"
        />

        {/* Compact hero copy fitted to the left purple satin space */}
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-center px-3.5 py-4 sm:px-7 sm:py-6 lg:px-10 lg:py-8 xl:px-12">
          <div className="max-w-[52%] space-y-1.5 text-left sm:max-w-[44%] sm:space-y-2 md:max-w-[42%] lg:max-w-[38%] lg:space-y-3">
            <h1
              id="hero-title"
              dir="auto"
              className="text-[15px] font-extrabold leading-tight tracking-tight text-white drop-shadow-sm sm:text-xl md:text-2xl lg:text-3xl xl:text-[2.125rem] xl:leading-[1.12]"
            >
              {copy.headline}
            </h1>

            <p
              dir="auto"
              className="max-w-xs text-[11px] font-medium leading-snug text-purple-100/95 sm:max-w-sm sm:text-xs sm:leading-relaxed md:text-sm lg:text-[0.9375rem]"
            >
              {copy.subline}
            </p>

            <div className="pt-1 sm:pt-1.5">
              {onShopNow ? (
                <button type="button" onClick={onShopNow} className={ctaClass}>
                  <span>{copy.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                </button>
              ) : (
                <Link to="/shop" className={ctaClass}>
                  <span>{copy.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Static row of four trust items directly under the banner (no carousel, no animation) */}
      <nav
        className="border-t border-purple-900/10 bg-white p-2 sm:p-3"
        aria-label={t("hero.default.trustLabel", { defaultValue: "Store guarantees" })}
      >
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4 sm:gap-2">
          {trustItems.map(({ key, icon: Icon, title, subtitle, to }) => (
            <ActionLink
              key={key}
              to={key === "support" && chatLink ? chatLink : to}
              className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs leading-tight text-secondary transition-colors hover:bg-primary-50/70 hover:text-primary-700 sm:justify-center sm:px-3 sm:py-2.5 sm:text-[13px] ${focus}`}
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-600 ring-1 ring-primary-100/80 sm:h-9 sm:w-9" aria-hidden="true">
                <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              </span>
              <span className="min-w-0" dir="auto">
                <span className="block font-bold leading-snug">{title}</span>
                <span className="block text-[10px] font-medium text-slate-500 sm:text-[11px]">
                  {subtitle}
                </span>
              </span>
            </ActionLink>
          ))}
        </div>
      </nav>
    </section>
  );
}

export default function HeroBanner(props) {
  const { settings } = useSiteSettings();
  const banner = settings?.banner || {};

  if (banner.mode === "hidden") return null;

  const px = (value, fallback, min, max) =>
    `${Math.min(max, Math.max(min, Number(value) || fallback))}px`;
  const pct = (value) =>
    `${Math.min(100, Math.max(50, Number(value) || 100))}%`;

  const bannerVars = {
    "--hero-h-m": px(banner.heightMobile, 200, 190, 260),
    "--hero-h-t": px(banner.heightTablet, 280, 250, 340),
    "--hero-h-l": px(banner.heightLaptop, 360, 320, 410),
    "--hero-h-d": px(banner.heightDesktop, 440, 380, 460),
    "--hero-w-m": pct(banner.widthMobile),
    "--hero-w-t": pct(banner.widthTablet),
    "--hero-w-l": pct(banner.widthLaptop),
    "--hero-w-d": pct(banner.widthDesktop),
  };

  return <DefaultBanner {...props} style={bannerVars} />;
}