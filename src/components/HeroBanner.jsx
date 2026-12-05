
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronLeft, ChevronRight, Globe, MapPin, ShieldCheck, ShoppingCart, Truck } from "lucide-react";
import useLanguage from "../i18n/useLanguage";
import { useSiteSettings, useStoreInfo } from "../settings/SiteSettingsContext";
import { getImageUrl, getText } from "../utils/product";

// The store's own banner picture (public/banner*.webp, 1744 × 504: the original picture
// without its white strip). Under it, that strip as real buttons (address, shop, newest,
// shipping, inspection) whose texts follow the visitor's language and can be changed in
// Admin > Appearance > Texts (hero.address, hero.features.*). The picture is shown whole
// (nothing is cut off) and the banner is kept narrower than the page on big screens.
const BANNER = { width: 1744, height: 504, src: "/banner.jpg" };
// Also used by the homepage outline in index.html (keep both the same)
// (the width of .container-page minus its padding)
const BANNER_SRCSET = "/banner-720.webp 720w, /banner-900.webp 900w, /banner-1240.webp 1240w, /banner.webp 1744w";
const BANNER_SIZES = "(min-width: 1536px) 1392px, (min-width: 1280px) 1232px, (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)";

const BANNER_BUTTONS = [
  { key: "easy", icon: ShoppingCart, to: "/shop" },
  { key: "latest", icon: Globe, to: "/shop?sort=newest" },
  { key: "shipping", icon: Truck, to: "/faq#shipping" },
  { key: "inspected", icon: ShieldCheck, to: "/about" },
];

function DefaultBanner({ onShopNow }) {
  const { t, lang, dir } = useLanguage();
  const store = useStoreInfo();
  const mapHref = store.mapUrl || (store.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.address)}` : "");
  const picture = (
    <picture>
      <source type="image/webp" srcSet={BANNER_SRCSET} sizes={BANNER_SIZES} />
      <img
        src={BANNER.src}
        width={BANNER.width}
        height={BANNER.height}
        alt={t("hero.srTitle")}
        loading="eager"
        fetchpriority="high"
        decoding="async"
        className="block h-auto w-full"
      />
    </picture>
  );
  const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500";
  return (
    <section
      className="mx-auto overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-purple-900/10 sm:rounded-3xl"
      aria-labelledby="hero-title"
    >
      <h1 id="hero-title" className="sr-only" dir={dir} lang={lang}>{t("hero.srTitle")}</h1>
      {onShopNow ? (
        <button type="button" onClick={onShopNow} className={`block w-full cursor-pointer ${focus}`} aria-label={t("hero.shopNow")}>
          {picture}
        </button>
      ) : (
        <Link to="/shop" className={`block w-full ${focus}`} aria-label={t("hero.shopNow")}>{picture}</Link>
      )}

      <nav className="flex flex-col gap-2 border-t border-purple-900/10 p-2 sm:p-3 lg:flex-row lg:items-stretch" aria-label={t("hero.badge")}>
        {store.address && (
          <a
            href={mapHref}
            target="_blank"
            rel="noopener noreferrer"
            className={`flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary-700 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-primary-800 lg:shrink-0 ${focus}`}
            title={t("hero.address")}
          >
            <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span className="sr-only">{t("hero.address")}: </span>
            <span dir="ltr" className="truncate">{store.address}</span>
          </a>
        )}
        <div className="grid flex-1 grid-cols-2 gap-1.5 sm:grid-cols-4">
          {BANNER_BUTTONS.map(({ key, icon: Icon, to }) => (
            <Link
              key={key}
              to={to}
              className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2 text-center text-xs leading-tight text-secondary transition-colors hover:bg-primary-50 hover:text-primary-700 sm:text-sm ${focus}`}
            >
              <Icon className="h-5 w-5 shrink-0 text-primary-600" aria-hidden="true" />
              <span className="min-w-0">
                <span className="block font-bold">{t(`hero.features.${key}.title`)}</span>
                {/* (an empty subtitle counts as missing for i18next, which would show its key) */}
                {t(`hero.features.${key}.subtitle`, { defaultValue: '' }) && <span className="block text-[11px] font-semibold text-slate-500 sm:text-xs">{t(`hero.features.${key}.subtitle`)}</span>}
              </span>
            </Link>
          ))}
        </div>
      </nav>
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
