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
  categories,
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
      return (best.length > 0 ? best : products).slice(0, 8);
    }
    if (productTab === 'latest') {
      return [...products]
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0))
        .slice(0, 8);
    }
    const feat = products.filter((p) => p.featured);
    return (feat.length > 0 ? feat : products).slice(0, 8);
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

  // Render hero headline with highlighted keyword matching uploaded template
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
          1. HERO SECTION — Dark Midnight-Navy Esports & Digital Studio Banner
         ===================================================================== */}
      <section className="relative overflow-hidden border-b border-slate-800/80">
        <div className="absolute inset-0">
          <img
            src={settings.heroBannerUrl}
            alt="RIVO Gaming and Digital Studio Hero"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover object-center opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070D19] via-[#070D19]/88 to-[#070D19]/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#070D19] via-transparent to-[#070D19]/40" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.22em] text-sky-400 uppercase">
              {settings.heroKicker}
            </p>

            <h1 className="mt-3 font-display text-4xl font-black italic leading-[1.03] tracking-tight text-white uppercase sm:text-5xl lg:text-6xl">
              {headlineParts.before}
              {headlineParts.match && (
                <span className="text-sky-400">{headlineParts.match}</span>
              )}
              {headlineParts.after}
            </h1>

            <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {settings.heroSubtitle}
            </p>

            {/* Primary CTA Buttons */}
            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('/products')}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-6 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/25 transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                Explore Catalog
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/demo-websites')}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-600/90 bg-[#0E172A]/85 px-6 py-3.5 text-sm font-bold text-white backdrop-blur-sm transition-colors hover:border-sky-400 hover:text-sky-300 whitespace-nowrap"
              >
                Demo Websites (₹2,000+)
                <ExternalLink className="h-4 w-4" />
              </button>
            </div>

            {/* 3 Hero Trust Markers matching template */}
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-slate-800/80 pt-6 text-xs font-semibold text-slate-300">
              <span className="inline-flex items-center gap-2">
                <Zap className="h-4 w-4 text-sky-400" />
                High Performance
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-sky-400" />
                Verified UPI &amp; Secure Delivery
              </span>
              <span className="inline-flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-sky-400" />
                Creators &amp; Gamers Choice
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. SHOP BY CATEGORY — Dynamic Category Tiles
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Shop by Category
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Dedicated storefronts for digital products, creative services, and pro gaming gear.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/products')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 transition-colors hover:text-sky-300 whitespace-nowrap shrink-0"
          >
            View All <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {categories.slice(0, 12).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate(`/${cat.slug}`)}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-800/90 bg-[#0E172A] p-2.5 text-left transition-all hover:border-sky-500/60 hover:bg-[#132038]"
            >
              <div className="aspect-[16/10] w-full overflow-hidden rounded-lg bg-slate-950">
                <img
                  src={cat.imageUrl}
                  alt={cat.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="mt-2.5 truncate text-center font-display text-xs font-bold text-slate-100 group-hover:text-sky-300">
                {cat.name}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* =====================================================================
          3. FEATURED PRODUCTS & SERVICES — Interactive Underline Tabs
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              {settings.featuredHeading || 'Featured Products & Services'}
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              {settings.featuredSubheading}
            </p>
          </div>

          <div className="flex items-center gap-6 border-b border-slate-800 sm:border-none">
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
                className={`pb-2 text-xs font-bold tracking-wide transition-colors whitespace-nowrap sm:text-sm ${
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

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
          4. DUAL PROMOTIONAL BANNERS — Matching Uploaded Template
         ===================================================================== */}
      {settings.showPromo && (promoLeft || promoRight) && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-2">
            {[promoLeft, promoRight].filter(Boolean).map((banner) => {
              if (!banner) return null;
              const isViolet = banner.accent === 'violet';
              return (
                <div
                  key={banner.id}
                  className="group relative flex min-h-[210px] items-center overflow-hidden rounded-2xl border border-slate-800 bg-[#0E172A]"
                >
                  <img
                    src={banner.imageUrl}
                    alt={banner.title}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 h-full w-full object-cover object-center opacity-70 transition-transform duration-500 group-hover:scale-105"
                  />
                  <div
                    className={`absolute inset-0 ${
                      isViolet
                        ? 'bg-gradient-to-r from-[#1A0D2E]/95 via-[#0E172A]/82 to-transparent'
                        : 'bg-gradient-to-r from-[#07162C]/95 via-[#0E172A]/82 to-transparent'
                    }`}
                  />
                  <div className="relative z-10 max-w-sm p-6 sm:p-8">
                    <p
                      className={`text-[11px] font-bold tracking-[0.18em] uppercase ${
                        isViolet ? 'text-fuchsia-400' : 'text-sky-400'
                      }`}
                    >
                      {banner.kicker}
                    </p>
                    <h3 className="mt-2 font-display text-2xl font-black italic tracking-tight text-white uppercase sm:text-3xl">
                      {banner.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-300 sm:text-sm">{banner.subtitle}</p>
                    <button
                      type="button"
                      onClick={() => onNavigate(banner.ctaPath)}
                      className={`mt-5 inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-bold transition-colors ${
                        isViolet
                          ? 'bg-fuchsia-500 text-white hover:bg-fuchsia-400'
                          : 'bg-sky-500 text-slate-950 hover:bg-sky-400'
                      }`}
                    >
                      {banner.ctaLabel}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* =====================================================================
          5. FEATURED DEMO WEBSITES — ₹2,000 Standard / ₹3,000 Flagship
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-sky-400 uppercase">
              Ready-To-Launch Storefronts
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-white sm:text-2xl">
              Featured Demo Websites
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/demo-websites')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap"
          >
            See All Demos <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {demos.slice(0, 4).map((demo) => (
            <div
              key={demo.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0E172A] transition-colors hover:border-sky-500/50"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-slate-950">
                <img
                  src={demo.imageUrl}
                  alt={demo.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="text-[11px] font-semibold tracking-wider text-sky-400 uppercase">
                  {demo.niche}
                </p>
                <h3 className="mt-1 font-display text-base font-bold text-white">{demo.title}</h3>
                <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
                  {demo.summary}
                </p>
                <div className="mt-auto flex items-center justify-between gap-2 pt-4">
                  <span className="font-display text-lg font-extrabold text-white tabular-nums">
                    {formatInr(demo.startingPriceInr)}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('/demo-websites')}
                      className="rounded-lg border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-400 hover:text-white"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      onClick={() => onBuyDemo(demo)}
                      className="rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
                    >
                      Buy Now
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          6. GAMING & CREATOR BUNDLES — 3-Column Feature Row matching template
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Gaming &amp; Creator Bundles
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              Save up to 25% with curated hardware and digital creator kits.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/gaming-equipment')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300 whitespace-nowrap"
          >
            View All <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {bundleProducts.map((bundle) => (
            <div
              key={bundle.id}
              className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0E172A] p-5"
            >
              <h3 className="font-display text-base font-bold text-white">{bundle.title}</h3>
              <p className="mt-1 line-clamp-1 text-xs text-slate-400">{bundle.summary}</p>
              <div className="my-4 aspect-[16/9] overflow-hidden rounded-lg bg-[#081020]">
                <img
                  src={bundle.imageUrl}
                  alt={bundle.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="mt-auto flex items-center justify-between gap-3">
                <div className="flex items-baseline gap-2">
                  <span className="font-display text-xl font-extrabold text-white tabular-nums">
                    {formatInr(bundle.priceInr)}
                  </span>
                  {bundle.regularPriceInr > bundle.priceInr && (
                    <span className="font-mono text-xs text-slate-500 line-through tabular-nums">
                      {formatInr(bundle.regularPriceInr)}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onQuickAddProduct(bundle)}
                  className="rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                >
                  Add to Cart
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          7. WHAT CUSTOMERS SAY — Verified Reviews
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            What Customers Say
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/products')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
          >
            Browse Catalog <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {reviews.slice(0, 3).map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-slate-800 bg-[#0E172A] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold text-white">{rev.customerName}</p>
                  <p className="text-xs text-slate-400">{rev.customerRole}</p>
                </div>
                <div className="flex items-center gap-0.5 text-amber-400">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-amber-400" />
                  ))}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                &ldquo;{rev.comment}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          8. 4-PILLAR TRUST STRIP — Matching Uploaded Template
         ===================================================================== */}
      <section className="border-y border-slate-800/80 bg-[#0B1426]">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-white">Free India Shipping</p>
              <p className="text-xs text-slate-400">
                On gear orders over {formatInr(settings.freeShippingThresholdInr)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-white">Easy Replacements</p>
              <p className="text-xs text-slate-400">10-day hardware warranty support</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-white">Verified Payments</p>
              <p className="text-xs text-slate-400">UPI, Bank Transfer, COD &amp; Razorpay</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-white">Direct Human Support</p>
              <p className="text-xs text-slate-400">WhatsApp &amp; Live Support Tickets</p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          9. FAQ PREVIEW & SUPPORT BAND
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold tracking-[0.2em] text-sky-400 uppercase">
              Why Choose RIVO
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
              One verified marketplace for gear, websites, and creator assets.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Every order is tracked from payment verification to final delivery, backed by real human support on WhatsApp and live ticket tracking.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/support')}
                className="rounded-lg bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
              >
                Open Support Center
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/faq')}
                className="rounded-lg border border-slate-700 px-5 py-2.5 text-xs font-semibold text-slate-200 hover:border-sky-400"
              >
                View All FAQs
              </button>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {DEFAULT_FAQS.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-800 bg-[#0E172A] p-4 sm:p-5"
              >
                <p className="font-display text-sm font-bold text-white">{item.q}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400 sm:text-sm">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          10. JOIN THE RIVO COMMUNITY — Newsletter Band matching template
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#0E172A]">
          <img
            src={RIVO_PROMO_CONTROLLER_IMAGE}
            alt="Join RIVO Community"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070D19]/95 via-[#070D19]/85 to-[#070D19]/90" />

          <div className="relative z-10 flex flex-col items-start justify-between gap-6 p-7 sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-lg">
              <h2 className="font-display text-2xl font-extrabold text-white">
                Join the RIVO Community
              </h2>
              <p className="mt-1.5 text-sm text-slate-300">
                Get exclusive bundle discounts, new demo website drops, and weekly tournament announcements.
              </p>
            </div>

            {newsletterSaved ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-5 py-3 text-sm font-semibold text-emerald-300">
                <CheckCircle2 className="h-4.5 w-4.5" />
                You&apos;re subscribed to RIVO drops!
              </div>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
              >
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="h-11 flex-1 rounded-lg border border-slate-700 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <button
                  type="submit"
                  className="h-11 rounded-lg bg-sky-500 px-6 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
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
