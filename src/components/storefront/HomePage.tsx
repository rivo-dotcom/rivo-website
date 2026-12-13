import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Headphones,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import { DEFAULT_FAQS, RIVO_PROMO_CONTROLLER_IMAGE } from '../../data/defaultCatalog';
import { createCustomerInquiry } from '../../lib/firebase';
import {
  DemoWebsiteItem,
  formatInr,
  PromoBanner,
  ReviewItem,
  RivoCategoryItem,
  RivoProduct,
  StoreSettings,
} from '../../types/rivo';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  settings: StoreSettings;
  categories: RivoCategoryItem[];
  products: RivoProduct[];
  demos: DemoWebsiteItem[];
  banners: PromoBanner[];
  reviews: ReviewItem[];
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onNavigate: (path: string) => void;
  onSelectProduct: (product: RivoProduct) => void;
  onQuickAddProduct: (product: RivoProduct) => void;
  onBuyDemo: (demo: DemoWebsiteItem) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  settings,
  products,
  demos,
  banners,
  reviews,
  wishlistIds,
  onToggleWishlist,
  onNavigate,
  onSelectProduct,
  onQuickAddProduct,
  onBuyDemo,
}) => {
  const [productTab, setProductTab] = useState<'featured' | 'bestsellers' | 'latest'>('featured');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaved, setNewsletterSaved] = useState(false);

  const displayedProducts = useMemo(() => {
    if (productTab === 'bestsellers') {
      const best = products.filter((p) => p.bestSeller);
      return (best.length > 0 ? best : products).slice(0, 10);
    }
    if (productTab === 'latest') {
      return [...products]
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
        .slice(0, 10);
    }
    const feat = products.filter((p) => p.featured);
    return (feat.length > 0 ? feat : products).slice(0, 10);
  }, [products, productTab]);

  const promoLeft =
    banners.find((b) => b.placement === 'promo-left' && b.active) || banners[0] || null;
  const promoRight =
    banners.find((b) => b.placement === 'promo-right' && b.active) || banners[1] || null;

  const bundleProducts = useMemo(() => {
    const hardwareAndPacks = products.filter(
      (p) =>
        p.id.includes('bundle') ||
        p.id.includes('kit') ||
        p.id.includes('suite') ||
        p.categorySlug === 'gaming-equipment'
    );
    return (hardwareAndPacks.length >= 3 ? hardwareAndPacks : products).slice(0, 3);
  }, [products]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim() || !newsletterEmail.includes('@')) return;
    try {
      await createCustomerInquiry({
        customerName: 'RIVO Community Subscriber',
        businessName: 'Newsletter',
        contactInfo: newsletterEmail.trim(),
        category: 'Newsletter',
        message: 'Subscribed to RIVO exclusive deals, new drops, and gaming news.',
      });
      setNewsletterSaved(true);
      setNewsletterEmail('');
    } catch {
      setNewsletterSaved(true);
    }
  };

  const headlineParts = useMemo(() => {
    const full = settings.heroHeadline || 'PLAY BOLDER. BUILD LOUDER.';
    const hl = settings.heroHighlight || 'BOLDER.';
    const idx = full.toUpperCase().indexOf(hl.toUpperCase());
    if (idx === -1) return { before: full, match: '', after: '' };
    return {
      before: full.slice(0, idx),
      match: full.slice(idx, idx + hl.length),
      after: full.slice(idx + hl.length),
    };
  }, [settings.heroHeadline, settings.heroHighlight]);

  return (
    <div className="bg-[#070D19] text-slate-100">
      {/* =====================================================================
          1. COMPACT HERO BANNER
         ===================================================================== */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="absolute inset-0">
          <img
            src={settings.heroBannerUrl}
            alt="RIVO Gaming and Digital Studio Hero"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-70"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070D19] via-[#070D19]/88 to-[#070D19]/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070D19] via-transparent to-[#070D19]/40" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9 lg:px-8 lg:py-11">
          <div className="max-w-xl">
            <p className="text-[11px] font-bold tracking-[0.2em] text-sky-400 uppercase">
              {settings.heroKicker}
            </p>

            <h1 className="mt-2 font-display text-2xl font-black italic leading-[1.08] tracking-tight text-white uppercase text-balance sm:text-3xl lg:text-[40px]">
              {headlineParts.before}
              {headlineParts.match && (
                <span className="text-sky-400">{headlineParts.match}</span>
              )}
              {headlineParts.after}
            </h1>

            <p className="mt-2.5 max-w-lg text-xs leading-relaxed text-slate-300 sm:text-sm">
              {settings.heroSubtitle}
            </p>

            {/* Compact Primary CTA Buttons */}
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('/products')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-md shadow-sky-500/20 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                Explore Catalog
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/demo-websites')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600/90 bg-[#0E172A]/85 px-4 py-2 text-xs font-bold text-white backdrop-blur-sm transition-colors hover:border-sky-400 hover:text-sky-300 whitespace-nowrap"
              >
                Demo Websites (₹2,000+)
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Compact Trust Markers */}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-800/80 pt-3.5 text-[11px] font-semibold text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-3.5 w-3.5 text-sky-400" />
                High Performance
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
                Verified UPI &amp; Secure Delivery
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                Creators &amp; Gamers Choice
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. FEATURED PRODUCTS & SERVICES — Compact 5-Column Grid
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 pt-7 pb-5 sm:px-6 lg:px-8">
        <div className="mb-4 flex flex-col justify-between gap-2.5 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              {settings.featuredHeading || 'Featured Products & Services'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {settings.featuredSubheading}
            </p>
          </div>

          <div className="flex items-center gap-5 border-b border-slate-800 sm:border-none">
            {(
              [
                ['featured', 'Featured'],
                ['bestsellers', 'Best Sellers'],
                ['latest', 'Latest'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setProductTab(key)}
                className={`pb-1.5 text-xs font-bold tracking-wide transition-colors whitespace-nowrap ${
                  productTab === key
                    ? 'border-b-2 border-sky-400 text-sky-400'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {displayedProducts.map((product) => (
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
      </section>

      {/* =====================================================================
          3. DUAL PROMOTIONAL BANNERS — Compact Aligned Pair
         ===================================================================== */}
      {settings.showPromo && (promoLeft || promoRight) && (
        <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
          <div className="grid gap-3.5 md:grid-cols-2">
            {[promoLeft, promoRight].filter(Boolean).map((banner) => {
              if (!banner) return null;
              const isViolet = banner.accent === 'violet';
              return (
                <div
                  key={banner.id}
                  className="group relative flex min-h-[132px] items-center overflow-hidden rounded-xl border border-slate-800 bg-[#0E172A] sm:min-h-[148px]"
                >
                  <img
                    src={banner.imageUrl}
                    alt={banner.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover object-center opacity-65 transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className={`absolute inset-0 ${
                      isViolet
                        ? 'bg-gradient-to-r from-[#1A0D2E]/95 via-[#0E172A]/82 to-transparent'
                        : 'bg-gradient-to-r from-[#07162C]/95 via-[#0E172A]/82 to-transparent'
                    }`}
                  />
                  <div className="relative z-10 max-w-sm p-4 sm:p-5">
                    <p
                      className={`text-[10px] font-bold tracking-[0.18em] uppercase ${
                        isViolet ? 'text-fuchsia-400' : 'text-sky-400'
                      }`}
                    >
                      {banner.kicker}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-black italic tracking-tight text-white uppercase sm:text-xl">
                      {banner.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-300">{banner.subtitle}</p>
                    <button
                      type="button"
                      onClick={() => onNavigate(banner.ctaPath)}
                      className={`mt-3 inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-[11px] font-bold transition-colors ${
                        isViolet
                          ? 'bg-fuchsia-500 text-white hover:bg-fuchsia-400'
                          : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      }`}
                    >
                      {banner.ctaLabel}
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =====================================================================
          4. FEATURED DEMO WEBSITES — Compact 4-Column Row
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold tracking-[0.18em] text-sky-400 uppercase">
              Ready-To-Launch Storefronts
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-white sm:text-xl">
              Featured Demo Websites
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/demo-websites')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap"
          >
            See All Demos <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {demos.slice(0, 4).map((demo) => (
            <div
              key={demo.id}
              className="flex flex-col overflow-hidden rounded-lg border border-slate-800 bg-[#0E172A] transition-colors hover:border-sky-500/50"
            >
              <div className="aspect-[16/9] w-full overflow-hidden bg-slate-950">
                <img
                  src={demo.imageUrl}
                  alt={demo.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col p-3">
                <p className="truncate text-[10px] font-semibold tracking-wider text-sky-400 uppercase">
                  {demo.niche}
                </p>
                <h3 className="mt-0.5 line-clamp-1 font-display text-sm font-bold text-white">
                  {demo.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-400">
                  {demo.summary}
                </p>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                  <span className="font-display text-sm font-extrabold text-white tabular-nums sm:text-base">
                    {formatInr(demo.startingPriceInr)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('/demo-websites')}
                      className="rounded-md border border-slate-700 px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-sky-400 hover:text-white"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onBuyDemo(demo)}
                      className="rounded-md bg-sky-500 px-2.5 py-1 text-[11px] font-bold text-slate-950 hover:bg-sky-400"
                    >
                      Buy
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          5. GAMING & CREATOR BUNDLES — Compact 3-Column Feature Row
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              Gaming &amp; Creator Bundles
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Save up to 25% with curated hardware and digital creator kits.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/gaming-equipment')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap"
          >
            View All <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {bundleProducts.map((bundle) => {
            const isUnavailable = bundle.stockCount === 0;
            return (
              <div
                key={bundle.id}
                className="flex items-center gap-3.5 overflow-hidden rounded-lg border border-slate-800 bg-[#0E172A] p-3 transition-colors hover:border-sky-500/40"
              >
                <button
                  type="button"
                  onClick={() => onSelectProduct(bundle)}
                  className="h-24 w-28 shrink-0 overflow-hidden rounded-md bg-[#081020] sm:h-24 sm:w-32"
                >
                  <img
                    src={bundle.imageUrl}
                    alt={bundle.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                  />
                </button>
                <div className="flex min-w-0 flex-1 flex-col">
                  <button
                    type="button"
                    onClick={() => onSelectProduct(bundle)}
                    className="line-clamp-1 text-left font-display text-sm font-bold text-white hover:text-sky-300"
                  >
                    {bundle.title}
                  </button>
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">{bundle.summary}</p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-sm font-extrabold text-white tabular-nums sm:text-base">
                        {formatInr(bundle.priceInr)}
                      </span>
                      {bundle.regularPriceInr > bundle.priceInr && (
                        <span className="font-mono text-[10px] text-slate-500 line-through tabular-nums">
                          {formatInr(bundle.regularPriceInr)}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      disabled={isUnavailable}
                      onClick={() => onQuickAddProduct(bundle)}
                      className={`rounded-md px-3 py-1.5 text-[11px] font-bold transition-colors whitespace-nowrap ${
                        isUnavailable
                          ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                          : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      }`}
                    >
                      {isUnavailable ? 'Unavailable' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          6. WHAT CUSTOMERS SAY — Compact Reviews
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
        <div className="mb-3.5 flex items-end justify-between gap-4">
          <h2 className="font-display text-lg font-bold text-white sm:text-xl">
            What Customers Say
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/products')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            Browse Catalog <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          {reviews.slice(0, 3).map((rev) => (
            <div
              key={rev.id}
              className="rounded-lg border border-slate-800 bg-[#0E172A] p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-xs font-bold text-white">{rev.customerName}</p>
                  <p className="text-[11px] text-slate-400">{rev.customerRole}</p>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3 w-3 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                &ldquo;{rev.comment}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          7. 4-PILLAR TRUST STRIP — Compact Bar
         ===================================================================== */}
      <section className="mt-3 border-y border-slate-800/80 bg-[#0B1426]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-4 px-4 py-5 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <Truck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-bold text-white">Free India Shipping</p>
              <p className="truncate text-[11px] text-slate-400">
                Orders over {formatInr(settings.freeShippingThresholdInr)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <RefreshCw className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-bold text-white">Easy Replacements</p>
              <p className="truncate text-[11px] text-slate-400">10-day hardware warranty</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-bold text-white">Verified Payments</p>
              <p className="truncate text-[11px] text-slate-400">UPI, Bank, COD &amp; Razorpay</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
              <Headphones className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-xs font-bold text-white">Direct Human Support</p>
              <p className="truncate text-[11px] text-slate-400">WhatsApp &amp; Live Tickets</p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          8. COMPACT FAQ PREVIEW & SUPPORT BAND
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-[10px] font-bold tracking-[0.18em] text-sky-400 uppercase">
              Why Choose RIVO
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-white sm:text-xl">
              One verified marketplace for gear, websites, and creator assets.
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">
              Every order is tracked from payment verification to final delivery, backed by real human support on WhatsApp and live ticket tracking.
            </p>
            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('/support')}
                className="rounded-md bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
              >
                Open Support Center
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/faq')}
                className="rounded-md border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-sky-400"
              >
                View All FAQs
              </button>
            </div>
          </div>

          <div className="space-y-2.5 lg:col-span-7">
            {DEFAULT_FAQS.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-slate-800 bg-[#0E172A] p-3.5"
              >
                <p className="font-display text-xs font-bold text-white sm:text-sm">{item.q}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          9. COMPACT COMMUNITY NEWSLETTER BAND
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-xl border border-slate-800 bg-[#0E172A]">
          <img
            src={RIVO_PROMO_CONTROLLER_IMAGE}
            alt="Join RIVO Community"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070D19]/95 via-[#070D19]/85 to-[#070D19]/90" />

          <div className="relative z-10 flex flex-col items-start justify-between gap-4 p-5 sm:p-6 lg:flex-row lg:items-center">
            <div className="max-w-lg">
              <h2 className="font-display text-lg font-extrabold text-white sm:text-xl">
                Join the RIVO Community
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                Get exclusive bundle discounts, new demo website drops, and weekly tournament announcements.
              </p>
            </div>

            {newsletterSaved ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                You&apos;re subscribed to RIVO drops!
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex w-full max-w-md flex-col gap-2 sm:flex-row"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="h-9 flex-1 rounded-lg border border-slate-700 bg-white px-3.5 text-xs text-slate-900 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-9 rounded-lg bg-sky-500 px-5 text-xs font-bold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                >
                  Subscribe
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
