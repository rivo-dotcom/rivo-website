import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Gamepad2,
  ImagePlus,
  IndianRupee,
  LayoutDashboard,
  Lock,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  adminApproveGamingOrderAndDeliver,
  adminCancelOrRefundGamingOrder,
  deleteAdminGamingListing,
  fetchGamingListingImages,
  quickUpdateGamingListing,
  saveAdminGamingListing,
} from '../../lib/gamingFirebase';
import { compressGalleryImage } from '../../lib/imageUpload';
import {
  GamingAccountDetail,
  GamingCategory,
  GamingListing,
  GamingListingStatus,
  GamingOrder,
  GamingPayment,
} from '../../types/gaming';
import { formatInr, StoreSettings } from '../../types/rivo';
import { GamingInvoiceModal } from '../gaming/GamingInvoiceModal';

type GamingAdminSubTab =
  | 'dashboard'
  | 'free-fire'
  | 'bgmi'
  | 'mobile-gaming'
  | 'available'
  | 'sold'
  | 'editor'
  | 'pricing'
  | 'orders'
  | 'payments'
  | 'customers';

interface EditablePhoto {
  id?: string;
  url: string;
  caption: string;
}

interface AdminGamingManagerProps {
  categories: GamingCategory[];
  listings: GamingListing[];
  orders: GamingOrder[];
  payments: GamingPayment[];
  settings: StoreSettings;
}

function getEffectiveListingStatus(listing: GamingListing): GamingListingStatus {
  if (listing.status === 'sold') return 'sold';
  if (listing.status === 'reserved' && (listing.reservedUntilMs || 0) > Date.now()) {
    return 'reserved';
  }
  return 'available';
}

export const AdminGamingManager: React.FC<AdminGamingManagerProps> = ({
  categories,
  listings,
  orders,
  payments,
  settings,
}) => {
  const [subTab, setSubTab] = useState<GamingAdminSubTab>('dashboard');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Inline confirmation states (no window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmCancelOrderId, setConfirmCancelOrderId] = useState<string | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<GamingOrder | null>(null);

  // Listing Editor State
  const [editingListing, setEditingListing] = useState<GamingListing | null>(null);
  const [catSlug, setCatSlug] = useState<string>(categories[0]?.slug || 'free-fire-ids');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [regularPriceInr, setRegularPriceInr] = useState('2499');
  const [priceInr, setPriceInr] = useState('1799');
  const [accountDetails, setAccountDetails] = useState<GamingAccountDetail[]>([
    { label: 'Level', value: '' },
    { label: 'Server', value: 'India' },
  ]);
  const [includedItemsText, setIncludedItemsText] = useState('');
  const [photos, setPhotos] = useState<EditablePhoto[]>([]);
  const [photoUrlDraft, setPhotoUrlDraft] = useState('');
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [listingStatus, setListingStatus] = useState<GamingListingStatus>('available');
  const [featured, setFeatured] = useState(false);
  const [active, setActive] = useState(true);
  const [legalAttested, setLegalAttested] = useState(true);

  // Encrypted Vault Form State (never pre-filled with plaintext from Firestore)
  const [vaultIdentifier, setVaultIdentifier] = useState('');
  const [vaultCredential, setVaultCredential] = useState('');
  const [showVaultCredential, setShowVaultCredential] = useState(false);
  const [vaultRecoveryNotes, setVaultRecoveryNotes] = useState('');
  const [vaultTransferSteps, setVaultTransferSteps] = useState('');
  const [vaultAdditionalDetails, setVaultAdditionalDetails] = useState('');
  const [vaultInstructions, setVaultInstructions] = useState(
    'Follow the official publisher transfer steps immediately and update recovery settings.'
  );
  const [savingListing, setSavingListing] = useState(false);

  // Price Management inline drafts
  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { regularPriceInr: string; priceInr: string }>
  >({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showSuccess = (text: string) => setNotice({ type: 'success', text });
  const showError = (text: string) => setNotice({ type: 'error', text });

  const openNewListingForm = (preferredCategorySlug?: string) => {
    setEditingListing(null);
    setCatSlug(preferredCategorySlug || categories[0]?.slug || 'free-fire-ids');
    setTitle('');
    setDescription('');
    setRegularPriceInr('2499');
    setPriceInr('1799');
    setAccountDetails([
      { label: 'Level', value: '' },
      { label: 'Server', value: 'India' },
    ]);
    setIncludedItemsText('');
    setPhotos([]);
    setPhotoUrlDraft('');
    setListingStatus('available');
    setFeatured(false);
    setActive(true);
    setLegalAttested(true);
    setVaultIdentifier('');
    setVaultCredential('');
    setVaultRecoveryNotes('');
    setVaultTransferSteps('');
    setVaultAdditionalDetails('');
    setVaultInstructions(
      'Follow the official publisher transfer steps immediately and update recovery settings.'
    );
    setNotice(null);
    setSubTab('editor');
  };

  const openEditListingForm = async (item: GamingListing) => {
    setEditingListing(item);
    setCatSlug(item.categorySlug);
    setTitle(item.title);
    setDescription(item.description);
    setRegularPriceInr(String(item.regularPriceInr));
    setPriceInr(String(item.priceInr));
    setAccountDetails(
      item.accountDetails.length > 0
        ? item.accountDetails
        : [
            { label: 'Level', value: '' },
            { label: 'Server', value: 'India' },
          ]
    );
    setIncludedItemsText(item.includedItems.join('\n'));
    setListingStatus(getEffectiveListingStatus(item) === 'sold' ? 'sold' : 'available');
    setFeatured(item.featured);
    setActive(item.active);
    setLegalAttested(item.legalTransferAttested);
    // Keep vault inputs empty so existing AES-256-GCM ciphertext is preserved unless admin rotates credentials
    setVaultIdentifier('');
    setVaultCredential('');
    setVaultRecoveryNotes('');
    setVaultTransferSteps('');
    setVaultAdditionalDetails('');
    setPhotoUrlDraft('');
    setNotice(null);
    setSubTab('editor');

    // Load full multi-photo gallery from gamingProductImages
    const imgs = await fetchGamingListingImages(item.id);
    if (imgs.length > 0) {
      setPhotos(imgs.map((img) => ({ id: img.id, url: img.url, caption: img.caption || '' })));
    } else if (item.coverImageUrl) {
      setPhotos([{ url: item.coverImageUrl, caption: '' }]);
    } else {
      setPhotos([]);
    }
  };

  const handlePhotoFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingPhotos(true);
    setNotice(null);
    try {
      const remainingSlots = Math.max(0, 8 - photos.length);
      if (remainingSlots === 0) {
        showError('Maximum 8 photos per listing allowed. Remove a photo to upload more.');
        return;
      }
      const chosen = Array.from(files).slice(0, remainingSlots);
      const uploaded: EditablePhoto[] = [];
      for (const file of chosen) {
        const res = await compressGalleryImage(file, 960);
        uploaded.push({ url: res.dataUrl, caption: '' });
      }
      setPhotos((prev) => [...prev, ...uploaded]);
      showSuccess(
        `Added ${uploaded.length} photo${uploaded.length > 1 ? 's' : ''} from your gallery (auto-optimized for fast loading).`
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Failed to process selected photos.');
    } finally {
      setUploadingPhotos(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddPhotoUrl = () => {
    const clean = photoUrlDraft.trim();
    if (!clean) return;
    if (!clean.startsWith('https://') && !clean.startsWith('http://') && !clean.startsWith('/')) {
      showError('Please enter a valid image URL starting with https://');
      return;
    }
    if (photos.length >= 8) {
      showError('Maximum 8 photos per listing allowed.');
      return;
    }
    setPhotos((prev) => [...prev, { url: clean, caption: '' }]);
    setPhotoUrlDraft('');
  };

  const movePhoto = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= photos.length) return;
    setPhotos((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleSaveListing = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);

    if (!title.trim()) {
      showError('Please enter a listing title.');
      return;
    }
    if (!legalAttested) {
      showError(
        'Please confirm the legal transfer attestation before publishing this gaming listing.'
      );
      return;
    }

    const sellingNum = Math.round(Number(priceInr));
    const regularNum = Math.round(Number(regularPriceInr) || sellingNum);
    if (!Number.isFinite(sellingNum) || sellingNum < 1) {
      showError('Please enter a valid selling price in INR.');
      return;
    }

    const matchedCat =
      categories.find((c) => c.slug === catSlug) ||
      categories[0] || { slug: 'free-fire-ids', name: 'Free Fire IDs' };

    const parsedIncluded = includedItemsText
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);

    const hasNewVault = Boolean(
      vaultIdentifier.trim() || vaultCredential.trim() || vaultTransferSteps.trim()
    );

    setSavingListing(true);
    try {
      await saveAdminGamingListing(
        {
          id: editingListing?.id,
          categorySlug: matchedCat.slug,
          categoryName: matchedCat.name,
          title: title.trim(),
          description: description.trim(),
          regularPriceInr: Math.max(sellingNum, regularNum),
          priceInr: sellingNum,
          accountDetails: accountDetails.filter((d) => d.label.trim() && d.value.trim()),
          includedItems: parsedIncluded,
          images: photos,
          status: listingStatus,
          featured,
          active,
          legalTransferAttested: legalAttested,
          deliveryCredentials: hasNewVault
            ? {
                accountIdentifier: vaultIdentifier.trim(),
                accessCredential: vaultCredential.trim(),
                recoveryNotes: vaultRecoveryNotes.trim(),
                transferSteps: vaultTransferSteps.trim(),
                additionalDetails: vaultAdditionalDetails.trim(),
                deliveryInstructions: vaultInstructions.trim(),
              }
            : null,
        },
        Boolean(editingListing)
      );

      // Clear plaintext credentials from component memory immediately
      setVaultIdentifier('');
      setVaultCredential('');
      setVaultRecoveryNotes('');
      setVaultTransferSteps('');
      setVaultAdditionalDetails('');

      showSuccess(
        editingListing
          ? `Updated "${title.trim()}"${hasNewVault ? ' with refreshed AES-256-GCM encrypted vault' : ''}. Live on RIVO Gaming Marketplace.`
          : `Published "${title.trim()}"${hasNewVault ? ' with AES-256-GCM encrypted digital delivery' : ''}. Live on RIVO Gaming Marketplace.`
      );
      setEditingListing(null);
      setSubTab(
        matchedCat.slug === 'bgmi-ids'
          ? 'bgmi'
          : matchedCat.slug === 'mobile-gaming-ids'
            ? 'mobile-gaming'
            : 'free-fire'
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Could not save gaming listing.');
    } finally {
      setSavingListing(false);
    }
  };

  const handleQuickStatusToggle = async (item: GamingListing) => {
    setBusyId(item.id);
    setNotice(null);
    try {
      const nextStatus: GamingListingStatus =
        getEffectiveListingStatus(item) === 'sold' ? 'available' : 'sold';
      await quickUpdateGamingListing(item, { status: nextStatus });
      showSuccess(`Marked "${item.title}" as ${nextStatus.toUpperCase()}.`);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Could not update listing status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickFeaturedToggle = async (item: GamingListing) => {
    setBusyId(item.id);
    try {
      await quickUpdateGamingListing(item, { featured: !item.featured });
      showSuccess(
        `${!item.featured ? 'Featured' : 'Removed from featured'}: "${item.title}".`
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Could not toggle featured state.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteListing = async (item: GamingListing) => {
    setBusyId(item.id);
    setNotice(null);
    try {
      await deleteAdminGamingListing(item.id);
      setConfirmDeleteId(null);
      showSuccess(`Deleted listing "${item.title}" and its encrypted vault.`);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Could not delete listing.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveInlinePrice = async (item: GamingListing) => {
    const draft = priceDrafts[item.id];
    const nextPrice = Math.round(Number(draft?.priceInr ?? item.priceInr));
    const nextRegular = Math.round(Number(draft?.regularPriceInr ?? item.regularPriceInr));
    if (!Number.isFinite(nextPrice) || nextPrice < 1) {
      showError('Enter a valid selling price (₹1 or more).');
      return;
    }
    setBusyId(item.id);
    setNotice(null);
    try {
      await quickUpdateGamingListing(item, {
        priceInr: nextPrice,
        regularPriceInr: Math.max(nextPrice, nextRegular),
      });
      showSuccess(`Updated pricing for "${item.title}" to ${formatInr(nextPrice)}.`);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Could not update pricing.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveOrder = async (order: GamingOrder) => {
    setBusyId(order.id);
    setNotice(null);
    try {
      await adminApproveGamingOrderAndDeliver(order);
      showSuccess(
        `Verified payment for ${order.orderCode}, marked listing SOLD, and released encrypted delivery to ${order.customerName}.`
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Could not verify order & release delivery.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCancelOrder = async (order: GamingOrder, mode: 'Cancelled' | 'Refunded') => {
    setBusyId(order.id);
    setNotice(null);
    try {
      await adminCancelOrRefundGamingOrder(order, mode, true);
      setConfirmCancelOrderId(null);
      showSuccess(
        `${mode} order ${order.orderCode} and restocked "${order.listingTitle}" as Available.`
      );
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Could not cancel/refund order.');
    } finally {
      setBusyId(null);
    }
  };

  // Analytics & Aggregations
  const stats = useMemo(() => {
    const availableCount = listings.filter((l) => getEffectiveListingStatus(l) === 'available').length;
    const reservedCount = listings.filter((l) => getEffectiveListingStatus(l) === 'reserved').length;
    const soldCount = listings.filter((l) => getEffectiveListingStatus(l) === 'sold').length;
    const paidOrders = orders.filter((o) => o.paymentStatus === 'Paid');
    const pendingOrders = orders.filter(
      (o) => o.paymentStatus === 'Pending' || o.paymentStatus === 'Verification Pending'
    );
    const totalRevenue = paidOrders.reduce((sum, o) => sum + (o.totalInr || 0), 0);
    const vaultCount = listings.filter((l) => l.hasEncryptedDelivery).length;
    return {
      totalListings: listings.length,
      availableCount,
      reservedCount,
      soldCount,
      paidOrdersCount: paidOrders.length,
      pendingOrdersCount: pendingOrders.length,
      totalRevenue,
      vaultCount,
    };
  }, [listings, orders]);

  const gamingCustomers = useMemo(() => {
    const map = new Map<
      string,
      {
        uid: string;
        name: string;
        email: string;
        phone: string;
        totalOrders: number;
        verifiedOrders: number;
        totalSpentInr: number;
        lastOrderMs: number;
      }
    >();
    for (const o of orders) {
      const key = o.userId || o.customerEmail || o.id;
      const existing = map.get(key) || {
        uid: o.userId,
        name: o.customerName,
        email: o.customerEmail,
        phone: o.customerPhone,
        totalOrders: 0,
        verifiedOrders: 0,
        totalSpentInr: 0,
        lastOrderMs: 0,
      };
      existing.totalOrders += 1;
      if (o.paymentStatus === 'Paid') {
        existing.verifiedOrders += 1;
        existing.totalSpentInr += o.totalInr || 0;
      }
      if (o.createdAtMs > existing.lastOrderMs) {
        existing.lastOrderMs = o.createdAtMs;
        if (o.customerPhone) existing.phone = o.customerPhone;
      }
      map.set(key, existing);
    }
    return Array.from(map.values()).sort((a, b) => b.lastOrderMs - a.lastOrderMs);
  }, [orders]);

  const filteredListings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return listings.filter((l) => {
      if (subTab === 'free-fire' && l.categorySlug !== 'free-fire-ids') return false;
      if (subTab === 'bgmi' && l.categorySlug !== 'bgmi-ids') return false;
      if (subTab === 'mobile-gaming' && l.categorySlug !== 'mobile-gaming-ids') return false;
      if (subTab === 'available' && getEffectiveListingStatus(l) !== 'available') return false;
      if (subTab === 'sold' && getEffectiveListingStatus(l) !== 'sold') return false;
      if (q) {
        const hay = `${l.title} ${l.categoryName} ${l.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [listings, subTab, search]);

  const subTabs: {
    id: GamingAdminSubTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Gaming Dashboard', icon: LayoutDashboard },
    {
      id: 'free-fire',
      label: 'Free Fire',
      icon: Flame,
      badge: listings.filter((l) => l.categorySlug === 'free-fire-ids').length,
    },
    {
      id: 'bgmi',
      label: 'BGMI',
      icon: Gamepad2,
      badge: listings.filter((l) => l.categorySlug === 'bgmi-ids').length,
    },
    {
      id: 'mobile-gaming',
      label: 'Mobile Gaming',
      icon: Sparkles,
      badge: listings.filter((l) => l.categorySlug === 'mobile-gaming-ids').length,
    },
    { id: 'available', label: 'Available', icon: CheckCircle2, badge: stats.availableCount },
    { id: 'sold', label: 'Sold', icon: Package, badge: stats.soldCount },
    { id: 'editor', label: editingListing ? 'Edit Listing' : '+ Add Listing', icon: Plus },
    { id: 'pricing', label: 'Price Management', icon: IndianRupee },
    {
      id: 'orders',
      label: 'Orders',
      icon: ShoppingBag,
      badge: stats.pendingOrdersCount || undefined,
    },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'customers', label: 'Customers', icon: Users, badge: gamingCustomers.length || undefined },
  ];

  const isListingTableTab =
    subTab === 'free-fire' ||
    subTab === 'bgmi' ||
    subTab === 'mobile-gaming' ||
    subTab === 'available' ||
    subTab === 'sold';

  return (
    <div className="space-y-6">
      {/* Header & Quick Add */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-sky-600 uppercase">
            <Gamepad2 className="h-3.5 w-3.5" />
            Dedicated Gaming Marketplace Control Center
          </p>
          <h2 className="mt-1 font-display text-xl font-black text-slate-950">
            Gaming IDs &amp; Gaming Deals Management
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Manage Free Fire, BGMI &amp; Mobile Gaming listings, multi-photo mobile uploads, AES-256-GCM encrypted delivery vaults, Razorpay payments, and customer orders.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            openNewListingForm(
              subTab === 'bgmi'
                ? 'bgmi-ids'
                : subTab === 'mobile-gaming'
                  ? 'mobile-gaming-ids'
                  : 'free-fire-ids'
            )
          }
          className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-sky-600"
        >
          <Plus className="h-4 w-4" />
          Add New Gaming Listing
        </button>
      </div>

      {/* Sub-navigation bar */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-2">
        {subTabs.map((t) => {
          const Icon = t.icon;
          const isActive = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (t.id === 'editor' && !editingListing) {
                  openNewListingForm();
                } else {
                  setSubTab(t.id);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                isActive
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
              {typeof t.badge === 'number' && t.badge > 0 && (
                <span
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                    isActive ? 'bg-sky-500 text-slate-950' : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Status Notice */}
      {notice && (
        <div
          className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notification"
            className="text-slate-500 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* 1. GAMING DASHBOARD OVERVIEW                                      */}
      {/* ================================================================= */}
      {subTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Verified Gaming Revenue
              </p>
              <p className="mt-2 font-mono text-2xl font-black text-slate-950 tabular-nums">
                {formatInr(stats.totalRevenue)}
              </p>
              <p className="mt-1 text-xs text-emerald-700 font-semibold">
                {stats.paidOrdersCount} paid &amp; delivered orders
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Available Listings
              </p>
              <p className="mt-2 font-mono text-2xl font-black text-emerald-700 tabular-nums">
                {stats.availableCount}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {stats.reservedCount} in active checkout · {stats.soldCount} sold
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Pending Verification
              </p>
              <p className="mt-2 font-mono text-2xl font-black text-amber-600 tabular-nums">
                {stats.pendingOrdersCount}
              </p>
              <button
                type="button"
                onClick={() => setSubTab('orders')}
                className="mt-1 text-xs font-bold text-sky-700 hover:underline"
              >
                Review orders →
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                Encrypted Vaults Attached
              </p>
              <p className="mt-2 font-mono text-2xl font-black text-sky-700 tabular-nums">
                {stats.vaultCount} / {stats.totalListings}
              </p>
              <p className="mt-1 text-xs text-slate-500">AES-256-GCM server encryption</p>
            </div>
          </div>

          {/* 3 Category Quick Cards */}
          <div className="grid gap-4 md:grid-cols-3">
            {categories.map((cat) => {
              const catItems = listings.filter((l) => l.categorySlug === cat.slug);
              const avail = catItems.filter((l) => getEffectiveListingStatus(l) === 'available').length;
              const sold = catItems.filter((l) => getEffectiveListingStatus(l) === 'sold').length;
              const targetTab: GamingAdminSubTab =
                cat.slug === 'bgmi-ids'
                  ? 'bgmi'
                  : cat.slug === 'mobile-gaming-ids'
                    ? 'mobile-gaming'
                    : 'free-fire';
              return (
                <div
                  key={cat.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-extrabold text-slate-950">
                        {cat.name}
                      </h3>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700">
                        {catItems.length} total
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{cat.tagline}</p>
                    <div className="mt-3 flex gap-3 text-xs font-semibold">
                      <span className="text-emerald-700">{avail} available</span>
                      <span className="text-slate-300">·</span>
                      <span className="text-rose-700">{sold} sold</span>
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => setSubTab(targetTab)}
                      className="flex-1 rounded-lg border border-slate-300 bg-white py-2 text-xs font-bold text-slate-800 hover:border-sky-600 hover:text-sky-700"
                    >
                      Manage Listings
                    </button>
                    <button
                      type="button"
                      onClick={() => openNewListingForm(cat.slug)}
                      className="rounded-lg bg-slate-950 px-3 py-2 text-xs font-bold text-white hover:bg-sky-600"
                    >
                      + Add
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* 2. LISTINGS TABLE (Free Fire / BGMI / Mobile / Available / Sold)  */}
      {/* ================================================================= */}
      {isListingTableTab && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search listings by title or description..."
                className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-4 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() =>
                openNewListingForm(
                  subTab === 'bgmi'
                    ? 'bgmi-ids'
                    : subTab === 'mobile-gaming'
                      ? 'mobile-gaming-ids'
                      : 'free-fire-ids'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-sky-600"
            >
              <Plus className="h-4 w-4" />
              Add Listing Here
            </button>
          </div>

          {filteredListings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <Gamepad2 className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-display text-base font-bold text-slate-900">
                No listings in this view yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Click &ldquo;Add Listing Here&rdquo; to upload gallery photos, set INR pricing, and attach an AES-256-GCM encrypted delivery vault.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full min-w-[780px] text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Listing</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Status &amp; Vault</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredListings.map((item) => {
                    const effStatus = getEffectiveListingStatus(item);
                    const isBusy = busyId === item.id;
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={item.coverImageUrl}
                              alt={item.title}
                              referrerPolicy="no-referrer"
                              className="h-12 w-16 shrink-0 rounded-lg border border-slate-200 object-cover"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-slate-950 truncate max-w-[260px]">
                                {item.title}
                              </p>
                              <p className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Camera className="h-3 w-3" /> {item.photoCount || 1} photos
                                </span>
                                {item.featured && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                    Featured
                                  </span>
                                )}
                                {!item.active && (
                                  <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                    Hidden
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold text-slate-700">
                          {item.categoryName}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-mono font-extrabold text-slate-950 tabular-nums">
                            {formatInr(item.priceInr)}
                          </p>
                          {item.regularPriceInr > item.priceInr && (
                            <p className="font-mono text-[11px] text-slate-400 line-through tabular-nums">
                              {formatInr(item.regularPriceInr)}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                                effStatus === 'sold'
                                  ? 'bg-rose-100 text-rose-800'
                                  : effStatus === 'reserved'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {effStatus}
                            </span>
                            {item.hasEncryptedDelivery ? (
                              <span className="inline-flex items-center gap-1 rounded bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                                <Lock className="h-2.5 w-2.5" /> Encrypted Vault
                              </span>
                            ) : (
                              <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                                No Vault
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void openEditListingForm(item)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800 hover:border-sky-600 hover:text-sky-700"
                            >
                              <Edit3 className="h-3.5 w-3.5" /> Edit
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleQuickStatusToggle(item)}
                              className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold ${
                                effStatus === 'sold'
                                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              }`}
                            >
                              {effStatus === 'sold' ? 'Mark Available' : 'Mark Sold'}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleQuickFeaturedToggle(item)}
                              title="Toggle Featured"
                              className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold ${
                                item.featured
                                  ? 'border-amber-300 bg-amber-100 text-amber-900'
                                  : 'border-slate-200 bg-white text-slate-500 hover:text-slate-900'
                              }`}
                            >
                              <Flame className="h-3.5 w-3.5" />
                            </button>
                            {confirmDeleteId === item.id ? (
                              <div className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-rose-50 px-2 py-1">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handleDeleteListing(item)}
                                  className="text-[11px] font-extrabold text-rose-700 hover:underline"
                                >
                                  Confirm
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(item.id)}
                                aria-label="Delete listing"
                                className="rounded-lg border border-slate-200 bg-white p-1.5 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 3. ADD / EDIT GAMING LISTING + MULTI-PHOTO GALLERY + VAULT        */}
      {/* ================================================================= */}
      {subTab === 'editor' && (
        <form
          onSubmit={(e) => void handleSaveListing(e)}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
            <div>
              <h3 className="font-display text-lg font-extrabold text-slate-950">
                {editingListing ? `Edit Listing: ${editingListing.title}` : 'Add New Gaming Listing'}
              </h3>
              <p className="text-xs text-slate-500">
                Changes sync immediately to the live Gaming IDs &amp; Gaming Deals storefront.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingListing(null);
                setSubTab('dashboard');
              }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 hover:text-slate-950"
            >
              Cancel
            </button>
          </div>

          {/* Core Details */}
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Gaming Category *
              </label>
              <select
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Listing Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Free Fire Level 72 Evo Bundle Deal"
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Original / Regular Price (₹ INR)
              </label>
              <input
                type="number"
                min={1}
                value={regularPriceInr}
                onChange={(e) => setRegularPriceInr(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">
                Selling / Discounted Price (₹ INR) *
              </label>
              <input
                type="number"
                min={1}
                required
                value={priceInr}
                onChange={(e) => setPriceInr(e.target.value)}
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm font-bold text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Full Public Description *
            </label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe skins, rank, bundles, server region, and transfer process. NEVER put login passwords here."
              className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          {/* Multi-Photo Upload from Phone Gallery / Device Album */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-extrabold text-slate-950">
                  <ImagePlus className="h-4 w-4 text-sky-600" />
                  Product Photos (Up to 8 · Mobile Gallery / Device Album Supported)
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  Select multiple screenshots directly from your phone gallery or computer. First photo is the cover image.
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => void handlePhotoFilesSelected(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingPhotos || photos.length >= 8}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
                >
                  <Upload className="h-4 w-4" />
                  {uploadingPhotos ? 'Optimizing Photos...' : 'Upload from Phone / Gallery'}
                </button>
              </div>
            </div>

            {/* Optional HTTPS URL paste */}
            <div className="mt-3 flex gap-2">
              <input
                type="url"
                value={photoUrlDraft}
                onChange={(e) => setPhotoUrlDraft(e.target.value)}
                placeholder="Or paste an https:// image URL and click Add"
                className="h-9 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddPhotoUrl}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:border-sky-600"
              >
                Add URL
              </button>
            </div>

            {photos.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {photos.map((photo, idx) => (
                  <div
                    key={idx}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
                  >
                    <div className="relative aspect-[4/3] bg-slate-100">
                      <img
                        src={photo.url}
                        alt={`Photo ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      {idx === 0 && (
                        <span className="absolute left-2 top-2 rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-bold text-sky-300 uppercase">
                          Cover
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label="Remove photo"
                        className="absolute right-2 top-2 rounded-full bg-rose-600 p-1 text-white hover:bg-rose-700"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 px-2 py-1.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => movePhoto(idx, -1)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        title="Move left"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                      </button>
                      <span className="font-mono text-[10px] font-bold text-slate-500">
                        #{idx + 1}
                      </span>
                      <button
                        type="button"
                        disabled={idx === photos.length - 1}
                        onClick={() => movePhoto(idx, 1)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                        title="Move right"
                      >
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Account Details Specs & Included Items */}
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-extrabold text-slate-950">Account Details &amp; Specs</p>
                <button
                  type="button"
                  onClick={() =>
                    setAccountDetails((prev) => [...prev, { label: '', value: '' }])
                  }
                  className="text-xs font-bold text-sky-700 hover:underline"
                >
                  + Add Row
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {accountDetails.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) =>
                        setAccountDetails((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, label: e.target.value } : r))
                        )
                      }
                      placeholder="Label (e.g. Level)"
                      className="h-9 w-2/5 rounded-lg border border-slate-300 px-2.5 text-xs"
                    />
                    <input
                      type="text"
                      value={row.value}
                      onChange={(e) =>
                        setAccountDetails((prev) =>
                          prev.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r))
                        )
                      }
                      placeholder="Value (e.g. 74)"
                      className="h-9 flex-1 rounded-lg border border-slate-300 px-2.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAccountDetails((prev) => prev.filter((_, i) => i !== idx))
                      }
                      aria-label="Remove spec row"
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 p-4">
              <label className="block text-xs font-extrabold text-slate-950">
                Included Items (one per line or comma-separated)
              </label>
              <textarea
                rows={5}
                value={includedItemsText}
                onChange={(e) => setIncludedItemsText(e.target.value)}
                placeholder={'Evo Gun Max Skin\nMythic Outfit Set\nOriginal Transfer Guide'}
                className="mt-2.5 w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>

          {/* AES-256-GCM Encrypted Digital Delivery Vault */}
          <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-5">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-600 text-white">
                <Lock className="h-4 w-4" />
              </div>
              <div className="flex-1">
                <h4 className="font-display text-sm font-extrabold text-slate-950">
                  AES-256-GCM Encrypted Digital Delivery Vault (Private)
                </h4>
                <p className="mt-0.5 text-xs text-slate-600">
                  Credentials entered here are encrypted on the backend with AES-256-GCM before saving to Firestore. Plaintext is never stored in public listings, URLs, browser storage, or logs, and is unlocked only for the verified buyer inside My Purchases.
                </p>
                {editingListing?.hasEncryptedDelivery && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-emerald-100 px-2.5 py-1 text-[11px] font-bold text-emerald-900">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Encrypted vault already attached. Leave fields below blank to keep existing encrypted credentials, or fill them to rotate.
                  </p>
                )}
              </div>
            </div>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Account Identifier / Transfer ID / Email
                </label>
                <input
                  type="text"
                  autoComplete="off"
                  value={vaultIdentifier}
                  onChange={(e) => setVaultIdentifier(e.target.value)}
                  placeholder="Transferable login ID or redemption code"
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Access Credential / Transfer Secret
                </label>
                <div className="relative">
                  <input
                    type={showVaultCredential ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={vaultCredential}
                    onChange={(e) => setVaultCredential(e.target.value)}
                    placeholder="Encrypted immediately on save"
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-3 pr-10 text-xs text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowVaultCredential((v) => !v)}
                    aria-label="Toggle credential visibility"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900"
                  >
                    {showVaultCredential ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Recovery / Verification Notes
                </label>
                <input
                  type="text"
                  value={vaultRecoveryNotes}
                  onChange={(e) => setVaultRecoveryNotes(e.target.value)}
                  placeholder="Optional recovery instructions or backup notes"
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Buyer Delivery Instructions (non-secret)
                </label>
                <input
                  type="text"
                  value={vaultInstructions}
                  onChange={(e) => setVaultInstructions(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900"
                />
              </div>
              <div className="md:col-span-2">
                <label className="mb-1 block text-[11px] font-bold text-slate-700">
                  Official Transfer Steps (encrypted)
                </label>
                <textarea
                  rows={2}
                  value={vaultTransferSteps}
                  onChange={(e) => setVaultTransferSteps(e.target.value)}
                  placeholder="Step-by-step publisher-compliant transfer instructions shown only after verified payment."
                  className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Visibility, Status & Compliance */}
          <div className="grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold text-slate-700">
                Availability Status
              </label>
              <select
                value={listingStatus}
                onChange={(e) => setListingStatus(e.target.value as GamingListingStatus)}
                className="h-9 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-900"
              >
                <option value="available">Available</option>
                <option value="sold">Sold</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600"
              />
              Featured Listing
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600"
              />
              Visible on Storefront
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-emerald-900 cursor-pointer">
              <input
                type="checkbox"
                checked={legalAttested}
                onChange={(e) => setLegalAttested(e.target.checked)}
                className="h-4 w-4 rounded border-emerald-400 text-emerald-600"
              />
              Seller-owned &amp; publisher-permitted transfer
            </label>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => {
                setEditingListing(null);
                setSubTab('dashboard');
              }}
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingListing}
              className="inline-flex items-center gap-2 rounded-xl bg-slate-950 px-6 py-2.5 text-xs font-bold text-white hover:bg-sky-600 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {savingListing
                ? 'Encrypting & Saving...'
                : editingListing
                  ? 'Save Listing Changes'
                  : 'Publish Gaming Listing'}
            </button>
          </div>
        </form>
      )}

      {/* ================================================================= */}
      {/* 4. PRICE MANAGEMENT                                               */}
      {/* ================================================================= */}
      {subTab === 'pricing' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="font-display text-base font-extrabold text-slate-950">
              Gaming Marketplace Price Management
            </h3>
            <p className="text-xs text-slate-500">
              Update regular prices and discounted selling prices across all gaming listings with instant live sync.
            </p>
          </div>
          {listings.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">
              Add gaming listings first to manage their pricing here.
            </p>
          ) : (
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Listing</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Regular Price (₹)</th>
                  <th className="px-4 py-3">Selling Price (₹)</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {listings.map((item) => {
                  const draft = priceDrafts[item.id] || {
                    regularPriceInr: String(item.regularPriceInr),
                    priceInr: String(item.priceInr),
                  };
                  return (
                    <tr key={item.id}>
                      <td className="px-4 py-3 font-bold text-slate-950">{item.title}</td>
                      <td className="px-4 py-3 text-slate-600">{item.categoryName}</td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={1}
                          value={draft.regularPriceInr}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, regularPriceInr: e.target.value },
                            }))
                          }
                          className="h-9 w-28 rounded-lg border border-slate-300 px-2.5 font-mono text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min={1}
                          value={draft.priceInr}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({
                              ...prev,
                              [item.id]: { ...draft, priceInr: e.target.value },
                            }))
                          }
                          className="h-9 w-28 rounded-lg border border-slate-300 px-2.5 font-mono text-xs font-bold"
                        />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleSaveInlinePrice(item)}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-950 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-600 disabled:opacity-50"
                        >
                          <Save className="h-3.5 w-3.5" />
                          {busyId === item.id ? 'Saving...' : 'Update Price'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 5. GAMING ORDER MANAGEMENT                                        */}
      {/* ================================================================= */}
      {subTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 font-display text-base font-bold text-slate-900">
                No Gaming Marketplace orders yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Orders placed through the dedicated Gaming Checkout appear here in real time.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => {
                const isBusy = busyId === order.id;
                const canVerify =
                  order.paymentStatus === 'Pending' ||
                  order.paymentStatus === 'Verification Pending';
                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-black text-slate-950">
                            {order.orderCode}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                              order.paymentStatus === 'Paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : order.paymentStatus === 'Failed' ||
                                    order.paymentStatus === 'Refunded'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            Payment: {order.paymentStatus}
                          </span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 uppercase">
                            Order: {order.orderStatus}
                          </span>
                          {order.deliveryReleased && (
                            <span className="inline-flex items-center gap-1 rounded bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                              <Lock className="h-3 w-3" /> Delivery Unlocked
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 font-display text-base font-extrabold text-slate-950">
                          {order.listingTitle}{' '}
                          <span className="text-xs font-semibold text-slate-500">
                            ({order.categoryName})
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-slate-600">
                          Buyer: <strong className="text-slate-900">{order.customerName}</strong> ·{' '}
                          {order.customerEmail} · {order.customerPhone}
                        </p>
                        <p className="mt-1 font-mono text-[11px] text-slate-500">
                          Method: {order.paymentMethod} ({order.paymentGateway})
                          {order.razorpayPaymentId
                            ? ` · Razorpay ID: ${order.razorpayPaymentId}`
                            : order.paymentReference
                              ? ` · UTR/Ref: ${order.paymentReference}`
                              : ''}
                          {order.receiptNumber ? ` · Receipt: ${order.receiptNumber}` : ''}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-xl font-black text-slate-950 tabular-nums">
                          {formatInr(order.totalInr)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {new Date(order.createdAtMs).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(order)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:border-sky-600 hover:text-sky-700"
                      >
                        <FileText className="h-3.5 w-3.5" /> Invoice
                      </button>

                      {canVerify && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleApproveOrder(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <ShieldCheck className="h-3.5 w-3.5" />
                          {isBusy ? 'Verifying...' : 'Verify Payment & Release Encrypted Delivery'}
                        </button>
                      )}

                      {order.orderStatus !== 'Cancelled' && (
                        confirmCancelOrderId === order.id ? (
                          <div className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleCancelOrder(order, 'Cancelled')}
                              className="text-xs font-bold text-rose-700 hover:underline"
                            >
                              Cancel &amp; Restock
                            </button>
                            <span className="text-rose-300">|</span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleCancelOrder(order, 'Refunded')}
                              className="text-xs font-bold text-rose-800 hover:underline"
                            >
                              Mark Refunded &amp; Restock
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmCancelOrderId(null)}
                              className="ml-1 text-xs text-slate-500"
                            >
                              Close
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmCancelOrderId(order.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Cancel / Refund
                          </button>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 6. GAMING PAYMENT MANAGEMENT                                      */}
      {/* ================================================================= */}
      {subTab === 'payments' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="font-display text-base font-extrabold text-slate-950">
              Gaming Payment Ledger &amp; Signature Audits
            </h3>
            <p className="text-xs text-slate-500">
              Dedicated payment records isolated from the main RIVO storefront, tracking Razorpay HMAC-SHA256 verification and admin-verified UTRs.
            </p>
          </div>
          {payments.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">No gaming payment records yet.</p>
          ) : (
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Order &amp; Receipt</th>
                  <th className="px-4 py-3">Buyer</th>
                  <th className="px-4 py-3">Gateway &amp; Reference</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-mono font-bold text-slate-950">{p.orderCode}</p>
                      <p className="text-[11px] text-slate-500">{p.receiptNumber || '—'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{p.customerName}</p>
                      <p className="text-[11px] text-slate-500">{p.customerEmail}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-800">
                        {p.paymentMethod} ({p.gateway})
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {p.razorpayPaymentId || 'Pending'}
                      </p>
                    </td>
                    <td className="px-4 py-3 font-mono font-extrabold text-slate-950 tabular-nums">
                      {formatInr(p.amountInr)}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                          p.status === 'Paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : p.status === 'Failed' || p.status === 'Refunded'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {p.status}
                      </span>
                      {p.signatureVerified && (
                        <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                          <ShieldCheck className="h-3 w-3" /> Server Verified
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* 7. GAMING CUSTOMER MANAGEMENT                                     */}
      {/* ================================================================= */}
      {subTab === 'customers' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="font-display text-base font-extrabold text-slate-950">
              Gaming Marketplace Customers
            </h3>
            <p className="text-xs text-slate-500">
              Authenticated buyers who have placed orders on the Gaming IDs &amp; Gaming Deals marketplace.
            </p>
          </div>
          {gamingCustomers.length === 0 ? (
            <p className="p-8 text-center text-xs text-slate-500">
              No gaming marketplace customers yet.
            </p>
          ) : (
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Orders</th>
                  <th className="px-4 py-3">Verified Spend</th>
                  <th className="px-4 py-3">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {gamingCustomers.map((c) => (
                  <tr key={c.uid || c.email}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-950">{c.name}</p>
                      <p className="text-[11px] text-slate-500">{c.email}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{c.phone || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">
                      {c.verifiedOrders} verified / {c.totalOrders} total
                    </td>
                    <td className="px-4 py-3 font-mono font-extrabold text-emerald-700 tabular-nums">
                      {formatInr(c.totalSpentInr)}
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {new Date(c.lastOrderMs).toLocaleDateString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {invoiceOrder && (
        <GamingInvoiceModal
          order={invoiceOrder}
          settings={settings}
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </div>
  );
};
