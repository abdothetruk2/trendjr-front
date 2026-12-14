import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronRight } from 'lucide-react';
import useLanguage from '../../i18n/useLanguage';
import { getImageUrl } from '../../utils/product';

// One admin-made promo banner pinned before/after a homepage section
// (Admin > Appearance > Section banners). Two styles:
// - banner: image (or brand color) with title, text and a button
// - accordion: collapsed title row, expands to text, image and button
function localized(value, lang) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  return value[lang] || value.en || Object.values(value).find(Boolean) || '';
}

function Cta({ to, dark, children }) {
  if (!to || !children) return null;
  const cls = dark
    ? 'btn shrink-0 rounded-xl bg-secondary px-4 py-2 text-sm font-extrabold text-white hover:bg-secondary-800'
    : 'btn shrink-0 rounded-xl bg-white px-4 py-2 text-sm font-extrabold text-primary-700 hover:bg-primary-50';
  if (/^https?:\/\//i.test(to)) {
    return <a href={to} className={cls} target="_blank" rel="noopener noreferrer">{children} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></a>;
  }
  return <Link to={to} className={cls}>{children} <ChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" /></Link>;
}

function AccordionBanner({ title, subtitle, image, buttonText, buttonLink, bg, dark }) {
  const [open, setOpen] = useState(false);
  const style = bg ? { backgroundColor: bg } : undefined;
  return (
    <section className="container-page py-2" aria-label={title}>
      <div className={`overflow-hidden rounded-2xl ring-1 ring-black/5 ${bg ? '' : 'bg-gradient-to-br from-primary-600 to-primary-800'}`} style={style}>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center gap-3 px-4 py-3 text-start sm:px-6 sm:py-4"
        >
          <span className="min-w-0 flex-1">
            <span className={`block text-sm font-black sm:text-base ${dark ? 'text-secondary' : 'text-white'}`}>{title}</span>
            {!open && subtitle && <span className={`mt-0.5 line-clamp-1 block text-xs ${dark ? 'text-secondary/70' : 'text-white/75'}`}>{subtitle}</span>}
          </span>
          <ChevronDown className={`h-5 w-5 shrink-0 transition-transform ${dark ? 'text-secondary' : 'text-white'} ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {open && (
          <div className={`flex flex-col gap-3 px-4 pb-4 sm:flex-row sm:items-center sm:px-6 sm:pb-5 ${dark ? '' : ''}`}>
            {image && (
              <img src={getImageUrl(image)} alt="" loading="lazy" className="h-28 w-full rounded-xl object-cover sm:h-24 sm:w-44 sm:shrink-0" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            )}
            <div className="min-w-0 flex-1">
              {subtitle && <p className={`text-xs leading-5 sm:text-sm ${dark ? 'text-secondary/80' : 'text-white/85'}`}>{subtitle}</p>}
              {(buttonText && buttonLink) && <div className="mt-2"><Cta to={buttonLink} dark={dark}>{buttonText}</Cta></div>}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export default function SectionBanner({ banner }) {
  const { lang } = useLanguage();
  if (!banner || banner.enabled === false) return null;
  const title = localized(banner.title, lang);
  const subtitle = localized(banner.subtitle, lang);
  const buttonText = localized(banner.buttonText, lang);
  const image = banner.image || '';
  if (!title && !subtitle && !image) return null;
  const dark = banner.textColor === 'dark';
  const textCls = dark ? 'text-secondary' : 'text-white';
  const subCls = dark ? 'text-secondary/75' : 'text-white/80';

  if (banner.style === 'accordion') {
    return <AccordionBanner title={title || subtitle} subtitle={title ? subtitle : ''} image={image} buttonText={buttonText} buttonLink={banner.buttonLink} bg={banner.bg} dark={dark} />;
  }

  const bgStyle = banner.bg ? { backgroundColor: banner.bg } : undefined;
  return (
    <section className="container-page py-2" aria-label={title || subtitle}>
      <div className={`relative overflow-hidden rounded-2xl ring-1 ring-black/5 ${banner.bg ? '' : 'bg-gradient-to-br from-primary-600 via-primary-700 to-secondary'}`} style={bgStyle}>
        {image && (
          <>
            <img
              src={getImageUrl(image)}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
              onError={(e) => { e.currentTarget.style.display = 'none'; }}
            />
            <div className={`absolute inset-0 ${dark ? 'bg-white/55' : 'bg-secondary/55'}`} aria-hidden="true" />
          </>
        )}
        <div className="relative flex flex-col gap-2 px-4 py-4 sm:flex-row sm:items-center sm:gap-4 sm:px-6 sm:py-5">
          <div className="min-w-0 flex-1">
            {title && <h2 className={`text-base font-black leading-snug sm:text-xl ${textCls}`}>{title}</h2>}
            {subtitle && <p className={`mt-1 text-xs leading-5 sm:text-sm ${subCls}`}>{subtitle}</p>}
          </div>
          <Cta to={banner.buttonLink} dark={!dark && !image}>{buttonText}</Cta>
        </div>
      </div>
    </section>
  );
}

// Banners for one homepage slot, in saved order
export function SectionBanners({ items, target, position }) {
  const list = (Array.isArray(items) ? items : []).filter((b) => b && b.enabled !== false && b.target === target && (b.position || 'after') === position);
  if (!list.length) return null;
  return <>{list.map((b, i) => <SectionBanner key={b.id || `${target}-${position}-${i}`} banner={b} />)}</>;
}
