import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Heart,
  Package,
  ShieldCheck,
  ShoppingCart,
  Star,
  X,
} from 'lucide-react';
import { submitCustomerReview } from '../lib/firebase';
import { formatInr, ReviewItem, RivoProduct } from '../types/rivo';
import { ProductVisual } from './ProductVisual';

interface ProductDetailModalProps {
  product: RivoProduct | null;
  reviews: ReviewItem[];
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onClose: () => void;
  onAddToCart: (product: RivoProduct, variantLabel: string, unitPriceInr: number) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  product,
  reviews,
  isWishlisted,
  onToggleWishlist,
  onClose,
  onAddToCart,
}) => {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [revName, setRevName] = useState('');
  const [revRole, setRevRole] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revSaved, setRevSaved] = useState(false);

  const productReviews = useMemo(
    () => (product ? reviews.filter((r) => r.productId === product.id) : []),
    [product, reviews]
  );

  if (!product) return null;

  const gallery =
    product.galleryImages && product.galleryImages.length > 0
      ? product.galleryImages
      : [product.imageUrl];
  const currentImg = gallery[activeImageIdx] || product.imageUrl;

  const variants =
    product.variants.length > 0 ? product.variants : [{ label: 'Standard', priceDeltaInr: 0 }];
  const chosenVariant = variants[selectedVariantIdx] || variants[0];
  const effectivePrice = product.priceInr + (chosenVariant?.priceDeltaInr || 0);
  const regularPrice = product.regularPriceInr + (chosenVariant?.priceDeltaInr || 0);
  const isOutOfStock = product.stockCount === 0;

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (revName.trim().length < 2 || revComment.trim().length < 5) return;
    try {
      await submitCustomerReview({
        productId: product.id,
        customerName: revName,
        customerRole: revRole || 'RIVO Customer',
        rating: revRating,
        comment: revComment,
      });
      setRevSaved(true);
      setRevName('');
      setRevRole('');
      setRevComment('');
    } catch {
      // ignore error silently
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
    >
      <div className="relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product details"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-600 shadow-xs hover:border-sky-600 hover:text-slate-950"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="overflow-y-auto p-5 sm:p-7">
          <div className="grid gap-7 lg:grid-cols-12">
            {/* Gallery Column */}
            <div className="lg:col-span-6">
              <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <ProductVisual
                  imageUrl={currentImg}
                  visualKey={product.visualKey}
                  title={product.title}
                  className="h-full w-full"
                />
              </div>

              {gallery.length > 1 && (
                <div className="mt-3 flex gap-2 overflow-x-auto">
                  {gallery.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImageIdx(i)}
                      className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border ${
                        activeImageIdx === i ? 'border-sky-600 ring-2 ring-sky-600/20' : 'border-slate-200 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${product.title} ${i + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Specs Table */}
              {product.specifications && product.specifications.length > 0 && (
                <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-bold tracking-wider text-sky-700 uppercase">
                    Specifications
                  </p>
                  <dl className="mt-2.5 divide-y divide-slate-200 text-xs">
                    {product.specifications.map((s, idx) => (
                      <div key={idx} className="flex justify-between gap-3 py-2">
                        <dt className="text-slate-500">{s.label}</dt>
                        <dd className="text-right font-semibold text-slate-900">{s.value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>

            {/* Info Column */}
            <div className="flex flex-col lg:col-span-6">
              <p className="text-xs font-bold tracking-[0.18em] text-sky-600 uppercase">
                {product.category}
              </p>
              <h2 className="mt-1.5 pr-8 font-display text-2xl font-extrabold text-slate-950">
                {product.title}
              </h2>

              <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-bold text-amber-600 tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {product.rating.toFixed(1)}
                </span>
                <span className="tabular-nums">({product.reviewCount} reviews)</span>
                <span>·</span>
                <span className="inline-flex items-center gap-1 text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-sky-600" />
                  {product.deliveryEstimate}
                </span>
                {(product.itemType === 'physical' || isOutOfStock) && (
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      isOutOfStock ? 'text-rose-600' : 'text-emerald-600'
                    }`}
                  >
                    <Package className="h-3.5 w-3.5" />
                    {isOutOfStock ? 'Currently Unavailable' : `${product.stockCount} in stock`}
                  </span>
                )}
              </div>

              {/* Price */}
              <div className="mt-4 flex items-baseline gap-3">
                <span className="font-display text-3xl font-black text-slate-950 tabular-nums">
                  {formatInr(effectivePrice)}
                </span>
                {regularPrice > effectivePrice && (
                  <span className="font-mono text-sm text-slate-400 line-through tabular-nums">
                    {formatInr(regularPrice)}
                  </span>
                )}
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">{product.summary}</p>

              {/* Variants */}
              {variants.length > 0 && (
                <div className="mt-5">
                  <p className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                    Select Tier / Edition
                  </p>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {variants.map((v, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSelectedVariantIdx(idx)}
                        className={`rounded-lg border p-2.5 text-left text-xs transition-colors ${
                          selectedVariantIdx === idx
                            ? 'border-sky-600 bg-sky-50 text-slate-950'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <p className="font-bold">{v.label}</p>
                        <p className="mt-0.5 font-mono text-[11px] font-semibold text-sky-700 tabular-nums">
                          {formatInr(product.priceInr + v.priceDeltaInr)}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Deliverables */}
              <div className="mt-5">
                <p className="text-xs font-bold tracking-wider text-slate-700 uppercase">
                  What&apos;s Included
                </p>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {product.deliverables.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {product.digitalDeliveryNote && (
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>{product.digitalDeliveryNote}</span>
                </div>
              )}

              {/* Actions */}
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  disabled={isOutOfStock}
                  onClick={() => {
                    onAddToCart(product, chosenVariant.label, effectivePrice);
                    onClose();
                  }}
                  className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-950 px-6 text-sm font-bold text-white transition-colors hover:bg-sky-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                >
                  <ShoppingCart className="h-4.5 w-4.5" />
                  {isOutOfStock ? 'Currently Unavailable' : `Add to Cart · ${formatInr(effectivePrice)}`}
                </button>
                <button
                  type="button"
                  onClick={() => onToggleWishlist(product.id)}
                  aria-label="Toggle wishlist"
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                    isWishlisted
                      ? 'border-rose-300 bg-rose-50 text-rose-600'
                      : 'border-slate-300 bg-white text-slate-600 hover:border-sky-600 hover:text-sky-700'
                  }`}
                >
                  <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
                </button>
              </div>
              {product.productUrl && /^https?:\/\//i.test(product.productUrl) && (
                <a
                  href={product.productUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-800 transition-colors hover:border-sky-600 hover:text-sky-700"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Product Link / Live Preview
                </a>
              )}
            </div>
          </div>

          {/* Reviews & Submit Review */}
          <div className="mt-8 border-t border-slate-200 pt-6">
            <h3 className="font-display text-lg font-bold text-slate-950">Customer Reviews</h3>
            {productReviews.length > 0 ? (
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {productReviews.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-950">{r.customerName}</span>
                      <span className="text-amber-500">{'★'.repeat(r.rating)}</span>
                    </div>
                    <p className="mt-1.5 text-slate-600">{r.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-500">
                Be the first to share a verified review for this item.
              </p>
            )}

            {revSaved ? (
              <p className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                Thank you! Your review has been submitted for moderation.
              </p>
            ) : (
              <form
                onSubmit={handleReviewSubmit}
                className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-12"
              >
                <input
                  required
                  value={revName}
                  onChange={(e) => setRevName(e.target.value)}
                  placeholder="Your name"
                  className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none sm:col-span-4"
                />
                <input
                  value={revRole}
                  onChange={(e) => setRevRole(e.target.value)}
                  placeholder="Role / City (optional)"
                  className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none sm:col-span-4"
                />
                <select
                  value={revRating}
                  onChange={(e) => setRevRating(Number(e.target.value))}
                  className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-sky-600 focus:outline-none sm:col-span-4"
                >
                  <option value={5}>5 Stars — Excellent</option>
                  <option value={4}>4 Stars — Great</option>
                  <option value={3}>3 Stars — Good</option>
                  <option value={2}>2 Stars — Fair</option>
                  <option value={1}>1 Star — Needs Work</option>
                </select>
                <input
                  required
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Write a brief review (min 5 characters)..."
                  className="h-9 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none sm:col-span-9"
                />
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-slate-950 px-4 text-xs font-bold text-white transition-colors hover:bg-sky-600 sm:col-span-3"
                >
                  Post Review
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
