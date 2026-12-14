import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flame,
  Gamepad2,
  Lock,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  Tag,
  X,
} from 'lucide-react';
import { fetchGamingListingImages } from '../../lib/gamingFirebase';
import { GamingCategory, GamingListing, GamingProductImage } from '../../types/gaming';
import { formatInr } from '../../types/rivo';

function getEffectiveStatus(listing: GamingListing): 'available' | 'reserved' | 'sold' {
  if (listing.status === 'sold') return 'sold';
  if (listing.status === 'reserved' && (listing.reservedUntilMs || 0) > Date.now()) {
    return 'reserved';
  }
  return 'available';
}

function getDiscountPercent(regularPrice: number, sellingPrice: number): number {
  if (regularPrice <= sellingPrice || regularPrice <= 0) return 0;
  return Math.round(((regularPrice - sellingPrice) / regularPrice) * 100);
}

// ============================================================================
// Reusable Gaming Listing Card
// ============================================================================
const GamingListingCard: React.FC<{
  listing: GamingListing;
  onNavigate: (path: string) => void;
}> = ({ listing, onNavigate }) => {
  const status = getEffectiveStatus(listing);
  const discountPct = getDiscountPercent(listing.regularPriceInr, listing.priceInr);

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition-all hover:border-sky-400 hover:shadow-md">
      <div
        onClick={() => onNavigate(`/gaming-marketplace/item/${listing.id}`)}
        className="relative aspect-[16/10] cursor-pointer overflow-hidden bg-slate-100"
      >
        <img
          src={listing.coverImageUrl}
          alt={listing.title}
          referrerPolicy="no-referrer"
          className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
            status === 'sold' ? 'grayscale opacity-75' : ''
          }`}
        />

        {/* Top-left Status Badge */}
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
          {status === 'sold' ? (
            <span className="rounded-md bg-rose-600 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-white uppercase shadow-xs">
              Sold Out
            </span>
          ) : status === 'reserved' ? (
            <span className="rounded-md bg-amber-500 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-slate-950 uppercase shadow-xs">
              In Checkout
            </span>
          ) : (
            <span className="rounded-md bg-emerald-600 px-2.5 py-1 text-[10px] font-extrabold tracking-wider text-white uppercase shadow-xs">
              Available
            </span>
          )}
          {listing.featured && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/90 px-2 py-1 text-[10px] font-bold text-amber-300 uppercase">
              <Flame className="h-3 w-3" /> Featured
            </span>
          )}
        </div>

        {/* Top-right Discount / Photo Count */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {discountPct > 0 && status !== 'sold' && (
            <span className="rounded-md bg-sky-600 px-2 py-1 font-mono text-[10px] font-bold text-white">
              {discountPct}% OFF
            </span>
          )}
          {listing.photoCount > 1 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-2 py-1 text-[10px] font-semibold text-white">
              <Camera className="h-3 w-3" /> {listing.photoCount}
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-bold tracking-wider text-sky-700 uppercase">
          {listing.categoryName}
        </p>
        <button
          type="button"
          onClick={() => onNavigate(`/gaming-marketplace/item/${listing.id}`)}
          className="mt-1 line-clamp-2 text-left font-display text-base font-extrabold text-slate-950 transition-colors hover:text-sky-700"
        >
          {listing.title}
        </button>
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {listing.description}
        </p>

        {listing.includedItems.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {listing.includedItems.slice(0, 3).map((item, idx) => (
              <span
                key={idx}
                className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
              >
                {item}
              </span>
            ))}
            {listing.includedItems.length > 3 && (
              <span className="text-[10px] font-semibold text-slate-500">
                +{listing.includedItems.length - 3} more
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-4">
          <div className="flex items-baseline gap-2 border-t border-slate-100 pt-3">
            <span className="font-display text-xl font-black text-slate-950 tabular-nums">
              {formatInr(listing.priceInr)}
            </span>
            {listing.regularPriceInr > listing.priceInr && (
              <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                {formatInr(listing.regularPriceInr)}
              </span>
            )}
          </div>

          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => onNavigate(`/gaming-marketplace/item/${listing.id}`)}
              className="flex-1 rounded-lg border border-slate-300 bg-white py-2 text-xs font-bold text-slate-800 transition-colors hover:border-sky-600 hover:text-sky-700"
            >
              View Details
            </button>
            <button
              type="button"
              disabled={status !== 'available'}
              onClick={() => onNavigate(`/gaming-marketplace/checkout/${listing.id}`)}
              className={`flex-1 rounded-lg py-2 text-xs font-bold transition-colors ${
                status === 'available'
                  ? 'bg-slate-950 text-white hover:bg-sky-600'
                  : 'cursor-not-allowed bg-slate-200 text-slate-500'
              }`}
            >
              {status === 'sold' ? 'Sold' : status === 'reserved' ? 'Reserved' : 'Buy Now'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 1. SEPARATE GAMING MARKETPLACE LANDING PAGE ("Gaming IDs & Gaming Deals")
// ============================================================================
export const GamingMarketplaceHomePage: React.FC<{
  categories: GamingCategory[];
  listings: GamingListing[];
  isAdmin?: boolean;
  onNavigate: (path: string) => void;
}> = ({ categories, listings, isAdmin = false, onNavigate }) => {
  const activeListings = useMemo(() => listings.filter((l) => l.active), [listings]);
  const featuredListings = useMemo(
    () => activeListings.filter((l) => l.featured && getEffectiveStatus(l) !== 'sold').slice(0, 6),
    [activeListings]
  );

  const countForCategory = (slug: string) =>
    activeListings.filter((l) => l.categorySlug === slug && getEffectiveStatus(l) === 'available')
      .length;

  const totalForCategory = (slug: string) =>
    activeListings.filter((l) => l.categorySlug === slug).length;

  const accentBadge = (accent: GamingCategory['accentColor']) => {
    if (accent === 'amber') return 'from-amber-500 to-orange-600 text-white';
    if (accent === 'violet') return 'from-violet-600 to-indigo-600 text-white';
    return 'from-sky-500 to-blue-700 text-white';
  };

  return (
    <div className="bg-white text-slate-900">
      {/* Header Banner */}
      <section className="border-b border-slate-200 bg-gradient-to-b from-slate-50 via-white to-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.22em] text-sky-600 uppercase">
                <Gamepad2 className="h-4 w-4" />
                RIVO Dedicated Marketplace
              </p>
              <h1 className="mt-2 font-display text-3xl font-black italic tracking-tight text-slate-950 uppercase sm:text-5xl">
                Gaming IDs &amp; <span className="text-sky-600">Gaming Deals</span>
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                Browse verified, legally transferable gaming listings with real gallery screenshots, duplicate-purchase protection, Razorpay Indian checkout, and encrypted delivery unlocked in your account.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('/account?tab=gaming-purchases')}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 transition-colors hover:border-sky-600 hover:text-sky-700"
              >
                <Lock className="h-4 w-4 text-sky-600" />
                My Purchases &amp; Deliveries
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-sky-600"
                >
                  Manage Gaming Listings →
                </button>
              )}
            </div>
          </div>

          {/* 3 LARGE CATEGORY BUTTONS: Free Fire IDs, BGMI IDs, Mobile Gaming IDs */}
          <div className="mt-9 grid gap-5 md:grid-cols-3">
            {categories.map((cat) => {
              const availCount = countForCategory(cat.slug);
              const totalCount = totalForCategory(cat.slug);
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onNavigate(`/gaming-marketplace/${cat.slug}`)}
                  className="group relative flex min-h-[240px] flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 p-6 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-sky-500 hover:shadow-xl"
                >
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover opacity-45 transition-transform duration-500 group-hover:scale-105 group-hover:opacity-55"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/35" />

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r px-3 py-1 text-[11px] font-extrabold uppercase shadow-xs ${accentBadge(cat.accentColor)}`}
                    >
                      <Gamepad2 className="h-3.5 w-3.5" />
                      {availCount > 0 ? `${availCount} Available` : `${totalCount} Listings`}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-xs transition-transform group-hover:translate-x-1 group-hover:bg-sky-500 group-hover:text-slate-950">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>

                  <div className="relative z-10 mt-10">
                    <h2 className="font-display text-2xl font-black italic tracking-tight text-white uppercase sm:text-3xl">
                      {cat.name}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-200 line-clamp-2">
                      {cat.tagline}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-sky-300 group-hover:text-white">
                      Open {cat.name} Page
                      <ChevronRight className="h-4 w-4" />
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Listings Section */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">
              Curated Picks
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold text-slate-950">
              Featured Gaming Listings
            </h2>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Single-quantity stock · Atomic checkout lock prevents duplicate purchases
          </p>
        </div>

        {featuredListings.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredListings.map((item) => (
              <GamingListingCard key={item.id} listing={item} onNavigate={onNavigate} />
            ))}
          </div>
        ) : activeListings.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {activeListings.slice(0, 6).map((item) => (
              <GamingListingCard key={item.id} listing={item} onNavigate={onNavigate} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
            <Gamepad2 className="mx-auto h-10 w-10 text-slate-400" />
            <h3 className="mt-3 font-display text-lg font-bold text-slate-950">
              Fresh Gaming Listings Coming Soon
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-slate-600">
              Choose Free Fire IDs, BGMI IDs, or Mobile Gaming IDs above. Verified seller-owned listings added in the Admin Panel appear here live.
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="mt-4 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
              >
                + Add First Gaming Listing in Admin
              </button>
            )}
          </div>
        )}
      </section>

      {/* Security & Publisher Compliance Trust Strip */}
      <section className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-10 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-950">
                Backend-Verified Payments
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Every UPI, GPay, PhonePe, Paytm, and card order is cryptographically verified on our server before unlocking delivery.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-950">
                AES-256-GCM Encrypted Vault
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Sensitive delivery details are never stored in plain text or exposed on public pages — only the verified buyer can decrypt them.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-950">
                Authorized Transfer Policy
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Only seller-owned digital gaming assets legally permitted for transfer under applicable publisher terms are supported.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

// ============================================================================
// 2. DEDICATED CATEGORY LISTING PAGE (`/gaming-marketplace/:slug`)
// ============================================================================
export const GamingCategoryListingPage: React.FC<{
  category: GamingCategory;
  allCategories: GamingCategory[];
  listings: GamingListing[];
  isAdmin?: boolean;
  onNavigate: (path: string) => void;
}> = ({ category, allCategories, listings, isAdmin = false, onNavigate }) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'featured' | 'sold'>('all');
  const [sortBy, setSortBy] = useState<'latest' | 'price-asc' | 'price-desc'>('latest');

  const categoryListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (!item.active || item.categorySlug !== category.slug) return false;
      const st = getEffectiveStatus(item);
      if (statusFilter === 'available' && st !== 'available') return false;
      if (statusFilter === 'sold' && st !== 'sold') return false;
      if (statusFilter === 'featured' && !item.featured) return false;
      if (q) {
        const hay = `${item.title} ${item.description} ${item.includedItems.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => a.priceInr - b.priceInr);
    if (sortBy === 'price-desc') return [...list].sort((a, b) => b.priceInr - a.priceInr);
    return [...list].sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  }, [listings, category.slug, search, statusFilter, sortBy]);

  return (
    <div className="bg-white text-slate-900">
      <section className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate('/gaming-marketplace')}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Gaming IDs &amp; Gaming Deals
          </button>

          <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <h1 className="font-display text-3xl font-black italic tracking-tight text-slate-950 uppercase sm:text-4xl">
                {category.name}
              </h1>
              <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{category.description}</p>
            </div>

            {/* Category Switcher */}
            <div className="flex flex-wrap gap-2">
              {allCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onNavigate(`/gaming-marketplace/${c.slug}`)}
                  className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                    c.slug === category.slug
                      ? 'border-slate-950 bg-slate-950 text-white'
                      : 'border-slate-300 bg-white text-slate-700 hover:border-sky-500 hover:text-sky-700'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Search, Status Filter & Sort Bar */}
        <div className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${category.name}...`}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['all', 'All'],
                ['available', 'Available'],
                ['featured', 'Featured'],
                ['sold', 'Sold'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                  statusFilter === key
                    ? 'border-sky-600 bg-sky-50 text-sky-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                {label}
              </button>
            ))}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'latest' | 'price-asc' | 'price-desc')}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700"
            >
              <option value="latest">Newest First</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {categoryListings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-12 text-center">
            <Package className="mx-auto h-10 w-10 text-slate-400" />
            <h2 className="mt-3 font-display text-lg font-bold text-slate-950">
              No listings in {category.name} yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
              {search || statusFilter !== 'all'
                ? 'Try clearing your search or status filter to see more listings.'
                : 'Verified listings added by the RIVO admin for this category will appear here automatically.'}
            </p>
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('/admin')}
                className="mt-4 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
              >
                + Add {category.name} Listing in Admin
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categoryListings.map((item) => (
              <GamingListingCard key={item.id} listing={item} onNavigate={onNavigate} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

// ============================================================================
// 3. DEDICATED GAMING PRODUCT DETAILS PAGE (`/gaming-marketplace/item/:id`)
// ============================================================================
export const GamingProductDetailPage: React.FC<{
  listing: GamingListing | null;
  onNavigate: (path: string) => void;
}> = ({ listing, onNavigate }) => {
  const [images, setImages] = useState<GamingProductImage[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (!listing) return;
    setActiveIdx(0);
    let mounted = true;
    void fetchGamingListingImages(listing.id).then((imgs) => {
      if (!mounted) return;
      if (imgs.length > 0) {
        setImages(imgs);
      } else if (listing.coverImageUrl) {
        setImages([
          {
            id: 'cover',
            listingId: listing.id,
            url: listing.coverImageUrl,
            sortOrder: 0,
          },
        ]);
      } else {
        setImages([]);
      }
    });
    return () => {
      mounted = false;
    };
  }, [listing]);

  if (!listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <Gamepad2 className="mx-auto h-12 w-12 text-slate-400" />
        <h1 className="mt-4 font-display text-2xl font-bold text-slate-950">Listing Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This gaming listing may have been removed or the link is outdated.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/gaming-marketplace')}
          className="mt-6 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
        >
          Return to Gaming IDs &amp; Gaming Deals
        </button>
      </div>
    );
  }

  const status = getEffectiveStatus(listing);
  const discountPct = getDiscountPercent(listing.regularPriceInr, listing.priceInr);
  const savingsInr = Math.max(0, listing.regularPriceInr - listing.priceInr);
  const gallery =
    images.length > 0
      ? images
      : [
          {
            id: 'cover',
            listingId: listing.id,
            url: listing.coverImageUrl,
            sortOrder: 0,
          },
        ];
  const currentImg = gallery[Math.min(activeIdx, gallery.length - 1)];

  return (
    <div className="bg-white text-slate-900">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <div className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
          <button
            type="button"
            onClick={() => onNavigate('/gaming-marketplace')}
            className="hover:text-sky-700"
          >
            Gaming IDs &amp; Gaming Deals
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() => onNavigate(`/gaming-marketplace/${listing.categorySlug}`)}
            className="hover:text-sky-700"
          >
            {listing.categoryName}
          </button>
          <span>/</span>
          <span className="truncate text-slate-900">{listing.title}</span>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Multi-Photo Gallery */}
          <div className="lg:col-span-7">
            <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
              <img
                src={currentImg?.url}
                alt={listing.title}
                referrerPolicy="no-referrer"
                onClick={() => setLightboxOpen(true)}
                className="aspect-[16/10] w-full cursor-zoom-in object-cover"
              />
              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() =>
                      setActiveIdx((i) => (i - 1 + gallery.length) % gallery.length)
                    }
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/75 text-white transition-colors hover:bg-sky-600"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => setActiveIdx((i) => (i + 1) % gallery.length)}
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/75 text-white transition-colors hover:bg-sky-600"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
              <span className="absolute bottom-3 right-3 rounded-md bg-slate-950/80 px-2.5 py-1 font-mono text-[11px] font-bold text-white">
                {activeIdx + 1} / {gallery.length}
              </span>
            </div>

            {gallery.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-6">
                {gallery.map((img, idx) => (
                  <button
                    key={img.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`overflow-hidden rounded-xl border-2 transition-all ${
                      idx === activeIdx
                        ? 'border-sky-600 ring-2 ring-sky-200'
                        : 'border-slate-200 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={`Screenshot ${idx + 1}`}
                      referrerPolicy="no-referrer"
                      className="aspect-square w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Full Description */}
            <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <h2 className="font-display text-lg font-bold text-slate-950">Full Description</h2>
              <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {listing.description}
              </p>

              {listing.accountDetails.length > 0 && (
                <div className="mt-6">
                  <h3 className="font-display text-sm font-bold tracking-wider text-slate-900 uppercase">
                    Account &amp; Listing Details
                  </h3>
                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {listing.accountDetails.map((spec, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-slate-500">{spec.label}</span>
                        <span className="font-bold text-slate-950">{spec.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Price, Status, Included Items & Buy Now */}
          <div className="lg:col-span-5">
            <div className="sticky top-24 space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-sky-700 uppercase">
                  {listing.categoryName}
                </span>
                {status === 'sold' ? (
                  <span className="rounded-md bg-rose-100 px-2.5 py-1 text-xs font-extrabold text-rose-700 uppercase">
                    Sold Out
                  </span>
                ) : status === 'reserved' ? (
                  <span className="rounded-md bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-800 uppercase">
                    Reserved in Checkout
                  </span>
                ) : (
                  <span className="rounded-md bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800 uppercase">
                    Available Now
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl font-black text-slate-950 sm:text-3xl">
                {listing.title}
              </h1>

              {/* Price & Discount */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="font-display text-3xl font-black text-slate-950 tabular-nums">
                    {formatInr(listing.priceInr)}
                  </span>
                  {listing.regularPriceInr > listing.priceInr && (
                    <span className="font-mono text-base text-slate-400 line-through tabular-nums">
                      {formatInr(listing.regularPriceInr)}
                    </span>
                  )}
                  {discountPct > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-0.5 font-mono text-xs font-bold text-white">
                      <Tag className="h-3 w-3" /> Save {formatInr(savingsInr)} ({discountPct}% OFF)
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-slate-500">
                  Inclusive of instant receipt invoice · UPI, GPay, PhonePe, Paytm &amp; Cards accepted
                </p>
              </div>

              {/* Included Items */}
              {listing.includedItems.length > 0 && (
                <div>
                  <h2 className="font-display text-sm font-bold text-slate-950">
                    Included Items ({listing.includedItems.length})
                  </h2>
                  <ul className="mt-2.5 space-y-2">
                    {listing.includedItems.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Primary Buy Now CTA */}
              <button
                type="button"
                disabled={status !== 'available'}
                onClick={() => onNavigate(`/gaming-marketplace/checkout/${listing.id}`)}
                className={`flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-extrabold transition-colors ${
                  status === 'available'
                    ? 'bg-slate-950 text-white shadow-sm hover:bg-sky-600'
                    : 'cursor-not-allowed bg-slate-200 text-slate-500'
                }`}
              >
                {status === 'sold' ? (
                  'Listing Already Sold'
                ) : status === 'reserved' ? (
                  'Currently Reserved by Another Buyer'
                ) : (
                  <>
                    Buy Now · {formatInr(listing.priceInr)}
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              {/* Secure Delivery Assurance */}
              <div className="space-y-2 rounded-xl border border-sky-200 bg-sky-50/70 p-4 text-xs text-slate-700">
                <div className="flex items-center gap-2 font-bold text-slate-950">
                  <Lock className="h-4 w-4 text-sky-600" />
                  Encrypted Digital Delivery &amp; Single-Buyer Lock
                </div>
                <p className="leading-relaxed">
                  No credentials are ever exposed on public pages. After verified backend payment, this single-quantity listing is locked exclusively to your account and your delivery details unlock inside <strong>My Account → My Purchases</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Photo Lightbox */}
      {lightboxOpen && currentImg && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
        >
          <button
            type="button"
            aria-label="Close photo preview"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={currentImg.url}
            alt={listing.title}
            referrerPolicy="no-referrer"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
};
