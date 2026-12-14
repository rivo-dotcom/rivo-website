import React from 'react';
import { Edit3, Heart, IndianRupee, ShoppingCart, Star } from 'lucide-react';
import { formatInr, RivoProduct } from '../../types/rivo';
import { ProductVisual } from '../ProductVisual';
import { AdminQuickAction } from './AdminQuickManage';

interface ProductCardProps {
  product: RivoProduct;
  isWishlisted: boolean;
  isAdmin?: boolean;
  onAdminAction?: (action: AdminQuickAction) => void;
  onToggleWishlist: (productId: string) => void;
  onSelect: (product: RivoProduct) => void;
  onQuickAdd: (product: RivoProduct) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted,
  isAdmin = false,
  onAdminAction,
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
    <article className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-400 hover:shadow-md">
      {/* 4:3 Media Area */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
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
            className={`h-full w-full transition-transform duration-500 group-hover:scale-105 ${
              isUnavailable ? 'opacity-55 grayscale-[35%]' : ''
            }`}
          />
        </button>

        {/* Wishlist Action */}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-md transition-colors ${
            isWishlisted
              ? 'border-rose-500 bg-rose-500 text-white'
              : 'border-slate-200/90 bg-white/90 text-slate-600 hover:border-rose-400 hover:text-rose-500'
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

        {isUnavailable ? (
          <span className="absolute left-2.5 top-2.5 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">
            Unavailable
          </span>
        ) : hasDiscount && discountPct >= 5 ? (
          <span className="absolute left-2.5 top-2.5 rounded-md bg-sky-600 px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
            -{discountPct}%
          </span>
        ) : null}
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col p-4">
        <p className="text-[11px] font-semibold tracking-wider text-sky-700 uppercase">
          {product.category}
        </p>

        <button
          type="button"
          onClick={() => onSelect(product)}
          className="mt-1 line-clamp-2 text-left font-display text-[15px] font-bold leading-snug text-slate-950 transition-colors group-hover:text-sky-700"
        >
          {product.title}
        </button>

        {/* Rating & Delivery Row */}
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1 font-semibold text-amber-500 tabular-nums">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            {product.rating.toFixed(1)}
          </span>
          <span className="tabular-nums text-slate-400">({product.reviewCount})</span>
          <span className="text-slate-300">·</span>
          <span className="truncate text-slate-500">{product.deliveryEstimate}</span>
        </div>

        {/* Price + Quick Add Row */}
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div className="min-w-0">
            {hasDiscount && (
              <p className="font-mono text-xs text-slate-400 line-through tabular-nums">
                {formatInr(product.regularPriceInr)}
              </p>
            )}
            <p className="font-display text-lg font-extrabold text-slate-950 tabular-nums">
              {formatInr(product.priceInr)}
            </p>
          </div>

          <button
            type="button"
            disabled={isUnavailable}
            onClick={() => onQuickAdd(product)}
            aria-label={isUnavailable ? `${product.title} unavailable` : `Add ${product.title} to cart`}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors ${
              isUnavailable
                ? 'cursor-not-allowed bg-slate-200 text-slate-400'
                : 'bg-slate-950 text-white hover:bg-sky-600'
            }`}
          >
            <ShoppingCart className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Admin-only Quick Manage Strip */}
        {isAdmin && onAdminAction && (
          <div className="mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5 text-[11px]">
            <button
              type="button"
              onClick={() => onAdminAction({ kind: 'edit-product', product })}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-slate-200 bg-slate-50 py-1 font-semibold text-slate-700 hover:border-sky-400 hover:text-sky-700"
            >
              <Edit3 className="h-3 w-3" /> Quick Edit
            </button>
            <button
              type="button"
              onClick={() => onAdminAction({ kind: 'quick-price-product', product })}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-md border border-sky-200 bg-sky-50 py-1 font-semibold text-sky-800 hover:bg-sky-100"
            >
              <IndianRupee className="h-3 w-3" /> Price
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
