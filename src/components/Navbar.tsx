import { Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { RIVO_LOGO_IMAGE } from '../data/defaultCatalog';
import { RivoCategory } from '../types/rivo';

export type ActivePage = 'storefront' | 'admin';

interface NavbarProps {
  storeName: string;
  activePage: ActivePage;
  cartCount: number;
  onNavigateHome: () => void;
  onNavigateCategory: (category: RivoCategory | 'All') => void;
  onNavigateDemos: () => void;
  onNavigatePayments: () => void;
  onNavigateAdmin: () => void;
  onOpenCart: () => void;
}

export function Navbar({
  storeName,
  activePage,
  cartCount,
  onNavigateHome,
  onNavigateCategory,
  onNavigateDemos,
  onNavigatePayments,
  onNavigateAdmin,
  onOpenCart,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200/80">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand wordmark + user's Rivo logo (single line, no descriptor/subtitle) */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onNavigateHome();
          }}
          className="inline-flex items-center gap-2.5 text-slate-900 whitespace-nowrap shrink-0 group"
          aria-label={`${storeName} Home`}
        >
          <span className="w-9 h-9 rounded-lg overflow-hidden border border-slate-200/80 bg-[#fafaf8] shrink-0 flex items-center justify-center">
            <img
              src={RIVO_LOGO_IMAGE}
              alt={`${storeName} logo`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-[50%_28%] scale-[1.55]"
            />
          </span>
          <span className="font-display text-xl font-extrabold tracking-tight text-slate-950">
            {storeName}
          </span>
        </button>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={() => onNavigateCategory('All')}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
              activePage === 'storefront'
                ? 'border-sky-600 text-slate-950'
                : 'border-transparent hover:text-slate-950'
            }`}
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={onNavigateDemos}
            className="py-1 whitespace-nowrap shrink-0 border-b-2 border-transparent hover:text-slate-950 transition-colors"
          >
            Demos
          </button>
          <button
            type="button"
            onClick={onNavigatePayments}
            className="py-1 whitespace-nowrap shrink-0 border-b-2 border-transparent hover:text-slate-950 transition-colors"
          >
            Payments
          </button>
          <button
            type="button"
            onClick={onNavigateAdmin}
            className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
              activePage === 'admin'
                ? 'border-sky-600 text-slate-950'
                : 'border-transparent hover:text-slate-950'
            }`}
          >
            Admin
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-950 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            aria-label={`Open cart with ${cartCount} items`}
          >
            <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Cart</span>
            <span className="tabular-nums font-mono text-xs text-sky-300">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-5 py-4 space-y-1">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateCategory('All');
            }}
            className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            Catalog
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateDemos();
            }}
            className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            Demo Websites
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigatePayments();
            }}
            className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            Payment Methods
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onNavigateAdmin();
            }}
            className="w-full text-left px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 rounded-lg"
          >
            Admin
          </button>
        </div>
      )}
    </header>
  );
}
