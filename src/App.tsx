/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, User } from 'firebase/auth';
import { Check, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { AdminPortal } from './components/AdminPortal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { CatalogAttachmentModal } from './components/CatalogAttachmentModal';
import { CatalogSection, SortOption } from './components/CatalogSection';
import { DemoWebsitesSection } from './components/DemoWebsitesSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { ActivePage, Navbar } from './components/Navbar';
import { PaymentAndInquirySection } from './components/PaymentAndInquirySection';
import { ProductDetailModal } from './components/ProductDetailModal';
import { DEFAULT_CATALOG } from './data/defaultCatalog';
import {
  auth,
  fetchActiveProducts,
  fetchEnabledPaymentMethods,
  fetchStoreSettings,
} from './lib/firebase';
import {
  CartItem,
  DEFAULT_STORE_SETTINGS,
  PaymentMethod,
  ProductVariant,
  RivoCategory,
  RivoProduct,
  StoreSettings,
} from './types/rivo';

const CART_STORAGE_KEY = 'rivo_cart_v1';

function loadSavedCart(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function RivoAppContent() {
  const [activePage, setActivePage] = useState<ActivePage>('storefront');
  const [products, setProducts] = useState<RivoProduct[]>(DEFAULT_CATALOG);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [activeCategory, setActiveCategory] = useState<RivoCategory | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const [selectedProduct, setSelectedProduct] = useState<RivoProduct | null>(null);
  const [cartItems, setCartItems] = useState<CartItem[]>(loadSavedCart);
  const [cartOpen, setCartOpen] = useState(false);
  const [attachmentOpen, setAttachmentOpen] = useState(false);
  const [inquiryPrefill, setInquiryPrefill] = useState<string | undefined>(undefined);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  // Sync Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const loadStoreCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const cloudProducts = await fetchActiveProducts();
      if (cloudProducts.length > 0) {
        setProducts(cloudProducts);
      } else {
        setProducts(DEFAULT_CATALOG);
      }
    } catch (err) {
      console.error('Falling back to default Rivo catalog:', err);
      setProducts(DEFAULT_CATALOG);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const loadEnabledPayments = useCallback(async () => {
    try {
      const enabled = await fetchEnabledPaymentMethods();
      setPaymentMethods(enabled);
    } catch (err) {
      console.error('Could not fetch payment methods:', err);
    }
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const settings = await fetchStoreSettings();
      setStoreSettings(settings);
    } catch (err) {
      console.error('Using default store settings:', err);
    }
  }, []);

  useEffect(() => {
    void loadStoreCatalog();
    void loadEnabledPayments();
    void loadSettings();
  }, [loadStoreCatalog, loadEnabledPayments, loadSettings]);

  // Persist shopping cart in localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // Ignore storage quota errors
    }
  }, [cartItems]);

  const showToast = (message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 2600);
  };

  const handleAddToCart = (product: RivoProduct, variant?: ProductVariant) => {
    const chosenVariant =
      variant ??
      (product.variants && product.variants.length > 0
        ? product.variants[0]
        : { label: 'Standard', priceDeltaInr: 0 });
    const unitPriceInr = product.priceInr + (chosenVariant.priceDeltaInr || 0);
    const key = `${product.id}__${chosenVariant.label}`;

    setCartItems((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: Math.min(50, item.quantity + 1) } : item
        );
      }
      return [
        ...prev,
        {
          key,
          productId: product.id,
          title: product.title,
          category: product.category,
          itemType: product.itemType,
          variantLabel: chosenVariant.label,
          unitPriceInr,
          quantity: 1,
          imageUrl: product.imageUrl,
          visualKey: product.visualKey,
          deliveryEstimate: product.deliveryEstimate,
        },
      ];
    });

    showToast(`Added ${product.title} to cart`);
  };

  const handleUpdateQuantity = (key: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: Math.min(50, item.quantity + delta) } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (key: string) => {
    setCartItems((prev) => prev.filter((item) => item.key !== key));
  };

  const handleClearCart = () => {
    setCartItems([]);
  };

  const scrollToElement = (id: string) => {
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const handleNavigateCategory = (category: RivoCategory | 'All') => {
    setActivePage('storefront');
    setActiveCategory(category);
    scrollToElement('catalog');
  };

  const handleNavigateDemos = () => {
    setActivePage('storefront');
    scrollToElement('demos');
  };

  const handleNavigatePayments = () => {
    setActivePage('storefront');
    scrollToElement('payments');
  };

  const handleOrderSimilarWebsite = (demoTitle: string) => {
    setInquiryPrefill(demoTitle);
    setActivePage('storefront');
    scrollToElement('inquiry');
  };

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Slim optional owner-controlled announcement bar */}
      {activePage === 'storefront' &&
        storeSettings.showAnnouncement &&
        storeSettings.announcementText &&
        !bannerDismissed && (
          <div className="bg-slate-950 text-white text-xs px-4 py-2 flex items-center justify-center gap-3">
            <span className="truncate">{storeSettings.announcementText}</span>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss announcement"
              className="text-slate-400 hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

      <Navbar
        storeName={storeSettings.storeName}
        activePage={activePage}
        cartCount={totalCartCount}
        onNavigateHome={() => {
          setActivePage('storefront');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateCategory={handleNavigateCategory}
        onNavigateDemos={handleNavigateDemos}
        onNavigatePayments={handleNavigatePayments}
        onNavigateAdmin={() => {
          setActivePage('admin');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">
        {activePage === 'storefront' ? (
          <>
            <HeroSection
              storeSettings={storeSettings}
              onExploreCatalog={() => scrollToElement('catalog')}
              onExploreDemos={handleNavigateDemos}
              onSelectCategory={(cat) => handleNavigateCategory(cat)}
              onOpenAttachment={() => setAttachmentOpen(true)}
            />
            <CatalogSection
              products={products}
              loading={loadingCatalog}
              activeCategory={activeCategory}
              searchQuery={searchQuery}
              sortBy={sortBy}
              onCategoryChange={setActiveCategory}
              onSearchChange={setSearchQuery}
              onSortChange={setSortBy}
              onSelectProduct={setSelectedProduct}
              onQuickAdd={(product) => handleAddToCart(product)}
              onOpenAttachment={() => setAttachmentOpen(true)}
            />
            <DemoWebsitesSection onOrderSimilarWebsite={handleOrderSimilarWebsite} />
            <PaymentAndInquirySection
              paymentMethods={paymentMethods}
              storeSettings={storeSettings}
              prefilledSubject={inquiryPrefill}
              onOpenCart={() => setCartOpen(true)}
            />
          </>
        ) : (
          <AdminPortal
            user={user}
            authReady={authReady}
            storeSettings={storeSettings}
            onCatalogMutated={() => {
              void loadStoreCatalog();
            }}
            onPaymentsMutated={() => {
              void loadEnabledPayments();
            }}
            onSettingsMutated={(next) => {
              setStoreSettings(next);
              setBannerDismissed(false);
            }}
            onOpenAttachment={() => setAttachmentOpen(true)}
          />
        )}
      </main>

      {activePage === 'storefront' && (
        <Footer
          storeSettings={storeSettings}
          onSelectCategory={(cat) => handleNavigateCategory(cat)}
          onNavigateAdmin={() => {
            setActivePage('admin');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onOpenAttachment={() => setAttachmentOpen(true)}
        />
      )}

      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(product, variant) => handleAddToCart(product, variant)}
      />

      <CatalogAttachmentModal
        open={attachmentOpen}
        products={products}
        supportEmail={storeSettings.supportEmail}
        onClose={() => setAttachmentOpen(false)}
        onSelectCategory={(cat) => handleNavigateCategory(cat)}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        items={cartItems}
        paymentMethods={paymentMethods}
        storeSettings={storeSettings}
        onClose={() => setCartOpen(false)}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onClearCart={handleClearCart}
      />

      {/* Quiet Add-to-Cart Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-slate-950 text-white text-sm font-medium shadow-lg"
        >
          <Check className="w-4 h-4 text-sky-400 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setCartOpen(true);
            }}
            className="ml-1 text-xs font-semibold text-sky-300 hover:text-sky-200 underline underline-offset-2"
          >
            View Cart
          </button>
        </div>
      )}
    </div>
  );
}

const HOSTING_PAUSED = true;

function OfflineNotice() {
  return (
    <main className="min-h-screen bg-white text-slate-900 flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center py-12 px-8 rounded-2xl border border-slate-200 bg-slate-50/60">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          RIVO
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-950">
          Website Offline
        </h1>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Hosting for this storefront is currently paused by the owner.
        </p>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      {HOSTING_PAUSED ? <OfflineNotice /> : <RivoAppContent />}
    </ErrorBoundary>
  );
}
