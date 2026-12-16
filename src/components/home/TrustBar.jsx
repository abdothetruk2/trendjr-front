import React, { memo } from 'react';
import { Link } from 'react-router-dom';
import useLanguage from '../../i18n/useLanguage';
import { useSiteSettings, useStoreInfo } from '../../settings/SiteSettingsContext';
import { whatsappLink } from '../BrandIcons';
import SectionIcon from '../SectionIcon';
import {
  DEFAULT_WHY_CHOOSE_TITLE,
  getSectionStyle,
  getSectionWrapperStyle,
  pickLocalized,
  resolveSectionText,
  resolveWhyChooseItems,
} from '../../utils/sectionStyles';

// Reference-matched "Why choose Trend GR?" (لماذا تختار Trend GR؟) showcase strip:
// Centered heading flanked by purple lines, followed by a crisp white elevated 5-column card
// displaying all 5 guarantees in one clean row on both mobile and desktop.
const TrustBar = memo(function TrustBar() {
  const { lang } = useLanguage();
  const { settings } = useSiteSettings();
  const store = useStoreInfo();

  const sec = getSectionStyle(settings, 'trust');
  const wrapperStyle = getSectionWrapperStyle(sec, lang);
  const titleText = resolveSectionText(
    sec,
    'title',
    lang,
    pickLocalized(DEFAULT_WHY_CHOOSE_TITLE, lang, 'Why choose Trend GR?'),
  );
  const subtitleText = resolveSectionText(sec, 'subtitle', lang, '');
  const titleColor = sec.titleColor || '#4e0d6c';
  const lineColor = sec.iconColor || '#8d2fb3';
  const headerIcon = sec.icon && sec.icon !== 'none' ? sec.icon : '';
  const customIconSize = Number(sec.iconSize) || 0;
  const items = resolveWhyChooseItems(settings, lang);

  const chatHref = whatsappLink(
    store?.whatsapp,
    lang === 'ar'
      ? 'مرحباً! لدي استفسار حول منتجات Trend GR:'
      : 'Hello! I have a question about Trend GR:',
  );
  const mapHref = store?.mapUrl || '';

  const resolveHref = (rawLink) => {
    if (rawLink === 'whatsapp') return chatHref || '/contact';
    if (rawLink === '/contact' && mapHref) return mapHref;
    return rawLink || '/about';
  };

  const colCountClass =
    items.length <= 3
      ? 'grid-cols-3'
      : items.length === 4
        ? 'grid-cols-4'
        : items.length === 6
          ? 'grid-cols-3 sm:grid-cols-6'
          : 'grid-cols-[1.32fr_1.02fr_0.96fr_0.74fr_1.06fr] sm:grid-cols-5';

  return (
    <section
      id="why-choose-trendgr"
      data-testid="why-choose-section"
      style={wrapperStyle}
      className="container-page pt-3.5 pb-1.5 sm:pt-5 sm:pb-2.5"
      aria-labelledby="why-choose-title"
    >
      {/* Centered heading with smooth flanking purple lines */}
      <div className="mb-2.5 flex items-center justify-center gap-3 sm:mb-4 sm:gap-5">
        <span
          aria-hidden="true"
          className="h-[2px] flex-1 rounded-full"
          style={{ background: `linear-gradient(to right, transparent, ${lineColor})` }}
        />
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {headerIcon && (
            <SectionIcon name={headerIcon} size={customIconSize || 22} color={lineColor} />
          )}
          <h2
            id="why-choose-title"
            style={{ color: titleColor }}
            className="text-center text-[17px] font-extrabold leading-tight tracking-tight sm:text-2xl lg:text-[1.65rem]"
          >
            {titleText}
          </h2>
        </div>
        <span
          aria-hidden="true"
          className="h-[2px] flex-1 rounded-full"
          style={{ background: `linear-gradient(to left, transparent, ${lineColor})` }}
        />
      </div>

      {subtitleText && (
        <p className="mx-auto mb-3 max-w-2xl text-center text-xs font-medium text-slate-600 sm:mb-4 sm:text-sm">
          {subtitleText}
        </p>
      )}

      {/* Sleek white elevated card with inset vertical hairlines separating all 5 guarantees in one row */}
      <div className="overflow-hidden rounded-2xl border border-purple-100/90 bg-white py-2.5 shadow-[0_10px_28px_-14px_rgba(78,13,108,0.18),0_2px_10px_-3px_rgba(17,26,46,0.06)] sm:rounded-[26px] sm:py-4">
        <ul className={`grid ${colCountClass} divide-x divide-slate-200/85 rtl:divide-x-reverse`}>
          {items.map((item) => {
            const href = resolveHref(item.link);
            const isExternal = /^https?:\/\//i.test(href);
            const isAddress = /Münsterstraße|\d{5}/i.test(item.text);

            const content = (
              <>
                <span className="mb-1.5 flex h-7 items-center justify-center sm:mb-2.5 sm:h-11" aria-hidden="true">
                  <SectionIcon
                    name={item.icon}
                    variant="feature"
                    size={customIconSize || 26}
                    color={item.iconColor}
                    className="transition-transform duration-200 group-hover:scale-105 sm:scale-115"
                  />
                </span>
                <span
                  dir={isAddress ? 'ltr' : 'auto'}
                  className="block whitespace-pre-line text-center text-[8.8px] font-extrabold leading-[1.34] text-[#1a1026] sm:text-[13px] sm:leading-[1.38] lg:text-[14px]"
                >
                  {item.text}
                </span>
              </>
            );

            const cellClass =
              'group flex h-full min-w-0 flex-col items-center justify-start px-0.5 py-0.5 transition-colors hover:bg-purple-50/45 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary-500 sm:px-3.5 sm:py-1.5 lg:px-5 lg:py-2';

            return (
              <li key={item.id} data-testid="why-choose-item" className="min-w-0">
                {isExternal ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className={cellClass}>
                    {content}
                  </a>
                ) : (
                  <Link to={href} className={cellClass}>
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
});

export default TrustBar;
