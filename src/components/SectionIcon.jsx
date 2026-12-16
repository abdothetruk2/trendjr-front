import React from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Gift,
  Globe,
  Headphones,
  Heart,
  Lock,
  MapPin,
  Package,
  Percent,
  PhoneCall,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  ThumbsUp,
  Truck,
  Zap,
} from 'lucide-react';
import { WhatsAppIcon } from './BrandIcons';

// Custom crisp reference-matched SVGs for the signature "Why choose Trend GR?" icons
function FilledMapPin({ size = 28, color = '#b5179e', className = '' }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true" focusable="false">
      <path
        d="M12 2C7.86 2 4.5 5.36 4.5 9.5c0 5.35 6.46 11.77 6.74 12.04a1.07 1.07 0 0 0 1.52 0C13.04 21.27 19.5 14.85 19.5 9.5 19.5 5.36 16.14 2 12 2Z"
        fill={color}
      />
      <circle cx="12" cy="9.5" r="3" fill="#ffffff" />
    </svg>
  );
}

function WhatsAppBadgeIcon({ size = 28, color = '#25d366', className = '' }) {
  return (
    <span
      className={`inline-grid place-items-center rounded-full text-white ${className}`}
      style={{ width: size, height: size, backgroundColor: color }}
      aria-hidden="true"
    >
      <WhatsAppIcon size={Math.round(size * 0.6)} />
    </span>
  );
}

function SpeedTruckIcon({ size = 28, color = '#5c0f7e', className = '' }) {
  return (
    <svg viewBox="0 0 28 24" width={size} height={size} fill="none" stroke={color} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" focusable="false">
      <path d="M2 7h4M1 11h5M3 15h3" />
      <path d="M8 5h10v11H8z" />
      <path d="M18 9h4.2l2.8 3.2V16h-7" />
      <circle cx="11.5" cy="17.5" r="2.2" fill="#ffffff" />
      <circle cx="21.5" cy="17.5" r="2.2" fill="#ffffff" />
    </svg>
  );
}

const LUCIDE_MAP = {
  'map-pin': MapPin,
  package: Package,
  truck: Truck,
  'shield-check': ShieldCheck,
  sparkles: Sparkles,
  gift: Gift,
  star: Star,
  heart: Heart,
  zap: Zap,
  clock: Clock,
  award: Award,
  'check-circle': CheckCircle2,
  headphones: Headphones,
  tag: Tag,
  flame: Flame,
  crown: Crown,
  'shopping-bag': ShoppingBag,
  lock: Lock,
  globe: Globe,
  'thumbs-up': ThumbsUp,
  percent: Percent,
  'phone-call': PhoneCall,
};

/**
 * Renders any section icon chosen in Admin > Appearance > Sections.
 * In `variant="feature"` (used in "Why choose Trend GR?"), uses the exact
 * signature filled pin, green WhatsApp badge, and speed-truck icons from the design.
 */
export default function SectionIcon({
  name,
  size = 24,
  color,
  variant = 'default',
  className = '',
  strokeWidth = 1.9,
}) {
  if (!name || name === 'none') return null;

  if (name === 'whatsapp') {
    if (variant === 'feature') {
      return <WhatsAppBadgeIcon size={size} color={color || '#25d366'} className={className} />;
    }
    return <WhatsAppIcon size={size} className={className} />;
  }

  if (variant === 'feature' && name === 'map-pin') {
    return <FilledMapPin size={size} color={color || '#b5179e'} className={className} />;
  }

  if (variant === 'feature' && name === 'truck') {
    return <SpeedTruckIcon size={size} color={color || '#5c0f7e'} className={className} />;
  }

  const Icon = LUCIDE_MAP[name];
  if (!Icon) return null;
  return (
    <Icon
      size={size}
      strokeWidth={strokeWidth}
      style={color ? { color } : undefined}
      className={className}
      aria-hidden="true"
    />
  );
}
