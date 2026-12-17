import React, { memo } from "react";
import { Link } from "react-router-dom";

import bagLogo from "../data/trend_gr_bag_icon.svg";
import { useSiteSettings } from "../settings/SiteSettingsContext";
import useLanguage from "../i18n/useLanguage";
import { getImageUrl } from "../utils/product";
import {
  DEFAULT_BANNER_COPY,
  getSectionStyle,
  getSectionWrapperStyle,
  pickLocalized,
  resolveSectionText,
} from "../utils/sectionStyles";
import SectionIcon from "./SectionIcon";

// Wide panoramic 3:1 studio hero image (2400x800 desktop WebP + 960x320 mobile WebP).
// Clean sunlit left space fits the brand lockup, purple badge, and subline on both mobile & desktop
// with zero dark scrim and zero clipping of the product display on the right.
const HERO_IMAGE = {
  webpDesktop: "/hero-wide-2400_d9144a06.webp",
  webpMobile: "/hero-wide-sm.webp",
  width: 2400,
  height: 800,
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

const DefaultBanner = memo(function DefaultBanner({ onShopNow }) {
  const { settings } = useSiteSettings();
  const { t, lang } = useLanguage();
  const sec = getSectionStyle(settings, "banner");
  const wrapperStyle = getSectionWrapperStyle(sec, lang);

  const brandName = resolveSectionText(
    sec,
    "title",
    lang,
    settings?.branding?.siteName?.trim() || pickLocalized(DEFAULT_BANNER_COPY.brand, lang, "trend gr"),
  );
  const badgeText = resolveSectionText(
    sec,
    "badge",
    lang,
    pickLocalized(DEFAULT_BANNER_COPY.badge, lang, "Latest Trending Products"),
  );

  // The free-shipping line above the picture: the same text as the top bar, the product page
  // and the footer
  const upperbar = t("shipping.freeOver");

  const subtitleText = resolveSectionText(
    sec,
    "subtitle",
    lang,
    pickLocalized(DEFAULT_BANNER_COPY.subtitle, lang, "Everything new and unique in one place"),
  );

  const customLogo = settings?.branding?.logo ? getImageUrl(settings.branding.logo) : "";
  const customIcon = sec.icon && sec.icon !== "none" ? sec.icon : "";
  const titleColor = sec.titleColor || "#4e0d6c";
  const badgeBg = sec.iconColor || "#5c0f7e";
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500";

  const picture = (
    <picture className="relative block h-full w-full overflow-hidden bg-[#f4e9ec]">
      <source
        type="image/webp"
        media="(max-width: 639px)"
        srcSet={HERO_IMAGE.webpMobile}
      />
      <source
        type="image/webp"
        srcSet={`${HERO_IMAGE.webpMobile} 960w, ${HERO_IMAGE.webpDesktop} 2400w`}
        sizes="(max-width: 1440px) 100vw, 1380px"
      />
      <img
        src={HERO_IMAGE.webpDesktop}
        width={HERO_IMAGE.width}
        height={HERO_IMAGE.height}
        alt={`${brandName} — ${badgeText}`}
        loading="eager"
        fetchpriority="high"
        decoding="sync"
        className="block h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.015] motion-reduce:transition-none"
      />
    </picture>
  );

  return (
 
    <section
      dir="ltr"
      lang={lang}
      data-testid="hero-banner"
      style={wrapperStyle}
      className="mx-auto w-full overflow-hidden rounded-2xl bg-[#f4e9ec] shadow-[0_14px_34px_-16px_rgba(78,13,108,0.28),0_4px_12px_-4px_rgba(17,26,46,0.1)] ring-1 ring-purple-900/10 sm:rounded-[26px]"
      aria-labelledby="hero-title"
    >
   <p className="bg-white text-center font-bold  p-2 "> {upperbar}</p>
    
      {/* Panoramic ~3:1 frame keeps the full sunlit white/blush left space AND all right-side products cleanly visible on mobile & desktop */}
      <div className="group relative aspect-[2.85/1] w-full max-h-[430px] overflow-hidden sm:aspect-[2.95/1] lg:aspect-[3/1]">
        {onShopNow ? (
          <button
            type="button"
            onClick={onShopNow}
            className={`block h-full w-full cursor-pointer ${focus}`}
            aria-label={`${brandName} — ${badgeText}`}
          >
            {picture}
          </button>
        ) : (
          <Link
            to="/shop"
            className={`block h-full w-full ${focus}`}
            aria-label={`${brandName} — ${badgeText}`}
          >
            {picture}
          </Link>
        )}

        {/* Subtle sunlit glow strictly in the left wall zone so text stays ultra-crisp without darkening or touching products */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 w-[37%] bg-gradient-to-r from-white/55 via-white/30 to-transparent sm:w-[37%]"
          aria-hidden="true"
        />

        {/* Brand logo + bold wordmark + purple pill + subline kept strictly inside the bright sunlit left wall */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-[36%] flex-col items-center justify-center px-1.5 py-1.5 text-center sm:w-[36%] sm:px-5 sm:py-4 lg:w-[35.5%] lg:px-8">
          {/* Shopping bag logo mark (or custom icon chosen in Appearance > Sections) */}
          <div className="mb-0.5 flex items-center justify-center sm:mb-1.5">
            {customIcon ? (
              <SectionIcon
                name={customIcon}
                size={Number(sec.iconSize) || 34}
                color={sec.iconColor || "#7b1fa2"}
                className="h-6 w-6 sm:h-11 sm:w-11 lg:h-14 lg:w-14"
              />
            ) : customLogo ? (
              <img
                src={customLogo}
                alt=""
                aria-hidden="true"
                className="h-6 w-auto max-w-[96px] object-contain sm:h-12 sm:max-w-[160px] lg:h-16 lg:max-w-[200px]"
              />
            ) : (
              <img
                src={bagLogo}
                alt=""
                aria-hidden="true"
                width={64}
                height={64}
                className="h-7 w-7  object-contain sm:h-14 sm:w-14 lg:h-[72px] lg:w-[72px]"
              />
            )}
          </div>

          {/* Brand wordmark */}
          <span
            dir="auto"
            style={{ color: titleColor }}
            className="block text-[14.5px] font-black leading-[1.04] tracking-tight sm:text-3xl md:text-[2.1rem] lg:text-[2.65rem]"
          >
            {brandName}
          </span>

          {/* Deep purple capsule badge (main H1) */}
          <h1
            id="hero-title"
            dir="auto"
            style={{ backgroundColor: badgeBg }}
            className="mt-1 inline-flex max-w-full items-center justify-center rounded-full px-2 py-[2.5px] text-[7.8px] font-extrabold leading-tight text-white shadow-[0_6px_16px_-6px_rgba(78,13,108,0.48)] sm:mt-2.5 sm:px-5 sm:py-1.5 sm:text-sm md:text-base lg:mt-3 lg:px-7 lg:py-2 lg:text-xl"
          >
            <span className="whitespace-nowrap">{badgeText}</span>
          </h1>

          {/* Crisp dark-plum tagline */}
          {subtitleText && (
            <p
              dir="auto"
              style={{ color: titleColor }}
              className="mt-0.5 max-w-full text-[7px] font-extrabold leading-[1.25] sm:mt-2 sm:text-xs md:text-sm lg:mt-2.5 lg:text-[1.05rem]"
            >
              {subtitleText}
            </p>
          )}
        </div>
      </div>
    </section>
  );
});

export default function HeroBanner(props) {
  const { settings } = useSiteSettings();
  const banner = settings?.banner || {};

  if (banner.mode === "hidden") return null;

  return <DefaultBanner {...props} />;
}