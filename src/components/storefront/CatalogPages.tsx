import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Edit3,
  Filter,
  IndianRupee,
  Layers,
  LayoutGrid,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  DemoWebsiteItem,
  formatInr,
  ItemType,
  RivoCategoryItem,
  RivoPlan,
  RivoProduct,
  RivoService,
} from '../../types/rivo';
import { AdminCategoryQuickBar, AdminQuickAction } from './AdminQuickManage';
import { DemoWebsitesSection } from './DemoWebsitesPage';
import { ProductCard } from './ProductCard';

interface AllProductsPageProps {
  products: RivoProduct[];
  categories: RivoCategoryItem[];
  initialSearch?: string;
  wishlistIds: string[];
  isAdmin?: boolean;
  onAdminAction?: (action: AdminQuickAction) => void;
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
  isAdmin = false,
  onAdminAction,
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
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">
          RIVO Complete Catalog
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold text-slate-950 sm:text-4xl">
          All Products &amp; Packages
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Browse every digital product, creative service, gaming hardware kit, and tournament pass managed live by RIVO.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="mt-6 grid gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search products, gear, services..."
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={selectedSlug}
            onChange={(e) => setSelectedSlug(e.target.value)}
            aria-label="Filter by category"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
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
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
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
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 focus:border-sky-600 focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        {/* Max Price Range */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-3 md:col-span-12">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <SlidersHorizontal className="h-4 w-4 text-sky-600" />
            <span>Max Budget:</span>
            <input
              type="range"
              min={500}
              max={30000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-36 accent-sky-600"
            />
            <span className="font-mono font-bold text-sky-700 tabular-nums">
              {formatInr(maxPrice)}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-500">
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
                className="font-semibold text-sky-700 hover:underline"
              >
                Reset filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-12 text-center">
          <Filter className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-3 font-display text-lg font-bold text-slate-950">No matching items found</p>
          <p className="mt-1 text-sm text-slate-600">
            Try clearing your filters or explore our Website Development packages &amp; live demo templates.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/website-development')}
            className="mt-5 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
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
              isAdmin={isAdmin}
              onAdminAction={onAdminAction}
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
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">
          RIVO Creative Studio
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-extrabold text-slate-950 sm:text-4xl">
          All Digital &amp; Creative Services
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Websites, faceless YouTube automation videos, creator UGC performance ads, brand identities, and high-CTR stream graphics with clear INR pricing.
        </p>
      </div>

      {/* Core Service Tracks */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {services.map((srv) => (
          <div
            key={srv.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs sm:flex-row"
          >
            <div className="aspect-[16/10] w-full shrink-0 bg-slate-100 sm:aspect-auto sm:w-52">
              <img
                src={srv.imageUrl}
                alt={srv.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-1 flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-lg font-bold text-slate-950">{srv.title}</h2>
                <span className="shrink-0 font-mono text-sm font-bold text-sky-700 tabular-nums">
                  {formatInr(srv.priceInr)}
                </span>
              </div>
              <p className="mt-1 text-xs font-semibold text-slate-500">
                Turnaround: {srv.turnaround}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{srv.summary}</p>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                {srv.deliverables.map((d, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-sky-600" />
                    <span>{d}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => onNavigate(`/${srv.categorySlug}`)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-sky-600"
                >
                  Explore Packages <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-sky-600 hover:text-sky-700"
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
          <h2 className="font-display text-2xl font-bold text-slate-950">
            Direct-Order Service Packages
          </h2>
          <p className="mt-1 text-sm text-slate-600">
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
// ============================================================================
interface CategoriesDirectoryPageProps {
  categories: RivoCategoryItem[];
  products: RivoProduct[];
  isAdmin?: boolean;
  onAdminAction?: (action: AdminQuickAction) => void;
  onNavigate: (path: string) => void;
}

export const CategoriesDirectoryPage: React.FC<CategoriesDirectoryPageProps> = ({
  categories,
  products,
  isAdmin = false,
  onAdminAction,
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
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.2em] text-sky-600 uppercase">
            <LayoutGrid className="h-3.5 w-3.5" />
            RIVO Categories
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-950 sm:text-3xl">
            Browse by Category
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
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
              className="h-9 w-44 rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none sm:w-52"
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1">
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
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {isAdmin && onAdminAction && (
            <button
              type="button"
              onClick={() => onAdminAction({ kind: 'add-category' })}
              className="inline-flex h-9 items-center gap-1 rounded-lg bg-sky-600 px-3 text-xs font-bold text-white hover:bg-sky-700"
            >
              <Plus className="h-3.5 w-3.5" /> Add Category
            </button>
          )}
        </div>
      </div>

      {/* Compact Small Category Tiles Grid */}
      {filteredCategories.length === 0 ? (
        <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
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
                className="group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 text-left transition-all hover:border-sky-500 hover:shadow-xs"
              >
                <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                  <img
                    src={cat.imageUrl}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xs font-bold text-slate-950 group-hover:text-sky-700">
                    {cat.name}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10px] text-slate-500">
                    <span className="capitalize text-sky-700">{cat.group}</span>
                    <span>·</span>
                    <span className="tabular-nums">
                      {cat.slug === 'website-development'
                        ? `${count} ${count === 1 ? 'item' : 'items'} · Live Demos`
                        : `${count} ${count === 1 ? 'item' : 'items'}`}
                    </span>
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-600" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// DEDICATED CATEGORY PAGE (`/website-development`, `/gaming-equipment`, etc.)
// ============================================================================
interface CategoryPageProps {
  category: RivoCategoryItem;
  allCategories: RivoCategoryItem[];
  products: RivoProduct[];
  plans?: RivoPlan[];
  demos?: DemoWebsiteItem[];
  wishlistIds: string[];
  isAdmin?: boolean;
  onAdminAction?: (action: AdminQuickAction) => void;
  onToggleWishlist: (productId: string) => void;
  onSelectProduct: (product: RivoProduct) => void;
  onQuickAddProduct: (product: RivoProduct) => void;
  onSelectPlan?: (plan: RivoPlan) => void;
  onBuyDemo?: (demo: DemoWebsiteItem) => void;
  onNavigate: (path: string) => void;
}

export const CategoryPage: React.FC<CategoryPageProps> = ({
  category,
  allCategories,
  products,
  plans = [],
  demos = [],
  wishlistIds,
  isAdmin = false,
  onAdminAction,
  onToggleWishlist,
  onSelectProduct,
  onQuickAddProduct,
  onSelectPlan,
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

  const categoryPlans = useMemo(
    () =>
      plans
        .filter((pl) => pl.active && pl.categorySlug === category.slug)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [plans, category.slug]
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-4">
        <button
          type="button"
          onClick={() => onNavigate('/categories')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 transition-colors hover:text-sky-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Categories
        </button>
      </div>

      {/* Admin-Only Quick Management Bar */}
      {isAdmin && onAdminAction && (
        <AdminCategoryQuickBar
          category={category}
          onAction={onAdminAction}
          onOpenAdmin={() => onNavigate('/admin')}
        />
      )}

      {/* Category Hero Card */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="p-6 sm:p-10 lg:col-span-7">
            <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">
              RIVO · {category.group} Category
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-950 sm:text-4xl">
              {category.name}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
              {category.description}
            </p>

            {category.highlights.length > 0 && (
              <ul className="mt-5 grid gap-2 sm:grid-cols-2">
                {category.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-slate-700">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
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
                  className="rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
                >
                  View Demo Websites ({demos.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className={
                  category.slug === 'website-development' && demos.length > 0
                    ? 'rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 hover:border-sky-600 hover:text-sky-700'
                    : 'rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600'
                }
              >
                Request Custom Requirement
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/products')}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 hover:border-sky-600 hover:text-sky-700"
              >
                Browse All Products
              </button>
            </div>
          </div>

          <div className="aspect-[16/10] w-full bg-slate-100 lg:col-span-5 lg:h-full lg:aspect-auto">
            <img
              src={category.imageUrl}
              alt={category.name}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      {/* Independent Per-Category Pricing & Plans Section */}
      {(categoryPlans.length > 0 || (isAdmin && onAdminAction)) && (
        <section className="mt-10">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.18em] text-sky-600 uppercase">
                <Layers className="h-3.5 w-3.5" />
                {category.name} Pricing Plans
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-950">
                Choose Your {category.name} Plan
              </h2>
            </div>
            {isAdmin && onAdminAction && (
              <button
                type="button"
                onClick={() =>
                  onAdminAction({
                    kind: 'add-plan',
                    categorySlug: category.slug,
                    categoryName: category.name,
                  })
                }
                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-700"
              >
                <Plus className="h-3.5 w-3.5" /> Quick Add Plan
              </button>
            )}
          </div>

          {categoryPlans.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
              No active plans configured for {category.name} yet. Click &ldquo;Quick Add Plan&rdquo; above to add Basic, Standard, Premium, or Custom plans exclusively for this category.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {categoryPlans.map((plan) => {
                const hasDiscount = plan.regularPriceInr > plan.priceInr;
                const discountPct = hasDiscount
                  ? Math.round(
                      ((plan.regularPriceInr - plan.priceInr) / plan.regularPriceInr) * 100
                    )
                  : 0;
                return (
                  <div
                    key={plan.id}
                    className={`flex flex-col rounded-2xl border bg-white p-6 transition-all ${
                      plan.popular
                        ? 'border-sky-500 shadow-md ring-1 ring-sky-200'
                        : 'border-slate-200 hover:border-sky-300 hover:shadow-sm'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold tracking-wider text-slate-700 uppercase">
                        {plan.tier}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {discountPct >= 5 && (
                          <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-700">
                            Save {discountPct}%
                          </span>
                        )}
                        {plan.popular && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                            <Sparkles className="h-3 w-3" /> Popular
                          </span>
                        )}
                      </div>
                    </div>

                    <h3 className="mt-3 font-display text-lg font-extrabold text-slate-950">
                      {plan.name}
                    </h3>
                    {plan.description && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {plan.description}
                      </p>
                    )}

                    <div className="mt-4 flex items-baseline gap-2 border-y border-slate-100 py-3.5">
                      <span className="font-display text-3xl font-black text-slate-950 tabular-nums">
                        {formatInr(plan.priceInr)}
                      </span>
                      {hasDiscount && (
                        <span className="font-mono text-sm text-slate-400 line-through tabular-nums">
                          {formatInr(plan.regularPriceInr)}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-slate-500">
                        / {plan.billingCycle}
                      </span>
                    </div>

                    <ul className="mt-4 flex-1 space-y-2 text-xs text-slate-700">
                      {plan.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <Check className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          onSelectPlan ? onSelectPlan(plan) : onNavigate('/contact')
                        }
                        className={`w-full rounded-xl py-2.5 text-xs font-bold transition-colors ${
                          plan.popular
                            ? 'bg-sky-600 text-white hover:bg-sky-700'
                            : 'bg-slate-950 text-white hover:bg-sky-600'
                        }`}
                      >
                        Choose {plan.tier} Plan · {formatInr(plan.priceInr)}
                      </button>

                      {isAdmin && onAdminAction && (
                        <div className="flex items-center gap-1.5 pt-1 text-[11px]">
                          <button
                            type="button"
                            onClick={() => onAdminAction({ kind: 'edit-plan', plan })}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 py-1 font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700"
                          >
                            <Edit3 className="h-3 w-3" /> Edit Plan
                          </button>
                          <button
                            type="button"
                            onClick={() => onAdminAction({ kind: 'quick-price-plan', plan })}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-sky-200 bg-sky-50 py-1 font-semibold text-sky-800 hover:bg-sky-100"
                          >
                            <IndianRupee className="h-3 w-3" /> Quick Price
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Category Products */}
      <div className="mt-10">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-slate-950">
            {category.name} Catalog
          </h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {categoryProducts.length} {categoryProducts.length === 1 ? 'listing' : 'listings'}
          </span>
        </div>

        {categoryProducts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center">
            <p className="font-display text-lg font-bold text-slate-950">
              New {category.name} packages launching soon
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              Need a custom order in {category.name} right now? Message our team directly or request a tailored quote.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              {isAdmin && onAdminAction && (
                <button
                  type="button"
                  onClick={() =>
                    onAdminAction({
                      kind: 'add-product',
                      categorySlug: category.slug,
                      categoryName: category.name,
                    })
                  }
                  className="rounded-lg bg-sky-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-700"
                >
                  + Add Product to {category.name}
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
              >
                Get Custom Quote
              </button>
            </div>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categoryProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                isAdmin={isAdmin}
                onAdminAction={onAdminAction}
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
      <div className="mt-14 border-t border-slate-200 pt-8">
        <h3 className="font-display text-base font-bold text-slate-950">Explore Other Categories</h3>
        <div className="mt-4 flex flex-wrap gap-2.5">
          {allCategories
            .filter((c) => c.slug !== category.slug && c.slug !== 'demo-websites')
            .map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onNavigate(`/${c.slug}`)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-500 hover:text-sky-700"
              >
                {c.name}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
};
