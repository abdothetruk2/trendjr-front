import React from 'react';
import { MessageCircle } from 'lucide-react';

// Floating "chat with us" button (WhatsApp, Messenger, Telegram or any link).
function ChatButton({ config }) {
  const number = String(config.whatsapp || '').replace(/[^\d]/g, '');
  const href = number
    ? `https://wa.me/${number}${config.message ? `?text=${encodeURIComponent(config.message)}` : ''}`
    : /^https?:\/\//i.test(config.link || '') ? config.link : '';
  if (!href) return null;
  const side = config.position === 'left' ? 'start-4' : 'end-4';
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={config.label || 'Chat with us'}
      title={config.label || 'Chat with us'}
      style={{ background: config.color || '#25d366' }}
      className={`fixed bottom-20 z-[45] grid h-14 w-14 place-items-center rounded-full text-white shadow-xl transition-transform hover:scale-105 lg:bottom-6 ${side}`}
    >
      <MessageCircle className="h-7 w-7" aria-hidden="true" />
    </a>
  );
}

export default {
  name: 'chat-button',
  title: 'Chat button',
  description: 'A floating button that opens a WhatsApp chat (or any chat link).',
  version: '1.0.0',
  author: 'Trend Jr',
  enabledByDefault: false,
  settings: [
    { key: 'whatsapp', label: 'WhatsApp number', type: 'text', default: '', help: 'With country code, e.g. 4915123456789' },
    { key: 'message', label: 'First message (optional)', type: 'text', default: 'Hello! I have a question about…' },
    { key: 'link', label: 'Or any chat link', type: 'url', default: '', help: 'Used when no WhatsApp number is set (Messenger, Telegram…)' },
    { key: 'label', label: 'Button label (for screen readers)', type: 'text', default: 'Chat with us' },
    { key: 'color', label: 'Color', type: 'color', default: '#25d366' },
    { key: 'position', label: 'Position', type: 'select', default: 'right', options: ['right', 'left'] },
  ],
  slots: { 'store.overlay': ChatButton },
};
