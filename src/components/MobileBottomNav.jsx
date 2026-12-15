import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, LayoutGrid, ShoppingBag, Heart, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import useLanguage from '../i18n/useLanguage';

const ITEMS = [
  { to: '/', label: 'nav.home', icon: Home, end: true },
  { to: '/shop', label: 'nav.categories', icon: LayoutGrid },
  { to: '/cart', label: 'nav.cart', icon: ShoppingBag },
  { to: '/wishlist', label: 'nav.saved', icon: Heart },
  { to: '/login', label: 'nav.account', icon: User },
];

// Phone-only bottom navigation (the footer leaves room for it with pb-20)
export default function MobileBottomNav() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { count } = useCart();
  const { count: savedCount } = useWishlist();

  return (
    <nav
      data-print-hide
      className="sm:hidden fixed bottom-0 inset-x-0 z-40 bg-white/94 backdrop-blur-xl border-t border-slate-200/80 shadow-[0_-4px_20px_rgb(22_17_36/0.06)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-5"
      aria-label={t('nav.mobileNav')}
    >
      {ITEMS.map(({ to: path, label, icon: Icon, end }) => {
        const to = path === '/login' && user ? '/profile' : path; // signed in: Account opens the account page
        return (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `relative flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-bold transition-colors ${
              isActive ? 'text-primary-600 bg-primary-50/70' : 'text-slate-600 hover:text-slate-950'
            }`
          }
        >
          <span className="relative">
            <Icon className="w-5 h-5" aria-hidden="true" />
            {path === '/cart' && count > 0 && (
              <span className="count-badge -top-1.5 -end-2.5 min-w-[16px] h-4 text-[9px] tabular-nums">{count > 99 ? '99+' : count}</span>
            )}
            {path === '/wishlist' && savedCount > 0 && (
              <span className="count-badge -top-1.5 -end-2.5 min-w-[16px] h-4 text-[9px] bg-rose-500 tabular-nums">{savedCount > 99 ? '99+' : savedCount}</span>
            )}
          </span>
          <span className="truncate max-w-full">{t(label)}</span>
        </NavLink>
        );
      })}
    </nav>
  );
}
