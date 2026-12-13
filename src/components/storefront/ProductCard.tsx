import React from 'react';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { formatInr, RivoProduct } from '../../types/rivo';
import { ProductVisual } from '../ProductVisual';

interface ProductCardProps {
  product: RivoProduct;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onSelect: (product: RivoProduct) => void;
  onQuickAdd: (product: RivoProduct) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted,
  onToggleWishlist,
  onSelect,
  onQuickAdd,
}) => {
  const hasDiscount = product.regularPriceInr > product.priceInr;
  const discountPct = hasDiscount
    ? Math.round(((product.regularPriceInr - product.priceInr) / product.regularPriceInr) * 100)
    : 0;
  const isUnavailable = product.stockCount === 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-lg border border-slate-800/90 bg-[#0E172A] transition-all duration-150 hover:-translate-y-0.5 hover:border-sky-500/50 hover:bg-[#111C33]">
      {/* Compact 16:10 Media Area */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#091120]">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="block h-full w-full text-left"
          aria-label={`View ${product.title}`}
        >
          <ProductVisual
            imageUrl={product.imageUrl}
            visualKey={product.visualKey}
            title={product.title}
            className={`h-full w-full transition-transform duration-300 group-hover:scale-105 ${
              isUnavailable ? 'opacity-55 grayscale-[35%]' : ''
            }`}
          />
        </button>

        {/* Wishlist Action */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-md border backdrop-blur-md transition-colors ${
            isWishlisted
              ? 'border-rose-400/60 bg-rose-500/20 text-rose-400'
              : 'border-slate-700/80 bg-slate-950/70 text-slate-300 hover:border-slate-500 hover:text-white'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-rose-400' : ''}`} />
        </button>

        {isUnavailable ? (
          <span className="absolute left-2 top-2 rounded bg-rose-600/95 px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">
            Unavailable
          </span>
        ) : hasDiscount && discountPct >= 5 ? (
          <span className="absolute left-2 top-2 rounded bg-sky-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950 tabular-nums">
            -{discountPct}%
          </span>
        ) : null}
      </div>

      {/* Compact Card Body */}
      <div className="flex flex-1 flex-col p-2.5 sm:p-3">
        <p className="truncate text-[10px] font-semibold tracking-wider text-sky-400 uppercase">
          {product.category}
        </p>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-0.5 line-clamp-2 text-left font-display text-[13px] font-bold leading-snug text-white transition-colors group-hover:text-sky-300"
        >
          {product.title}
        </button>

        {/* Rating & Delivery Row */}
        <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-400">
          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-400 tabular-nums">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {product.rating.toFixed(1)}
          </span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="truncate text-slate-400">{product.deliveryEstimate}</span>
        </div>

        {/* Price + Quick Add Row */}
        <div className="mt-auto flex items-end justify-between gap-2 pt-2.5">
          <div className="min-w-0">
            {hasDiscount && (
              <p className="font-mono text-[10px] leading-none text-slate-500 line-through tabular-nums">
                {formatInr(product.regularPriceInr)}
              </p>
            )}
            <p className="mt-0.5 font-display text-sm font-extrabold text-white tabular-nums sm:text-[15px]">
              {formatInr(product.priceInr)}
            </p>
          </div>

          <button
            type="button"
            disabled={isUnavailable}
            onClick={() => onQuickAdd(product)}
            aria-label={isUnavailable ? `${product.title} unavailable` : `Add ${product.title} to cart`}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors ${
              isUnavailable
                ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
};
