import React from 'react';
import bagLogo from '../data/trend_gr_bag_icon.svg';
import { useSiteSettings } from '../settings/SiteSettingsContext';
import { getImageUrl } from '../utils/product';

// The store's logo + name, from Admin > Appearance > Logo:
//   a custom logo image (shown at the chosen height) and/or the store name,
//   or the default bag icon with the "TrendJr" wordmark.
// size: "md" (header), "sm" (side menu, admin)
export default function BrandLogo({ size = 'md', subtitle = null, className = '', nameClassName = '' }) {
  const { settings } = useSiteSettings();
  const { logo, logoHeight, showName, siteName } = settings.branding;
  const custom = Boolean(logo);
  const height = Math.round((Number(logoHeight) || 40) * (size === 'sm' ? 0.85 : 1));
  const name = siteName?.trim();
  
  return (
    <span className={`flex min-w-0 items-center gap-2 ${className}`}>
      {custom ? (
        <img src={getImageUrl(logo)} alt={name || 'Trend Jr'} style={{ height, maxWidth: size === 'sm' ? 160 : 220 }} className="w-auto shrink-0 object-contain" />
      ) : (
        <span className={`logo-mark bg-white ${size === 'sm' ? 'ring-1 ring-slate-200' : ''}`}>
          <img src={bagLogo} alt="" className={size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'} />
        </span>
      )}
      {(showName || !custom) && (
        <span className={`min-w-0 text-start leading-none ${nameClassName}`}>
          <span className={`block truncate font-extrabold tracking-tight text-secondary ${size === 'sm' ? 'text-lg' : 'text-xl'}`}>
            {name || <>Trend<span className="text-primary">Jr</span></>}
          </span>
          {subtitle}
        </span>
      )}
    </span>
  );
}
