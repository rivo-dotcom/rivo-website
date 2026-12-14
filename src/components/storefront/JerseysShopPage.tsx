import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  MessageCircle,
  Plus,
  Ruler,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import {
  RIVO_JERSEYS_FABRIC_IMAGE,
  RIVO_JERSEYS_HERO_IMAGE,
} from '../../data/defaultCatalog';
import {
  buildWhatsAppLink,
  formatInr,
  RivoProduct,
  StoreSettings,
} from '../../types/rivo';

interface JerseysShopPageProps {
  products: RivoProduct[];
  settings: StoreSettings;
  wishlistIds: string[];
  isAdmin: boolean;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: RivoProduct) => void;
  onQuickAddProduct: (product: RivoProduct) => void;
  onNavigate: (path: string) => void;
}

const JERSEY_SIZE_OPTIONS = ['All', 'S', 'M', 'L', 'XL', 'XXL'] as const;

interface SizeRow {
  size: string;
  chestIn: number;
  lengthIn: number;
  shoulderIn: number;
}

const REGULAR_FIT_CHART: SizeRow[] = [
  { size: 'S', chestIn: 38, lengthIn: 27, shoulderIn: 17 },
  { size: 'M', chestIn: 40, lengthIn: 28, shoulderIn: 17.8 },
  { size: 'L', chestIn: 42, lengthIn: 29, shoulderIn: 18.5 },
  { size: 'XL', chestIn: 44, lengthIn: 30, shoulderIn: 19.3 },
  { size: 'XXL', chestIn: 46, lengthIn: 31, shoulderIn: 20.2 },
];

const OVERSIZED_FIT_CHART: SizeRow[] = [
  { size: 'S', chestIn: 41, lengthIn: 27.5, shoulderIn: 19 },
  { size: 'M', chestIn: 43, lengthIn: 28.5, shoulderIn: 20 },
  { size: 'L', chestIn: 45, lengthIn: 29.5, shoulderIn: 21 },
  { size: 'XL', chestIn: 47, lengthIn: 30.5, shoulderIn: 22 },
  { size: 'XXL', chestIn: 49, lengthIn: 31.5, shoulderIn: 23 },
];

export const JerseysShopPage: React.FC<JerseysShopPageProps> = ({
  products,
  settings,
  wishlistIds,
  isAdmin,
  onToggleWishlist,
  onSelectProduct,
  onQuickAddProduct,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSize, setSelectedSize] = useState<(typeof JERSEY_SIZE_OPTIONS)[number]>('All');
  const [stockFilter, setStockFilter] = useState<'all' | 'in-stock'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'latest'>('featured');
  const [fitMode, setFitMode] = useState<'regular' | 'oversized'>('regular');
  const [unitMode, setUnitMode] = useState<'in' | 'cm'>('in');

  // Dynamically pull ONLY real jersey products published from Admin — zero hardcoded sample items
  const allJerseys = useMemo(
    () =>
      products.filter(
        (p) =>
          p.active &&
          (p.categorySlug === 'jerseys' ||
            p.category.toLowerCase() === 'jerseys' ||
            p.category.toLowerCase().includes('jersey'))
      ),
    [products]
  );

  const filteredJerseys = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allJerseys
      .filter((item) => {
        if (stockFilter === 'in-stock' && item.stockCount === 0) return false;
        if (selectedSize !== 'All') {
          const hasMatchingSize = item.variants.some((v) => {
            const normalized = v.label.trim().toUpperCase();
            return (
              normalized === selectedSize ||
              normalized.startsWith(`${selectedSize} `) ||
              normalized.includes(`(${selectedSize})`) ||
              normalized.split(/[\s/-]+/).includes(selectedSize)
            );
          });
          if (!hasMatchingSize) return false;
        }
        if (
          q &&
          !item.title.toLowerCase().includes(q) &&
          !item.summary.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.priceInr - b.priceInr;
        if (sortBy === 'price-desc') return b.priceInr - a.priceInr;
        if (sortBy === 'latest') return (b.createdAtMs || 0) - (a.createdAtMs || 0);
        return Number(b.featured) - Number(a.featured);
      });
  }, [allJerseys, searchQuery, selectedSize, stockFilter, sortBy]);

  const activeSizeChart = fitMode === 'regular' ? REGULAR_FIT_CHART : OVERSIZED_FIT_CHART;
  const formatMeasure = (inches: number) =>
    unitMode === 'in' ? `${inches}"` : `${Math.round(inches * 2.54)} cm`;

  const whatsappJerseyInquiry = buildWhatsAppLink(
    settings.whatsappNumber,
    'Hi RIVO Jerseys! I would like to know about upcoming jersey drops / custom team kits.'
  );

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* =====================================================================
          1. DEDICATED JERSEYS BOUTIQUE HERO (WHITE CANVAS + EDITORIAL SPLIT)
         ===================================================================== */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 pt-7 pb-12 sm:px-6 sm:pt-9 sm:pb-16 lg:px-8">
          {/* Quiet return bar */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-950 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to RIVO Marketplace
            </button>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span>RIVO Apparel Division</span>
              <span aria-hidden="true">·</span>
              <span>Pan-India Shipping &amp; COD</span>
            </div>
          </div>

          <div className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left Copy */}
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-[0.18em] text-rose-600">
                RIVO Jerseys · Matchday &amp; Streetwear Store
              </p>

              <h1 className="mt-3 font-display text-4xl font-black leading-[1.04] tracking-tight text-slate-950 [text-wrap:balance] sm:text-5xl">
                Official Kits, Retro Drops &amp; Custom Squad Jerseys.
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                A dedicated jersey storefront built right inside RIVO. Engineered breathable fabrics, crisp stitched crests, and authentic matchday silhouettes shipped across India.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => scrollToSection('jerseys-collection')}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-700 whitespace-nowrap"
                >
                  {allJerseys.length > 0 ? `Shop Jerseys (${allJerseys.length})` : 'Explore Collection'}
                  <ArrowRight className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollToSection('jersey-size-guide')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-slate-900 hover:text-slate-950 whitespace-nowrap"
                >
                  <Ruler className="h-4 w-4 text-slate-600" />
                  Size &amp; Fit Guide
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/admin')}
                    className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-5 py-3 text-sm font-bold text-rose-700 transition-colors hover:bg-rose-100 whitespace-nowrap"
                  >
                    <Plus className="h-4 w-4" />
                    Add Jerseys in Admin
                  </button>
                )}
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-5 text-xs text-slate-500">
                <span>Breathable 220 GSM Mesh</span>
                <span aria-hidden="true">·</span>
                <span>Cash on Delivery &amp; Verified UPI</span>
                <span aria-hidden="true">·</span>
                <span>7-Day Size Exchange</span>
              </div>
            </div>

            {/* Right Campaign Visual */}
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 lg:col-span-6">
              <img
                src={RIVO_JERSEYS_HERO_IMAGE}
                alt="RIVO Jerseys Flagship Boutique"
                referrerPolicy="no-referrer"
                className="h-full min-h-[260px] w-full object-cover object-center"
              />
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. LIVE JERSEYS COLLECTION (DYNAMICALLY POPULATED FROM ADMIN)
         ===================================================================== */}
      <section
        id="jerseys-collection"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold tracking-wider text-rose-600">
              The Locker Room
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-extrabold text-slate-950 sm:text-3xl">
              Jerseys Collection
            </h2>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
            <span className="font-mono font-semibold tabular-nums text-slate-800">
              {filteredJerseys.length} {filteredJerseys.length === 1 ? 'jersey' : 'jerseys'} available
            </span>
            {isAdmin && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="font-semibold text-rose-600 transition-colors hover:text-rose-700"
                >
                  Manage Inventory
                </button>
              </>
            )}
          </div>
        </div>

        {/* Interactive Collection Filter Bar (shown when jerseys exist) */}
        {allJerseys.length > 0 && (
          <div className="mt-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 lg:max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search club, player, edition..."
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-white p-1">
              {JERSEY_SIZE_OPTIONS.map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSelectedSize(sz)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    selectedSize === sz
                      ? 'bg-rose-600 text-white'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {sz === 'All' ? 'All Sizes' : sz}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setStockFilter((cur) => (cur === 'all' ? 'in-stock' : 'all'))}
                className={`h-10 rounded-lg border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  stockFilter === 'in-stock'
                    ? 'border-rose-600 bg-rose-50 text-rose-700'
                    : 'border-slate-300 bg-white text-slate-700 hover:border-slate-900'
                }`}
              >
                In Stock Only
              </button>

              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'latest')
                }
                aria-label="Sort jerseys"
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-rose-500 focus:outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="latest">Newest Drops</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        )}

        {/* Collection Content: Empty State (0 Jerseys Yet) OR Boutique 3-Column Grid */}
        {allJerseys.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 px-6 py-16 text-center sm:px-12">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl border border-slate-200 bg-white text-rose-600 shadow-xs">
              <ShoppingBag className="h-6 w-6" />
            </div>

            <p className="mt-5 text-xs font-semibold tracking-widest text-rose-600">
              First Drop Preparing
            </p>
            <h3 className="mt-2 font-display text-2xl font-bold text-slate-950 sm:text-3xl">
              New Jerseys Arriving Soon
            </h3>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-slate-600">
              Our curated matchday, retro football, cricket, and esports jerseys are being stocked right now. Every jersey published from the RIVO Admin Panel will appear here automatically with size selection, live pricing, and instant checkout.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-700 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Add Your First Jersey
                </button>
              )}

              <a
                href={whatsappJerseyInquiry}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition-colors hover:border-rose-500 whitespace-nowrap"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                Request a Jersey on WhatsApp
              </a>

              <button
                type="button"
                onClick={() => scrollToSection('jersey-size-guide')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition-colors hover:border-slate-900 hover:text-slate-950 whitespace-nowrap"
              >
                View Size Chart
              </button>
            </div>

            {isAdmin && (
              <p className="mx-auto mt-6 max-w-md text-xs text-slate-500">
                Admin tip: Open Admin Panel → Products, choose category{' '}
                <span className="font-semibold text-slate-800">Jerseys</span>, upload your jersey photos, add sizes (S, M, L, XL, XXL), and click Publish.
              </p>
            )}
          </div>
        ) : filteredJerseys.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center">
            <p className="font-display text-lg font-bold text-slate-950">
              No jerseys match your current filters
            </p>
            <p className="mt-1.5 text-sm text-slate-600">
              Try switching size filter or clearing your search query.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedSize('All');
                setStockFilter('all');
              }}
              className="mt-5 rounded-lg bg-rose-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-rose-700"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredJerseys.map((jersey) => {
              const isUnavailable = jersey.stockCount === 0;
              const isWishlisted = wishlistIds.includes(jersey.id);
              const hasDiscount = jersey.regularPriceInr > jersey.priceInr;
              const sizeLabels = jersey.variants
                .map((v) => v.label.trim())
                .filter(Boolean)
                .slice(0, 5);

              return (
                <article
                  key={jersey.id}
                  className={`group flex flex-col overflow-hidden rounded-xl border bg-white transition-all duration-200 ${
                    isUnavailable
                      ? 'border-slate-200 opacity-75'
                      : 'border-slate-200 hover:-translate-y-0.5 hover:border-slate-400 hover:shadow-md'
                  }`}
                >
                  {/* 4:3 Uniform Boutique Product Frame */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(jersey)}
                      className="block h-full w-full text-left"
                      aria-label={`View ${jersey.title}`}
                    >
                      <img
                        src={jersey.imageUrl}
                        alt={jersey.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleWishlist(jersey.id)}
                      aria-label={isWishlisted ? 'Remove from wishlist' : 'Save jersey'}
                      className={`absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-lg border backdrop-blur-md transition-colors ${
                        isWishlisted
                          ? 'border-rose-600 bg-rose-600 text-white'
                          : 'border-slate-200 bg-white/90 text-slate-700 hover:border-rose-500 hover:text-rose-600'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Clean Metadata & Purchase Footer */}
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>{jersey.deliveryEstimate || 'Express Delivery'}</span>
                      <span className={isUnavailable ? 'font-semibold text-amber-600' : 'font-semibold text-emerald-600'}>
                        {isUnavailable ? 'Sold Out' : 'In Stock'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectProduct(jersey)}
                      className="mt-2 text-left font-display text-base font-bold leading-snug text-slate-950 transition-colors hover:text-rose-600"
                    >
                      {jersey.title}
                    </button>

                    {sizeLabels.length > 0 && (
                      <p className="mt-1.5 text-xs text-slate-500">
                        Sizes: {sizeLabels.join(' · ')}
                      </p>
                    )}

                    <div className="mt-auto flex items-center justify-between gap-3 pt-5">
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-lg font-bold text-slate-950 tabular-nums">
                          {formatInr(jersey.priceInr)}
                        </span>
                        {hasDiscount && (
                          <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                            {formatInr(jersey.regularPriceInr)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        disabled={isUnavailable}
                        onClick={() => onQuickAddProduct(jersey)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                          isUnavailable
                            ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                            : 'bg-rose-600 text-white hover:bg-rose-700'
                        }`}
                      >
                        <ShoppingBag className="h-3.5 w-3.5" />
                        {isUnavailable ? 'Sold Out' : 'Add to Cart'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* =====================================================================
          3. CRAFTSMANSHIP & INTERACTIVE SIZE GUIDE (2-COLUMN STRETCH SPLIT)
         ===================================================================== */}
      <section
        id="jersey-size-guide"
        className="border-t border-slate-200 bg-slate-50 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-stretch gap-8 lg:grid-cols-12">
            {/* Left: Fabric & Quality Editorial Card */}
            <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-5">
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <img
                  src={RIVO_JERSEYS_FABRIC_IMAGE}
                  alt="Breathable mesh jersey weave and stitched crest craftsmanship"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <p className="text-xs font-semibold tracking-wider text-rose-600">
                    Fabric &amp; Finish
                  </p>
                  <h3 className="mt-1.5 font-display text-xl font-bold text-slate-950">
                    Engineered for Sweat, Street &amp; Longevity
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    Micro-perforated moisture-wicking panels, anti-peel heat-pressed or embroidered crests, and reinforced collar rib stitching designed to survive weekly matchdays.
                  </p>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-200 pt-5 text-xs">
                  <div className="flex items-start gap-2.5">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <p className="font-semibold text-slate-950">Pan-India Delivery</p>
                      <p className="mt-0.5 text-slate-500">COD &amp; UPI accepted</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <div>
                      <p className="font-semibold text-slate-950">7-Day Size Swap</p>
                      <p className="mt-0.5 text-slate-500">Hassle-free fit exchange</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Interactive Size & Fit Guide */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7">
              <div>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold tracking-wider text-rose-600">
                      Size &amp; Fit Reference
                    </p>
                    <h3 className="mt-1.5 font-display text-2xl font-bold text-slate-950">
                      Find Your Exact Jersey Fit
                    </h3>
                  </div>

                  {/* Interactive Fit & Unit Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        onClick={() => setFitMode('regular')}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          fitMode === 'regular'
                            ? 'bg-rose-600 text-white'
                            : 'text-slate-600 hover:text-slate-950'
                        }`}
                      >
                        Match Fit
                      </button>
                      <button
                        type="button"
                        onClick={() => setFitMode('oversized')}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                          fitMode === 'oversized'
                            ? 'bg-rose-600 text-white'
                            : 'text-slate-600 hover:text-slate-950'
                        }`}
                      >
                        Oversized Fit
                      </button>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
                      <button
                        type="button"
                        onClick={() => setUnitMode('in')}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          unitMode === 'in'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-950'
                        }`}
                      >
                        IN
                      </button>
                      <button
                        type="button"
                        onClick={() => setUnitMode('cm')}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          unitMode === 'cm'
                            ? 'bg-slate-900 text-white'
                            : 'text-slate-600 hover:text-slate-950'
                        }`}
                      >
                        CM
                      </button>
                    </div>
                  </div>
                </div>

                {/* Measurements Table */}
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                        <th className="py-3 pr-4">Size</th>
                        <th className="py-3 px-4">Chest</th>
                        <th className="py-3 px-4">Length</th>
                        <th className="py-3 pl-4">Shoulder</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                      {activeSizeChart.map((row) => (
                        <tr key={row.size} className="transition-colors hover:bg-slate-50">
                          <td className="py-3.5 pr-4 font-display font-bold text-slate-950">
                            {row.size}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            {formatMeasure(row.chestIn)}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">
                            {formatMeasure(row.lengthIn)}
                          </td>
                          <td className="py-3.5 pl-4 text-slate-700">
                            {formatMeasure(row.shoulderIn)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <p className="mt-6 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
                Fit tip: If you prefer a relaxed streetwear drape over hoodies, choose one size up in Match Fit or pick our Oversized Fit cut.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          4. CUSTOM SQUAD & BULK JERSEY ORDERS CALLOUT
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-rose-600">
              <Sparkles className="h-3.5 w-3.5" />
              Custom Team &amp; Esports Kits
            </p>
            <h3 className="mt-1.5 font-display text-xl font-bold text-slate-950 sm:text-2xl">
              Need Custom Name, Number or Squad Jerseys?
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Message RIVO directly on WhatsApp for custom football club kits, college tournament jerseys, or esports roster jerseys with custom gamer tags.
            </p>
          </div>
          <a
            href={whatsappJerseyInquiry}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-rose-600 px-5 py-3 text-sm font-bold text-white transition-colors hover:bg-rose-700 whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp Team Orders
          </a>
        </div>
      </section>
    </div>
  );
};
