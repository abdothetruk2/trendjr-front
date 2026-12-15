import React from 'react';

// Title row used by the homepage sections: optional eyebrow, heading, optional action link
export default function SectionHeader({ eyebrow, title, action = null, id }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3 border-b border-slate-200/70 pb-2.5 sm:mb-5">
      <div className="min-w-0">
        {eyebrow && <p className="text-[11px] font-semibold tracking-wide text-primary-600">{eyebrow}</p>}
        <h2 id={id} className="text-lg font-extrabold tracking-tight text-secondary sm:text-2xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}
