import React, { useMemo, useState } from 'react';
import {
  Heart,
  Instagram,
  LayoutGrid,
  Menu,
  Search,
  ShieldCheck,
  ShoppingCart,
  User as UserIcon,
  X,
} from 'lucide-react';
import { RIVO_LOGO_IMAGE } from '../../data/defaultCatalog';
import {
  DemoWebsiteItem,
  formatInr,
  getSafeInstagramUrl,
  normalizeInstagramUsername,
  RivoCategoryItem,
  RivoProduct,
  StoreSettings,
} from '../../types/rivo';

interface StoreHeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  settings: StoreSettings;
  categories: RivoCategoryItem[];
  products: RivoProduct[];
  demos: DemoWebsiteItem[];
  cartCount: number;
  wishlistCount: number;
  customerName?: string | null;
  isAdmin?: boolean;
  onOpenCart: () => void;
  onSelectProduct: (product: RivoProduct) => void;
}

export const StoreHeader: React.FC<StoreHeaderProps> = ({
  currentPath,
  onNavigate,
  settings,
  categories,
  products,
  demos,
  cartCount,
  wishlistCount,
  customerName,
  isAdmin = false,
  onOpenCart,
  onSelectProduct,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { products: [], categories: [], demos: [] };
    return {
      products: products
        .filter(
          (p) =>
            p.title.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q) ||
            p.summary.toLowerCase().includes(q)
        )
        .slice(0, 5),
      categories: categories
        .filter((c) => c.name.toLowerCase().includes(q) || c.tagline.toLowerCase().includes(q))
        .slice(0, 3),
      demos: demos
        .filter((d) => d.title.toLowerCase().includes(q) || d.niche.toLowerCase().includes(q))
        .slice(0, 3),
    };
  }, [searchQuery, products, categories, demos]);

  const hasResults =
    searchResults.products.length > 0 ||
    searchResults.categories.length > 0 ||
    searchResults.demos.length > 0;

  const navStripItems = useMemo(
    () => [
      { label: 'Home', path: '/' },
      { label: 'Gaming IDs & Deals', path: '/gaming-marketplace' },
      { label: 'Jerseys Shop', path: '/jerseys' },
      { label: 'All Categories', path: '/categories' },
      { label: 'All Products', path: '/products' },
      { label: 'Website Development', path: '/website-development' },
      { label: 'Services', path: '/services' },
      { label: 'Support', path: '/support' },
      { label: 'Contact', path: '/contact' },
    ],
    []
  );

  const handleLinkClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setSearchFocused(false);
    onNavigate(path);
  };

  const instagramUrl = getSafeInstagramUrl(settings.instagramUrl);
  const instagramUsername = normalizeInstagramUsername(settings.instagramUsername);

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      {/* Top Announcement Bar */}
      {settings.showAnnouncement && (
        <div className="border-b border-slate-200 bg-slate-950 text-xs text-slate-200">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2 sm:px-6 lg:px-8">
            <p className="truncate font-medium text-slate-200">{settings.announcementText}</p>
            <div className="hidden shrink-0 items-center gap-5 sm:flex">
              <a
                href="/account"
                onClick={(e) => handleLinkClick(e, '/account')}
                className="whitespace-nowrap text-slate-300 transition-colors hover:text-sky-400"
              >
                Track Order
              </a>
              <span className="h-3 w-px bg-slate-700" aria-hidden="true" />
              <a
                href="/support"
                onClick={(e) => handleLinkClick(e, '/support')}
                className="whitespace-nowrap text-slate-300 transition-colors hover:text-sky-400"
              >
                Help Center
              </a>
              {settings.showInstagram !== false && (
                <>
                  <span className="h-3 w-px bg-slate-700" aria-hidden="true" />
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Follow ${instagramUsername} on Instagram`}
                    className="inline-flex items-center gap-1.5 whitespace-nowrap text-slate-300 transition-colors hover:text-pink-400"
                  >
                    <Instagram className="h-3.5 w-3.5 text-pink-400" />
                    <span>{instagramUsername}</span>
                  </a>
                </>
              )}
              <span className="h-3 w-px bg-slate-700" aria-hidden="true" />
              <span className="whitespace-nowrap font-mono text-[11px] font-medium text-sky-400">
                INR (₹)
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Header Row */}
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-[72px] sm:gap-6 sm:px-6 lg:px-8">
        {/* Left: Brand Logo */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="flex shrink-0 items-center gap-2.5 focus-visible:outline-sky-500"
          aria-label="RIVO Home"
        >
          <img
            src={RIVO_LOGO_IMAGE}
            alt="RIVO Logo"
            referrerPolicy="no-referrer"
            className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-slate-900 object-cover"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display text-xl font-black tracking-[0.12em] text-slate-950 sm:text-2xl">
              {settings.storeName || 'RIVO'}
            </span>
            <span className="mt-0.5 hidden text-[9px] font-semibold tracking-[0.2em] text-sky-600 uppercase sm:block">
              GEAR BEYOND LIMITS
            </span>
          </div>
        </a>

        {/* Center: Global Search Bar (Desktop) */}
        <div className="relative hidden flex-1 max-w-xl md:block">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSearchFocused(false);
              onNavigate(
                searchQuery.trim()
                  ? `/products?q=${encodeURIComponent(searchQuery.trim())}`
                  : '/products'
              );
            }}
            className="relative"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Search jerseys, gaming gear, websites, UGC ads, plugins..."
              className="h-11 w-full rounded-full border border-slate-300 bg-slate-50 pl-5 pr-12 text-sm text-slate-900 placeholder:text-slate-500 transition-colors focus:border-sky-600 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search RIVO catalog"
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-950"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {/* Instant Search Dropdown */}
          {searchFocused && searchQuery.trim().length > 0 && (
            <div className="absolute left-0 right-0 top-13 z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
              {!hasResults ? (
                <div className="p-5 text-center text-sm text-slate-500">
                  No direct matches for &ldquo;{searchQuery}&rdquo;. Press Enter to browse all products.
                </div>
              ) : (
                <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
                  {searchResults.categories.length > 0 && (
                    <div className="p-3">
                      <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                        Categories
                      </p>
                      {searchResults.categories.map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onMouseDown={() => onNavigate(`/${cat.slug}`)}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm text-slate-800 hover:bg-slate-50"
                        >
                          <span className="font-medium">{cat.name}</span>
                          <span className="text-xs font-semibold text-sky-600">View page →</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.demos.length > 0 && (
                    <div className="p-3">
                      <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                        Demo Websites
                      </p>
                      {searchResults.demos.map((demo) => (
                        <button
                          key={demo.id}
                          type="button"
                          onMouseDown={() => onNavigate('/website-development')}
                          className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm text-slate-800 hover:bg-slate-50"
                        >
                          <span className="font-medium">{demo.title}</span>
                          <span className="font-mono text-xs font-semibold text-sky-700 tabular-nums">
                            {formatInr(demo.startingPriceInr)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.products.length > 0 && (
                    <div className="p-3">
                      <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                        Products &amp; Services
                      </p>
                      {searchResults.products.map((prod) => (
                        <button
                          key={prod.id}
                          type="button"
                          onMouseDown={() => {
                            setSearchQuery('');
                            onSelectProduct(prod);
                          }}
                          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-slate-50"
                        >
                          <img
                            src={prod.imageUrl}
                            alt={prod.title}
                            referrerPolicy="no-referrer"
                            className="h-9 w-12 shrink-0 rounded-md bg-slate-100 object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-slate-950">{prod.title}</p>
                            <p className="text-xs text-slate-500">{prod.category}</p>
                          </div>
                          <span className="shrink-0 font-mono text-xs font-semibold text-sky-700 tabular-nums">
                            {formatInr(prod.priceInr)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Categories Icon, Admin Panel (Super Admin only), Account, Wishlist, Cart & Mobile Toggle */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <a
            href="/categories"
            onClick={(e) => handleLinkClick(e, '/categories')}
            aria-label="Browse Categories"
            title="Categories"
            className={`flex h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/categories'
                ? 'border-sky-600 bg-sky-50 text-sky-700'
                : 'border-slate-200 bg-white text-slate-700 hover:border-sky-500 hover:text-slate-950'
            }`}
          >
            <LayoutGrid className="h-4 w-4 text-sky-600" />
            <span className="hidden sm:inline">Categories</span>
          </a>

          {isAdmin && (
            <a
              href="/admin"
              onClick={(e) => handleLinkClick(e, '/admin')}
              className="hidden h-10 items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 text-xs font-bold text-sky-800 transition-colors hover:border-sky-500 hover:bg-sky-100 whitespace-nowrap shrink-0 sm:inline-flex"
            >
              <ShieldCheck className="h-4 w-4 text-sky-600" />
              <span>Admin Panel</span>
            </a>
          )}

          <a
            href="/account"
            onClick={(e) => handleLinkClick(e, '/account')}
            className="flex h-10 items-center gap-2 rounded-lg px-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 whitespace-nowrap shrink-0"
          >
            <UserIcon className="h-4.5 w-4.5 text-slate-600" />
            <span className="hidden sm:inline">
              {customerName ? customerName.split(' ')[0] : 'Account'}
            </span>
          </a>

          <a
            href="/account?tab=wishlist"
            onClick={(e) => handleLinkClick(e, '/account')}
            aria-label="Wishlist"
            className="relative hidden h-10 w-10 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-950 sm:flex shrink-0"
          >
            <Heart className="h-4.5 w-4.5" />
            {wishlistCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-900 px-1 text-[10px] font-bold text-white tabular-nums">
                {wishlistCount}
              </span>
            )}
          </a>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open shopping cart"
            className="relative flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-slate-950 px-3 text-sm font-semibold text-white transition-colors hover:bg-sky-700 whitespace-nowrap shrink-0"
          >
            <ShoppingCart className="h-4.5 w-4.5 text-sky-300" />
            <span className="hidden sm:inline">Cart</span>
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-sky-500 px-1.5 text-[11px] font-bold text-slate-950 tabular-nums">
              {cartCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 md:hidden shrink-0"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Category Strip (Desktop & Scrollable Tablet) */}
      <nav
        aria-label="Primary categories"
        className="hidden border-t border-slate-200 bg-slate-50/90 md:block"
      >
        <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
          {navStripItems.map((item) => {
            const active = currentPath === item.path;
            return (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold tracking-wide transition-colors ${
                  active
                    ? 'bg-sky-100 text-sky-800'
                    : 'text-slate-600 hover:bg-slate-200/70 hover:text-slate-950'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg md:hidden">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setMobileMenuOpen(false);
              onNavigate(
                searchQuery.trim()
                  ? `/products?q=${encodeURIComponent(searchQuery.trim())}`
                  : '/products'
              );
            }}
            className="relative mb-4"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search jerseys, products, services..."
              className="h-11 w-full rounded-xl border border-slate-300 bg-slate-50 pl-4 pr-11 text-sm text-slate-900 placeholder:text-slate-500"
            />
            <button
              type="submit"
              aria-label="Search"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-600"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          <div className="grid grid-cols-2 gap-2">
            {navStripItems.map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => handleLinkClick(e, item.path)}
                className={`rounded-lg border px-3 py-2.5 text-xs font-semibold ${
                  currentPath === item.path
                    ? 'border-sky-600 bg-sky-50 text-sky-800'
                    : 'border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                {item.label}
              </a>
            ))}
            <a
              href="/about"
              onClick={(e) => handleLinkClick(e, '/about')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800"
            >
              About RIVO
            </a>
            <a
              href="/contact"
              onClick={(e) => handleLinkClick(e, '/contact')}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-800"
            >
              Contact Us
            </a>
            {settings.showInstagram !== false && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="col-span-2 flex items-center justify-center gap-2 rounded-lg border border-pink-200 bg-pink-50 px-3 py-2.5 text-xs font-bold text-pink-800"
              >
                <Instagram className="h-4 w-4 text-pink-600" />
                <span>Follow Us on Instagram ({instagramUsername})</span>
              </a>
            )}
            {isAdmin && (
              <a
                href="/admin"
                onClick={(e) => handleLinkClick(e, '/admin')}
                className="col-span-2 flex items-center justify-center gap-2 rounded-lg border border-sky-300 bg-sky-50 px-3 py-2.5 text-xs font-bold text-sky-800"
              >
                <ShieldCheck className="h-4 w-4 text-sky-600" />
                Open Admin Panel
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
