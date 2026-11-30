
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Truck,
  Globe,
  ShoppingCart,
  MapPin,
  ShoppingBag,
  Sparkles,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import useLanguage from "../i18n/useLanguage";
import { useSiteSettings } from "../settings/SiteSettingsContext";
import { getImageUrl, getText } from "../utils/product";

const DEFAULT_BACKGROUND = "/ab.jpeg";

const TRUST_FEATURES = [
  { icon: ShieldCheck, key: "inspected" },
  { icon: Truck, key: "shipping" },
  { icon: Globe, key: "latest" },
  { icon: ShoppingCart, key: "easy" },
];

// Homepage banner. Admin > Appearance > Banner chooses: the built-in design ("default"),
// your own slides ("custom") or none ("hidden"), and the height on phones / computers.
export default function HeroBanner(props) {
  const { settings } = useSiteSettings();
  const banner = settings.banner;
  const heights = {
    "--hero-h-m": `${Number(banner.heightMobile) || 420}px`,
    "--hero-h-d": `${Number(banner.heightDesktop) || 520}px`,
  };
  if (banner.mode === "hidden") return null;
  const slides = (banner.slides || []).filter((slide) => slide.image);
  if (banner.mode === "custom" && slides.length) {
    return <SlideBanner slides={slides} autoplay={banner.autoplay} interval={banner.interval} style={heights} />;
  }
  return <DefaultBanner {...props} style={heights} />;
}

function DefaultBanner({
  backgroundImage = DEFAULT_BACKGROUND, // public/ab.jpeg (+ WebP copies from scripts/optimize-images.py)
  onShopNow,
  onBrowseOffers,
  style,
}) {
  const { t, lang, dir } = useLanguage();
  const { branding } = useSiteSettings().settings;
  // The photo layout stays left-to-right (text on the light side of the picture);
  // the texts themselves follow the visitor's language.
  const textProps = { dir, lang };
  return (
    <section
      dir="ltr"
      style={style}
      className="relative mx-auto w-full max-w-7xl 2xl:max-w-none overflow-hidden rounded-3xl bg-[#f8f2fa] shadow-2xl ring-1 ring-purple-900/10"
      aria-labelledby="hero-title"
    >
      <h1 id="hero-title" className="sr-only" {...textProps}>{t('hero.srTitle')}</h1>
      {/* طبقة الخلفية (الصورة الثانية المحسنة في Element مستقل) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden"
      >
        <picture>
          {backgroundImage === DEFAULT_BACKGROUND && (
            <source type="image/webp" srcSet="/ab-1600.webp 1600w, /ab.webp 2400w" sizes="(min-width: 640px) 100vw, 300vw" />
          )}
          <img
            src={backgroundImage}
            alt=""
            loading="eager"
            fetchpriority="high"
            decoding="async"
            className="h-full w-full scale-[1.03] object-cover object-[85%_center] transition-transform duration-700 md:object-right"
          />
        </picture>

        {/* تدرّج جانبي ناعم لعزل الجزء الأيسر وإبراز النصوص والأزرار */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#fbf7fd] via-[#fbf7fd]/85 to-transparent sm:via-[#fbf7fd]/70 lg:w-[58%] lg:via-[#fbf7fd]/60" />

        {/* تدرّج سفلي لإخفاء الأجزاء الأمامية السفلية وإبراز شريط المميزات */}
        <div className="absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-[#2c093e]/35 via-[#f8f2fa]/50 to-transparent" />
      </div>

      {/* المحتوى الرئيسي */}
      <div className="relative z-10 flex min-h-[var(--hero-h-m)] flex-col justify-between px-4 pt-7 pb-4 sm:px-8 sm:pt-10 lg:min-h-[var(--hero-h-d)] lg:px-12 lg:pt-12 lg:pb-6">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* العمود الأيسر: الشعار والنصوص والأزرار */}
          <div className="flex flex-col items-center text-center lg:col-span-5 lg:items-center">
            {/* الشعار */}
            <div className="mb-2 flex flex-col items-center">
              {branding.logo ? (
                <img src={getImageUrl(branding.logo)} alt="" className="h-20 w-auto max-w-[16rem] object-contain drop-shadow-sm sm:h-24" />
              ) : (
              <svg
                viewBox="0 0 120 110"
                className="h-20 w-20 drop-shadow-sm sm:h-24 sm:w-24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M44 34C44 17 55 8 68 10C79 12 84 22 83 34"
                  stroke="#7A1CA4"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <path
                  d="M28 36H76C74 52 67 63 54 70C68 74 78 86 80 100C65 92 48 80 34 74C24 69 20 61 23 50L28 36Z"
                  fill="url(#trendPurple)"
                />
                <path
                  d="M84 30C85 50 93 58 112 61C93 64 85 72 84 92C83 72 75 64 56 61C75 58 83 50 84 30Z"
                  fill="var(--color-accent)"
                />
                <defs>
                  <linearGradient
                    id="trendPurple"
                    x1="20"
                    y1="36"
                    x2="80"
                    y2="100"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="#8E24AA" />
                    <stop offset="1" stopColor="#4A0E6E" />
                  </linearGradient>
                </defs>
              </svg>
              )}

              {(!branding.logo || branding.showName) && (
                <p className="mt-1 text-4xl font-extrabold tracking-tight text-primary-500 sm:text-5xl" aria-hidden="true">
                  {branding.siteName?.trim() || <>trend <span className="font-bold">gr</span></>}
                </p>
              )}
            </div>

            {/* شارة العنوان الرئيسي */}
            <div
              {...textProps}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-gradient-to-l from-primary-700 to-primary-900 px-6 py-2.5 text-lg font-bold text-white shadow-lg shadow-purple-900/25 sm:text-2xl"
            >
              <span>{t('hero.badge')}</span>
            </div>

            {/* النص الفرعي */}
            <p
              {...textProps}
              className="mt-3 text-base font-bold text-primary-500 sm:text-xl"
            >
              {t('hero.subtitle')}
            </p>
            <div className="mt-2 h-1.5 w-24 rounded-full bg-accent" />

            {/* الأزرار التفاعلية */}
            <div
              {...textProps}
              className="mt-6 flex w-full flex-wrap items-center justify-center gap-3 sm:w-auto"
            >
              <button
                type="button"
                onClick={onShopNow}
                className="group inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full bg-gradient-to-l from-primary-600 to-primary-800 px-7 py-3 text-sm font-bold text-white shadow-lg shadow-purple-900/30 transition-all duration-200 hover:-translate-y-0.5 hover:from-primary-600 hover:to-primary-700 hover:brightness-110 hover:shadow-xl active:scale-95 sm:text-base"
              >
                <ShoppingBag className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>{t('hero.shopNow')}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onBrowseOffers}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-full border-2 border-primary-700/25 bg-white/85 px-6 py-3 text-sm font-bold text-primary-500 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-accent hover:bg-white active:scale-95 sm:text-base"
              >
                <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>{t('hero.browseOffers')}</span>
              </button>
            </div>

          </div>

          {/* مساحة لإظهار منتجات الخلفية */}
          <div className="hidden lg:col-span-7 lg:block" />
        </div>

        {/* الشريط السفلي */}
        <div className="mt-8 rounded-2xl bg-white/95 p-3 shadow-xl shadow-purple-950/15 ring-1 ring-purple-900/10 backdrop-blur-md lg:mt-10 lg:rounded-full lg:px-5 lg:py-2.5">
          <div className="flex flex-col items-center justify-between gap-4 lg:flex-row lg:gap-2">
            {/* عناصر الثقة والشحن */}
            <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4 lg:flex lg:flex-1 lg:items-center lg:justify-around lg:gap-0 lg:divide-x lg:divide-purple-900/15">
              {TRUST_FEATURES.map((item, index) => {
                const Icon = item.icon;
                return (
                  <div
                    key={index}
                    {...textProps}
                    className="flex items-center justify-center gap-2.5 px-2 py-1 lg:px-4"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-primary-700">
                      <Icon className="h-5 w-5" strokeWidth={2.2} />
                    </div>
                    <div className="text-start leading-tight">
                      <p className="text-xs font-extrabold text-primary-800 sm:text-sm">
                        {t(`hero.features.${item.key}.title`)}
                      </p>
                      {t(`hero.features.${item.key}.subtitle`, { defaultValue: '' }) && (
                        <p className="text-xs font-bold text-primary-800/90 sm:text-sm">
                          {t(`hero.features.${item.key}.subtitle`, { defaultValue: '' })}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* شارة العنوان */}
            <a
              href="https://maps.google.com/?q=Münsterstraße+11,+49525+Lengerich"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-primary-700 to-primary-800 px-5 py-2.5 text-xs font-semibold text-white shadow-md transition-all duration-200 hover:brightness-110 hover:shadow-lg sm:text-sm lg:w-auto"
            >
              <MapPin className="h-4 w-4 shrink-0 text-accent transition-transform duration-200 group-hover:scale-110" />
              <span className="sr-only">{t('hero.address')}: </span>
              <span className="truncate tracking-wide" dir="ltr">
                Münsterstraße 11, 49525 Lengerich
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
const ALIGN = {
  start: "items-start text-start",
  center: "items-center text-center",
  end: "items-end text-end",
};

function SlideLink({ to, className, children }) {
  if (/^https?:\/\//i.test(to)) return <a href={to} className={className} target="_blank" rel="noopener noreferrer">{children}</a>;
  return <Link to={to} className={className}>{children}</Link>;
}

// The admin's own slides: swipe, arrows, dots, autoplay (paused on hover / focus and
// for visitors who prefer less motion).
function SlideBanner({ slides, autoplay, interval, style }) {
  const { t, lang, dir } = useLanguage();
  const trackRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const sign = dir === "rtl" ? -1 : 1;

  const goTo = useCallback((i) => {
    const next = (i + count) % count;
    setIndex(next);
    const track = trackRef.current;
    if (track) track.scrollTo({ left: sign * next * track.clientWidth, behavior: "smooth" });
  }, [count, sign]);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!autoplay || paused || reduce || count < 2) return undefined;
    const timer = setInterval(() => goTo(index + 1), Math.max(2, Number(interval) || 6) * 1000);
    return () => clearInterval(timer);
  }, [autoplay, paused, count, interval, index, goTo]);

  function onScroll() {
    const track = trackRef.current;
    if (!track?.clientWidth) return;
    const current = Math.round(Math.abs(track.scrollLeft) / track.clientWidth);
    if (current !== index) setIndex(Math.min(count - 1, Math.max(0, current)));
  }

  return (
    <section
      style={style}
      className="group relative mx-auto w-full max-w-7xl overflow-hidden rounded-3xl bg-slate-200 shadow-xl 2xl:max-w-none"
      aria-roledescription="carousel"
      aria-label={t("hero.srTitle")}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div ref={trackRef} onScroll={onScroll} className="no-scrollbar flex h-[var(--hero-h-m)] snap-x snap-mandatory overflow-x-auto lg:h-[var(--hero-h-d)]">
        {slides.map((slide, i) => {
          const title = getText(slide.title, lang);
          const subtitle = getText(slide.subtitle, lang);
          const button = getText(slide.buttonText, lang);
          const light = slide.textColor !== "dark";
          return (
            <div
              key={`${slide.image}-${i}`}
              className="relative h-full w-full shrink-0 snap-center"
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} / ${count}`}
              aria-hidden={i === index ? undefined : true}
            >
              <picture>
                {slide.mobileImage && <source media="(max-width: 639px)" srcSet={getImageUrl(slide.mobileImage)} />}
                <img
                  src={getImageUrl(slide.image)}
                  alt={title || ""}
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchpriority={i === 0 ? "high" : undefined}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </picture>
              {Number(slide.overlay) > 0 && (
                <div
                  className="absolute inset-0"
                  style={{ background: light ? `rgb(0 0 0 / ${Number(slide.overlay)}%)` : `rgb(255 255 255 / ${Number(slide.overlay)}%)` }}
                  aria-hidden="true"
                />
              )}
              {(title || subtitle || button) && (
                <div className={`relative z-10 flex h-full flex-col justify-center gap-3 px-6 py-8 sm:px-12 lg:px-16 ${ALIGN[slide.align] || ALIGN.start}`}>
                  {title && (
                    i === 0
                      ? <h1 className={`max-w-2xl text-3xl font-black leading-tight sm:text-5xl ${light ? "text-white drop-shadow" : "text-secondary"}`}>{title}</h1>
                      : <h2 className={`max-w-2xl text-3xl font-black leading-tight sm:text-5xl ${light ? "text-white drop-shadow" : "text-secondary"}`}>{title}</h2>
                  )}
                  {subtitle && <p className={`max-w-xl text-base font-semibold sm:text-xl ${light ? "text-white/90" : "text-slate-700"}`}>{subtitle}</p>}
                  {button && slide.buttonLink && (
                    <SlideLink to={slide.buttonLink} className="btn-primary mt-2 rounded-full px-7 py-3 text-base shadow-lg" >
                      {button} <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </SlideLink>
                  )}
                </div>
              )}
              {!button && slide.buttonLink && (
                <SlideLink to={slide.buttonLink} className="absolute inset-0 z-0">
                  <span className="sr-only">{title || t("hero.shopNow")}</span>
                </SlideLink>
              )}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            aria-label={t("gallery.prev")}
            className="absolute start-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-secondary shadow-md hover:bg-white"
          >
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => goTo(index + 1)}
            aria-label={t("gallery.next")}
            className="absolute end-3 top-1/2 z-20 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-secondary shadow-md hover:bg-white"
          >
            <ChevronRight size={20} aria-hidden="true" />
          </button>
          <div className="absolute inset-x-0 bottom-3 z-20 flex justify-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`${i + 1} / ${count}`}
                aria-current={i === index ? "true" : undefined}
                className={`h-2.5 rounded-full transition-all ${i === index ? "w-7 bg-white" : "w-2.5 bg-white/60 hover:bg-white/90"}`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
