import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Filter,
  LayoutGrid,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DemoWebsiteItem,
  formatInr,
  ItemType,
  RivoCategoryItem,
  RivoProduct,
  RivoService,
} from '../../types/rivo';
import { DemoWebsitesSection } from './DemoWebsitesPage';
import { ProductCard } from './ProductCard';

interface AllProductsPageProps {
  products: RivoProduct[];
  categories: RivoCategoryItem[];
  initialSearch?: string;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: RivoProduct) => void;
  onQuickAddProduct: (product: RivoProduct) => void;
  onNavigate: (path: string) => void;
}

export const AllProductsPage: React.FC<AllProductsPageProps> = ({
  products,
  categories,
  initialSearch = '',
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAddProduct,
  onNavigate,
}) => {
  const [queryText, setQueryText] = useState(initialSearch);
  const [selectedSlug, setSelectedSlug] = useState<string>('all');
  const [itemTypeFilter, setItemTypeFilter] = useState<'all' | ItemType>('all');
  const [maxPrice, setMaxPrice] = useState<number>(30000);
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>('featured');

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return products
      .filter((p) => {
        if (selectedSlug !== 'all' && p.categorySlug !== selectedSlug) return false;
        if (itemTypeFilter !== 'all' && p.itemType !== itemTypeFilter) return false;
        if (p.priceInr > maxPrice) return false;
        if (
          q &&
          !p.title.toLowerCase().includes(q) &&
          !p.category.toLowerCase().includes(q) &&
          !p.summary.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'price-asc') return a.priceInr - b.priceInr;
        if (sortBy === 'price-desc') return b.priceInr - a.priceInr;
        if (sortBy === 'rating') return b.rating - a.rating;
        return Number(b.featured) - Number(a.featured);
      });
  }, [products, queryText, selectedSlug, itemTypeFilter, maxPrice, sortBy]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-slate-800 pb-6">
        <p className="text-xs font-bold tracking-[0.2em] text-sky-400 uppercase">
          RIVO Complete Catalog
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold text-white sm:text-4xl">
          All Products &amp; Packages
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Browse every digital product, creative service, gaming hardware kit, and tournament pass managed live by RIVO.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-800 bg-[#0E172A] p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search products, gear, services..."
            className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] pl-10 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            aria-label="Filter by category"
            className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="all">All Categories</option>
            {categories
              .filter((c) => c.slug !== 'demo-websites')
              .map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <select
            value={itemTypeFilter}
            onChange={(e) => setItemTypeFilter(e.target.value as 'all' | ItemType)}
            aria-label="Filter by product type"
            className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="digital">Digital</option>
            <option value="service">Service</option>
            <option value="physical">Physical Gear</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'rating')
            }
            aria-label="Sort products"
            className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        {/* Max Price Range */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-3 md:col-span-12">
          <div className="flex items-center gap-3 text-xs text-slate-300">
            <SlidersHorizontal className="h-4 w-4 text-sky-400" />
            <span>Max Budget:</span>
            <input
              type="range"
              min={500}
              max={30000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-36 accent-sky-400"
            />
            <span className="font-mono font-bold text-sky-400 tabular-nums">
              {formatInr(maxPrice)}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="tabular-nums">{filtered.length} items shown</span>
            {(queryText || selectedSlug !== 'all' || itemTypeFilter !== 'all' || maxPrice < 30000) && (
              <button
                type="button"
                onClick={() => {
                  setQueryText('');
                  setSelectedSlug('all');
                  setItemTypeFilter('all');
                  setMaxPrice(30000);
                }}
                className="font-semibold text-sky-400 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-800 bg-[#0E172A] p-12 text-center">
          <Filter className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 font-display text-lg font-bold text-white">No matching items found</p>
          <p className="mt-1 text-sm text-slate-400">
            Try clearing your filters or explore our Website Development packages &amp; live demo templates.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/website-development')}
            className="mt-5 rounded-lg bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
          >
            Explore Website Development
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              onToggleWishlist={onToggleWishlist}
              onSelect={onSelectProduct}
              onQuickAdd={onQuickAddProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// ALL SERVICES PAGE (`/services`)
// ============================================================================
interface AllServicesPageProps {
  services: RivoService[];
  products: RivoProduct[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: RivoProduct) => void;
  onQuickAddProduct: (product: RivoProduct) => void;
  onNavigate: (path: string) => void;
}

export const AllServicesPage: React.FC<AllServicesPageProps> = ({
  services,
  products,
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAddProduct,
  onNavigate,
}) => {
  const serviceProducts = useMemo(
    () => products.filter((p) => p.itemType === 'service'),
    [products]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-800 pb-6">
        <p className="text-xs font-bold tracking-[0.2em] text-sky-400 uppercase">
          RIVO Creative Studio
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold text-white sm:text-4xl">
          All Digital &amp; Creative Services
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Websites, faceless YouTube automation videos, creator UGC performance ads, brand identities, and high-CTR stream graphics with clear INR pricing.
        </p>
      </div>

      {/* Core Service Tracks */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {services.map((srv) => (
          <div
            key={srv.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-[#0E172A] sm:flex-row"
          >
            <div className="aspect-[16/10] w-full shrink-0 bg-slate-950 sm:aspect-auto sm:w-52">
              <img
                src={srv.imageUrl}
                alt={srv.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-white">{srv.title}</h2>
                <span className="shrink-0 font-mono text-sm font-bold text-sky-400 tabular-nums">
                  {formatInr(srv.priceInr)}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-400">
                Turnaround: {srv.turnaround}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{srv.summary}</p>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-400">
                {srv.deliverables.map((d, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => onNavigate(`/${srv.categorySlug}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
                >
                  Explore Packages <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="rounded-lg border border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-sky-400"
                >
                  Custom Quote
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Bookable Service Packages */}
      {serviceProducts.length > 0 && (
        <div className="mt-14">
          <h2 className="font-display text-2xl font-bold text-white">
            Direct-Order Service Packages
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Select a tier, share your brand brief at checkout, and start immediately.
          </p>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {serviceProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onSelect={onSelectProduct}
                onQuickAdd={onQuickAddProduct}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// COMPACT CATEGORIES DIRECTORY PAGE (`/categories`)
// Every category opens its own separate dedicated page (`/<slug>`)
// ============================================================================
interface CategoriesDirectoryPageProps {
  categories: RivoCategoryItem[];
  products: RivoProduct[];
  onNavigate: (path: string) => void;
}

export const CategoriesDirectoryPage: React.FC<CategoriesDirectoryPageProps> = ({
  categories,
  products,
  onNavigate,
}) => {
  const [groupFilter, setGroupFilter] = useState<'all' | 'gaming' | 'digital' | 'service'>('all');
  const [searchText, setSearchText] = useState('');

  const filteredCategories = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return categories.filter((c) => {
      if (!c.active || c.slug === 'demo-websites') return false;
      if (groupFilter !== 'all' && c.group !== groupFilter) return false;
      if (
        q &&
        !c.name.toLowerCase().includes(q) &&
        !c.tagline.toLowerCase().includes(q) &&
        !c.group.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [categories, groupFilter, searchText]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Compact Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.2em] text-sky-400 uppercase">
            <LayoutGrid className="h-3.5 w-3.5" />
            RIVO Categories
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-white sm:text-3xl">
            Browse by Category
          </h1>
          <p className="mt-1 text-xs text-slate-400 sm:text-sm">
            Tap any category below to open its dedicated storefront page.
          </p>
        </div>

        {/* Compact Search + Group Filter */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Find category..."
              className="h-9 w-44 rounded-lg border border-slate-700 bg-[#0E172A] pl-8 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none sm:w-52"
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0E172A] p-1">
            {(
              [
                ['all', 'All'],
                ['gaming', 'Gaming'],
                ['digital', 'Digital'],
                ['service', 'Services'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setGroupFilter(key)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors ${
                  groupFilter === key
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Compact Small Category Tiles Grid */}
      {filteredCategories.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-800 bg-[#0E172A] p-8 text-center text-sm text-slate-400">
          No categories match &ldquo;{searchText}&rdquo;.
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {filteredCategories.map((cat) => {
            const count = products.filter(
              (p) =>
                p.active &&
                (p.categorySlug === cat.slug ||
                  p.category.toLowerCase() === cat.name.toLowerCase())
            ).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onNavigate(`/${cat.slug}`)}
                className="group flex items-center gap-3 rounded-xl border border-slate-800/90 bg-[#0E172A] p-2.5 text-left transition-all hover:border-sky-500/60 hover:bg-[#132038]"
              >
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-700/70 bg-slate-950">
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xs font-bold text-white group-hover:text-sky-300">
                    {cat.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-400">
                    <span className="capitalize text-sky-400/90">{cat.group}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {cat.slug === 'website-development'
                        ? `${count} ${count === 1 ? 'item' : 'items'} · Live Demos`
                        : `${count} ${count === 1 ? 'item' : 'items'}`}
                    </span>
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-400" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// DEDICATED CATEGORY PAGE (`/website-development`, `/gaming-equipment`, `/category/:slug`, etc.)
// ============================================================================
interface CategoryPageProps {
  category: RivoCategoryItem;
  allCategories: RivoCategoryItem[];
  products: RivoProduct[];
  demos?: DemoWebsiteItem[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: RivoProduct) => void;
  onQuickAddProduct: (product: RivoProduct) => void;
  onBuyDemo?: (demo: DemoWebsiteItem) => void;
  onNavigate: (path: string) => void;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({
  category,
  allCategories,
  products,
  demos = [],
  wishlistIds,
  onToggleWishlist,
  onSelectProduct,
  onQuickAddProduct,
  onBuyDemo,
  onNavigate,
}) => {
  const categoryProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.categorySlug === category.slug ||
          p.category.toLowerCase() === category.name.toLowerCase()
      ),
    [products, category]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => onNavigate('/categories')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 transition-colors hover:text-sky-300"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Categories
        </button>
      </div>

      {/* Category Hero Card */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0E172A]">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="p-6 sm:p-10 lg:col-span-7">
            <p className="text-xs font-bold tracking-[0.2em] text-sky-400 uppercase">
              RIVO · {category.group} Category
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
              {category.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {category.description}
            </p>

            {category.highlights.length > 0 && (
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {category.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-300">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              {category.slug === 'website-development' && demos.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    document
                      .getElementById('demo-websites-section')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="rounded-lg bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
                >
                  View Demo Websites ({demos.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className={
                  category.slug === 'website-development' && demos.length > 0
                    ? 'rounded-lg border border-slate-700 px-5 py-2.5 text-xs font-semibold text-slate-200 hover:border-sky-400'
                    : 'rounded-lg bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400'
                }
              >
                Request Custom Requirement
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/products')}
                className="rounded-lg border border-slate-700 px-5 py-2.5 text-xs font-semibold text-slate-200 hover:border-sky-400"
              >
                Browse All Products
              </button>
            </div>
          </div>

          <div className="aspect-[16/10] w-full bg-slate-950 lg:col-span-5 lg:h-full lg:aspect-auto">
            <img
              src={category.imageUrl}
              alt={category.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Category Products */}
      <div className="mt-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-white">
            {category.name} Catalog
          </h2>
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            {categoryProducts.length} {categoryProducts.length === 1 ? 'listing' : 'listings'}
          </span>
        </div>

        {categoryProducts.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-[#0E172A] p-10 text-center">
            <p className="font-display text-lg font-bold text-white">
              New {category.name} packages launching soon
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
              Need a custom order in {category.name} right now? Message our team directly or request a tailored quote.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/contact')}
              className="mt-5 rounded-lg bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
            >
              Get Custom Quote
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categoryProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                onToggleWishlist={onToggleWishlist}
                onSelect={onSelectProduct}
                onQuickAdd={onQuickAddProduct}
              />
            ))}
          </div>
        )}
      </div>

      {/* Ready-to-Launch Demo Websites embedded inside Website Development */}
      {category.slug === 'website-development' && demos.length > 0 && onBuyDemo && (
        <DemoWebsitesSection demos={demos} onBuyDemo={onBuyDemo} embedded />
      )}

      {/* Other Categories */}
      <div className="mt-14 border-t border-slate-800 pt-8">
        <h3 className="font-display text-base font-bold text-white">Explore Other Categories</h3>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {allCategories
            .filter((c) => c.slug !== category.slug && c.slug !== 'demo-websites')
            .map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onNavigate(`/${c.slug}`)}
                className="rounded-lg border border-slate-800 bg-[#0E172A] px-3.5 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-sky-500/60 hover:text-white"
              >
                {c.name}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};
