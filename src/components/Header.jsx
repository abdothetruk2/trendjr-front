import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Search, ShoppingBag, Heart, User, LayoutGrid, ChevronDown, LogOut, Menu, LayoutDashboard } from 'lucide-react';
import BrandLogo from "./BrandLogo";
import SideMenu from './SideMenu';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { formatMoney } from '../utils/product';
import { convertLines, displayCurrency } from '../currency';
import useLanguage from '../i18n/useLanguage';
import LanguageSwitcher from './LanguageSwitcher';
import CurrencySwitcher from './CurrencySwitcher';
import { useSiteSettings } from '../settings/SiteSettingsContext';
import { PluginSlot } from '../plugins';

export const NAV_LINKS = [
  { to: '/', label: 'nav.home', end: true },
  { to: '/shop', label: 'nav.shop' },
  { to: '/offers', label: 'nav.offers' },
  { to: '/about', label: 'nav.about' },
  { to: '/contact', label: 'nav.contact' },
  { to: '/faq', label: 'nav.faq' },
];

const navClass = ({ isActive }) =>
  `relative px-2.5 py-2 text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
    isActive
      ? 'text-primary-700 after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary-600'
      : 'text-slate-600 hover:text-slate-950'
  }`;

// Custom menu links from Admin > Appearance > Layout (built-in links when none are set)
function useNavLinks() {
  const { settings } = useSiteSettings();
  const { text } = useLanguage();
  const custom = settings.header.navLinks || [];
  if (!custom.length) return null;
  return custom.map((link) => ({ to: link.url, label: text(link.label), external: /^(https?:|mailto:|tel:)/i.test(link.url), newTab: link.newTab }));
}

export default function Header() {
  const { t, text } = useLanguage();
  const { settings } = useSiteSettings();
  const h = settings.header;
  const customLinks = useNavLinks();

  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const { count, buyable } = useCart();
  const { count: savedCount } = useWishlist();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the side menu whenever the page changes
  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.search]);

  // Keep the box in sync with the search page's ?q=
  const urlQuery = location.pathname === '/search'
    ? new URLSearchParams(location.search).get('q') || ''
    : '';
  const [term, setTerm] = useState(urlQuery);

  useEffect(() => {
    setTerm(urlQuery);
  }, [urlQuery]);

  function handleSearch(e) {
    e.preventDefault();
    const q = term.trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  }

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  return (
    <header
      className={`${h.sticky ? 'sticky top-0' : 'relative'} z-40 bg-[var(--header-bg,rgb(255_255_255/0.94))] backdrop-blur-xl border-b border-slate-200/75 shadow-[0_1px_12px_rgb(22_17_36/0.04)]`}
    >
      <div className="container-page py-2.5 sm:py-3 flex items-center gap-2.5 sm:gap-4 lg:gap-5">
        {/* Side menu toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label={t('header.openMenu')}
          aria-expanded={menuOpen}
          aria-controls="site-menu"
          aria-haspopup="dialog"
          className="-ms-1.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl text-slate-700 transition-colors hover:bg-primary-50/70 hover:text-primary-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Brand Wordmark */}
        <Link to="/" className="flex min-w-0 items-center gap-2 shrink-0 group" aria-label={t('header.homeLink')}>
          <BrandLogo nameClassName="hidden min-[400px]:block" subtitle={h.showTagline ? <span className="eyebrow mt-0.5 block text-[10px] tracking-wider">{text(settings.store.tagline) || t('header.tagline')}</span> : null} />
        </Link>

        {/* Categories: opens the side menu, which lists every category */}
        {h.showCategoriesButton && (
        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-haspopup="dialog"
          aria-controls="site-menu"
          className="hidden lg:inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3.5 py-2 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0 transition-colors hover:border-primary-200 hover:bg-primary-50/60 hover:text-primary-700"
        >
          <LayoutGrid className="w-4 h-4 text-primary-600" aria-hidden="true" />
          {t('nav.categories')}
          <ChevronDown className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
        </button>
        )}

        {/* Search Bar */}
        {h.showSearch ? (
        <div className="relative min-w-0 flex-1 max-w-2xl">
          <form className="relative flex items-center" role="search" onSubmit={handleSearch}>
            <Search className="input-icon text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder={t('header.searchPlaceholder')}
              aria-label={t('header.searchLabel')}
              enterKeyHint="search"
              className="input-with-icon pe-20 rounded-full bg-slate-100/85 border border-slate-200/70 py-2 sm:py-2.5 text-xs sm:text-sm focus:bg-white focus:border-primary-400 focus:ring-2 focus:ring-primary-100 [&::-webkit-search-cancel-button]:hidden"
            />
            <button
              type="submit"
              className="btn-primary btn-sm absolute end-1 px-4 py-1.5 rounded-full text-xs shadow-none"
            >
              {t('header.go')}
            </button>
          </form>
        </div>
        ) : <div className="flex-1" />}

        {/* Right User Actions */}
        <div className="hidden sm:flex items-center gap-2 shrink-0">
          {h.showLanguage && <LanguageSwitcher />}
          {h.showCurrency && <CurrencySwitcher />}
          {/* Account */}
          {h.showAccount && (
          <Link
            to={user ? '/profile' : '/login'}
            className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-slate-100 transition-colors text-start"
          >
            <div className={`w-8 h-8 rounded-full border flex items-center justify-center ${
              user ? 'bg-primary-500 border-primary-500 text-white text-xs font-extrabold uppercase' : 'bg-slate-100 border-slate-200 text-slate-700'
            }`}>
              {user ? (user.username || user.email || '?').charAt(0) : <User className="w-4 h-4" />}
            </div>
            <div className="hidden lg:block leading-tight">
              <div className="text-[11px] text-slate-500">{user ? t('header.helloName', { name: user.username || t('header.there') }) : t('header.hello')}</div>
              <div className="text-xs font-bold text-slate-900">{user ? t('nav.myAccount') : t('header.signInRegister')}</div>
            </div>
          </Link>
          )}

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="p-2.5 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
              aria-label={t('nav.signOut')}
              title={t('nav.signOut')}
            >
              <LogOut className="w-5 h-5" />
            </button>
          )}

          {/* Admin dashboard (admins only; the server checks the role again) */}
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="p-2.5 rounded-xl hover:bg-primary-50 text-primary-600 transition-colors"
              aria-label={t('nav.adminDashboard')}
              title={t('nav.adminDashboard')}
            >
              <LayoutDashboard className="w-5 h-5" />
            </Link>
          )}

          <PluginSlot name="header.actions" />

          {/* Wishlist */}
          {h.showWishlist && (
          <Link
            to="/wishlist"
            className="relative p-2.5 rounded-xl hover:bg-slate-100 text-slate-700 transition-colors"
            aria-label={savedCount ? t('header.wishlistCount', { count: savedCount }) : t('nav.wishlist')}
          >
            <Heart className={`w-5 h-5 ${savedCount ? 'fill-rose-500 text-rose-500' : ''}`} />
            {savedCount > 0 && (
              <span className="count-badge top-0.5 end-0.5 bg-rose-500">{savedCount > 99 ? '99+' : savedCount}</span>
            )}
          </Link>
          )}

          {/* Cart */}
          <Link
            to="/cart"
            className="btn-secondary gap-2.5 rounded-xl ps-3 pe-3.5 py-2 shadow-sm shadow-secondary/15"
            aria-label={count ? t('header.cartCount', { count }) : t('header.cartEmpty')}
          >
            <div className="relative">
              <ShoppingBag className="w-4.5 h-4.5" />
              <span className="count-badge -top-1.5 -end-2 border-2 border-secondary tabular-nums">{count > 99 ? '99+' : count}</span>
            </div>
            <div className={`hidden text-start leading-tight ${h.showCartTotal ? 'lg:block' : ''}`}>
              <div className="text-[10px] font-medium text-slate-300">{t('nav.cart')}</div>
              <div className="text-xs font-bold tabular-nums">{count ? formatMoney(convertLines(buyable), displayCurrency()) : t('header.empty')}</div>
            </div>
          </Link>
        </div>
      </div>

      {/* Page links */}
      <div className={`border-t border-slate-100/90 ${h.showNav ? '' : 'sm:hidden'}`}>
        <nav className="container-page flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5" aria-label={t('header.mainNav')}>
          {h.showNav && (customLinks
            ? customLinks.map((link) => (link.external
              ? <a key={link.to} href={link.to} className={navClass({ isActive: false })} {...(link.newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{link.label}</a>
              : <NavLink key={link.to} to={link.to} end={link.to === '/'} className={navClass} {...(link.newTab ? { target: '_blank' } : {})}>{link.label}</NavLink>))
            : NAV_LINKS.map((link) => (
              <NavLink key={link.to} to={link.to} end={link.end} className={navClass}>
                {t(link.label)}
              </NavLink>
            )))}

          {/* Phones: the account buttons above are hidden, so sign in/out lives here */}
          <div className="ms-auto flex items-center ps-2 sm:hidden">
            {h.showLanguage && <LanguageSwitcher />}
            {h.showCurrency && <CurrencySwitcher />}
            {user ? (
              <button type="button" onClick={handleLogout} className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-slate-600 whitespace-nowrap">
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" /> {t('nav.signOut')}
              </button>
            ) : (
              <NavLink to="/login" className={navClass}>{t('nav.signIn')}</NavLink>
            )}
          </div>
        </nav>
      </div>

      <SideMenu open={menuOpen} onClose={() => setMenuOpen(false)} id="site-menu" />
    </header>
  );
}
