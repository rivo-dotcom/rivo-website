import { FileDown, Plus, Search } from 'lucide-react';
import { formatInr, RIVO_CATEGORIES, RivoCategory, RivoProduct } from '../types/rivo';
import { ProductVisual } from './ProductVisual';

export type SortOption = 'featured' | 'price-asc' | 'price-desc';

interface CatalogSectionProps {
  products: RivoProduct[];
  loading: boolean;
  activeCategory: RivoCategory | 'All';
  searchQuery: string;
  sortBy: SortOption;
  onCategoryChange: (cat: RivoCategory | 'All') => void;
  onSearchChange: (q: string) => void;
  onSortChange: (sort: SortOption) => void;
  onSelectProduct: (product: RivoProduct) => void;
  onQuickAdd: (product: RivoProduct) => void;
  onOpenAttachment: () => void;
}

export function CatalogSection({
  products,
  loading,
  activeCategory,
  searchQuery,
  sortBy,
  onCategoryChange,
  onSearchChange,
  onSortChange,
  onSelectProduct,
  onQuickAdd,
  onOpenAttachment,
}: CatalogSectionProps) {
  const categories: (RivoCategory | 'All')[] = ['All', ...RIVO_CATEGORIES];

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = products
    .filter((item) => {
      if (activeCategory !== 'All' && item.category !== activeCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery) ||
        item.summary.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return a.priceInr - b.priceInr;
      if (sortBy === 'price-desc') return b.priceInr - a.priceInr;
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      return 0;
    });

  return (
    <section id="catalog" className="bg-white py-14 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* Section header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
              Rivo Catalog
            </h2>
            <p className="mt-1.5 text-sm sm:text-[15px] text-slate-600">
              Select a package or hardware unit to choose variants and add to your cart.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenAttachment}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800 transition-colors whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Shareable Rate Card</span>
            </button>
            <span className="text-slate-300" aria-hidden="true">
              |
            </span>
            <p className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
              Showing {filtered.length} of {products.length} listings
            </p>
          </div>
        </div>

        {/* Category segmented controls + search & sort */}
        <div className="mt-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200/80">
          <div
            role="tablist"
            aria-label="Filter catalog by category"
            className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto"
          >
            {categories.map((cat) => {
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onCategoryChange(cat)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                    isSelected
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search services or gear..."
                aria-label="Search Rivo catalog"
                className="w-full sm:w-56 pl-9 pr-3 py-2 text-sm text-slate-900 bg-white border border-slate-200 rounded-lg placeholder:text-slate-400 focus:border-sky-600 focus:outline-none min-h-[40px]"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              aria-label="Sort products"
              className="px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none min-h-[40px]"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>

        {/* Loading skeleton state */}
        {loading ? (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 overflow-hidden bg-white animate-pulse"
              >
                <div className="aspect-[4/3] bg-slate-100" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-28 bg-slate-100 rounded" />
                  <div className="h-5 w-4/5 bg-slate-100 rounded" />
                  <div className="h-4 w-full bg-slate-100 rounded" />
                  <div className="pt-3 flex justify-between items-center">
                    <div className="h-5 w-20 bg-slate-100 rounded" />
                    <div className="h-9 w-24 bg-slate-100 rounded-lg" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-12 py-16 px-6 text-center border border-slate-200 rounded-xl bg-slate-50/70">
            <p className="font-display text-lg font-semibold text-slate-900">
              No matching offerings found
            </p>
            <p className="mt-1 text-sm text-slate-600">
              Try clearing your search term or switching back to all categories.
            </p>
            <button
              type="button"
              onClick={() => {
                onCategoryChange('All');
                onSearchChange('');
              }}
              className="mt-5 inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-slate-950 hover:bg-sky-700 rounded-lg transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((product) => (
              <article
                key={product.id}
                className="group flex flex-col rounded-xl border border-slate-200 bg-white overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
              >
                {/* 4:3 Uniform Media Slot */}
                <button
                  type="button"
                  onClick={() => onSelectProduct(product)}
                  className="block w-full aspect-[4/3] text-left focus:outline-none"
                  aria-label={`Inspect ${product.title}`}
                >
                  <ProductVisual
                    imageUrl={product.imageUrl}
                    visualKey={product.visualKey}
                    title={product.title}
                    category={product.category}
                  />
                </button>

                {/* Identical Field Order Across All Cards */}
                <div className="flex-1 flex flex-col p-5">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <span className="uppercase tracking-wider text-slate-500">
                      {product.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{product.deliveryEstimate}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="mt-2 text-left"
                  >
                    <h3 className="font-display text-[17px] font-semibold text-slate-950 group-hover:text-sky-700 transition-colors leading-snug">
                      {product.title}
                    </h3>
                  </button>

                  <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
                    {product.summary}
                  </p>

                  <div className="mt-auto pt-5 flex items-center justify-between gap-3 border-t border-slate-100 mt-5">
                    <div>
                      <span className="block text-[11px] font-medium text-slate-400">
                        Starting from
                      </span>
                      <span className="font-display text-lg font-bold text-slate-950 tabular-nums">
                        {formatInr(product.priceInr)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectProduct(product)}
                        className="px-3 py-2 text-xs font-semibold text-slate-700 hover:text-slate-950 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickAdd(product)}
                        className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                        aria-label={`Add ${product.title} to cart`}
                      >
                        <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Add</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
