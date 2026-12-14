import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Headphones, RotateCcw, ShieldCheck, Truck } from "lucide-react";

import { useSiteSettings, useStoreInfo } from "../settings/SiteSettingsContext";
import { whatsappLink } from "./BrandIcons";
import useLanguage from "../i18n/useLanguage";
import { OFFERS } from "../config/offers";
import { formatPrice } from "../utils/product";

// Banner photos placed in /public (marketing copy is baked into the photos,
// so no HTML text is drawn over them - the whole photo stays fully visible):
// - Desktop / tablet: public/hero-wide.webp + .jpg    (3200 x 1200, ratio 8:3)
// - Mobile:           public/hero-mobile.webp + .jpeg (1600 x 1200, ratio 4:3)
const HERO_WIDE = {
  webp: "/hero-wide.webp",
  src: "/hero-wide.jpg",
  width: 3200,
  height: 1200,
};

const HERO_MOBILE = {
  webp: "/hero-mobile.webp",
  src: "/hero-mobile.jpeg",
  width: 1600,
  height: 1200,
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
  headline: "China's Latest Viral Trends, Direct to Your Door",
  subline:
    "Smart gadgets, car gear, kitchen tools, pet essentials, and skincare at clear direct-from-factory prices.",
  cta: "Explore Weekly Drops",
  imageAlt: "Trendgr multi-category showcase featuring smart gadgets, pet gear, car accessories, kitchen tools, and skincare",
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

  const ctaClass = `pointer-events-auto inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-extrabold text-[#4e0d6c] shadow-lg transition-colors hover:bg-purple-50 sm:px-6 sm:py-3 sm:text-sm ${focus}`;

  // The photo is shown whole: object-contain never crops it, and a blurred
  // copy of the same photo fills the frame behind it (no empty bars at any
  // admin height). One HTML headline, subline and button sit over it.
  const picture = (
    <span className="relative block h-full w-full overflow-hidden bg-[#2c0540]">
      <picture className="pointer-events-none absolute inset-0 block h-full w-full" aria-hidden="true">
        <source
          media="(max-width: 639px)"
          srcSet={HERO_MOBILE.webp}
          type="image/webp"
          width={HERO_MOBILE.width}
          height={HERO_MOBILE.height}
        />
        <source
          media="(max-width: 639px)"
          srcSet={HERO_MOBILE.src}
          type="image/jpeg"
          width={HERO_MOBILE.width}
          height={HERO_MOBILE.height}
        />
        <source
          media="(min-width: 640px)"
          srcSet={HERO_WIDE.webp}
          type="image/webp"
          width={HERO_WIDE.width}
          height={HERO_WIDE.height}
        />
        <img
          src={HERO_WIDE.src}
          width={HERO_WIDE.width}
          height={HERO_WIDE.height}
          alt=""
          aria-hidden="true"
          loading="eager"
          decoding="async"
          className="h-full w-full scale-110 object-cover opacity-60 blur-2xl brightness-75"
        />
      </picture>
      <picture className="relative z-10 block h-full w-full">
        <source
          media="(max-width: 639px)"
          srcSet={HERO_MOBILE.webp}
          type="image/webp"
          width={HERO_MOBILE.width}
          height={HERO_MOBILE.height}
        />
        <source
          media="(max-width: 639px)"
          srcSet={HERO_MOBILE.src}
          type="image/jpeg"
          width={HERO_MOBILE.width}
          height={HERO_MOBILE.height}
        />
        <source
          media="(min-width: 640px)"
          srcSet={HERO_WIDE.webp}
          type="image/webp"
          width={HERO_WIDE.width}
          height={HERO_WIDE.height}
        />
        <img
          src={HERO_WIDE.src}
          width={HERO_WIDE.width}
          height={HERO_WIDE.height}
          alt={copy.imageAlt}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="block h-full w-full object-contain transition-transform duration-700 ease-out group-hover:scale-[1.02]"
        />
      </picture>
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
      {/* Hero Banner: the full photo is the banner - it stays clickable and is never cropped */}
      <div className="group relative h-[var(--hero-h-m,300px)] w-full overflow-hidden sm:h-[var(--hero-h-t,280px)] lg:h-[var(--hero-h-l,340px)] xl:h-[var(--hero-h-d,420px)]">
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

        {/* Darken the left side so the HTML text stays readable over the photo */}
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#2c0540]/85 via-[#4e0d6c]/55 to-transparent sm:bg-gradient-to-r sm:from-[#2c0540]/90 sm:via-[#4e0d6c]/65 sm:to-transparent"
          aria-hidden="true"
        />

        {/* HTML text elements and the single CTA button */}
        <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-center p-5 sm:p-8 lg:p-12">
          <div className="max-w-md space-y-2.5 text-left sm:max-w-lg sm:space-y-3.5">
            <h1
              id="hero-title"
              dir="auto"
              className="text-xl font-black leading-tight tracking-tight text-white drop-shadow-sm sm:text-3xl lg:text-4xl"
            >
              {copy.headline}
            </h1>

            <p dir="auto" className="max-w-md text-xs font-medium leading-relaxed text-purple-100/95 sm:text-sm lg:text-base">
              {copy.subline}
            </p>

            <div className="pt-1 sm:pt-2">
              {onShopNow ? (
                <button type="button" onClick={onShopNow} className={ctaClass}>
                  <span>{copy.cta}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <Link to="/shop" className={ctaClass}>
                  <span>{copy.cta}</span>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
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
              className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-left text-xs leading-tight text-secondary transition-colors hover:bg-primary-50 hover:text-primary-700 sm:px-3 sm:py-2.5 sm:text-sm ${focus}`}
            >
              <Icon
                className="h-4 w-4 shrink-0 text-[#4e0d6c] sm:h-5 sm:w-5"
                aria-hidden="true"
              />
              <span className="min-w-0" dir="auto">
                <span className="block font-bold">{title}</span>
                <span className="block text-[10px] font-medium text-slate-500 sm:text-xs">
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
    "--hero-h-m": px(banner.heightMobile, 300, 180, 900),
    "--hero-h-t": px(banner.heightTablet, 280, 180, 900),
    "--hero-h-l": px(banner.heightLaptop, 340, 200, 900),
    "--hero-h-d": px(banner.heightDesktop, 420, 220, 900),
    "--hero-w-m": pct(banner.widthMobile),
    "--hero-w-t": pct(banner.widthTablet),
    "--hero-w-l": pct(banner.widthLaptop),
    "--hero-w-d": pct(banner.widthDesktop),
  };

  return <DefaultBanner {...props} style={bannerVars} />;
}