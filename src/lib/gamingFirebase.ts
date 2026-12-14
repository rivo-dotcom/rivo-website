import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_GAMING_CATEGORIES } from '../data/defaultGaming';
import {
  DecryptedGamingDelivery,
  EncryptedDeliveryEnvelope,
  GamingAccountDetail,
  GamingCategory,
  GamingDeliveryVault,
  GamingListing,
  GamingListingStatus,
  GamingOrder,
  GamingOrderStatus,
  GamingPayment,
  GamingPaymentMethodOption,
  GamingPaymentStatus,
  GamingProductImage,
} from '../types/gaming';
import { auth, db, logAdminAction } from './firebase';
import {
  getFirebaseStatus,
  readLocalCollection,
  removeLocalItem,
  reportFirebaseStatus,
  subscribeLocalCollection,
  upsertLocalItem,
  writeLocalCollection,
} from './localFallback';

function toMs(raw: unknown): number {
  if (!raw) return Date.now();
  if (raw instanceof Timestamp) return raw.toMillis();
  if (typeof raw === 'number') return raw;
  if (typeof raw === 'object' && raw !== null && 'seconds' in raw) {
    return Number((raw as { seconds: number }).seconds) * 1000;
  }
  return Date.now();
}

function clamp(value: string, max: number): string {
  return String(value || '').trim().slice(0, max);
}

function sanitizeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  return cleaned || `gm-${Date.now().toString(36)}`;
}

function isOfflineErr(err: unknown): boolean {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    msg.includes('offline') ||
    msg.includes('network')
  );
}

function shouldUseLocalOnly(): boolean {
  return getFirebaseStatus().mode === 'offline';
}

async function getAuthBearerHeader(): Promise<string> {
  const u = auth.currentUser;
  if (!u) {
    throw new Error('Please sign in with your account to continue.');
  }
  const token = await u.getIdToken();
  return `Bearer ${token}`;
}

// ------------------------------------------------------------------
// Mappers
// ------------------------------------------------------------------
function mapGamingCategory(id: string, d: Record<string, unknown>): GamingCategory {
  const accentRaw = String(d.accentColor ?? 'sky');
  const accentColor: GamingCategory['accentColor'] =
    accentRaw === 'amber' || accentRaw === 'violet' ? accentRaw : 'sky';
  return {
    id,
    name: String(d.name ?? ''),
    slug: String(d.slug ?? id),
    tagline: String(d.tagline ?? ''),
    description: String(d.description ?? ''),
    imageUrl: String(d.imageUrl ?? DEFAULT_GAMING_CATEGORIES[0].imageUrl),
    accentColor,
    active: d.active !== false,
    sortOrder: Number(d.sortOrder ?? 10),
    createdAtMs: toMs(d.createdAt),
    updatedAtMs: toMs(d.updatedAt),
  };
}

function mapGamingListing(id: string, d: Record<string, unknown>): GamingListing {
  const priceInr = Math.max(1, Number(d.priceInr ?? 499));
  const regularPriceInr = Math.max(priceInr, Number(d.regularPriceInr ?? priceInr));
  const rawStatus = String(d.status ?? 'available');
  const status: GamingListingStatus =
    rawStatus === 'sold' || rawStatus === 'reserved' ? rawStatus : 'available';
  const detailsRaw = Array.isArray(d.accountDetails) ? d.accountDetails : [];
  const accountDetails: GamingAccountDetail[] = detailsRaw
    .map((item) => {
      if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        return { label: String(obj.label ?? '').trim(), value: String(obj.value ?? '').trim() };
      }
      return null;
    })
    .filter((x): x is GamingAccountDetail => Boolean(x && x.label && x.value));

  return {
    id,
    categorySlug: String(d.categorySlug ?? 'free-fire-ids'),
    categoryName: String(d.categoryName ?? 'Free Fire IDs'),
    title: String(d.title ?? ''),
    description: String(d.description ?? ''),
    regularPriceInr,
    priceInr,
    accountDetails,
    includedItems: Array.isArray(d.includedItems)
      ? d.includedItems.map(String).filter(Boolean)
      : [],
    coverImageUrl: String(d.coverImageUrl ?? ''),
    galleryThumbnails: Array.isArray(d.galleryThumbnails)
      ? d.galleryThumbnails.map(String).filter(Boolean)
      : [],
    photoCount: Math.max(0, Number(d.photoCount ?? 0)),
    status,
    featured: Boolean(d.featured),
    active: d.active !== false,
    hasEncryptedDelivery: Boolean(d.hasEncryptedDelivery),
    legalTransferAttested: Boolean(d.legalTransferAttested),
    reservedByUid: typeof d.reservedByUid === 'string' ? d.reservedByUid : '',
    reservedUntilMs: Number(d.reservedUntilMs ?? 0),
    soldToUid: typeof d.soldToUid === 'string' ? d.soldToUid : '',
    soldOrderId: typeof d.soldOrderId === 'string' ? d.soldOrderId : '',
    createdAtMs: toMs(d.createdAt),
    updatedAtMs: toMs(d.updatedAt),
  };
}

function mapGamingImage(id: string, d: Record<string, unknown>): GamingProductImage {
  return {
    id,
    listingId: String(d.listingId ?? ''),
    url: String(d.url ?? ''),
    caption: String(d.caption ?? ''),
    sortOrder: Number(d.sortOrder ?? 0),
    createdAtMs: toMs(d.createdAt),
  };
}

function mapGamingOrder(id: string, d: Record<string, unknown>): GamingOrder {
  return {
    id,
    orderCode: String(d.orderCode ?? id),
    receiptNumber: String(d.receiptNumber ?? ''),
    listingId: String(d.listingId ?? ''),
    listingTitle: String(d.listingTitle ?? ''),
    categorySlug: String(d.categorySlug ?? ''),
    categoryName: String(d.categoryName ?? ''),
    listingImageUrl: String(d.listingImageUrl ?? ''),
    userId: String(d.userId ?? ''),
    customerName: String(d.customerName ?? ''),
    customerEmail: String(d.customerEmail ?? ''),
    customerPhone: String(d.customerPhone ?? ''),
    regularPriceInr: Number(d.regularPriceInr ?? d.priceInr ?? 0),
    priceInr: Number(d.priceInr ?? 0),
    discountInr: Number(d.discountInr ?? 0),
    totalInr: Number(d.totalInr ?? 0),
    paymentMethod: (String(d.paymentMethod ?? 'UPI') as GamingPaymentMethodOption),
    paymentGateway: d.paymentGateway === 'razorpay' ? 'razorpay' : 'upi-manual',
    razorpayOrderId: String(d.razorpayOrderId ?? ''),
    razorpayPaymentId: String(d.razorpayPaymentId ?? ''),
    paymentReference: String(d.paymentReference ?? ''),
    paymentStatus: (String(d.paymentStatus ?? 'Pending') as GamingPaymentStatus),
    orderStatus: (String(d.orderStatus ?? 'Pending') as GamingOrderStatus),
    verifiedByServer: Boolean(d.verifiedByServer),
    deliveryReleased: Boolean(d.deliveryReleased),
    deliveryGrantToken: String(d.deliveryGrantToken ?? ''),
    failureReason: typeof d.failureReason === 'string' ? d.failureReason : undefined,
    createdAtMs: toMs(d.createdAt),
    updatedAtMs: toMs(d.updatedAt),
  };
}

function mapGamingPayment(id: string, d: Record<string, unknown>): GamingPayment {
  return {
    id,
    orderId: String(d.orderId ?? ''),
    orderCode: String(d.orderCode ?? ''),
    receiptNumber: String(d.receiptNumber ?? ''),
    listingId: String(d.listingId ?? ''),
    listingTitle: String(d.listingTitle ?? ''),
    userId: String(d.userId ?? ''),
    customerName: String(d.customerName ?? ''),
    customerEmail: String(d.customerEmail ?? ''),
    amountInr: Number(d.amountInr ?? 0),
    paymentMethod: (String(d.paymentMethod ?? 'UPI') as GamingPaymentMethodOption),
    gateway: d.gateway === 'razorpay' ? 'razorpay' : 'upi-manual',
    razorpayOrderId: String(d.razorpayOrderId ?? ''),
    razorpayPaymentId: String(d.razorpayPaymentId ?? ''),
    signatureVerified: Boolean(d.signatureVerified),
    webhookVerified: Boolean(d.webhookVerified),
    status: (String(d.status ?? 'Pending') as GamingPaymentStatus),
    adminNote: String(d.adminNote ?? ''),
    createdAtMs: toMs(d.createdAt),
    updatedAtMs: toMs(d.updatedAt),
  };
}

function mapGamingDelivery(id: string, d: Record<string, unknown>): GamingDeliveryVault {
  const enc = (d.encryptedPayload || {}) as Record<string, unknown>;
  return {
    id,
    listingId: String(d.listingId ?? id),
    listingTitle: String(d.listingTitle ?? ''),
    orderId: String(d.orderId ?? ''),
    orderCode: String(d.orderCode ?? ''),
    buyerUid: String(d.buyerUid ?? ''),
    released: Boolean(d.released),
    deliveryGrantToken: String(d.deliveryGrantToken ?? ''),
    encryptedPayload: {
      ciphertext: String(enc.ciphertext ?? ''),
      iv: String(enc.iv ?? ''),
      authTag: String(enc.authTag ?? ''),
      algorithm: 'aes-256-gcm',
      keyVersion: Number(enc.keyVersion ?? 1),
    },
    deliveryInstructions: String(d.deliveryInstructions ?? ''),
    legalTransferNote: String(d.legalTransferNote ?? ''),
    viewCount: Number(d.viewCount ?? 0),
    lastAccessedAtMs: d.lastAccessedAt ? toMs(d.lastAccessedAt) : undefined,
    createdAtMs: toMs(d.createdAt),
    updatedAtMs: toMs(d.updatedAt),
  };
}

// ------------------------------------------------------------------
// 1. Gaming Categories CRUD & Subscriptions
// ------------------------------------------------------------------
export async function ensureGamingCategoriesSeeded(): Promise<void> {
  if (shouldUseLocalOnly() || !auth.currentUser) return;
  try {
    const snap = await getDocs(query(collection(db, 'gamingCategories'), limit(1)));
    if (!snap.empty) return;
    const batch = writeBatch(db);
    for (const cat of DEFAULT_GAMING_CATEGORIES) {
      batch.set(
        doc(db, 'gamingCategories', cat.id),
        {
          name: cat.name,
          slug: cat.slug,
          tagline: cat.tagline,
          description: cat.description,
          imageUrl: cat.imageUrl,
          accentColor: cat.accentColor,
          active: true,
          sortOrder: cat.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    await batch.commit();
  } catch {
    // Non-fatal; defaults remain active
  }
}

export function subscribeGamingCategoriesLive(
  onData: (cats: GamingCategory[]) => void,
  includeInactive = false
): () => void {
  const localUnsub = subscribeLocalCollection<GamingCategory>('gamingCategories', (items) => {
    const filtered = includeInactive ? items : items.filter((c) => c.active);
    onData(
      (filtered.length > 0 ? filtered : DEFAULT_GAMING_CATEGORIES).sort(
        (a, b) => a.sortOrder - b.sortOrder
      )
    );
  });

  if (shouldUseLocalOnly()) {
    const local = readLocalCollection<GamingCategory>('gamingCategories');
    const filtered = includeInactive ? local : local.filter((c) => c.active);
    onData(
      (filtered.length > 0 ? filtered : DEFAULT_GAMING_CATEGORIES).sort(
        (a, b) => a.sortOrder - b.sortOrder
      )
    );
    return localUnsub;
  }

  const q = includeInactive
    ? query(collection(db, 'gamingCategories'), limit(50))
    : query(collection(db, 'gamingCategories'), where('active', '==', true), limit(50));

  const fsUnsub = onSnapshot(
    q,
    (snap) => {
      const mapped = snap.docs
        .map((d) => mapGamingCategory(d.id, d.data()))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      if (mapped.length > 0) {
        writeLocalCollection('gamingCategories', mapped);
        onData(mapped);
      } else {
        onData(DEFAULT_GAMING_CATEGORIES);
      }
    },
    (err) => {
      if (isOfflineErr(err)) reportFirebaseStatus('offline');
      onData(DEFAULT_GAMING_CATEGORIES);
    }
  );

  return () => {
    localUnsub();
    fsUnsub();
  };
}

// ------------------------------------------------------------------
// 2. Gaming Products & Multi-Photo Images CRUD & Subscriptions
// ------------------------------------------------------------------
export function subscribeGamingListingsLive(
  onData: (listings: GamingListing[]) => void,
  includeInactive = false
): () => void {
  const localUnsub = subscribeLocalCollection<GamingListing>('gamingProducts', (items) => {
    const filtered = includeInactive ? items : items.filter((l) => l.active);
    onData(filtered.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)));
  });

  if (shouldUseLocalOnly()) {
    const local = readLocalCollection<GamingListing>('gamingProducts');
    const filtered = includeInactive ? local : local.filter((l) => l.active);
    onData(filtered.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)));
    return localUnsub;
  }

  const q = includeInactive
    ? query(collection(db, 'gamingProducts'), limit(250))
    : query(collection(db, 'gamingProducts'), where('active', '==', true), limit(250));

  const fsUnsub = onSnapshot(
    q,
    (snap) => {
      const mapped = snap.docs
        .map((d) => mapGamingListing(d.id, d.data()))
        .sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
      writeLocalCollection('gamingProducts', mapped);
      onData(mapped);
    },
    (err) => {
      if (isOfflineErr(err)) reportFirebaseStatus('offline');
      const local = readLocalCollection<GamingListing>('gamingProducts');
      onData(includeInactive ? local : local.filter((l) => l.active));
    }
  );

  return () => {
    localUnsub();
    fsUnsub();
  };
}

export async function fetchGamingListingImages(listingId: string): Promise<GamingProductImage[]> {
  const localFallback = readLocalCollection<GamingProductImage>('gamingProductImages')
    .filter((img) => img.listingId === listingId)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  if (shouldUseLocalOnly()) return localFallback;
  try {
    const q = query(
      collection(db, 'gamingProductImages'),
      where('listingId', '==', listingId),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapGamingImage(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch {
    return localFallback;
  }
}

export interface SaveGamingListingInput {
  id?: string;
  categorySlug: string;
  categoryName: string;
  title: string;
  description: string;
  regularPriceInr: number;
  priceInr: number;
  accountDetails: GamingAccountDetail[];
  includedItems: string[];
  images: { id?: string; url: string; caption?: string }[];
  status: GamingListingStatus;
  featured: boolean;
  active: boolean;
  legalTransferAttested: boolean;
  deliveryCredentials?: {
    accountIdentifier: string;
    accessCredential: string;
    recoveryNotes: string;
    transferSteps: string;
    additionalDetails?: string;
    deliveryInstructions?: string;
    legalTransferNote?: string;
  } | null;
}

export async function saveAdminGamingListing(
  input: SaveGamingListingInput,
  isExisting: boolean
): Promise<string> {
  const id = sanitizeId(input.id || `gm-${input.categorySlug}-${input.title}-${Date.now().toString(36)}`);
  const sellingPrice = Math.max(1, Math.min(5000000, Math.round(Number(input.priceInr) || 1)));
  const regularPrice = Math.max(
    sellingPrice,
    Math.min(6000000, Math.round(Number(input.regularPriceInr) || sellingPrice))
  );

  const cleanImages = (input.images || []).filter((img) => img.url && img.url.trim().length > 4).slice(0, 8);
  const coverImageUrl = cleanImages[0]?.url || DEFAULT_GAMING_CATEGORIES[0].imageUrl;

  // Encrypt sensitive delivery credentials via backend AES-256-GCM before touching Firestore
  let hasEncryptedDelivery = false;
  let existingVault: GamingDeliveryVault | null = null;
  if (isExisting && !shouldUseLocalOnly()) {
    try {
      const vs = await getDoc(doc(db, 'gamingDeliveries', id));
      if (vs.exists()) {
        existingVault = mapGamingDelivery(vs.id, vs.data());
        hasEncryptedDelivery = Boolean(existingVault.encryptedPayload.ciphertext);
      }
    } catch {
      // ignore
    }
  }

  let newlyEncryptedEnvelope: EncryptedDeliveryEnvelope | null = null;
  const creds = input.deliveryCredentials;
  if (
    creds &&
    (creds.accountIdentifier.trim() || creds.accessCredential.trim() || creds.transferSteps.trim())
  ) {
    const authHeader = await getAuthBearerHeader();
    const encResp = await fetch('/api/gaming/vault/encrypt', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        accountIdentifier: creds.accountIdentifier,
        accessCredential: creds.accessCredential,
        recoveryNotes: creds.recoveryNotes,
        transferSteps: creds.transferSteps,
        additionalDetails: creds.additionalDetails || '',
      }),
    });
    const encData = (await encResp.json()) as {
      encryptedPayload?: EncryptedDeliveryEnvelope;
      error?: string;
    };
    if (!encResp.ok || !encData.encryptedPayload) {
      throw new Error(encData.error || 'Could not encrypt digital delivery credentials on server.');
    }
    newlyEncryptedEnvelope = encData.encryptedPayload;
    hasEncryptedDelivery = true;
  }

  const cleanDetails = (input.accountDetails || [])
    .map((d) => ({ label: clamp(d.label, 60), value: clamp(d.value, 120) }))
    .filter((d) => d.label && d.value)
    .slice(0, 15);
  const cleanIncluded = (input.includedItems || [])
    .map((i) => clamp(i, 120))
    .filter(Boolean)
    .slice(0, 25);

  const now = Date.now();
  const localListing: GamingListing = {
    id,
    categorySlug: clamp(input.categorySlug, 80),
    categoryName: clamp(input.categoryName, 80),
    title: clamp(input.title, 140),
    description: clamp(input.description, 2000),
    regularPriceInr: regularPrice,
    priceInr: sellingPrice,
    accountDetails: cleanDetails,
    includedItems: cleanIncluded,
    coverImageUrl,
    galleryThumbnails: cleanImages.slice(0, 3).map((i) => i.url),
    photoCount: cleanImages.length,
    status: input.status,
    featured: Boolean(input.featured),
    active: Boolean(input.active),
    hasEncryptedDelivery,
    legalTransferAttested: Boolean(input.legalTransferAttested),
    createdAtMs: now,
    updatedAtMs: now,
  };

  upsertLocalItem('gamingProducts', localListing);

  // Save public listing doc (NEVER contains plaintext credentials)
  if (!shouldUseLocalOnly()) {
    await setDoc(
      doc(db, 'gamingProducts', id),
      {
        categorySlug: localListing.categorySlug,
        categoryName: localListing.categoryName,
        title: localListing.title,
        description: localListing.description,
        regularPriceInr: localListing.regularPriceInr,
        priceInr: localListing.priceInr,
        accountDetails: localListing.accountDetails,
        includedItems: localListing.includedItems,
        coverImageUrl: localListing.coverImageUrl,
        galleryThumbnails: [],
        photoCount: localListing.photoCount,
        status: localListing.status,
        featured: localListing.featured,
        active: localListing.active,
        hasEncryptedDelivery: localListing.hasEncryptedDelivery,
        legalTransferAttested: localListing.legalTransferAttested,
        updatedAt: serverTimestamp(),
        ...(isExisting ? {} : { createdAt: serverTimestamp() }),
      },
      { merge: true }
    );

    // Sync dedicated gamingProductImages collection (each photo is its own doc so multi-photo uploads stay well under 1MB)
    const oldImgsSnap = await getDocs(
      query(collection(db, 'gamingProductImages'), where('listingId', '==', id), limit(30))
    );
    const batch = writeBatch(db);
    oldImgsSnap.docs.forEach((d) => batch.delete(d.ref));
    cleanImages.forEach((img, idx) => {
      const imgId = sanitizeId(`${id}-img-${idx + 1}-${Date.now().toString(36)}`);
      batch.set(doc(db, 'gamingProductImages', imgId), {
        listingId: id,
        url: img.url,
        caption: clamp(img.caption || '', 120),
        sortOrder: idx,
        createdAt: serverTimestamp(),
      });
    });
    await batch.commit();

    // Save private AES-256-GCM encrypted delivery vault document
    if (newlyEncryptedEnvelope) {
      await setDoc(
        doc(db, 'gamingDeliveries', id),
        {
          listingId: id,
          listingTitle: localListing.title,
          orderId: existingVault?.orderId || '',
          orderCode: existingVault?.orderCode || '',
          buyerUid: existingVault?.buyerUid || '',
          released: existingVault?.released || false,
          deliveryGrantToken: existingVault?.deliveryGrantToken || '',
          encryptedPayload: newlyEncryptedEnvelope,
          deliveryInstructions: clamp(
            creds?.deliveryInstructions ||
              'Follow the official game publisher transfer steps immediately after viewing.',
            400
          ),
          legalTransferNote: clamp(
            creds?.legalTransferNote ||
              'Seller-owned digital asset verified for authorized publisher-compliant transfer.',
            300
          ),
          viewCount: existingVault?.viewCount || 0,
          updatedAt: serverTimestamp(),
          ...(existingVault ? {} : { createdAt: serverTimestamp() }),
        },
        { merge: true }
      );
    }
  }

  // Update local images cache
  const allLocalImgs = readLocalCollection<GamingProductImage>('gamingProductImages').filter(
    (img) => img.listingId !== id
  );
  const newLocalImgs: GamingProductImage[] = cleanImages.map((img, idx) => ({
    id: `${id}-img-${idx + 1}`,
    listingId: id,
    url: img.url,
    caption: img.caption || '',
    sortOrder: idx,
    createdAtMs: now,
  }));
  writeLocalCollection('gamingProductImages', [...newLocalImgs, ...allLocalImgs]);

  await logAdminAction(
    isExisting ? 'Update Gaming Listing' : 'Create Gaming Listing',
    'gamingProducts',
    id,
    `${localListing.categoryName} · ${localListing.title} · ₹${localListing.priceInr}`
  );
  return id;
}

export async function quickUpdateGamingListing(
  listing: GamingListing,
  patch: Partial<Pick<GamingListing, 'priceInr' | 'regularPriceInr' | 'status' | 'featured' | 'active'>>
): Promise<void> {
  const nextPrice =
    typeof patch.priceInr === 'number'
      ? Math.max(1, Math.min(5000000, Math.round(patch.priceInr)))
      : listing.priceInr;
  const nextRegular =
    typeof patch.regularPriceInr === 'number'
      ? Math.max(nextPrice, Math.min(6000000, Math.round(patch.regularPriceInr)))
      : Math.max(nextPrice, listing.regularPriceInr);
  const nextStatus = patch.status ?? listing.status;

  const updated: GamingListing = {
    ...listing,
    priceInr: nextPrice,
    regularPriceInr: nextRegular,
    status: nextStatus,
    featured: typeof patch.featured === 'boolean' ? patch.featured : listing.featured,
    active: typeof patch.active === 'boolean' ? patch.active : listing.active,
    ...(nextStatus === 'available' ? { reservedByUid: '', reservedUntilMs: 0 } : {}),
    updatedAtMs: Date.now(),
  };

  upsertLocalItem('gamingProducts', updated);

  if (!shouldUseLocalOnly()) {
    await setDoc(
      doc(db, 'gamingProducts', listing.id),
      {
        categorySlug: updated.categorySlug,
        categoryName: updated.categoryName,
        title: updated.title,
        description: updated.description,
        regularPriceInr: updated.regularPriceInr,
        priceInr: updated.priceInr,
        status: updated.status,
        featured: updated.featured,
        active: updated.active,
        ...(nextStatus === 'available' ? { reservedByUid: '', reservedUntilMs: 0 } : {}),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }

  await logAdminAction(
    'Quick Update Gaming Listing',
    'gamingProducts',
    listing.id,
    `${updated.title} · ₹${updated.priceInr} · ${updated.status}`
  );
}

export async function deleteAdminGamingListing(listingId: string): Promise<void> {
  removeLocalItem('gamingProducts', listingId);
  const remainingImgs = readLocalCollection<GamingProductImage>('gamingProductImages').filter(
    (img) => img.listingId !== listingId
  );
  writeLocalCollection('gamingProductImages', remainingImgs);

  if (!shouldUseLocalOnly()) {
    const imgsSnap = await getDocs(
      query(collection(db, 'gamingProductImages'), where('listingId', '==', listingId), limit(30))
    );
    const batch = writeBatch(db);
    imgsSnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'gamingProducts', listingId));
    batch.delete(doc(db, 'gamingDeliveries', listingId));
    await batch.commit();
  }

  await logAdminAction('Delete Gaming Listing', 'gamingProducts', listingId, `Deleted listing ${listingId}`);
}

// ------------------------------------------------------------------
// 3. Atomic Duplicate-Purchase Reservation & Dedicated Checkout Flow
// ------------------------------------------------------------------
export async function reserveGamingListingAtomic(
  listingId: string,
  buyerUid: string
): Promise<GamingListing> {
  if (shouldUseLocalOnly()) {
    throw new Error('Live Firestore connection is required to reserve and purchase gaming listings.');
  }

  const listingRef = doc(db, 'gamingProducts', listingId);
  const now = Date.now();
  const expiresAt = now + 10 * 60 * 1000;

  return runTransaction(db, async (tx) => {
    const snap = await tx.get(listingRef);
    if (!snap.exists()) {
      throw new Error('This gaming listing no longer exists.');
    }
    const item = mapGamingListing(snap.id, snap.data());
    if (!item.active) {
      throw new Error('This gaming listing is currently unavailable.');
    }
    if (item.status === 'sold') {
      throw new Error('This listing has already been sold to another customer.');
    }
    if (
      item.status === 'reserved' &&
      item.reservedByUid &&
      item.reservedByUid !== buyerUid &&
      (item.reservedUntilMs || 0) > now
    ) {
      throw new Error(
        'Another buyer is currently completing checkout for this listing. Please check back in a few minutes.'
      );
    }

    tx.update(listingRef, {
      status: 'reserved',
      reservedByUid: buyerUid,
      reservedUntilMs: expiresAt,
      updatedAt: serverTimestamp(),
    });

    return {
      ...item,
      status: 'reserved',
      reservedByUid: buyerUid,
      reservedUntilMs: expiresAt,
    };
  });
}

export async function releaseGamingListingReservation(
  listingId: string,
  buyerUid: string
): Promise<void> {
  try {
    const authHeader = await getAuthBearerHeader();
    await fetch('/api/gaming/checkout/release-lock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: authHeader },
      body: JSON.stringify({ listingId }),
    });
  } catch {
    // ignore
  }

  if (shouldUseLocalOnly()) return;
  try {
    const listingRef = doc(db, 'gamingProducts', listingId);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(listingRef);
      if (!snap.exists()) return;
      const data = snap.data();
      if (data.status === 'reserved' && data.reservedByUid === buyerUid) {
        tx.update(listingRef, {
          status: 'available',
          reservedByUid: '',
          reservedUntilMs: 0,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch {
    // non-fatal
  }
}

export interface CreateGamingOrderInput {
  listing: GamingListing;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  paymentMethod: GamingPaymentMethodOption;
  paymentGateway: 'razorpay' | 'upi-manual';
  paymentReference?: string;
}

export async function createPendingGamingOrder(input: CreateGamingOrderInput): Promise<GamingOrder> {
  const randomCode = Math.random().toString(36).slice(2, 8).toUpperCase();
  const orderCode = `RIVO-GM-${randomCode}`;
  const orderId = sanitizeId(`gord-${randomCode}-${Date.now().toString(36)}`);
  const discountInr = Math.max(0, input.listing.regularPriceInr - input.listing.priceInr);
  const now = Date.now();
  const initialPayStatus: GamingPaymentStatus =
    input.paymentGateway === 'upi-manual' ? 'Verification Pending' : 'Pending';

  const order: GamingOrder = {
    id: orderId,
    orderCode,
    receiptNumber: '',
    listingId: input.listing.id,
    listingTitle: input.listing.title,
    categorySlug: input.listing.categorySlug,
    categoryName: input.listing.categoryName,
    listingImageUrl: input.listing.coverImageUrl,
    userId: input.userId,
    customerName: clamp(input.customerName, 100),
    customerEmail: clamp(input.customerEmail, 120),
    customerPhone: clamp(input.customerPhone, 20),
    regularPriceInr: input.listing.regularPriceInr,
    priceInr: input.listing.priceInr,
    discountInr,
    totalInr: input.listing.priceInr,
    paymentMethod: input.paymentMethod,
    paymentGateway: input.paymentGateway,
    razorpayOrderId: '',
    razorpayPaymentId: '',
    paymentReference: clamp(input.paymentReference || '', 80),
    paymentStatus: initialPayStatus,
    orderStatus: 'Pending',
    verifiedByServer: false,
    deliveryReleased: false,
    deliveryGrantToken: '',
    createdAtMs: now,
    updatedAtMs: now,
  };

  await setDoc(doc(db, 'gamingOrders', orderId), {
    ...order,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (input.paymentGateway === 'upi-manual') {
    const payId = sanitizeId(`gpay-${orderId}`);
    await setDoc(doc(db, 'gamingPayments', payId), {
      orderId,
      orderCode,
      receiptNumber: '',
      listingId: input.listing.id,
      listingTitle: input.listing.title,
      userId: input.userId,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      amountInr: order.totalInr,
      paymentMethod: order.paymentMethod,
      gateway: 'upi-manual',
      razorpayOrderId: '',
      razorpayPaymentId: order.paymentReference,
      signatureVerified: false,
      webhookVerified: false,
      status: 'Verification Pending',
      adminNote: 'Awaiting admin payment verification before releasing encrypted delivery.',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  return order;
}

export async function createBackendRazorpayGamingOrder(params: {
  listingId: string;
  orderId: string;
  orderCode: string;
  amountInr: number;
}): Promise<{ razorpayOrderId: string; amount: number; currency: string }> {
  const authHeader = await getAuthBearerHeader();
  const resp = await fetch('/api/gaming/checkout/create-order', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authHeader },
    body: JSON.stringify(params),
  });
  const data = (await resp.json()) as {
    razorpayOrderId?: string;
    amount?: number;
    currency?: string;
    error?: string;
  };
  if (!resp.ok || !data.razorpayOrderId) {
    throw new Error(data.error || 'Could not initialize Razorpay checkout order.');
  }
  return {
    razorpayOrderId: data.razorpayOrderId,
    amount: Number(data.amount || Math.round(params.amountInr * 100)),
    currency: String(data.currency || 'INR'),
  };
}

export async function verifyAndFinalizeGamingRazorpayPayment(params: {
  order: GamingOrder;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<GamingOrder> {
  const authHeader = await getAuthBearerHeader();

  // Step 1: Real server-side HMAC-SHA256 + Razorpay Payments API verification
  const resp = await fetch('/api/gaming/checkout/verify-payment', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authHeader },
    body: JSON.stringify({
      listingId: params.order.listingId,
      orderId: params.order.id,
      expectedAmountInr: params.order.totalInr,
      razorpay_order_id: params.razorpay_order_id,
      razorpay_payment_id: params.razorpay_payment_id,
      razorpay_signature: params.razorpay_signature,
    }),
  });

  const data = (await resp.json()) as {
    verified?: boolean;
    receiptNumber?: string;
    deliveryGrantToken?: string;
    error?: string;
  };

  if (!resp.ok || !data.verified || !data.deliveryGrantToken || !data.receiptNumber) {
    throw new Error(data.error || 'Backend payment verification rejected this transaction.');
  }

  // Step 2: Persist verified state across gamingProducts, gamingOrders, gamingPayments & gamingDeliveries
  const updatedOrder: GamingOrder = {
    ...params.order,
    receiptNumber: data.receiptNumber,
    razorpayOrderId: params.razorpay_order_id,
    razorpayPaymentId: params.razorpay_payment_id,
    paymentReference: params.razorpay_payment_id,
    paymentStatus: 'Paid',
    orderStatus: 'Delivered',
    verifiedByServer: true,
    deliveryReleased: true,
    deliveryGrantToken: data.deliveryGrantToken,
    updatedAtMs: Date.now(),
  };

  await updateDoc(doc(db, 'gamingProducts', params.order.listingId), {
    status: 'sold',
    soldToUid: params.order.userId,
    soldOrderId: params.order.id,
    reservedByUid: params.order.userId,
    updatedAt: serverTimestamp(),
  });

  await updateDoc(doc(db, 'gamingOrders', params.order.id), {
    receiptNumber: updatedOrder.receiptNumber,
    razorpayOrderId: updatedOrder.razorpayOrderId,
    razorpayPaymentId: updatedOrder.razorpayPaymentId,
    paymentReference: updatedOrder.paymentReference,
    paymentStatus: 'Paid',
    orderStatus: 'Delivered',
    verifiedByServer: true,
    deliveryReleased: true,
    deliveryGrantToken: updatedOrder.deliveryGrantToken,
    updatedAt: serverTimestamp(),
  });

  const payId = sanitizeId(`gpay-${params.order.id}`);
  await setDoc(doc(db, 'gamingPayments', payId), {
    orderId: params.order.id,
    orderCode: params.order.orderCode,
    receiptNumber: updatedOrder.receiptNumber,
    listingId: params.order.listingId,
    listingTitle: params.order.listingTitle,
    userId: params.order.userId,
    customerName: params.order.customerName,
    customerEmail: params.order.customerEmail,
    amountInr: params.order.totalInr,
    paymentMethod: params.order.paymentMethod,
    gateway: 'razorpay',
    razorpayOrderId: params.razorpay_order_id,
    razorpayPaymentId: params.razorpay_payment_id,
    signatureVerified: true,
    webhookVerified: false,
    status: 'Paid',
    adminNote: 'Verified automatically via backend HMAC-SHA256 & Razorpay Payments API.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // Link encrypted delivery vault to verified buyer
  try {
    await updateDoc(doc(db, 'gamingDeliveries', params.order.listingId), {
      buyerUid: params.order.userId,
      orderId: params.order.id,
      orderCode: params.order.orderCode,
      released: true,
      deliveryGrantToken: data.deliveryGrantToken,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Listing may not have a separate vault doc if admin didn't attach credentials yet
  }

  return updatedOrder;
}

export async function markGamingOrderFailed(
  order: GamingOrder,
  failureReason: string
): Promise<void> {
  await releaseGamingListingReservation(order.listingId, order.userId);
  try {
    await updateDoc(doc(db, 'gamingOrders', order.id), {
      paymentStatus: 'Failed',
      orderStatus: 'Failed',
      verifiedByServer: false,
      deliveryReleased: false,
      failureReason: clamp(failureReason, 240),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // ignore
  }
}

// ------------------------------------------------------------------
// 4. Customer Purchases & Encrypted Delivery Decryption (In-Memory Only)
// ------------------------------------------------------------------
export async function fetchCustomerGamingOrders(userId: string): Promise<GamingOrder[]> {
  if (!userId || shouldUseLocalOnly()) return [];
  try {
    const q = query(
      collection(db, 'gamingOrders'),
      where('userId', '==', userId),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapGamingOrder(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export async function fetchCustomerGamingDeliveries(userId: string): Promise<GamingDeliveryVault[]> {
  if (!userId || shouldUseLocalOnly()) return [];
  try {
    const q = query(
      collection(db, 'gamingDeliveries'),
      where('buyerUid', '==', userId),
      where('released', '==', true),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapGamingDelivery(d.id, d.data()));
  } catch {
    return [];
  }
}

export async function decryptVerifiedGamingDelivery(params: {
  order: GamingOrder;
  vault: GamingDeliveryVault;
}): Promise<DecryptedGamingDelivery> {
  const authHeader = await getAuthBearerHeader();
  const resp = await fetch('/api/gaming/vault/decrypt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authHeader },
    body: JSON.stringify({
      listingId: params.order.listingId,
      orderId: params.order.id,
      deliveryGrantToken: params.order.deliveryGrantToken || params.vault.deliveryGrantToken,
      encryptedPayload: params.vault.encryptedPayload,
    }),
  });

  const data = (await resp.json()) as {
    delivery?: DecryptedGamingDelivery;
    error?: string;
  };
  if (!resp.ok || !data.delivery) {
    throw new Error(data.error || 'Could not verify and decrypt delivery details.');
  }

  // Record access view count
  try {
    await updateDoc(doc(db, 'gamingDeliveries', params.vault.id), {
      viewCount: (params.vault.viewCount || 0) + 1,
      lastAccessedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // non-fatal
  }

  return data.delivery;
}

// ------------------------------------------------------------------
// 5. Admin Gaming Subscriptions, Manual Approval & Order Control
// ------------------------------------------------------------------
export function subscribeAdminGamingOrders(
  onData: (orders: GamingOrder[]) => void,
  onError: (err: Error) => void
): () => void {
  if (shouldUseLocalOnly()) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, 'gamingOrders'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs
          .map((d) => mapGamingOrder(d.id, d.data()))
          .sort((a, b) => b.createdAtMs - a.createdAtMs)
      );
    },
    (err) => onError(err)
  );
}

export function subscribeAdminGamingPayments(
  onData: (payments: GamingPayment[]) => void,
  onError: (err: Error) => void
): () => void {
  if (shouldUseLocalOnly()) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, 'gamingPayments'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs
          .map((d) => mapGamingPayment(d.id, d.data()))
          .sort((a, b) => b.createdAtMs - a.createdAtMs)
      );
    },
    (err) => onError(err)
  );
}

export async function adminApproveGamingOrderAndDeliver(order: GamingOrder): Promise<void> {
  const authHeader = await getAuthBearerHeader();
  const resp = await fetch('/api/gaming/admin/issue-delivery-grant', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: authHeader },
    body: JSON.stringify({
      listingId: order.listingId,
      orderId: order.id,
      buyerUid: order.userId,
      paymentReference: order.paymentReference || 'ADMIN-VERIFIED',
    }),
  });

  const data = (await resp.json()) as {
    receiptNumber?: string;
    deliveryGrantToken?: string;
    error?: string;
  };
  if (!resp.ok || !data.deliveryGrantToken || !data.receiptNumber) {
    throw new Error(data.error || 'Could not issue server-signed delivery grant.');
  }

  await updateDoc(doc(db, 'gamingOrders', order.id), {
    receiptNumber: data.receiptNumber,
    paymentStatus: 'Paid',
    orderStatus: 'Delivered',
    verifiedByServer: true,
    deliveryReleased: true,
    deliveryGrantToken: data.deliveryGrantToken,
    updatedAt: serverTimestamp(),
  });

  await setDoc(
    doc(db, 'gamingProducts', order.listingId),
    {
      status: 'sold',
      soldToUid: order.userId,
      soldOrderId: order.id,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  const payId = sanitizeId(`gpay-${order.id}`);
  await setDoc(
    doc(db, 'gamingPayments', payId),
    {
      orderId: order.id,
      orderCode: order.orderCode,
      receiptNumber: data.receiptNumber,
      listingId: order.listingId,
      listingTitle: order.listingTitle,
      userId: order.userId,
      customerName: order.customerName,
      customerEmail: order.customerEmail,
      amountInr: order.totalInr,
      paymentMethod: order.paymentMethod,
      gateway: order.paymentGateway,
      razorpayOrderId: order.razorpayOrderId,
      razorpayPaymentId: order.razorpayPaymentId || order.paymentReference,
      signatureVerified: true,
      status: 'Paid',
      adminNote: 'Verified and released by authenticated Super Admin.',
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  try {
    await updateDoc(doc(db, 'gamingDeliveries', order.listingId), {
      buyerUid: order.userId,
      orderId: order.id,
      orderCode: order.orderCode,
      released: true,
      deliveryGrantToken: data.deliveryGrantToken,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Vault may not exist if listing has no credentials attached
  }

  await logAdminAction(
    'Verify & Deliver Gaming Order',
    'gamingOrders',
    order.id,
    `${order.orderCode} · ${order.listingTitle} · ₹${order.totalInr}`
  );
}

export async function adminCancelOrRefundGamingOrder(
  order: GamingOrder,
  mode: 'Cancelled' | 'Refunded',
  restockListing: boolean
): Promise<void> {
  await updateDoc(doc(db, 'gamingOrders', order.id), {
    paymentStatus: mode === 'Refunded' ? 'Refunded' : 'Failed',
    orderStatus: 'Cancelled',
    deliveryReleased: false,
    updatedAt: serverTimestamp(),
  });

  if (restockListing) {
    await setDoc(
      doc(db, 'gamingProducts', order.listingId),
      {
        status: 'available',
        reservedByUid: '',
        reservedUntilMs: 0,
        soldToUid: '',
        soldOrderId: '',
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    try {
      await updateDoc(doc(db, 'gamingDeliveries', order.listingId), {
        buyerUid: '',
        orderId: '',
        orderCode: '',
        released: false,
        deliveryGrantToken: '',
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore
    }
  }

  await logAdminAction(
    `${mode} Gaming Order`,
    'gamingOrders',
    order.id,
    `${order.orderCode} · Restocked=${restockListing}`
  );
}
