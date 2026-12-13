import { Check, ShoppingBag, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatInr, ProductVariant, RivoProduct } from '../types/rivo';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: RivoProduct | null;
  onClose: () => void;
  onAddToCart: (product: RivoProduct, variant: ProductVariant) => void;
}

export function ProductDetailModal({ product, onClose, onAddToCart }: ProductDetailModalProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useEffect(() => {
    setSelectedIndex(0);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, onClose]);

  if (!product) return null;

  const variants =
    product.variants && product.variants.length > 0
      ? product.variants
      : [{ label: 'Standard', priceDeltaInr: 0 }];
  const activeVariant = variants[selectedIndex] ?? variants[0];
  const computedPrice = product.priceInr + (activeVariant?.priceDeltaInr ?? 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute top-4 right-4 z-10 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/95 border border-slate-200 text-slate-600 hover:text-slate-950 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left gallery column */}
          <div className="md:col-span-6 bg-slate-50 border-b md:border-b-0 md:border-r border-slate-200 flex items-center justify-center">
            <div className="w-full aspect-[4/3] md:aspect-auto md:h-full min-h-[260px]">
              <ProductVisual
                imageUrl={product.imageUrl}
                visualKey={product.visualKey}
                title={product.title}
                category={product.category}
              />
            </div>
          </div>

          {/* Right contiguous purchase module */}
          <div className="md:col-span-6 p-6 sm:p-8 flex flex-col">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="uppercase tracking-wider">{product.category}</span>
              <span aria-hidden="true">·</span>
              <span>{product.deliveryEstimate}</span>
              <span aria-hidden="true">·</span>
              <span>{product.itemType === 'physical' ? 'Physical Hardware' : 'Digital Service'}</span>
            </div>

            <h2
              id="pdp-title"
              className="mt-2.5 font-display text-2xl font-bold tracking-tight text-slate-950 leading-snug pr-8"
            >
              {product.title}
            </h2>

            <div className="mt-3 font-display text-2xl font-bold text-slate-950 tabular-nums">
              {formatInr(computedPrice)}
            </div>

            <p className="mt-3 text-sm text-slate-600 leading-relaxed">{product.summary}</p>

            {/* Variant / Tier Selector */}
            <div className="mt-6">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Select Option
              </label>
              <div className="mt-2.5 space-y-2">
                {variants.map((variant, idx) => {
                  const isActive = idx === selectedIndex;
                  return (
                    <button
                      key={variant.label}
                      type="button"
                      onClick={() => setSelectedIndex(idx)}
                      className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg border text-sm transition-colors ${
                        isActive
                          ? 'border-sky-600 bg-sky-50/70 text-slate-950 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <span>{variant.label}</span>
                      <span className="tabular-nums text-xs font-medium text-slate-600">
                        {variant.priceDeltaInr > 0
                          ? `+${formatInr(variant.priceDeltaInr)}`
                          : 'Included'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Deliverables / Specifications */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {product.itemType === 'physical' ? 'Hardware Specifications' : 'What is included'}
              </h3>
              <ul className="mt-3 space-y-2">
                {product.deliverables.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <Check
                      className="w-4 h-4 text-sky-600 shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Primary Add to Cart Action */}
            <div className="mt-8 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  onAddToCart(product, activeVariant);
                  onClose();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors min-h-[46px]"
              >
                <ShoppingBag className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Add to Cart — {formatInr(computedPrice)}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
