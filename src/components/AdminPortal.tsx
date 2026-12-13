import { User } from 'firebase/auth';
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileDown,
  ImagePlus,
  LogOut,
  Plus,
  QrCode,
  Save,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { RIVO_LOGO_IMAGE, STUDIO_IMAGE_PRESETS } from '../data/defaultCatalog';
import {
  ADMIN_EMAIL,
  deleteAdminOrder,
  deleteAdminPaymentMethod,
  deleteAdminProduct,
  isVerifiedAdminEmail,
  saveAdminPaymentMethod,
  saveAdminProduct,
  SavePaymentMethodInput,
  SaveProductInput,
  saveStoreSettings,
  seedStarterCatalog,
  seedStarterPaymentMethods,
  signInWithGoogle,
  signOutUser,
  subscribeAdminOrders,
  subscribeAdminPaymentMethods,
  subscribeAdminProducts,
  toggleAdminPaymentMethod,
  toggleAdminProductActive,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from '../lib/firebase';
import { compressGalleryImage } from '../lib/imageUpload';
import {
  formatInr,
  ORDER_STATUSES,
  OrderStatus,
  PAYMENT_STATUSES,
  PaymentMethod,
  PaymentMethodType,
  PaymentStatus,
  RIVO_CATEGORIES,
  RivoCategory,
  RivoOrder,
  RivoProduct,
  StoreSettings,
} from '../types/rivo';
import { ProductVisual } from './ProductVisual';

interface AdminPortalProps {
  user: User | null;
  authReady: boolean;
  storeSettings: StoreSettings;
  onCatalogMutated: () => void;
  onPaymentsMutated: () => void;
  onSettingsMutated: (next: StoreSettings) => void;
  onOpenAttachment: () => void;
}

type AdminTab = 'orders' | 'products' | 'payments' | 'settings';

const EMPTY_PRODUCT_FORM: SaveProductInput = {
  title: '',
  category: 'Websites',
  itemType: 'digital',
  priceInr: 4999,
  deliveryEstimate: '3–5 days',
  summary: '',
  deliverables: ['Custom deliverables included', 'Revision round included'],
  variants: [{ label: 'Standard Package', priceDeltaInr: 0 }],
  imageUrl: STUDIO_IMAGE_PRESETS[0].url,
  visualKey: '',
  featured: true,
  active: true,
};

const EMPTY_PAYMENT_FORM: SavePaymentMethodInput = {
  name: '',
  type: 'upi',
  upiId: '',
  accountName: '',
  accountNumber: '',
  ifscCode: '',
  bankName: '',
  paymentLink: '',
  qrImageUrl: '',
  instructions: 'Scan the QR code or transfer via UPI, then enter your UTR number while ordering.',
  enabled: true,
};

const PAYMENT_TYPE_OPTIONS: { value: PaymentMethodType; label: string }[] = [
  { value: 'upi', label: 'UPI / QR Code (GPay, PhonePe, Paytm)' },
  { value: 'bank', label: 'Bank Transfer (IMPS / NEFT)' },
  { value: 'link', label: 'Online Payment Link (Razorpay / Stripe / PayPal)' },
  { value: 'cod', label: 'Cash on Delivery (COD)' },
  { value: 'custom', label: 'Custom Payment Method' },
];

export function AdminPortal({
  user,
  authReady,
  storeSettings,
  onCatalogMutated,
  onPaymentsMutated,
  onSettingsMutated,
  onOpenAttachment,
}: AdminPortalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<RivoOrder[]>([]);
  const [products, setProducts] = useState<RivoProduct[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);

  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'All'>('All');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [authLoading, setAuthLoading] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [seedingPayments, setSeedingPayments] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Product editor modal state
  const [productEditorOpen, setProductEditorOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productForm, setProductForm] = useState<SaveProductInput>(EMPTY_PRODUCT_FORM);
  const [deliverablesText, setDeliverablesText] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingProductImg, setUploadingProductImg] = useState(false);
  const [uploadedImgInfo, setUploadedImgInfo] = useState<string | null>(null);
  const productFileInputRef = useRef<HTMLInputElement | null>(null);

  // Payment method editor modal state
  const [paymentEditorOpen, setPaymentEditorOpen] = useState(false);
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [paymentForm, setPaymentForm] = useState<SavePaymentMethodInput>(EMPTY_PAYMENT_FORM);
  const [savingPayment, setSavingPayment] = useState(false);
  const [uploadingQrImg, setUploadingQrImg] = useState(false);
  const qrFileInputRef = useRef<HTMLInputElement | null>(null);

  // Store settings form state
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(storeSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const isAdmin = isVerifiedAdminEmail(user?.email, user?.emailVerified);
  const uid = user?.uid;

  useEffect(() => {
    setSettingsForm(storeSettings);
  }, [storeSettings]);

  useEffect(() => {
    if (!authReady || !uid || !isAdmin) return;

    const unsubOrders = subscribeAdminOrders(
      (data) => setOrders(data),
      (err) => setAdminError(err.message)
    );
    const unsubProducts = subscribeAdminProducts(
      (data) => setProducts(data),
      (err) => setAdminError(err.message)
    );
    const unsubPayments = subscribeAdminPaymentMethods(
      (data) => setPaymentMethods(data),
      (err) => setAdminError(err.message)
    );

    return () => {
      unsubOrders();
      unsubProducts();
      unsubPayments();
    };
  }, [authReady, uid, isAdmin]);

  const showNotice = (msg: string) => {
    setActionNotice(msg);
    window.setTimeout(() => setActionNotice(null), 3200);
  };

  const handleSignIn = async () => {
    setAdminError(null);
    setAuthLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setOrders([]);
    setProducts([]);
    setPaymentMethods([]);
  };

  // ------------------------------------------------------------------
  // Product Handlers (including Gallery Photo Upload)
  // ------------------------------------------------------------------
  const handleSeedStarter = async () => {
    setAdminError(null);
    setSeeding(true);
    try {
      await seedStarterCatalog();
      onCatalogMutated();
      showNotice('Starter catalog (11 items) imported into Firestore.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not import starter catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const openCreateProductModal = () => {
    setEditingProductId(null);
    setProductForm(EMPTY_PRODUCT_FORM);
    setDeliverablesText(EMPTY_PRODUCT_FORM.deliverables.join('\n'));
    setUploadedImgInfo(null);
    setAdminError(null);
    setProductEditorOpen(true);
  };

  const openEditProductModal = (product: RivoProduct) => {
    setEditingProductId(product.id);
    setProductForm({
      id: product.id,
      title: product.title,
      category: product.category,
      itemType: product.itemType,
      priceInr: product.priceInr,
      deliveryEstimate: product.deliveryEstimate,
      summary: product.summary,
      deliverables: product.deliverables,
      variants:
        product.variants.length > 0
          ? product.variants
          : [{ label: 'Standard', priceDeltaInr: 0 }],
      imageUrl: product.imageUrl,
      visualKey: product.visualKey || '',
      featured: product.featured,
      active: product.active,
    });
    setDeliverablesText(product.deliverables.join('\n'));
    setUploadedImgInfo(
      product.imageUrl.startsWith('data:image/') ? 'Gallery photo attached' : null
    );
    setAdminError(null);
    setProductEditorOpen(true);
  };

  const handleProductGalleryPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAdminError(null);
    setUploadingProductImg(true);
    try {
      const result = await compressGalleryImage(file, 900);
      setProductForm((prev) => ({
        ...prev,
        imageUrl: result.dataUrl,
        visualKey: '',
      }));
      setUploadedImgInfo(`${file.name} · ${result.sizeKb} KB (optimized)`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to load gallery image.');
    } finally {
      setUploadingProductImg(false);
      if (productFileInputRef.current) {
        productFileInputRef.current.value = '';
      }
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);

    if (productForm.title.trim().length < 2) {
      setAdminError('Product title must be at least 2 characters.');
      return;
    }
    if (productForm.priceInr <= 0) {
      setAdminError('Price in INR must be greater than zero.');
      return;
    }

    const parsedDeliverables = deliverablesText
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    setSavingProduct(true);
    try {
      await saveAdminProduct(
        {
          ...productForm,
          id: editingProductId ?? undefined,
          deliverables: parsedDeliverables,
        },
        Boolean(editingProductId)
      );
      setProductEditorOpen(false);
      onCatalogMutated();
      showNotice(editingProductId ? 'Product updated.' : 'New product published to Rivo.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to save product.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleToggleProduct = async (product: RivoProduct) => {
    setAdminError(null);
    try {
      await toggleAdminProductActive(product.id, !product.active);
      onCatalogMutated();
      showNotice(product.active ? 'Listing hidden from storefront.' : 'Listing visible on storefront.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not update visibility.');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    setAdminError(null);
    try {
      await deleteAdminProduct(productId);
      setConfirmDeleteId(null);
      onCatalogMutated();
      showNotice('Product deleted.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not delete product.');
    }
  };

  // ------------------------------------------------------------------
  // Payment Method Handlers (including QR Upload from Gallery)
  // ------------------------------------------------------------------
  const handleSeedStarterPayments = async () => {
    setAdminError(null);
    setSeedingPayments(true);
    try {
      await seedStarterPaymentMethods();
      onPaymentsMutated();
      showNotice('Starter payment methods (UPI, Bank Transfer, COD) added — tap Edit to add your UPI ID & QR.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not load starter payment methods.');
    } finally {
      setSeedingPayments(false);
    }
  };

  const openCreatePaymentModal = () => {
    setEditingPaymentId(null);
    setPaymentForm(EMPTY_PAYMENT_FORM);
    setAdminError(null);
    setPaymentEditorOpen(true);
  };

  const openEditPaymentModal = (method: PaymentMethod) => {
    setEditingPaymentId(method.id);
    setPaymentForm({
      id: method.id,
      name: method.name,
      type: method.type,
      upiId: method.upiId,
      accountName: method.accountName,
      accountNumber: method.accountNumber,
      ifscCode: method.ifscCode,
      bankName: method.bankName,
      paymentLink: method.paymentLink,
      qrImageUrl: method.qrImageUrl,
      instructions: method.instructions,
      enabled: method.enabled,
    });
    setAdminError(null);
    setPaymentEditorOpen(true);
  };

  const handleQrGalleryPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAdminError(null);
    setUploadingQrImg(true);
    try {
      const result = await compressGalleryImage(file, 640);
      setPaymentForm((prev) => ({
        ...prev,
        qrImageUrl: result.dataUrl,
      }));
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Failed to load QR image.');
    } finally {
      setUploadingQrImg(false);
      if (qrFileInputRef.current) {
        qrFileInputRef.current.value = '';
      }
    }
  };

  const handleSavePaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);

    if (paymentForm.name.trim().length < 2) {
      setAdminError('Please give this payment method a name (e.g., UPI / Google Pay).');
      return;
    }

    setSavingPayment(true);
    try {
      await saveAdminPaymentMethod(
        {
          ...paymentForm,
          id: editingPaymentId ?? undefined,
        },
        Boolean(editingPaymentId)
      );
      setPaymentEditorOpen(false);
      onPaymentsMutated();
      showNotice(editingPaymentId ? 'Payment method updated.' : 'Payment method added to checkout.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not save payment method.');
    } finally {
      setSavingPayment(false);
    }
  };

  const handleTogglePaymentMethod = async (method: PaymentMethod) => {
    setAdminError(null);
    try {
      await toggleAdminPaymentMethod(method.id, !method.enabled);
      onPaymentsMutated();
      showNotice(method.enabled ? 'Payment method disabled.' : 'Payment method enabled at checkout.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not update payment method.');
    }
  };

  const handleDeletePaymentMethod = async (methodId: string) => {
    setAdminError(null);
    try {
      await deleteAdminPaymentMethod(methodId);
      setConfirmDeleteId(null);
      onPaymentsMutated();
      showNotice('Payment method deleted.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not delete payment method.');
    }
  };

  // ------------------------------------------------------------------
  // Order Handlers
  // ------------------------------------------------------------------
  const handleOrderStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    setAdminError(null);
    try {
      await updateOrderStatus(orderId, nextStatus);
      showNotice(`Order marked as ${nextStatus}.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not update order status.');
    }
  };

  const handleOrderPaymentStatusChange = async (
    orderId: string,
    nextPaymentStatus: PaymentStatus
  ) => {
    setAdminError(null);
    try {
      await updateOrderPaymentStatus(orderId, nextPaymentStatus);
      showNotice(`Payment marked as ${nextPaymentStatus}.`);
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not update payment status.');
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    setAdminError(null);
    try {
      await deleteAdminOrder(orderId);
      setConfirmDeleteId(null);
      showNotice('Order removed.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not delete order.');
    }
  };

  // ------------------------------------------------------------------
  // Store Settings Handler
  // ------------------------------------------------------------------
  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminError(null);
    setSavingSettings(true);
    try {
      await saveStoreSettings(settingsForm);
      onSettingsMutated(settingsForm);
      showNotice('Storefront settings saved and live.');
    } catch (err) {
      setAdminError(err instanceof Error ? err.message : 'Could not save store settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  // ------------------------------------------------------------------
  // Auth Gates
  // ------------------------------------------------------------------
  if (!authReady) {
    return (
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-20 text-center">
        <p className="text-sm text-slate-500">Checking admin session...</p>
      </section>
    );
  }

  if (!user) {
    return (
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-20">
        <div className="max-w-md mx-auto p-8 rounded-2xl border border-slate-200 bg-white">
          <div className="w-14 h-14 rounded-xl overflow-hidden border border-slate-200 bg-[#fafaf8]">
            <img
              src={RIVO_LOGO_IMAGE}
              alt="Rivo logo"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <h1 className="mt-5 font-display text-2xl font-bold text-slate-950">
            Rivo Owner Control Center
          </h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Sign in with your Google store owner account to add products with gallery photos, set up
            payment methods (UPI, QR, Bank, Links, COD), verify customer payments, and manage all
            storefront settings.
          </p>

          {adminError && (
            <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {adminError}
            </div>
          )}

          <button
            type="button"
            disabled={authLoading}
            onClick={handleSignIn}
            className="mt-6 w-full py-3 px-5 text-sm font-semibold text-white bg-slate-950 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors min-h-[44px]"
          >
            {authLoading ? 'Opening Google Sign-In...' : 'Sign in with Google'}
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-[1200px] mx-auto px-5 sm:px-8 py-20">
        <div className="max-w-md mx-auto p-8 rounded-2xl border border-slate-200 bg-slate-50">
          <h1 className="font-display text-xl font-bold text-slate-950">Owner Access Required</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            You are signed in as <span className="font-medium text-slate-900">{user.email}</span>.
            The Rivo Admin Portal is restricted to the verified store owner ({ADMIN_EMAIL}).
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="mt-6 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </section>
    );
  }

  const paidRevenueInr = orders
    .filter((o) => o.paymentStatus === 'Paid' && o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalInr, 0);
  const totalOrderVolumeInr = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((sum, o) => sum + o.totalInr, 0);
  const enabledPaymentsCount = paymentMethods.filter((m) => m.enabled).length;
  const activeListingsCount = products.filter((p) => p.active).length;

  const filteredOrders =
    statusFilter === 'All' ? orders : orders.filter((o) => o.status === statusFilter);

  return (
    <section className="bg-slate-50/50 min-h-[calc(100vh-4rem)] py-10 lg:py-12">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        {/* Admin Top Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-8 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-[#fafaf8] shrink-0">
              <img
                src={RIVO_LOGO_IMAGE}
                alt="Rivo logo"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                Rivo Admin Control Center
              </h1>
              <p className="mt-0.5 text-sm text-slate-600">
                {user.email} · Manage products, gallery photos, payment methods, orders &amp; store
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={openCreateProductModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Product</span>
            </button>
            <button
              type="button"
              onClick={openCreatePaymentModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <CreditCard className="w-4 h-4 text-sky-700" />
              <span>Add Payment</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Notices / Errors */}
        {actionNotice && (
          <div className="mt-6 p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-sm font-medium text-sky-900">
            {actionNotice}
          </div>
        )}
        {adminError && (
          <div className="mt-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
            {adminError}
          </div>
        )}

        {/* KPI Summary Row */}
        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 bg-white rounded-xl border border-slate-200">
            <span className="text-xs font-medium text-slate-500">Total Orders</span>
            <div className="mt-1.5 font-display text-2xl font-bold text-slate-950 tabular-nums">
              {orders.length}
            </div>
          </div>
          <div className="p-5 bg-white rounded-xl border border-slate-200">
            <span className="text-xs font-medium text-slate-500">Paid / Total Volume</span>
            <div className="mt-1.5 font-display text-xl sm:text-2xl font-bold text-slate-950 tabular-nums">
              {formatInr(paidRevenueInr)}{' '}
              <span className="text-xs font-medium text-slate-400">
                / {formatInr(totalOrderVolumeInr)}
              </span>
            </div>
          </div>
          <div className="p-5 bg-white rounded-xl border border-slate-200">
            <span className="text-xs font-medium text-slate-500">Active Products</span>
            <div className="mt-1.5 font-display text-2xl font-bold text-slate-950 tabular-nums">
              {activeListingsCount}
            </div>
          </div>
          <div className="p-5 bg-white rounded-xl border border-slate-200">
            <span className="text-xs font-medium text-slate-500">Active Payment Methods</span>
            <div className="mt-1.5 font-display text-2xl font-bold text-sky-700 tabular-nums">
              {enabledPaymentsCount}
            </div>
          </div>
        </div>

        {/* 4 Control Tabs */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'orders'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('products')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'products'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Products ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'payments'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Payments ({paymentMethods.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'settings'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              Store Settings
            </button>
          </div>

          {activeTab === 'orders' && (
            <div className="flex items-center gap-2 overflow-x-auto">
              {(['All', ...ORDER_STATUSES] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === st
                      ? 'bg-slate-950 text-white border-slate-950'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ============================================================
            TAB 1: ORDERS & PAYMENT VERIFICATION
        ============================================================ */}
        {activeTab === 'orders' && (
          <div className="mt-6 space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-xl border border-slate-200">
                <p className="font-display text-base font-semibold text-slate-900">
                  No orders in this view yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Orders submitted from the Rivo storefront checkout appear here in real time.
                </p>
              </div>
            ) : (
              filteredOrders.map((order) => {
                const isExpanded = expandedOrderId === order.id;
                return (
                  <div
                    key={order.id}
                    className="bg-white rounded-xl border border-slate-200 overflow-hidden"
                  >
                    <div className="p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-slate-900">
                            {order.orderCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {new Date(order.createdAtMs).toLocaleDateString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{order.paymentMethodName}</span>
                          {order.paymentReference && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono text-sky-700">
                                Ref: {order.paymentReference}
                              </span>
                            </>
                          )}
                        </div>
                        <div className="mt-1 font-display text-base font-semibold text-slate-950">
                          {order.customerName}{' '}
                          <span className="font-sans text-sm font-normal text-slate-500">
                            ({order.customerPhone})
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                        <span className="font-display text-base font-bold text-slate-950 tabular-nums mr-1">
                          {formatInr(order.totalInr)}
                        </span>

                        <select
                          value={order.paymentStatus}
                          aria-label={`Payment status for ${order.orderCode}`}
                          onChange={(e) =>
                            handleOrderPaymentStatusChange(
                              order.id,
                              e.target.value as PaymentStatus
                            )
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg focus:border-sky-600 focus:outline-none"
                        >
                          {PAYMENT_STATUSES.map((ps) => (
                            <option key={ps} value={ps}>
                              Pay: {ps}
                            </option>
                          ))}
                        </select>

                        <select
                          value={order.status}
                          aria-label={`Order status for ${order.orderCode}`}
                          onChange={(e) =>
                            handleOrderStatusChange(order.id, e.target.value as OrderStatus)
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors"
                        >
                          <span>{isExpanded ? 'Hide' : 'Inspect'}</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="px-5 pb-5 pt-4 border-t border-slate-100 bg-slate-50/60 grid grid-cols-1 lg:grid-cols-3 gap-6 text-sm">
                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Ordered Items &amp; Payment
                          </h4>
                          <ul className="mt-2.5 space-y-2">
                            {order.items.map((item, idx) => (
                              <li key={idx} className="flex justify-between gap-2 text-slate-800">
                                <span>
                                  {item.quantity} × {item.title} ({item.variantLabel})
                                </span>
                                <span className="font-semibold tabular-nums shrink-0">
                                  {formatInr(item.unitPriceInr * item.quantity)}
                                </span>
                              </li>
                            ))}
                          </ul>
                          <div className="mt-4 pt-3 border-t border-slate-200/80 space-y-1 text-xs text-slate-600">
                            <div>
                              Email: <span className="text-slate-900">{order.customerEmail}</span>
                            </div>
                            <div>
                              Payment Method:{' '}
                              <span className="font-medium text-slate-900">
                                {order.paymentMethodName}
                              </span>
                            </div>
                            <div>
                              UTR / Reference:{' '}
                              <span className="font-mono text-slate-900">
                                {order.paymentReference || 'Not provided'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                            Project Brief
                          </h4>
                          {order.hasDigitalItems ? (
                            <div className="mt-2.5 space-y-1.5 text-slate-700">
                              {order.projectBrief.brandName && (
                                <p>
                                  <span className="font-medium text-slate-900">Brand:</span>{' '}
                                  {order.projectBrief.brandName}
                                </p>
                              )}
                              <p className="whitespace-pre-wrap">
                                {order.projectBrief.goals || 'No notes provided.'}
                              </p>
                              {order.projectBrief.referenceUrl && (
                                <p className="text-xs text-sky-700 break-all">
                                  Ref: {order.projectBrief.referenceUrl}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="mt-2.5 text-slate-500">No digital services in order.</p>
                          )}
                        </div>

                        <div className="flex flex-col justify-between">
                          <div>
                            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                              Shipping Address
                            </h4>
                            {order.hasPhysicalItems ? (
                              <p className="mt-2.5 text-slate-700 leading-relaxed">
                                {order.shippingAddress.line1}
                                <br />
                                {order.shippingAddress.city}, {order.shippingAddress.state} —{' '}
                                <span className="font-mono">{order.shippingAddress.pinCode}</span>
                              </p>
                            ) : (
                              <p className="mt-2.5 text-slate-500">Digital delivery only.</p>
                            )}
                          </div>

                          <div className="mt-4 pt-3 border-t border-slate-200 flex justify-end">
                            {confirmDeleteId === order.id ? (
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-red-700 font-medium">
                                  Confirm delete?
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteOrder(order.id)}
                                  className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2.5 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-md"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(order.id)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete Order</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2: PRODUCTS & GALLERY UPLOAD
        ============================================================ */}
        {activeTab === 'products' && (
          <div className="mt-6">
            {products.length === 0 ? (
              <div className="p-10 text-center bg-white rounded-xl border border-slate-200">
                <p className="font-display text-lg font-semibold text-slate-950">
                  Cloud catalog is ready to initialize
                </p>
                <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                  The storefront currently displays Rivo&apos;s starter catalog. Import all 11
                  starter products into Firestore or add a brand-new listing with photos from your
                  gallery.
                </p>
                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={seeding}
                    onClick={handleSeedStarter}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>{seeding ? 'Importing...' : 'Import Starter Catalog (11 Items)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={openCreateProductModal}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors"
                  >
                    <ImagePlus className="w-4 h-4 text-sky-700" />
                    <span>Add Item with Gallery Photo</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-5">Listing</th>
                        <th className="py-3.5 px-4">Category</th>
                        <th className="py-3.5 px-4">Price (INR)</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {products.map((product) => (
                        <tr key={product.id} className="hover:bg-slate-50/50">
                          <td className="py-4 px-5">
                            <div className="flex items-center gap-3.5">
                              <div className="w-14 h-11 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                                <ProductVisual
                                  imageUrl={product.imageUrl}
                                  visualKey={product.visualKey}
                                  title={product.title}
                                  category={product.category}
                                />
                              </div>
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-950 truncate max-w-[260px]">
                                  {product.title}
                                </div>
                                <div className="text-xs text-slate-500">
                                  {product.deliveryEstimate} · {product.variants.length} option(s)
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-4 px-4 text-slate-700 whitespace-nowrap">
                            {product.category}
                          </td>
                          <td className="py-4 px-4 font-semibold text-slate-950 tabular-nums whitespace-nowrap">
                            {formatInr(product.priceInr)}
                          </td>
                          <td className="py-4 px-4 whitespace-nowrap text-xs font-semibold">
                            <span className={product.active ? 'text-sky-700' : 'text-slate-400'}>
                              {product.active ? 'Visible' : 'Hidden'}
                            </span>
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleProduct(product)}
                                title={product.active ? 'Hide from store' : 'Show in store'}
                                className="p-2 text-slate-500 hover:text-slate-950 border border-slate-200 rounded-lg transition-colors"
                                aria-label={product.active ? 'Hide listing' : 'Show listing'}
                              >
                                {product.active ? (
                                  <EyeOff className="w-4 h-4" />
                                ) : (
                                  <Eye className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditProductModal(product)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              {confirmDeleteId === product.id ? (
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(product.id)}
                                    className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="px-2.5 py-1.5 text-xs text-slate-600 border border-slate-200 rounded-lg"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(product.id)}
                                  aria-label={`Delete ${product.title}`}
                                  className="p-2 text-slate-400 hover:text-red-600 border border-slate-200 rounded-lg transition-colors"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 3: PAYMENT METHODS MANAGER
        ============================================================ */}
        {activeTab === 'payments' && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-5 bg-white rounded-xl border border-slate-200">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Checkout Payment Methods
                </h2>
                <p className="text-sm text-slate-600">
                  Add your UPI ID, upload your QR code from gallery, add Bank Transfer, Razorpay /
                  PayPal links, or Cash on Delivery. Enabled methods appear immediately at checkout.
                </p>
              </div>
              <button
                type="button"
                onClick={openCreatePaymentModal}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Add Payment Method</span>
              </button>
            </div>

            {paymentMethods.length === 0 ? (
              <div className="p-10 text-center bg-white rounded-xl border border-slate-200">
                <CreditCard className="w-9 h-9 text-slate-300 mx-auto" />
                <p className="mt-3 font-display text-base font-semibold text-slate-950">
                  No payment methods added yet
                </p>
                <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
                  Add a UPI / QR method, Bank Account, Payment Link, or Cash on Delivery so
                  customers can pay directly during Rivo checkout.
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={openCreatePaymentModal}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Payment Method</span>
                  </button>
                  <button
                    type="button"
                    disabled={seedingPayments}
                    onClick={handleSeedStarterPayments}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-60 rounded-lg transition-colors"
                  >
                    <Download className="w-4 h-4 text-sky-700" />
                    <span>
                      {seedingPayments ? 'Loading...' : 'Load Starter UPI, Bank & COD'}
                    </span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paymentMethods.map((method) => (
                  <div
                    key={method.id}
                    className="p-5 bg-white rounded-xl border border-slate-200 flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                          <span className="uppercase tracking-wider">{method.type}</span>
                          <span aria-hidden="true">·</span>
                          <span className={method.enabled ? 'text-sky-700 font-semibold' : 'text-slate-400'}>
                            {method.enabled ? 'Enabled at checkout' : 'Disabled'}
                          </span>
                        </div>
                        <h3 className="mt-1 font-display text-lg font-bold text-slate-950">
                          {method.name}
                        </h3>

                        <div className="mt-2.5 space-y-1 text-xs text-slate-600">
                          {method.upiId && (
                            <div>
                              UPI ID:{' '}
                              <span className="font-mono font-semibold text-slate-900">
                                {method.upiId}
                              </span>
                            </div>
                          )}
                          {method.bankName && (
                            <div>
                              Bank: <span className="font-medium text-slate-900">{method.bankName}</span>
                            </div>
                          )}
                          {method.accountNumber && (
                            <div>
                              A/C:{' '}
                              <span className="font-mono text-slate-900">{method.accountNumber}</span>{' '}
                              {method.ifscCode && `(${method.ifscCode})`}
                            </div>
                          )}
                          {method.paymentLink && (
                            <div className="truncate text-sky-700">{method.paymentLink}</div>
                          )}
                          {method.instructions && (
                            <p className="pt-1 text-slate-500 line-clamp-2">{method.instructions}</p>
                          )}
                        </div>
                      </div>

                      {method.qrImageUrl && (
                        <div className="w-20 h-20 rounded-lg border border-slate-200 bg-slate-50 p-1 shrink-0 overflow-hidden">
                          <img
                            src={method.qrImageUrl}
                            alt={`${method.name} QR`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePaymentMethod(method)}
                        className="text-xs font-semibold text-slate-700 hover:text-sky-700 transition-colors"
                      >
                        {method.enabled ? 'Disable at Checkout' : 'Enable at Checkout'}
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditPaymentModal(method)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 hover:border-slate-300 rounded-lg"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>

                        {confirmDeleteId === method.id ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleDeletePaymentMethod(method.id)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 text-xs text-slate-600 border border-slate-200 rounded-lg"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(method.id)}
                            aria-label={`Delete ${method.name}`}
                            className="p-2 text-slate-400 hover:text-red-600 border border-slate-200 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ============================================================
            TAB 4: STORE SETTINGS & GLOBAL CONTROLS
        ============================================================ */}
        {activeTab === 'settings' && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleSaveStoreSettings}
              className="lg:col-span-8 p-6 sm:p-8 bg-white rounded-xl border border-slate-200 space-y-5"
            >
              <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
                <Settings className="w-5 h-5 text-sky-700" />
                <h2 className="font-display text-lg font-bold text-slate-950">
                  Global Storefront Controls
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Store Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={settingsForm.storeName}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, storeName: e.target.value })
                    }
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Support Email
                  </label>
                  <input
                    type="email"
                    maxLength={120}
                    value={settingsForm.supportEmail}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, supportEmail: e.target.value })
                    }
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    WhatsApp / Support Number (Shown in Footer)
                  </label>
                  <input
                    type="text"
                    maxLength={30}
                    value={settingsForm.whatsappNumber}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })
                    }
                    placeholder="+91 98765 43210"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Hero Headline
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={settingsForm.heroHeadline}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, heroHeadline: e.target.value })
                    }
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Hero Subtitle
                  </label>
                  <textarea
                    rows={2}
                    required
                    maxLength={320}
                    value={settingsForm.heroSubtitle}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, heroSubtitle: e.target.value })
                    }
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none resize-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Top Announcement Banner Text
                  </label>
                  <input
                    type="text"
                    maxLength={160}
                    value={settingsForm.announcementText}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, announcementText: e.target.value })
                    }
                    placeholder="e.g. Free pan-India shipping on gaming gear"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsForm.showAnnouncement}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, showAnnouncement: e.target.checked })
                    }
                    className="rounded border-slate-300 text-sky-600"
                  />
                  <span>Display top announcement banner on storefront</span>
                </label>

                <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settingsForm.acceptingOrders}
                    onChange={(e) =>
                      setSettingsForm({ ...settingsForm, acceptingOrders: e.target.checked })
                    }
                    className="rounded border-slate-300 text-sky-600"
                  />
                  <span>Accepting new customer orders at checkout</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSettings ? 'Saving...' : 'Save Store Settings'}</span>
                </button>
              </div>
            </form>

            <div className="lg:col-span-4 space-y-4">
              <div className="p-6 bg-white rounded-xl border border-slate-200">
                <h3 className="font-display text-base font-bold text-slate-950">
                  Shareable Rivo Catalog Attachment
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  Export a crisp PNG poster or copyable text card with your updated logo and live
                  INR starting prices across all offerings.
                </p>
                <button
                  type="button"
                  onClick={onOpenAttachment}
                  className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-sky-700 rounded-lg transition-colors"
                >
                  <FileDown className="w-4 h-4" />
                  <span>Open Catalog Attachment</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ============================================================
          MODAL 1: PRODUCT ADD / EDIT WITH GALLERY PHOTO UPLOAD
      ============================================================ */}
      {productEditorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={editingProductId ? 'Edit Product' : 'Add New Product'}
        >
          <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-950">
                {editingProductId ? 'Edit Listing' : 'Add New Item to Sell on Rivo'}
              </h2>
              <button
                type="button"
                onClick={() => setProductEditorOpen(false)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-950"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-5">
              {/* GALLERY / ALBUM PHOTO PICKER SECTION */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Product Photo (Direct Upload from Gallery / Album)
                    </span>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tap the button or photo box below to select directly from your phone gallery
                      or album.
                    </p>
                  </div>
                  <input
                    id="rivo-product-gallery-input"
                    ref={productFileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleProductGalleryPick}
                    className="sr-only"
                  />
                  <label
                    htmlFor="rivo-product-gallery-input"
                    className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] ${
                      uploadingProductImg ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>
                      {uploadingProductImg ? 'Optimizing Photo...' : 'Upload from Gallery / Album'}
                    </span>
                  </label>
                </div>

                {/* Live Tappable 4:3 Photo Preview */}
                <div className="flex flex-col sm:flex-row gap-4 items-start">
                  <label
                    htmlFor="rivo-product-gallery-input"
                    title="Tap to pick product image from gallery"
                    className="relative group block w-full sm:w-44 aspect-[4/3] rounded-lg overflow-hidden border-2 border-dashed border-sky-300 hover:border-sky-500 bg-white shrink-0 cursor-pointer"
                  >
                    <ProductVisual
                      imageUrl={productForm.imageUrl}
                      visualKey={productForm.visualKey}
                      title={productForm.title || 'Preview'}
                      category={productForm.category}
                    />
                    <span className="absolute inset-x-0 bottom-0 py-1.5 px-2 bg-slate-950/70 text-white text-[11px] font-medium text-center">
                      Tap to change photo
                    </span>
                  </label>

                  <div className="flex-1 w-full space-y-2.5">
                    {uploadedImgInfo && (
                      <div className="flex items-center justify-between gap-2 text-xs text-sky-800 bg-sky-50 border border-sky-200 rounded-lg px-3 py-2">
                        <span className="truncate">{uploadedImgInfo}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setProductForm({ ...productForm, imageUrl: '', visualKey: '' });
                            setUploadedImgInfo(null);
                          }}
                          className="text-red-600 font-semibold hover:underline shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    )}

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Or Pick a Built-In Studio Photo
                      </label>
                      <select
                        value={
                          STUDIO_IMAGE_PRESETS.find(
                            (p) =>
                              p.url === productForm.imageUrl &&
                              p.visualKey === productForm.visualKey
                          )?.label ?? 'custom'
                        }
                        onChange={(e) => {
                          const preset = STUDIO_IMAGE_PRESETS.find(
                            (p) => p.label === e.target.value
                          );
                          if (preset) {
                            setProductForm({
                              ...productForm,
                              imageUrl: preset.url,
                              visualKey: preset.visualKey,
                            });
                            setUploadedImgInfo(null);
                          }
                        }}
                        className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                      >
                        <option value="custom">Gallery Upload / Custom URL</option>
                        {STUDIO_IMAGE_PRESETS.map((preset) => (
                          <option key={preset.label} value={preset.label}>
                            {preset.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Or Paste Image URL
                      </label>
                      <input
                        type="text"
                        value={productForm.imageUrl.startsWith('data:image/') ? '' : productForm.imageUrl}
                        onChange={(e) => {
                          setProductForm({
                            ...productForm,
                            imageUrl: e.target.value,
                            visualKey: '',
                          });
                          setUploadedImgInfo(null);
                        }}
                        placeholder="https://..."
                        className="mt-1 w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={productForm.title}
                    onChange={(e) => setProductForm({ ...productForm, title: e.target.value })}
                    placeholder="e.g. Custom Gaming ID or Pro Business Website"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Category
                  </label>
                  <select
                    value={productForm.category}
                    onChange={(e) => {
                      const cat = e.target.value as RivoCategory;
                      setProductForm({
                        ...productForm,
                        category: cat,
                        itemType: cat === 'Gaming Equipment' ? 'physical' : 'digital',
                      });
                    }}
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:border-sky-600 focus:outline-none"
                  >
                    {RIVO_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Fulfillment Type
                  </label>
                  <select
                    value={productForm.itemType}
                    onChange={(e) =>
                      setProductForm({
                        ...productForm,
                        itemType: e.target.value as 'digital' | 'physical',
                      })
                    }
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:border-sky-600 focus:outline-none"
                  >
                    <option value="digital">Digital Service (Collects Project Brief)</option>
                    <option value="physical">Physical Hardware (Collects Shipping Address)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Base Price (INR ₹)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={5000000}
                    value={productForm.priceInr}
                    onChange={(e) =>
                      setProductForm({ ...productForm, priceInr: Number(e.target.value) })
                    }
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-mono border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Delivery Estimate
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={60}
                    value={productForm.deliveryEstimate}
                    onChange={(e) =>
                      setProductForm({ ...productForm, deliveryEstimate: e.target.value })
                    }
                    placeholder="e.g. 24–48 hrs or 2–4 days shipping"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Summary Description
                </label>
                <textarea
                  required
                  rows={2}
                  maxLength={500}
                  value={productForm.summary}
                  onChange={(e) => setProductForm({ ...productForm, summary: e.target.value })}
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Deliverables / Specs (one per line, max 10)
                </label>
                <textarea
                  rows={3}
                  value={deliverablesText}
                  onChange={(e) => setDeliverablesText(e.target.value)}
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                />
              </div>

              {/* Variants Editor */}
              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Package / Edition Options
                  </label>
                  {productForm.variants.length < 6 && (
                    <button
                      type="button"
                      onClick={() =>
                        setProductForm({
                          ...productForm,
                          variants: [
                            ...productForm.variants,
                            { label: 'Pro Edition', priceDeltaInr: 2000 },
                          ],
                        })
                      }
                      className="text-xs font-semibold text-sky-700 hover:text-sky-800"
                    >
                      + Add Option
                    </button>
                  )}
                </div>
                <div className="mt-2 space-y-2">
                  {productForm.variants.map((variant, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        maxLength={60}
                        value={variant.label}
                        onChange={(e) => {
                          const next = [...productForm.variants];
                          next[idx] = { ...next[idx], label: e.target.value };
                          setProductForm({ ...productForm, variants: next });
                        }}
                        placeholder="Option label"
                        className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-lg"
                      />
                      <input
                        type="number"
                        min={0}
                        max={1000000}
                        value={variant.priceDeltaInr}
                        onChange={(e) => {
                          const next = [...productForm.variants];
                          next[idx] = { ...next[idx], priceDeltaInr: Number(e.target.value) };
                          setProductForm({ ...productForm, variants: next });
                        }}
                        placeholder="+₹ Delta"
                        className="w-28 px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                      />
                      {productForm.variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = productForm.variants.filter((_, i) => i !== idx);
                            setProductForm({ ...productForm, variants: next });
                          }}
                          className="p-2 text-slate-400 hover:text-red-600"
                          aria-label="Remove variant"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.active}
                    onChange={(e) => setProductForm({ ...productForm, active: e.target.checked })}
                    className="rounded border-slate-300 text-sky-600"
                  />
                  <span>Visible on storefront</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={productForm.featured}
                    onChange={(e) => setProductForm({ ...productForm, featured: e.target.checked })}
                    className="rounded border-slate-300 text-sky-600"
                  />
                  <span>Featured item</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setProductEditorOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct || uploadingProductImg}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg"
                >
                  {savingProduct
                    ? 'Saving...'
                    : editingProductId
                      ? 'Save Changes'
                      : 'Publish Listing'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================
          MODAL 2: PAYMENT METHOD ADD / EDIT (WITH QR GALLERY UPLOAD)
      ============================================================ */}
      {paymentEditorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={editingPaymentId ? 'Edit Payment Method' : 'Add Payment Method'}
        >
          <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-950">
                {editingPaymentId ? 'Edit Payment Method' : 'Add Payment Method'}
              </h2>
              <button
                type="button"
                onClick={() => setPaymentEditorOpen(false)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-950"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePaymentMethod} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Payment Method Display Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={paymentForm.name}
                    onChange={(e) => setPaymentForm({ ...paymentForm, name: e.target.value })}
                    placeholder="e.g. UPI / Google Pay / PhonePe"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Method Type
                  </label>
                  <select
                    value={paymentForm.type}
                    onChange={(e) =>
                      setPaymentForm({
                        ...paymentForm,
                        type: e.target.value as PaymentMethodType,
                      })
                    }
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg bg-white focus:border-sky-600 focus:outline-none"
                  >
                    {PAYMENT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* UPI / QR Specific Fields */}
              {paymentForm.type === 'upi' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                        UPI ID
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={paymentForm.upiId}
                        onChange={(e) => setPaymentForm({ ...paymentForm, upiId: e.target.value })}
                        placeholder="yourname@okaxis"
                        className="mt-1 w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Account Holder Name
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={paymentForm.accountName}
                        onChange={(e) =>
                          setPaymentForm({ ...paymentForm, accountName: e.target.value })
                        }
                        placeholder="Rivo Studio"
                        className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                        UPI QR Code Photo (Optional)
                      </span>
                      <input
                        id="rivo-qr-gallery-input"
                        ref={qrFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleQrGalleryPick}
                        className="sr-only"
                      />
                      <label
                        htmlFor="rivo-qr-gallery-input"
                        className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg cursor-pointer ${
                          uploadingQrImg ? 'opacity-60 pointer-events-none' : ''
                        }`}
                      >
                        <QrCode className="w-3.5 h-3.5" />
                        <span>{uploadingQrImg ? 'Loading...' : 'Upload QR from Gallery'}</span>
                      </label>
                    </div>

                    {paymentForm.qrImageUrl && (
                      <div className="mt-3 flex items-center gap-4 p-3 bg-white rounded-lg border border-slate-200">
                        <img
                          src={paymentForm.qrImageUrl}
                          alt="Uploaded UPI QR preview"
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 object-contain rounded border border-slate-100"
                        />
                        <div className="text-xs">
                          <div className="font-semibold text-slate-900">QR Code ready</div>
                          <button
                            type="button"
                            onClick={() => setPaymentForm({ ...paymentForm, qrImageUrl: '' })}
                            className="mt-1 text-red-600 font-semibold hover:underline"
                          >
                            Remove QR image
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Bank Transfer Specific Fields */}
              {paymentForm.type === 'bank' && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      maxLength={100}
                      value={paymentForm.bankName}
                      onChange={(e) => setPaymentForm({ ...paymentForm, bankName: e.target.value })}
                      placeholder="HDFC Bank"
                      className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      maxLength={120}
                      value={paymentForm.accountName}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, accountName: e.target.value })
                      }
                      placeholder="Aarav Ojha"
                      className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Account Number
                    </label>
                    <input
                      type="text"
                      maxLength={60}
                      value={paymentForm.accountNumber}
                      onChange={(e) =>
                        setPaymentForm({ ...paymentForm, accountNumber: e.target.value })
                      }
                      placeholder="50100XXXXXXX"
                      className="mt-1 w-full px-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      maxLength={30}
                      value={paymentForm.ifscCode}
                      onChange={(e) => setPaymentForm({ ...paymentForm, ifscCode: e.target.value })}
                      placeholder="HDFC0001234"
                      className="mt-1 w-full px-3 py-2 text-sm font-mono uppercase bg-white border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Hosted Payment Link Specific Field */}
              {paymentForm.type === 'link' && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Hosted Payment Page URL
                  </label>
                  <input
                    type="url"
                    maxLength={400}
                    value={paymentForm.paymentLink}
                    onChange={(e) =>
                      setPaymentForm({ ...paymentForm, paymentLink: e.target.value })
                    }
                    placeholder="https://rzp.io/l/rivo-pay"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Customer Payment Instructions
                </label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={paymentForm.instructions}
                  onChange={(e) =>
                    setPaymentForm({ ...paymentForm, instructions: e.target.value })
                  }
                  placeholder="Instructions displayed to buyers during checkout..."
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg resize-none"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={paymentForm.enabled}
                  onChange={(e) => setPaymentForm({ ...paymentForm, enabled: e.target.checked })}
                  className="rounded border-slate-300 text-sky-600"
                />
                <span>Show this payment method to customers at checkout</span>
              </label>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPaymentEditorOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPayment || uploadingQrImg}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg"
                >
                  {savingPayment
                    ? 'Saving...'
                    : editingPaymentId
                      ? 'Save Changes'
                      : 'Save Payment Method'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
