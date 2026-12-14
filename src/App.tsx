import { onAuthStateChanged, User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminLoginGate } from './components/admin/AdminLoginGate';
import { AdminShell } from './components/admin/AdminShell';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { FirebaseStatusBanner } from './components/FirebaseStatusBanner';
import { ProductDetailModal } from './components/ProductDetailModal';
import { AdminQuickAction, AdminQuickModal } from './components/storefront/AdminQuickManage';
import {
  AllProductsPage,
  AllServicesPage,
  CategoriesDirectoryPage,
  CategoryPage,
} from './components/storefront/CatalogPages';
import { CustomerAccountPage } from './components/storefront/CustomerAccountPage';
import { FloatingWhatsApp } from './components/storefront/FloatingWhatsApp';
import { HomePage } from './components/storefront/HomePage';
import { JerseysShopPage } from './components/storefront/JerseysShopPage';
import {
  AboutPage,
  ContactPage,
  FaqPage,
  PolicyPage,
} from './components/storefront/InfoAndPolicyPages';
import { StoreFooter } from './components/storefront/StoreFooter';
import { StoreHeader } from './components/storefront/StoreHeader';
import { SupportCenterPage } from './components/storefront/SupportCenterPage';
import { GamingCheckoutPage } from './components/gaming/GamingCheckoutPage';
import {
  GamingCategoryListingPage,
  GamingMarketplaceHomePage,
  GamingProductDetailPage,
} from './components/gaming/GamingMarketplacePages';
import { DEFAULT_GAMING_CATEGORIES } from './data/defaultGaming';
import {
  subscribeGamingCategoriesLive,
  subscribeGamingListingsLive,
} from './lib/gamingFirebase';
import { GamingCategory, GamingListing } from './types/gaming';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATALOG,
  DEFAULT_CATEGORIES,
  DEFAULT_DEMO_WEBSITES,
  DEFAULT_PLANS,
  DEFAULT_REVIEWS,
  DEFAULT_SERVICES,
} from './data/defaultCatalog';
import {
  auth,
  ensureUserProfile,
  fetchActiveBanners,
  fetchActiveCategories,
  fetchActiveCoupons,
  fetchActiveDemoWebsites,
  fetchActivePlans,
  fetchActiveProducts,
  fetchActiveServices,
  fetchApprovedReviews,
  fetchEnabledPaymentMethods,
  fetchStoreSettings,
  saveUserProfile,
  signOutUser,
  subscribeStorefrontLive,
  verifyAdminAccess,
} from './lib/firebase';
import {
  getLocalSuperAdminSession,
  setLocalSuperAdminSession,
} from './lib/localFallback';
import { applyRouteSeo } from './lib/seo';
import {
  CartItem,
  CouponItem,
  DEFAULT_STORE_SETTINGS,
  DemoWebsiteItem,
  PaymentMethod,
  PromoBanner,
  ReviewItem,
  RivoCategoryItem,
  RivoPlan,
  RivoProduct,
  RivoService,
  StoreSettings,
  UserProfile,
} from './types/rivo';

const CART_STORAGE_KEY = 'rivo_cart_v2';
const WISHLIST_STORAGE_KEY = 'rivo_wishlist_v2';

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [locationUrl, setLocationUrl] = useState(
    () => `${window.location.pathname}${window.location.search}`
  );

  // Auth & Role State
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(false);
  const [isAuthorizedAdmin, setIsAuthorizedAdmin] = useState(false);
  const [localAdminBackup, setLocalAdminBackup] = useState<boolean>(() =>
    getLocalSuperAdminSession()
  );
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const hasAdminAccess = isAuthorizedAdmin || localAdminBackup;

  // Storefront Live Data (backed by Firestore with resilient defaults for first-time boot)
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [categories, setCategories] = useState<RivoCategoryItem[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<RivoProduct[]>(DEFAULT_CATALOG);
  const [plans, setPlans] = useState<RivoPlan[]>(DEFAULT_PLANS);
  const [services, setServices] = useState<RivoService[]>(DEFAULT_SERVICES);
  const [demos, setDemos] = useState<DemoWebsiteItem[]>(DEFAULT_DEMO_WEBSITES);
  const [banners, setBanners] = useState<PromoBanner[]>(DEFAULT_BANNERS);
  const [reviews, setReviews] = useState<ReviewItem[]>(DEFAULT_REVIEWS);
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [gamingCategories, setGamingCategories] = useState<GamingCategory[]>(
    DEFAULT_GAMING_CATEGORIES
  );
  const [gamingListings, setGamingListings] = useState<GamingListing[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([
    {
      id: 'default-upi',
      name: 'UPI / GPay / PhonePe / Paytm',
      type: 'upi',
      upiId: 'rivo@upi',
      accountName: 'RIVO Digital Studio',
      accountNumber: '',
      ifscCode: '',
      bankName: '',
      paymentLink: '',
      qrImageUrl: '',
      instructions:
        'Pay via any Indian UPI app and paste your 12-digit UTR number in checkout for manual verification.',
      enabled: true,
    },
    {
      id: 'default-cod',
      name: 'Cash on Delivery (Gaming Gear)',
      type: 'cod',
      upiId: '',
      accountName: '',
      accountNumber: '',
      ifscCode: '',
      bankName: '',
      paymentLink: '',
      qrImageUrl: '',
      instructions: 'Available on physical gaming hardware orders shipped across India.',
      enabled: true,
    },
  ]);

  // Interactive E-Commerce State
  const [cart, setCart] = useState<CartItem[]>(() => readStoredJson<CartItem[]>(CART_STORAGE_KEY, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readStoredJson<string[]>(WISHLIST_STORAGE_KEY, [])
  );
  const [cartOpen, setCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<RivoProduct | null>(null);
  const [quickAction, setQuickAction] = useState<AdminQuickAction | null>(null);

  const parsedLocation = useMemo(() => {
    const url = new URL(locationUrl, window.location.origin);
    const pathname = url.pathname === '/' ? '/' : url.pathname.replace(/\/+$/, '');
    return { pathname, searchParams: url.searchParams };
  }, [locationUrl]);

  const isAdminRoute =
    parsedLocation.pathname === '/admin' || parsedLocation.pathname.startsWith('/admin/');

  const navigate = useCallback((target: string) => {
    const normalized = target.startsWith('/') ? target : `/${target}`;
    window.history.pushState({}, '', normalized);
    setLocationUrl(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setLocationUrl(`${window.location.pathname}${window.location.search}`);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Persist cart & wishlist locally
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore storage errors
    }
  }, [wishlistIds]);

  // Firebase Auth listener + Admin check + Customer profile sync
  const refreshAdminAccess = useCallback(async (u: User | null) => {
    if (!u) {
      setIsAuthorizedAdmin(false);
      return;
    }
    setCheckingAdmin(true);
    try {
      const ok = await verifyAdminAccess(u);
      setIsAuthorizedAdmin(ok);
    } finally {
      setCheckingAdmin(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setAuthUser(u);
      setAuthReady(true);
      await refreshAdminAccess(u);
      if (u) {
        const prof = await ensureUserProfile(u);
        setUserProfile(prof);
        if (prof.wishlist && prof.wishlist.length > 0) {
          setWishlistIds((prev) => Array.from(new Set([...prev, ...prof.wishlist])));
        }
      } else {
        setUserProfile(null);
      }
    });
    return () => unsub();
  }, [refreshAdminAccess]);

  // Load Storefront data from Firestore
  const loadStorefront = useCallback(async () => {
    const [st, cats, prods, pls, srvs, dm, bns, revs, cpns, pays] = await Promise.allSettled([
      fetchStoreSettings(),
      fetchActiveCategories(),
      fetchActiveProducts(),
      fetchActivePlans(),
      fetchActiveServices(),
      fetchActiveDemoWebsites(),
      fetchActiveBanners(),
      fetchApprovedReviews(),
      fetchActiveCoupons(),
      fetchEnabledPaymentMethods(),
    ]);

    if (st.status === 'fulfilled') setSettings(st.value);
    if (cats.status === 'fulfilled' && cats.value.length > 0) setCategories(cats.value);
    if (prods.status === 'fulfilled' && prods.value.length > 0) setProducts(prods.value);
    if (pls.status === 'fulfilled') setPlans(pls.value);
    if (srvs.status === 'fulfilled' && srvs.value.length > 0) setServices(srvs.value);
    if (dm.status === 'fulfilled' && dm.value.length > 0) setDemos(dm.value);
    if (bns.status === 'fulfilled' && bns.value.length > 0) setBanners(bns.value);
    if (revs.status === 'fulfilled' && revs.value.length > 0) setReviews(revs.value);
    if (cpns.status === 'fulfilled') setCoupons(cpns.value);
    if (pays.status === 'fulfilled' && pays.value.length > 0) setPaymentMethods(pays.value);
  }, []);

  useEffect(() => {
    void loadStorefront();
    const unsubLive = subscribeStorefrontLive({
      onSettings: setSettings,
      onCategories: setCategories,
      onProducts: setProducts,
      onPlans: setPlans,
      onServices: setServices,
      onDemos: setDemos,
      onBanners: setBanners,
      onReviews: setReviews,
      onCoupons: setCoupons,
      onPaymentMethods: setPaymentMethods,
    });
    const unsubGamingCats = subscribeGamingCategoriesLive(setGamingCategories, false);
    const unsubGamingListings = subscribeGamingListingsLive(setGamingListings, false);
    return () => {
      unsubLive();
      unsubGamingCats();
      unsubGamingListings();
    };
  }, [loadStorefront]);

  // Dynamic SEO metadata update on every route transition
  const matchedCategory = useMemo(() => {
    const clean = parsedLocation.pathname.replace(/^\/category\//, '/').slice(1);
    return categories.find((c) => c.slug === clean) || null;
  }, [categories, parsedLocation.pathname]);

  useEffect(() => {
    if (matchedCategory && parsedLocation.pathname !== '/demo-websites') {
      applyRouteSeo(parsedLocation.pathname, matchedCategory.name, matchedCategory.description);
    } else {
      applyRouteSeo(parsedLocation.pathname);
    }
  }, [parsedLocation.pathname, matchedCategory]);

  // Cart & Wishlist Handlers
  const addToCart = useCallback(
    (product: RivoProduct, variantLabel: string, unitPriceInr: number) => {
      const key = `${product.id}__${variantLabel}`;
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: Math.min(50, next[idx].quantity + 1) };
          return next;
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            title: product.title,
            category: product.category,
            itemType: product.itemType,
            variantLabel,
            unitPriceInr,
            regularPriceInr: product.regularPriceInr,
            quantity: 1,
            imageUrl: product.imageUrl,
            visualKey: product.visualKey,
            deliveryEstimate: product.deliveryEstimate,
          },
        ];
      });
      setCartOpen(true);
    },
    []
  );

  const quickAddProduct = useCallback(
    (product: RivoProduct) => {
      const firstVariant = product.variants[0] || { label: 'Standard', priceDeltaInr: 0 };
      addToCart(product, firstVariant.label, product.priceInr + firstVariant.priceDeltaInr);
    },
    [addToCart]
  );

  const buyDemoNow = useCallback((demo: DemoWebsiteItem) => {
    const key = `demo-${demo.id}__launch`;
    setCart((prev) => {
      const exists = prev.find((i) => i.key === key);
      if (exists) return prev;
      return [
        ...prev,
        {
          key,
          productId: demo.id,
          title: `${demo.title} (Demo Website)`,
          category: 'Demo Websites',
          itemType: 'service',
          variantLabel: `${demo.niche} · Ready-to-Launch`,
          unitPriceInr: demo.startingPriceInr,
          regularPriceInr: demo.startingPriceInr,
          quantity: 1,
          imageUrl: demo.imageUrl,
          visualKey: '',
          deliveryEstimate: demo.deliveryDays,
        },
      ];
    });
    setCartOpen(true);
  }, []);

  const addPlanToCart = useCallback(
    (plan: RivoPlan) => {
      const key = `plan-${plan.id}`;
      const matchedCat = categories.find((c) => c.slug === plan.categorySlug);
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: Math.min(20, next[idx].quantity + 1) };
          return next;
        }
        return [
          ...prev,
          {
            key,
            productId: plan.id,
            title: `${plan.name} (${plan.categoryName || matchedCat?.name || plan.categorySlug})`,
            category: plan.categoryName || matchedCat?.name || plan.categorySlug,
            itemType: 'service',
            variantLabel: `${plan.tier} · ${plan.billingCycle}`,
            unitPriceInr: plan.priceInr,
            regularPriceInr: plan.regularPriceInr,
            quantity: 1,
            imageUrl: matchedCat?.imageUrl || DEFAULT_CATEGORIES[0].imageUrl,
            visualKey: '',
            deliveryEstimate: plan.billingCycle,
          },
        ];
      });
      setCartOpen(true);
    },
    [categories]
  );

  const toggleWishlist = useCallback(
    (productId: string) => {
      setWishlistIds((prev) => {
        const next = prev.includes(productId)
          ? prev.filter((id) => id !== productId)
          : [...prev, productId];
        if (userProfile) {
          void saveUserProfile({ ...userProfile, wishlist: next });
        }
        return next;
      });
    },
    [userProfile]
  );

  const updateCartQty = useCallback((key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: Math.max(0, item.quantity + delta) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeCartItem = useCallback((key: string) => {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }, []);

  // =========================================================================
  // COMPLETELY SEPARATE PRIVATE ADMIN CONSOLE (`/admin`)
  // =========================================================================
  if (isAdminRoute) {
    if (!localAdminBackup && (!authReady || checkingAdmin || !authUser || !isAuthorizedAdmin)) {
      return (
        <AdminLoginGate
          user={authUser}
          authReady={authReady}
          checkingAccess={checkingAdmin}
          isAuthorizedAdmin={isAuthorizedAdmin}
          onRefreshAccess={() => refreshAdminAccess(auth.currentUser)}
          onEnterLocalBackupAdmin={() => {
            setLocalSuperAdminSession(true);
            setLocalAdminBackup(true);
          }}
          onGoToStorefront={() => navigate('/')}
        />
      );
    }

    return (
      <AdminShell
        user={authUser}
        isLocalBackupMode={localAdminBackup && !isAuthorizedAdmin}
        settings={settings}
        onSettingsUpdated={setSettings}
        onSignOut={async () => {
          setLocalSuperAdminSession(false);
          setLocalAdminBackup(false);
          await signOutUser();
        }}
        onGoToStorefront={() => {
          void loadStorefront();
          navigate('/');
        }}
      />
    );
  }

  // =========================================================================
  // CUSTOMER-FACING DARK MIDNIGHT-NAVY RIVO STOREFRONT (22+ PAGES)
  // =========================================================================
  const path = parsedLocation.pathname;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleAdminAction = hasAdminAccess ? setQuickAction : undefined;

  const renderPage = () => {
    if (path === '/') {
      return (
        <HomePage
          settings={settings}
          categories={categories}
          products={products}
          demos={demos}
          banners={banners}
          reviews={reviews}
          wishlistIds={wishlistIds}
          isAdmin={hasAdminAccess}
          onAdminAction={handleAdminAction}
          onToggleWishlist={toggleWishlist}
          onNavigate={navigate}
          onSelectProduct={setActiveProduct}
          onQuickAddProduct={quickAddProduct}
          onBuyDemo={buyDemoNow}
        />
      );
    }
    if (path === '/about') {
      return <AboutPage settings={settings} onNavigate={navigate} />;
    }
    if (path === '/categories') {
      return (
        <CategoriesDirectoryPage
          categories={categories}
          products={products}
          isAdmin={hasAdminAccess}
          onAdminAction={handleAdminAction}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/products') {
      return (
        <AllProductsPage
          products={products}
          categories={categories}
          initialSearch={parsedLocation.searchParams.get('q') || ''}
          wishlistIds={wishlistIds}
          isAdmin={hasAdminAccess}
          onAdminAction={handleAdminAction}
          onToggleWishlist={toggleWishlist}
          onSelectProduct={setActiveProduct}
          onQuickAddProduct={quickAddProduct}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/jerseys' || path === '/category/jerseys') {
      return (
        <JerseysShopPage
          products={products}
          settings={settings}
          wishlistIds={wishlistIds}
          isAdmin={hasAdminAccess}
          onToggleWishlist={toggleWishlist}
          onSelectProduct={setActiveProduct}
          onQuickAddProduct={quickAddProduct}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/services') {
      return (
        <AllServicesPage
          services={services}
          products={products}
          wishlistIds={wishlistIds}
          onToggleWishlist={toggleWishlist}
          onSelectProduct={setActiveProduct}
          onQuickAddProduct={quickAddProduct}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/demo-websites') {
      const websiteDevCategory =
        categories.find((c) => c.slug === 'website-development') || DEFAULT_CATEGORIES[0];
      return (
        <CategoryPage
          category={websiteDevCategory}
          allCategories={categories}
          products={products}
          plans={plans}
          demos={demos}
          wishlistIds={wishlistIds}
          isAdmin={hasAdminAccess}
          onAdminAction={handleAdminAction}
          onToggleWishlist={toggleWishlist}
          onSelectProduct={setActiveProduct}
          onQuickAddProduct={quickAddProduct}
          onSelectPlan={addPlanToCart}
          onBuyDemo={buyDemoNow}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/contact') {
      return <ContactPage settings={settings} />;
    }
    if (path === '/support') {
      return (
        <SupportCenterPage
          settings={settings}
          userProfile={userProfile}
          initialTicketCode={parsedLocation.searchParams.get('ticket') || ''}
        />
      );
    }
    if (path === '/faq') {
      return <FaqPage onNavigate={navigate} />;
    }
    if (path === '/privacy-policy') {
      return <PolicyPage type="privacy" settings={settings} />;
    }
    if (path === '/terms') {
      return <PolicyPage type="terms" settings={settings} />;
    }
    if (path === '/refund-policy') {
      return <PolicyPage type="refund" settings={settings} />;
    }
    if (path === '/shipping-policy') {
      return <PolicyPage type="shipping" settings={settings} />;
    }
    if (path === '/gaming-marketplace' || path === '/gaming-ids') {
      return (
        <GamingMarketplaceHomePage
          categories={gamingCategories}
          listings={gamingListings}
          isAdmin={hasAdminAccess}
          onNavigate={navigate}
        />
      );
    }
    if (path.startsWith('/gaming-marketplace/checkout/')) {
      const listingId = decodeURIComponent(path.replace('/gaming-marketplace/checkout/', ''));
      const matchedListing = gamingListings.find((l) => l.id === listingId) || null;
      return (
        <GamingCheckoutPage
          listing={matchedListing}
          user={authUser}
          userProfile={userProfile}
          settings={settings}
          paymentMethods={paymentMethods}
          onNavigate={navigate}
        />
      );
    }
    if (path.startsWith('/gaming-marketplace/item/')) {
      const listingId = decodeURIComponent(path.replace('/gaming-marketplace/item/', ''));
      const matchedListing = gamingListings.find((l) => l.id === listingId) || null;
      return <GamingProductDetailPage listing={matchedListing} onNavigate={navigate} />;
    }
    if (path.startsWith('/gaming-marketplace/')) {
      const catSlug = decodeURIComponent(path.replace('/gaming-marketplace/', ''));
      const matchedGamingCat =
        gamingCategories.find((c) => c.slug === catSlug) || gamingCategories[0];
      return (
        <GamingCategoryListingPage
          category={matchedGamingCat}
          allCategories={gamingCategories}
          listings={gamingListings}
          isAdmin={hasAdminAccess}
          onNavigate={navigate}
        />
      );
    }
    if (path === '/account') {
      return (
        <CustomerAccountPage
          user={authUser}
          profile={userProfile}
          products={products}
          settings={settings}
          initialTab={parsedLocation.searchParams.get('tab') || ''}
          wishlistIds={wishlistIds}
          isAdmin={hasAdminAccess}
          onToggleWishlist={toggleWishlist}
          onQuickAddProduct={quickAddProduct}
          onProfileSaved={setUserProfile}
          onNavigate={navigate}
        />
      );
    }
    if (matchedCategory) {
      return (
        <CategoryPage
          category={matchedCategory}
          allCategories={categories}
          products={products}
          plans={plans}
          demos={demos}
          wishlistIds={wishlistIds}
          isAdmin={hasAdminAccess}
          onAdminAction={handleAdminAction}
          onToggleWishlist={toggleWishlist}
          onSelectProduct={setActiveProduct}
          onQuickAddProduct={quickAddProduct}
          onSelectPlan={addPlanToCart}
          onBuyDemo={buyDemoNow}
          onNavigate={navigate}
        />
      );
    }
    // Fallback to Home so any shared link resolves gracefully
    return (
      <HomePage
        settings={settings}
        categories={categories}
        products={products}
        demos={demos}
        banners={banners}
        reviews={reviews}
        wishlistIds={wishlistIds}
        isAdmin={hasAdminAccess}
        onAdminAction={handleAdminAction}
        onToggleWishlist={toggleWishlist}
        onNavigate={navigate}
        onSelectProduct={setActiveProduct}
        onQuickAddProduct={quickAddProduct}
        onBuyDemo={buyDemoNow}
      />
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900">
      <FirebaseStatusBanner />
      <StoreHeader
        currentPath={path}
        onNavigate={navigate}
        settings={settings}
        categories={categories}
        products={products}
        demos={demos}
        cartCount={cartCount}
        wishlistCount={wishlistIds.length}
        customerName={userProfile?.displayName || authUser?.displayName}
        isAdmin={hasAdminAccess}
        onOpenCart={() => setCartOpen(true)}
        onSelectProduct={setActiveProduct}
      />

      <main className="flex-1">{renderPage()}</main>

      <StoreFooter settings={settings} onNavigate={navigate} />

      <FloatingWhatsApp settings={settings} />

      <ProductDetailModal
        product={activeProduct}
        reviews={reviews}
        isWishlisted={activeProduct ? wishlistIds.includes(activeProduct.id) : false}
        onToggleWishlist={toggleWishlist}
        onClose={() => setActiveProduct(null)}
        onAddToCart={addToCart}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        items={cart}
        paymentMethods={paymentMethods}
        coupons={coupons}
        settings={settings}
        userProfile={userProfile}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={() => setCart([])}
        onNavigate={navigate}
      />

      {hasAdminAccess && quickAction && (
        <AdminQuickModal
          key={`${quickAction.kind}-${'product' in quickAction ? quickAction.product.id : 'plan' in quickAction ? quickAction.plan.id : 'category' in quickAction ? quickAction.category.id : 'new'}`}
          action={quickAction}
          categories={categories}
          onClose={() => setQuickAction(null)}
        />
      )}
    </div>
  );
}

export default App;
