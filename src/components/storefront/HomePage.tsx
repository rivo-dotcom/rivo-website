import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  ExternalLink,
  Headphones,
  Instagram,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_FAQS,
  RIVO_JERSEYS_HERO_IMAGE,
  RIVO_PROMO_CONTROLLER_IMAGE,
} from '../../data/defaultCatalog';
import { createCustomerInquiry } from '../../lib/firebase';
import {
  DEFAULT_INSTAGRAM_DISPLAY_NAME,
  DemoWebsiteItem,
  formatInr,
  getSafeInstagramUrl,
  normalizeInstagramUsername,
  PromoBanner,
  ReviewItem,
  RivoCategoryItem,
  RivoProduct,
  StoreSettings,
} from '../../types/rivo';
import { AdminQuickAction } from './AdminQuickManage';
import { ProductCard } from './ProductCard';

interface HomePageProps {
  settings: StoreSettings;
  categories: RivoCategoryItem[];
  products: RivoProduct[];
  demos: DemoWebsiteItem[];
  banners: PromoBanner[];
  reviews: ReviewItem[];
  wishlistIds: string[];
  isAdmin?: boolean;
  onAdminAction?: (action: AdminQuickAction) => void;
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
  banners,
  reviews,
  wishlistIds,
  isAdmin = false,
  onAdminAction,
  onToggleWishlist,
  onNavigate,
  onSelectProduct,
  onQuickAddProduct,
}) => {
  const [productTab, setProductTab] = useState<'featured' | 'bestsellers' | 'latest'>('featured');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterSaved, setNewsletterSaved] = useState(false);

  const heroReferenceCategories = useMemo(() => {
    const active = categories
      .filter((c) => c.active && c.slug !== 'demo-websites')
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    const hasJerseys = active.some((c) => c.slug === 'jerseys');
    if (hasJerseys) return active;
    return [
      ...active,
      {
        id: 'cat-jerseys-ref',
        name: 'Jerseys Shop',
        slug: 'jerseys',
        group: 'gaming' as const,
        tagline: 'Matchday, retro & custom squad kits',
        description: '',
        imageUrl: RIVO_JERSEYS_HERO_IMAGE,
        highlights: [],
        active: true,
        sortOrder: 99,
      },
    ];
  }, [categories]);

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

  const instagramUrl = getSafeInstagramUrl(settings.instagramUrl);
  const instagramUsername = normalizeInstagramUsername(settings.instagramUsername);
  const instagramDisplayName =
    settings.instagramDisplayName?.trim() || DEFAULT_INSTAGRAM_DISPLAY_NAME;

  return (
    <div className="bg-white text-slate-900">
      {/* =====================================================================
          1. HERO SECTION — Clean White & Navy Editorial Banner + Side Offerings
         ===================================================================== */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-slate-50 via-white to-white">
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
            {/* Left: Main Hero Copy & CTAs */}
            <div className="lg:col-span-6">
              <p className="text-xs font-bold tracking-[0.22em] text-sky-600 uppercase">
                {settings.heroKicker}
              </p>

              <h1 className="mt-3 font-display text-4xl font-black italic leading-[1.03] tracking-tight text-slate-950 uppercase sm:text-5xl lg:text-[54px]">
                {headlineParts.before}
                {headlineParts.match && (
                  <span className="text-sky-600">{headlineParts.match}</span>
                )}
                {headlineParts.after}
              </h1>

              <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
                {settings.heroSubtitle}
              </p>

              {/* Primary CTA Buttons */}
              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/products')}
                  className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-sky-600 whitespace-nowrap"
                >
                  Explore Catalog
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/website-development')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-900 transition-colors hover:border-sky-600 hover:text-sky-700 whitespace-nowrap"
                >
                  Website Development
                  <ExternalLink className="h-4 w-4" />
                </button>
              </div>

              {/* 3 Hero Trust Markers */}
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-slate-200 pt-6 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-2">
                  <Zap className="h-4 w-4 text-sky-600" />
                  High Performance
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-sky-600" />
                  Verified UPI &amp; Secure Delivery
                </span>
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-sky-600" />
                  Creators &amp; Gamers Choice
                </span>
              </div>
            </div>

            {/* Right: Compact Side Visual References for All RIVO Offerings */}
            {heroReferenceCategories.length > 0 && (
              <div className="lg:col-span-6">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 shadow-sm sm:p-4">
                  <div className="mb-3 flex items-center justify-between gap-2 px-0.5">
                    <p className="text-[11px] font-bold tracking-[0.18em] text-sky-700 uppercase">
                      All RIVO Offerings
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('/categories')}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 transition-colors hover:text-sky-700"
                    >
                      View All
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {heroReferenceCategories.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => onNavigate(`/${cat.slug}`)}
                        className="group flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2 text-left transition-all hover:border-sky-500 hover:shadow-xs"
                      >
                        <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                          <img
                            src={cat.imageUrl}
                            alt={cat.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-[11px] font-bold leading-tight text-slate-950 group-hover:text-sky-700 sm:text-xs">
                            {cat.name}
                          </p>
                          <p className="mt-0.5 truncate text-[10px] text-slate-500">
                            {cat.tagline}
                          </p>
                        </div>
                        <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-sky-600 sm:block" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* =====================================================================
          2. FEATURED PRODUCTS & SERVICES — Interactive Underline Tabs
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-950 sm:text-2xl">
              {settings.featuredHeading || 'Featured Products & Services'}
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              {settings.featuredSubheading}
            </p>
          </div>

          <div className="flex items-center gap-6 border-b border-slate-200 sm:border-none">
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
                    ? 'border-b-2 border-sky-600 text-sky-700'
                    : 'text-slate-500 hover:text-slate-950'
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
              isAdmin={isAdmin}
              onAdminAction={onAdminAction}
              onToggleWishlist={onToggleWishlist}
              onSelect={onSelectProduct}
              onQuickAdd={onQuickAddProduct}
            />
          ))}
        </div>
      </section>

      {/* =====================================================================
          3. DUAL PROMOTIONAL BANNERS
         ===================================================================== */}
      {settings.showPromo && (promoLeft || promoRight) && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-5 md:grid-cols-2">
            {[promoLeft, promoRight].filter(Boolean).map((banner) => {
              if (!banner) return null;
              const isViolet = banner.accent === 'violet';
              const targetPath =
                banner.ctaPath === '/demo-websites' ? '/website-development' : banner.ctaPath;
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
                      onClick={() => onNavigate(targetPath)}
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
          4. GAMING & CREATOR BUNDLES — 3-Column Feature Row
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-950 sm:text-2xl">
              Gaming &amp; Creator Bundles
            </h2>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Save up to 25% with curated hardware and digital creator kits.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/gaming-equipment')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-600 whitespace-nowrap"
          >
            View All <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {bundleProducts.map((bundle) => {
            const isUnavailable = bundle.stockCount === 0;
            return (
              <div
                key={bundle.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-5 transition-shadow hover:shadow-md"
              >
                <h3 className="font-display text-base font-bold text-slate-950">{bundle.title}</h3>
                <p className="mt-1 line-clamp-1 text-xs text-slate-500">{bundle.summary}</p>
                <div className="my-4 aspect-[16/9] overflow-hidden rounded-lg bg-slate-100">
                  <img
                    src={bundle.imageUrl}
                    alt={bundle.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="mt-auto flex items-center justify-between gap-3">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-xl font-extrabold text-slate-950 tabular-nums">
                      {formatInr(bundle.priceInr)}
                    </span>
                    {bundle.regularPriceInr > bundle.priceInr && (
                      <span className="font-mono text-xs text-slate-400 line-through tabular-nums">
                        {formatInr(bundle.regularPriceInr)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={isUnavailable}
                    onClick={() => onQuickAddProduct(bundle)}
                    className={`rounded-lg px-4 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                      isUnavailable
                        ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                        : 'bg-slate-950 text-white hover:bg-sky-600'
                    }`}
                  >
                    {isUnavailable ? 'Unavailable' : 'Add to Cart'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          5. WHAT CUSTOMERS SAY — Verified Reviews
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-950 sm:text-2xl">
            What Customers Say
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/products')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-600"
          >
            Browse Catalog <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {reviews.slice(0, 3).map((rev) => (
            <div
              key={rev.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-bold text-slate-950">{rev.customerName}</p>
                  <p className="text-xs text-slate-500">{rev.customerRole}</p>
                </div>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: rev.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-amber-500" />
                  ))}
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                &ldquo;{rev.comment}&rdquo;
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* =====================================================================
          6. 4-PILLAR TRUST STRIP
         ===================================================================== */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 sm:grid-cols-2 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-950">Free India Shipping</p>
              <p className="text-xs text-slate-500">
                On gear orders over {formatInr(settings.freeShippingThresholdInr)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <RefreshCw className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-950">Easy Replacements</p>
              <p className="text-xs text-slate-500">10-day hardware warranty support</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-950">Verified Payments</p>
              <p className="text-xs text-slate-500">UPI, Bank Transfer, COD &amp; Razorpay</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-slate-950">Direct Human Support</p>
              <p className="text-xs text-slate-500">WhatsApp &amp; Live Support Tickets</p>
            </div>
          </div>
        </div>
      </section>

      {/* =====================================================================
          7. FAQ PREVIEW & SUPPORT BAND
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">
              Why Choose RIVO
            </p>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-950 sm:text-3xl">
              One verified marketplace for gear, websites, and creator assets.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Every order is tracked from payment verification to final delivery, backed by real human support on WhatsApp and live ticket tracking.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/support')}
                className="rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
              >
                Open Support Center
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/faq')}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-800 hover:border-sky-600 hover:text-sky-700"
              >
                View All FAQs
              </button>
            </div>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {DEFAULT_FAQS.slice(0, 3).map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:p-5"
              >
                <p className="font-display text-sm font-bold text-slate-950">{item.q}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {item.a}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* =====================================================================
          7.5 OFFICIAL INSTAGRAM PROFILE — RIVO Studio (@rivo.studioo)
         ===================================================================== */}
      {settings.showInstagram !== false && (
        <section className="mx-auto max-w-7xl px-4 pb-10 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-slate-200 bg-slate-50/80 p-6 shadow-xs transition-colors hover:border-slate-300 sm:p-7 lg:flex-row lg:items-center">
            <div className="flex items-start gap-4 sm:items-center">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${instagramDisplayName} (${instagramUsername}) on Instagram`}
                className="group relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 text-white shadow-sm transition-transform duration-200 hover:scale-105"
              >
                <Instagram className="h-7 w-7" />
              </a>

              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-[0.2em] text-pink-600 uppercase">
                  Official Instagram
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-display text-lg font-extrabold text-slate-950 transition-colors hover:text-pink-600 sm:text-xl"
                  >
                    {instagramDisplayName}
                  </a>
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-xs font-bold text-sky-700 transition-colors hover:text-pink-600 hover:underline sm:text-sm"
                  >
                    {instagramUsername}
                  </a>
                </div>
                <p className="mt-1 max-w-xl text-xs leading-relaxed text-slate-600 sm:text-sm">
                  Follow our official page for new website previews, creator drops, gaming gear highlights, and behind-the-scenes studio releases.
                </p>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-wrap items-center gap-3 lg:w-auto">
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3 text-xs font-bold text-white shadow-xs transition-all hover:bg-gradient-to-r hover:from-pink-600 hover:to-purple-600 sm:w-auto sm:text-sm whitespace-nowrap"
              >
                <Instagram className="h-4 w-4" />
                <span>Follow Us on Instagram</span>
                <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================================
          8. JOIN THE RIVO COMMUNITY — Newsletter Band
         ===================================================================== */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-950 via-[#0F1E3A] to-sky-950">
          <img
            src={RIVO_PROMO_CONTROLLER_IMAGE}
            alt="Join RIVO Community"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover opacity-25"
          />

          <div className="relative z-10 flex flex-col items-start justify-between gap-6 p-7 sm:p-10 lg:flex-row lg:items-center">
            <div className="max-w-lg">
              <h2 className="font-display text-2xl font-extrabold text-white">
                Join the RIVO Community
              </h2>
              <p className="mt-1.5 text-sm text-slate-200">
                Get exclusive bundle discounts, new website launches, and weekly tournament announcements.
              </p>
            </div>

            {newsletterSaved ? (
              <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-5 py-3 text-sm font-semibold text-emerald-200">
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
                  className="h-11 flex-1 rounded-lg border border-white/20 bg-white px-4 text-sm text-slate-900 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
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
