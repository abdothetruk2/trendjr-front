import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { contrastText } from '../../settings/theme';

// A colored message strip above the header (sales, shipping news, opening hours).
function AnnouncementBar({ config }) {
  const key = `trendjr_announcement_closed:${config.text}`;
  const [closed, setClosed] = useState(() => sessionStorage.getItem(key) === '1');
  if (!config.text?.trim() || closed) return null;
  const background = config.background || '#4e0d6c';
  const color = contrastText(background);
  const content = <span className="font-semibold">{config.text}</span>;
  return (
    <div style={{ background, color }} className="relative px-10 py-2 text-center text-xs sm:text-sm">
      {config.link ? (
        /^https?:\/\//i.test(config.link)
          ? <a href={config.link} className="underline-offset-2 hover:underline" target="_blank" rel="noopener noreferrer">{content}</a>
          : <Link to={config.link} className="underline-offset-2 hover:underline">{content}</Link>
      ) : content}
      {config.closable && (
        <button
          type="button"
          onClick={() => { sessionStorage.setItem(key, '1'); setClosed(true); }}
          className="absolute end-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full opacity-80 hover:opacity-100"
          aria-label="Close"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default {
  name: 'announcement-bar',
  title: 'Announcement bar',
  description: 'A colored message strip above the store header, with an optional link.',
  version: '1.0.0',
  author: 'trend gr',
  enabledByDefault: false,
  settings: [
    { key: 'text', label: 'Message', type: 'text', default: 'Free shipping on every order this week!' },
    { key: 'link', label: 'Link (optional)', type: 'text', default: '/offers', help: '/offers, /category/… or https://…' },
    { key: 'background', label: 'Background color', type: 'color', default: '#4e0d6c' },
    { key: 'closable', label: 'Visitors can close it', type: 'boolean', default: true },
  ],
  slots: { 'store.top': AnnouncementBar },
};
