import React from 'react';
import SectionIcon from './SectionIcon';

// Title row used by homepage sections: optional custom icon, eyebrow, heading, subtitle, action link
export default function SectionHeader({
  eyebrow,
  title,
  subtitle = '',
  action = null,
  id,
  icon = '',
  iconColor = '',
  iconSize = 22,
  titleColor = '',
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-200/70 pb-2.5 sm:mb-5">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[11px] font-semibold tracking-wide text-primary-600" style={iconColor ? { color: iconColor } : undefined}>
            {eyebrow}
          </p>
        )}
        <div className="flex items-center gap-2">
          {icon && icon !== 'none' && (
            <SectionIcon name={icon} size={iconSize} color={iconColor || '#4e0d6c'} className="shrink-0" />
          )}
          <h2
            id={id}
            style={titleColor ? { color: titleColor } : undefined}
            className="text-lg font-extrabold tracking-tight text-secondary sm:text-2xl"
          >
            {title}
          </h2>
        </div>
        {subtitle && (
          <p className="mt-0.5 text-xs font-medium text-slate-500 sm:text-sm">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}
