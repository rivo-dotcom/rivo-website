import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  getAuth,
  GoogleAuthProvider,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  DEFAULT_BANNERS,
  DEFAULT_CATALOG,
  DEFAULT_CATEGORIES,
  DEFAULT_DEMO_WEBSITES,
  DEFAULT_REVIEWS,
  DEFAULT_SERVICES,
} from '../data/defaultCatalog';
import {
  AdminLogEntry,
  AdminRecord,
  CouponItem,
  CustomerInquiry,
  DEFAULT_STORE_SETTINGS,
  DemoWebsiteItem,
  InquiryStatus,
  ItemType,
  OrderItemPayload,
  OrderPaymentType,
  OrderStatus,
  PaymentMethod,
  PaymentMethodType,
  PaymentStatus,
  PaymentTransaction,
  ProductSpec,
  ProductVariant,
  ProjectBrief,
  PromoBanner,
  ReviewItem,
  RivoCategoryItem,
  RivoOrder,
  RivoProduct,
  RivoService,
  ShippingAddress,
  StoreSettings,
  SupportMessage,
  SupportTicket,
  TicketStatus,
  UserProfile,
} from '../types/rivo';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_EMAIL = 'aaravojha93@gmail.com';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

// ------------------------------------------------------------------
// Utilities
// ------------------------------------------------------------------
export function sanitizeId(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return cleaned || `rivo-${Date.now()}`;
}

export function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

function clampString(val: string, maxLen: number): string {
  return String(val ?? '').trim().slice(0, maxLen);
}

function toTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function normalizeOrderStatus(raw: unknown): OrderStatus {
  const s = String(raw ?? 'Pending');
  if (s === 'In Progress') return 'Processing';
  if (s === 'Completed') return 'Delivered';
  if (
    s === 'Pending' ||
    s === 'Confirmed' ||
    s === 'Processing' ||
    s === 'Shipped' ||
    s === 'Delivered' ||
    s === 'Cancelled'
  ) {
    return s;
  }
  return 'Pending';
}

function normalizeItemType(raw: unknown): ItemType {
  if (raw === 'physical' || raw === 'service') return raw;
  return 'digital';
}

// ------------------------------------------------------------------
// Authentication Helpers (Customer & Admin)
// ------------------------------------------------------------------
export async function registerCustomerWithEmail(
  name: string,
  email: string,
  password: string
) {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (name.trim()) {
    await updateProfile(cred.user, { displayName: name.trim() });
  }
  await ensureUserProfile(cred.user, name.trim());
  return cred;
}

export async function signInWithEmail(email: string, password: string) {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  await ensureUserProfile(cred.user);
  return cred;
}

export async function signInAdminWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password);
}

export async function sendAdminResetPassword(email: string) {
  return sendPasswordResetEmail(auth, email.trim());
}

export async function sendAdminEmailVerification(user: User) {
  return sendEmailVerification(user);
}

export async function signInWithGoogle() {
  const cred = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(cred.user);
  return cred;
}

export async function signOutUser() {
  return signOut(auth);
}

export function isVerifiedAdminEmail(
  email?: string | null,
  emailVerified?: boolean | null
): boolean {
  return Boolean(email && emailVerified && email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

export async function verifyAdminAccess(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isVerifiedAdminEmail(user.email, user.emailVerified)) return true;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------
// Admin Audit Logs (Immutable history for every admin action)
// ------------------------------------------------------------------
export async function logAdminAction(
  action: string,
  entityType: string,
  entityId: string,
  details: string
): Promise<void> {
  const actorEmail = auth.currentUser?.email;
  if (!actorEmail) return;
  try {
    const id = sanitizeId(`log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    await setDoc(doc(db, 'adminLogs', id), {
      action: clampString(action, 120),
      entityType: clampString(entityType, 60),
      entityId: clampString(entityId, 80),
      actorEmail: clampString(actorEmail, 120),
      details: clampString(details, 400),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Admin audit log write skipped:', err);
  }
}

export function subscribeAdminLogs(
  onData: (logs: AdminLogEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            action: String(v.action ?? ''),
            entityType: String(v.entityType ?? ''),
            entityId: String(v.entityId ?? ''),
            actorEmail: String(v.actorEmail ?? ''),
            details: String(v.details ?? ''),
            createdAtMs: toTimestampMs(v.createdAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

// ------------------------------------------------------------------
// User Profiles & Wishlist (`users/{uid}`)
// ------------------------------------------------------------------
export async function ensureUserProfile(user: User, fallbackName?: string): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      return {
        uid: user.uid,
        displayName: String(d.displayName ?? user.displayName ?? ''),
        email: String(d.email ?? user.email ?? ''),
        phone: String(d.phone ?? ''),
        address: String(d.address ?? ''),
        city: String(d.city ?? ''),
        state: String(d.state ?? ''),
        pinCode: String(d.pinCode ?? ''),
        wishlist: Array.isArray(d.wishlist) ? d.wishlist.map(String) : [],
        createdAtMs: toTimestampMs(d.createdAt),
        updatedAtMs: toTimestampMs(d.updatedAt),
      };
    }
    const profile: UserProfile = {
      uid: user.uid,
      displayName: clampString(fallbackName || user.displayName || 'RIVO Member', 100),
      email: clampString(user.email || '', 120),
      phone: '',
      address: '',
      city: '',
      state: '',
      pinCode: '',
      wishlist: [],
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
    await setDoc(ref, {
      displayName: profile.displayName,
      email: profile.email,
      phone: '',
      address: '',
      city: '',
      state: '',
      pinCode: '',
      wishlist: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profile;
  } catch (err) {
    console.warn('Could not sync user profile:', err);
    return {
      uid: user.uid,
      displayName: fallbackName || user.displayName || 'RIVO Member',
      email: user.email || '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pinCode: '',
      wishlist: [],
    };
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    await setDoc(
      doc(db, 'users', profile.uid),
      {
        displayName: clampString(profile.displayName || 'RIVO Member', 100),
        email: clampString(profile.email, 120),
        phone: clampString(profile.phone, 24),
        address: clampString(profile.address, 200),
        city: clampString(profile.city, 80),
        state: clampString(profile.state, 80),
        pinCode: clampString(profile.pinCode, 12),
        wishlist: (profile.wishlist || []).slice(0, 100),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAdminUsers(
  onData: (users: UserProfile[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'users'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            uid: docSnap.id,
            displayName: String(d.displayName ?? ''),
            email: String(d.email ?? ''),
            phone: String(d.phone ?? ''),
            address: String(d.address ?? ''),
            city: String(d.city ?? ''),
            state: String(d.state ?? ''),
            pinCode: String(d.pinCode ?? ''),
            wishlist: Array.isArray(d.wishlist) ? d.wishlist.map(String) : [],
            createdAtMs: toTimestampMs(d.createdAt),
            updatedAtMs: toTimestampMs(d.updatedAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

// ------------------------------------------------------------------
// Admin Role Records (`admins/{uid}`) — Primary owner only
// ------------------------------------------------------------------
export function subscribeAdminRecords(
  onData: (admins: AdminRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'admins'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const v = d.data();
          return {
            uid: d.id,
            email: String(v.email ?? ''),
            role: v.role === 'superadmin' ? 'superadmin' : 'admin',
            addedBy: String(v.addedBy ?? ADMIN_EMAIL),
            createdAtMs: toTimestampMs(v.createdAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function saveAdminRecord(uid: string, email: string, role: 'superadmin' | 'admin') {
  const cleanUid = clampString(uid, 120);
  await setDoc(doc(db, 'admins', cleanUid), {
    email: clampString(email, 120),
    role,
    addedBy: auth.currentUser?.email || ADMIN_EMAIL,
    createdAt: serverTimestamp(),
  });
  await logAdminAction('Grant Admin Access', 'admins', cleanUid, `Granted ${role} to ${email}`);
}

export async function removeAdminRecord(uid: string) {
  await deleteDoc(doc(db, 'admins', uid));
  await logAdminAction('Revoke Admin Access', 'admins', uid, `Revoked admin UID ${uid}`);
}

// ------------------------------------------------------------------
// Categories (Unlimited Dynamic Categories)
// ------------------------------------------------------------------
function mapCategoryDoc(id: string, d: Record<string, unknown>): RivoCategoryItem {
  const grp = d.group === 'service' || d.group === 'gaming' ? d.group : 'digital';
  return {
    id,
    name: String(d.name ?? ''),
    slug: String(d.slug ?? slugify(String(d.name ?? id))),
    group: grp,
    tagline: String(d.tagline ?? ''),
    description: String(d.description ?? ''),
    imageUrl: String(d.imageUrl ?? ''),
    highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : [],
    active: Boolean(d.active),
    sortOrder: Number(d.sortOrder ?? 99),
  };
}

export async function fetchActiveCategories(): Promise<RivoCategoryItem[]> {
  try {
    const q = query(collection(db, 'categories'), where('active', '==', true), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapCategoryDoc(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }
}

export function subscribeAdminCategories(
  onData: (cats: RivoCategoryItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'categories'), limit(80));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs
          .map((d) => mapCategoryDoc(d.id, d.data()))
          .sort((a, b) => a.sortOrder - b.sortOrder)
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function saveAdminCategory(
  input: Omit<RivoCategoryItem, 'id'> & { id?: string },
  isExisting: boolean
): Promise<string> {
  const slug = slugify(input.slug || input.name);
  const id = sanitizeId(input.id || `cat-${slug}`);
  const payload = {
    name: clampString(input.name, 80),
    slug: clampString(slug, 80),
    group: input.group,
    tagline: clampString(input.tagline, 120),
    description: clampString(input.description, 500),
    imageUrl: clampString(input.imageUrl, 250000),
    highlights: (input.highlights || []).map((h) => clampString(h, 140)).filter(Boolean).slice(0, 6),
    active: Boolean(input.active),
    sortOrder: Number(input.sortOrder || 50),
    updatedAt: serverTimestamp(),
  };
  if (isExisting) {
    await updateDoc(doc(db, 'categories', id), payload);
  } else {
    await setDoc(doc(db, 'categories', id), { ...payload, createdAt: serverTimestamp() });
  }
  await logAdminAction(
    isExisting ? 'Update Category' : 'Create Category',
    'categories',
    id,
    `${payload.name} (/${payload.slug})`
  );
  return id;
}

export async function deleteAdminCategory(id: string): Promise<void> {
  await deleteDoc(doc(db, 'categories', id));
  await logAdminAction('Delete Category', 'categories', id, `Deleted category ${id}`);
}

export async function seedStarterCategories(): Promise<void> {
  const batch = writeBatch(db);
  for (const c of DEFAULT_CATEGORIES) {
    batch.set(doc(db, 'categories', sanitizeId(c.id)), {
      name: c.name,
      slug: c.slug,
      group: c.group,
      tagline: c.tagline,
      description: c.description,
      imageUrl: c.imageUrl,
      highlights: c.highlights,
      active: c.active,
      sortOrder: c.sortOrder,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  await logAdminAction('Seed Categories', 'categories', 'all', `Seeded ${DEFAULT_CATEGORIES.length} categories`);
}

// ------------------------------------------------------------------
// Products (Full dynamic catalog)
// ------------------------------------------------------------------
function mapProductDoc(id: string, d: Record<string, unknown>): RivoProduct {
  const priceInr = Number(d.priceInr ?? 0);
  const regularPriceInr = Number(d.regularPriceInr ?? 0) || Math.round(priceInr * 1.2);
  const category = String(d.category ?? 'Website Development');
  const categorySlug = String(d.categorySlug ?? slugify(category));
  const galleryImages = Array.isArray(d.galleryImages)
    ? d.galleryImages.map(String).filter(Boolean)
    : d.imageUrl
      ? [String(d.imageUrl)]
      : [];

  return {
    id,
    title: String(d.title ?? ''),
    category,
    categorySlug,
    itemType: normalizeItemType(d.itemType),
    regularPriceInr,
    priceInr,
    deliveryEstimate: String(d.deliveryEstimate ?? '2–4 days'),
    summary: String(d.summary ?? ''),
    deliverables: Array.isArray(d.deliverables) ? d.deliverables.map(String) : [],
    specifications: Array.isArray(d.specifications)
      ? (d.specifications as { label?: unknown; value?: unknown }[]).map((s) => ({
          label: String(s?.label ?? ''),
          value: String(s?.value ?? ''),
        }))
      : [],
    variants: Array.isArray(d.variants)
      ? (d.variants as { label?: unknown; priceDeltaInr?: unknown }[]).map((v) => ({
          label: String(v?.label ?? 'Standard'),
          priceDeltaInr: Number(v?.priceDeltaInr ?? 0),
        }))
      : [{ label: 'Standard', priceDeltaInr: 0 }],
    imageUrl: String(d.imageUrl ?? galleryImages[0] ?? ''),
    galleryImages,
    visualKey: String(d.visualKey ?? ''),
    stockCount: typeof d.stockCount === 'number' ? d.stockCount : d.itemType === 'physical' ? 20 : -1,
    digitalDeliveryNote: String(d.digitalDeliveryNote ?? ''),
    rating: Number(d.rating ?? 4.8),
    reviewCount: Number(d.reviewCount ?? 24),
    featured: Boolean(d.featured),
    bestSeller: Boolean(d.bestSeller),
    active: Boolean(d.active),
    createdAtMs: toTimestampMs(d.createdAt),
    updatedAtMs: toTimestampMs(d.updatedAt),
  };
}

export async function fetchActiveProducts(): Promise<RivoProduct[]> {
  try {
    const q = query(collection(db, 'products'), where('active', '==', true), limit(120));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => mapProductDoc(docSnap.id, docSnap.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export function subscribeAdminProducts(
  onData: (products: RivoProduct[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'products'), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((docSnap) => mapProductDoc(docSnap.id, docSnap.data())));
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export interface SaveProductInput {
  id?: string;
  title: string;
  category: string;
  categorySlug: string;
  itemType: ItemType;
  regularPriceInr: number;
  priceInr: number;
  deliveryEstimate: string;
  summary: string;
  deliverables: string[];
  specifications: ProductSpec[];
  variants: ProductVariant[];
  imageUrl: string;
  galleryImages: string[];
  visualKey: string;
  stockCount: number;
  digitalDeliveryNote: string;
  featured: boolean;
  bestSeller: boolean;
  active: boolean;
}

export async function saveAdminProduct(input: SaveProductInput, isExisting: boolean): Promise<string> {
  const id = sanitizeId(input.id || `${input.title}-${Date.now().toString(36)}`);
  const cleanDeliverables = input.deliverables
    .map((d) => clampString(d, 160))
    .filter(Boolean)
    .slice(0, 12);
  if (cleanDeliverables.length === 0) {
    cleanDeliverables.push('Official RIVO quality guarantee & dedicated support');
  }
  const cleanVariants = input.variants
    .map((v) => ({
      label: clampString(v.label || 'Standard', 60),
      priceDeltaInr: Math.max(0, Math.min(1000000, Math.round(Number(v.priceDeltaInr) || 0))),
    }))
    .slice(0, 8);
  if (cleanVariants.length === 0) {
    cleanVariants.push({ label: 'Standard', priceDeltaInr: 0 });
  }
  const cleanSpecs = (input.specifications || [])
    .map((s) => ({ label: clampString(s.label, 50), value: clampString(s.value, 120) }))
    .filter((s) => s.label && s.value)
    .slice(0, 10);

  const primaryImg = clampString(input.imageUrl, 250000);
  const gallery = [primaryImg, ...(input.galleryImages || []).map((g) => clampString(g, 250000))]
    .filter(Boolean)
    .filter((v, idx, arr) => arr.indexOf(v) === idx)
    .slice(0, 5);

  const sellingPrice = Math.max(1, Math.min(5000000, Math.round(Number(input.priceInr) || 1)));
  const regularPrice = Math.max(
    sellingPrice,
    Math.min(6000000, Math.round(Number(input.regularPriceInr) || sellingPrice))
  );

  const payload = {
    title: clampString(input.title, 140),
    category: clampString(input.category, 80),
    categorySlug: clampString(input.categorySlug || slugify(input.category), 80),
    itemType: input.itemType,
    regularPriceInr: regularPrice,
    priceInr: sellingPrice,
    deliveryEstimate: clampString(input.deliveryEstimate || '2–4 days', 60),
    summary: clampString(input.summary, 600),
    deliverables: cleanDeliverables,
    specifications: cleanSpecs,
    variants: cleanVariants,
    imageUrl: primaryImg,
    galleryImages: gallery,
    visualKey: clampString(input.visualKey, 40),
    stockCount: input.itemType === 'physical' ? Math.max(0, Math.round(Number(input.stockCount) || 0)) : -1,
    digitalDeliveryNote: clampString(input.digitalDeliveryNote || '', 300),
    featured: Boolean(input.featured),
    bestSeller: Boolean(input.bestSeller),
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };

  if (isExisting) {
    await updateDoc(doc(db, 'products', id), payload);
  } else {
    await setDoc(doc(db, 'products', id), {
      ...payload,
      rating: 4.9,
      reviewCount: 0,
      createdAt: serverTimestamp(),
    });
  }
  await logAdminAction(
    isExisting ? 'Update Product' : 'Create Product',
    'products',
    id,
    `${payload.title} · ₹${payload.priceInr}`
  );
  return id;
}

export async function toggleAdminProductActive(productId: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, 'products', productId), { active, updatedAt: serverTimestamp() });
  await logAdminAction('Toggle Product Status', 'products', productId, `Active: ${active}`);
}

export async function deleteAdminProduct(productId: string): Promise<void> {
  await deleteDoc(doc(db, 'products', productId));
  await logAdminAction('Delete Product', 'products', productId, `Removed product ${productId}`);
}

export async function seedStarterCatalog(): Promise<void> {
  const batch = writeBatch(db);
  for (const item of DEFAULT_CATALOG) {
    batch.set(doc(db, 'products', sanitizeId(item.id)), {
      title: item.title,
      category: item.category,
      categorySlug: item.categorySlug,
      itemType: item.itemType,
      regularPriceInr: item.regularPriceInr,
      priceInr: item.priceInr,
      deliveryEstimate: item.deliveryEstimate,
      summary: item.summary,
      deliverables: item.deliverables,
      specifications: item.specifications,
      variants: item.variants,
      imageUrl: item.imageUrl,
      galleryImages: item.galleryImages,
      visualKey: item.visualKey,
      stockCount: item.stockCount,
      digitalDeliveryNote: item.digitalDeliveryNote,
      rating: item.rating,
      reviewCount: item.reviewCount,
      featured: item.featured,
      bestSeller: item.bestSeller,
      active: item.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  await logAdminAction('Seed Products', 'products', 'all', `Seeded ${DEFAULT_CATALOG.length} products`);
}

// ------------------------------------------------------------------
// Services
// ------------------------------------------------------------------
export async function fetchActiveServices(): Promise<RivoService[]> {
  try {
    const q = query(collection(db, 'services'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        title: String(d.title ?? ''),
        categorySlug: String(d.categorySlug ?? 'website-development'),
        priceInr: Number(d.priceInr ?? 2999),
        turnaround: String(d.turnaround ?? '3–5 days'),
        summary: String(d.summary ?? ''),
        deliverables: Array.isArray(d.deliverables) ? d.deliverables.map(String) : [],
        imageUrl: String(d.imageUrl ?? ''),
        featured: Boolean(d.featured),
        active: Boolean(d.active),
        createdAtMs: toTimestampMs(d.createdAt),
        updatedAtMs: toTimestampMs(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'services');
  }
}

export function subscribeAdminServices(
  onData: (services: RivoService[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'services'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            title: String(d.title ?? ''),
            categorySlug: String(d.categorySlug ?? 'website-development'),
            priceInr: Number(d.priceInr ?? 2999),
            turnaround: String(d.turnaround ?? '3–5 days'),
            summary: String(d.summary ?? ''),
            deliverables: Array.isArray(d.deliverables) ? d.deliverables.map(String) : [],
            imageUrl: String(d.imageUrl ?? ''),
            featured: Boolean(d.featured),
            active: Boolean(d.active),
            createdAtMs: toTimestampMs(d.createdAt),
            updatedAtMs: toTimestampMs(d.updatedAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function saveAdminService(
  input: Omit<RivoService, 'id'> & { id?: string },
  isExisting: boolean
): Promise<string> {
  const id = sanitizeId(input.id || `srv-${input.title}-${Date.now().toString(36)}`);
  const payload = {
    title: clampString(input.title, 140),
    categorySlug: clampString(input.categorySlug || 'website-development', 80),
    priceInr: Math.max(1, Math.min(5000000, Math.round(Number(input.priceInr) || 1))),
    turnaround: clampString(input.turnaround || '3–5 days', 60),
    summary: clampString(input.summary, 600),
    deliverables: (input.deliverables || []).map((d) => clampString(d, 140)).filter(Boolean).slice(0, 8),
    imageUrl: clampString(input.imageUrl, 250000),
    featured: Boolean(input.featured),
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };
  if (isExisting) {
    await updateDoc(doc(db, 'services', id), payload);
  } else {
    await setDoc(doc(db, 'services', id), { ...payload, createdAt: serverTimestamp() });
  }
  await logAdminAction(
    isExisting ? 'Update Service' : 'Create Service',
    'services',
    id,
    `${payload.title} · ₹${payload.priceInr}`
  );
  return id;
}

export async function deleteAdminService(id: string): Promise<void> {
  await deleteDoc(doc(db, 'services', id));
  await logAdminAction('Delete Service', 'services', id, `Deleted service ${id}`);
}

export async function seedStarterServices(): Promise<void> {
  const batch = writeBatch(db);
  for (const s of DEFAULT_SERVICES) {
    batch.set(doc(db, 'services', sanitizeId(s.id)), {
      title: s.title,
      categorySlug: s.categorySlug,
      priceInr: s.priceInr,
      turnaround: s.turnaround,
      summary: s.summary,
      deliverables: s.deliverables,
      imageUrl: s.imageUrl,
      featured: s.featured,
      active: s.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  await logAdminAction('Seed Services', 'services', 'all', `Seeded ${DEFAULT_SERVICES.length} services`);
}

// ------------------------------------------------------------------
// Demo Websites (₹2,000 standard, ₹3,000 flagship — editable anytime)
// ------------------------------------------------------------------
export interface SaveDemoWebsiteInput {
  id?: string;
  title: string;
  niche: string;
  startingPriceInr: number;
  deliveryDays: string;
  imageUrl: string;
  livePreviewUrl?: string;
  summary: string;
  highlights: string[];
  active: boolean;
  sortOrder?: number;
}

export async function fetchActiveDemoWebsites(): Promise<DemoWebsiteItem[]> {
  try {
    const q = query(collection(db, 'demoWebsites'), where('active', '==', true), limit(40));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: String(d.title ?? ''),
          niche: String(d.niche ?? ''),
          startingPriceInr: Number(d.startingPriceInr ?? 2000),
          deliveryDays: String(d.deliveryDays ?? '2–3 days'),
          imageUrl: String(d.imageUrl ?? ''),
          livePreviewUrl: String(d.livePreviewUrl ?? ''),
          summary: String(d.summary ?? ''),
          highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : [],
          active: Boolean(d.active),
          sortOrder: Number(d.sortOrder ?? 50),
          createdAtMs: toTimestampMs(d.createdAt),
          updatedAtMs: toTimestampMs(d.updatedAt),
        };
      })
      .sort((a, b) => (a.sortOrder ?? 50) - (b.sortOrder ?? 50));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'demoWebsites');
  }
}

export function subscribeAdminDemoWebsites(
  onData: (demos: DemoWebsiteItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'demoWebsites'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs
          .map((docSnap) => {
            const d = docSnap.data();
            return {
              id: docSnap.id,
              title: String(d.title ?? ''),
              niche: String(d.niche ?? ''),
              startingPriceInr: Number(d.startingPriceInr ?? 2000),
              deliveryDays: String(d.deliveryDays ?? '2–3 days'),
              imageUrl: String(d.imageUrl ?? ''),
              livePreviewUrl: String(d.livePreviewUrl ?? ''),
              summary: String(d.summary ?? ''),
              highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : [],
              active: Boolean(d.active),
              sortOrder: Number(d.sortOrder ?? 50),
              createdAtMs: toTimestampMs(d.createdAt),
              updatedAtMs: toTimestampMs(d.updatedAt),
            };
          })
          .sort((a, b) => (a.sortOrder ?? 50) - (b.sortOrder ?? 50))
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function saveAdminDemoWebsite(
  input: SaveDemoWebsiteInput,
  isExisting: boolean
): Promise<string> {
  const id = sanitizeId(input.id || `demo-${input.title}-${Date.now().toString(36)}`);
  const cleanHighlights = input.highlights
    .map((h) => clampString(h, 160))
    .filter(Boolean)
    .slice(0, 8);
  if (cleanHighlights.length === 0) {
    cleanHighlights.push('Mobile-first responsive design with INR pricing');
  }

  const payload = {
    title: clampString(input.title, 120),
    niche: clampString(input.niche, 80),
    startingPriceInr: Math.max(1, Math.min(5000000, Math.round(Number(input.startingPriceInr) || 2000))),
    deliveryDays: clampString(input.deliveryDays || '2–3 days', 40),
    imageUrl: clampString(input.imageUrl, 250000),
    livePreviewUrl: clampString(input.livePreviewUrl || '', 300),
    summary: clampString(input.summary, 500),
    highlights: cleanHighlights,
    active: Boolean(input.active),
    sortOrder: Number(input.sortOrder ?? 50),
    updatedAt: serverTimestamp(),
  };

  if (isExisting) {
    await updateDoc(doc(db, 'demoWebsites', id), payload);
  } else {
    await setDoc(doc(db, 'demoWebsites', id), { ...payload, createdAt: serverTimestamp() });
  }
  await logAdminAction(
    isExisting ? 'Update Demo Website' : 'Create Demo Website',
    'demoWebsites',
    id,
    `${payload.title} · ₹${payload.startingPriceInr}`
  );
  return id;
}

export async function toggleAdminDemoWebsiteActive(demoId: string, active: boolean): Promise<void> {
  await updateDoc(doc(db, 'demoWebsites', demoId), { active, updatedAt: serverTimestamp() });
  await logAdminAction('Toggle Demo Status', 'demoWebsites', demoId, `Active: ${active}`);
}

export async function deleteAdminDemoWebsite(demoId: string): Promise<void> {
  await deleteDoc(doc(db, 'demoWebsites', demoId));
  await logAdminAction('Delete Demo Website', 'demoWebsites', demoId, `Deleted demo ${demoId}`);
}

export async function seedStarterDemoWebsites(): Promise<void> {
  const batch = writeBatch(db);
  for (const demo of DEFAULT_DEMO_WEBSITES) {
    batch.set(doc(db, 'demoWebsites', sanitizeId(demo.id)), {
      title: demo.title,
      niche: demo.niche,
      startingPriceInr: demo.startingPriceInr,
      deliveryDays: demo.deliveryDays,
      imageUrl: demo.imageUrl,
      livePreviewUrl: demo.livePreviewUrl || '',
      summary: demo.summary,
      highlights: demo.highlights,
      active: true,
      sortOrder: demo.sortOrder ?? 10,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  await logAdminAction('Seed Demo Websites', 'demoWebsites', 'all', 'Seeded ₹2,000 / ₹3,000 demo websites');
}

// ------------------------------------------------------------------
// Payment Methods
// ------------------------------------------------------------------
export interface SavePaymentMethodInput {
  id?: string;
  name: string;
  type: PaymentMethodType;
  upiId: string;
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  paymentLink: string;
  qrImageUrl: string;
  instructions: string;
  enabled: boolean;
}

export async function fetchEnabledPaymentMethods(): Promise<PaymentMethod[]> {
  try {
    const q = query(collection(db, 'paymentMethods'), where('enabled', '==', true), limit(25));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        name: String(d.name ?? ''),
        type: (d.type as PaymentMethodType) ?? 'upi',
        upiId: String(d.upiId ?? ''),
        accountName: String(d.accountName ?? ''),
        accountNumber: String(d.accountNumber ?? ''),
        ifscCode: String(d.ifscCode ?? ''),
        bankName: String(d.bankName ?? ''),
        paymentLink: String(d.paymentLink ?? ''),
        qrImageUrl: String(d.qrImageUrl ?? ''),
        instructions: String(d.instructions ?? ''),
        enabled: Boolean(d.enabled),
        createdAtMs: toTimestampMs(d.createdAt),
        updatedAtMs: toTimestampMs(d.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'paymentMethods');
  }
}

export function subscribeAdminPaymentMethods(
  onData: (methods: PaymentMethod[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'paymentMethods'), limit(25));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            name: String(d.name ?? ''),
            type: (d.type as PaymentMethodType) ?? 'upi',
            upiId: String(d.upiId ?? ''),
            accountName: String(d.accountName ?? ''),
            accountNumber: String(d.accountNumber ?? ''),
            ifscCode: String(d.ifscCode ?? ''),
            bankName: String(d.bankName ?? ''),
            paymentLink: String(d.paymentLink ?? ''),
            qrImageUrl: String(d.qrImageUrl ?? ''),
            instructions: String(d.instructions ?? ''),
            enabled: Boolean(d.enabled),
            createdAtMs: toTimestampMs(d.createdAt),
            updatedAtMs: toTimestampMs(d.updatedAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function saveAdminPaymentMethod(
  input: SavePaymentMethodInput,
  isExisting: boolean
): Promise<string> {
  const id = sanitizeId(input.id || `pay-${input.type}-${Date.now().toString(36)}`);
  const payload = {
    name: clampString(input.name, 80),
    type: input.type,
    upiId: clampString(input.upiId, 120),
    accountName: clampString(input.accountName, 120),
    accountNumber: clampString(input.accountNumber, 60),
    ifscCode: clampString(input.ifscCode.toUpperCase(), 30),
    bankName: clampString(input.bankName, 100),
    paymentLink: clampString(input.paymentLink, 400),
    qrImageUrl: clampString(input.qrImageUrl, 250000),
    instructions: clampString(input.instructions, 600),
    enabled: Boolean(input.enabled),
    updatedAt: serverTimestamp(),
  };
  if (isExisting) {
    await updateDoc(doc(db, 'paymentMethods', id), payload);
  } else {
    await setDoc(doc(db, 'paymentMethods', id), { ...payload, createdAt: serverTimestamp() });
  }
  await logAdminAction(
    isExisting ? 'Update Payment Method' : 'Create Payment Method',
    'paymentMethods',
    id,
    payload.name
  );
  return id;
}

export async function toggleAdminPaymentMethod(methodId: string, enabled: boolean): Promise<void> {
  await updateDoc(doc(db, 'paymentMethods', methodId), { enabled, updatedAt: serverTimestamp() });
  await logAdminAction('Toggle Payment Method', 'paymentMethods', methodId, `Enabled: ${enabled}`);
}

export async function deleteAdminPaymentMethod(methodId: string): Promise<void> {
  await deleteDoc(doc(db, 'paymentMethods', methodId));
  await logAdminAction('Delete Payment Method', 'paymentMethods', methodId, `Deleted ${methodId}`);
}

export async function seedStarterPaymentMethods(): Promise<void> {
  const starterMethods: Array<SavePaymentMethodInput & { id: string }> = [
    {
      id: 'rivo-upi-qr',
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
        'Pay via any Indian UPI app and paste your 12-digit UTR number in checkout. Orders start as Verification Pending until approved by RIVO.',
      enabled: true,
    },
    {
      id: 'rivo-bank-transfer',
      name: 'Bank Transfer (IMPS / NEFT)',
      type: 'bank',
      upiId: '',
      accountName: 'RIVO Digital Studio',
      accountNumber: '',
      ifscCode: '',
      bankName: 'Configure Bank in Admin',
      paymentLink: '',
      qrImageUrl: '',
      instructions: 'Direct bank transfer for websites, brand kits, and bulk gaming gear orders.',
      enabled: true,
    },
    {
      id: 'rivo-cod',
      name: 'Cash on Delivery (Gaming Hardware)',
      type: 'cod',
      upiId: '',
      accountName: '',
      accountNumber: '',
      ifscCode: '',
      bankName: '',
      paymentLink: '',
      qrImageUrl: '',
      instructions: 'Available on physical gaming equipment & accessories shipped across India.',
      enabled: true,
    },
  ];
  const batch = writeBatch(db);
  for (const m of starterMethods) {
    batch.set(doc(db, 'paymentMethods', m.id), {
      name: m.name,
      type: m.type,
      upiId: m.upiId,
      accountName: m.accountName,
      accountNumber: m.accountNumber,
      ifscCode: m.ifscCode,
      bankName: m.bankName,
      paymentLink: m.paymentLink,
      qrImageUrl: m.qrImageUrl,
      instructions: m.instructions,
      enabled: m.enabled,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  await logAdminAction('Seed Payment Methods', 'paymentMethods', 'all', 'Seeded UPI, Bank & COD');
}

// ------------------------------------------------------------------
// Coupons
// ------------------------------------------------------------------
export async function fetchActiveCoupons(): Promise<CouponItem[]> {
  try {
    const q = query(collection(db, 'coupons'), where('active', '==', true), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        code: String(v.code ?? '').toUpperCase(),
        description: String(v.description ?? ''),
        discountType: v.discountType === 'flat' ? 'flat' : 'percent',
        discountValue: Number(v.discountValue ?? 10),
        minOrderInr: Number(v.minOrderInr ?? 0),
        active: Boolean(v.active),
        usageCount: Number(v.usageCount ?? 0),
        createdAtMs: toTimestampMs(v.createdAt),
        updatedAtMs: toTimestampMs(v.updatedAt),
      };
    });
  } catch {
    return [];
  }
}

export function subscribeAdminCoupons(
  onData: (coupons: CouponItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'coupons'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            code: String(v.code ?? '').toUpperCase(),
            description: String(v.description ?? ''),
            discountType: v.discountType === 'flat' ? 'flat' : 'percent',
            discountValue: Number(v.discountValue ?? 10),
            minOrderInr: Number(v.minOrderInr ?? 0),
            active: Boolean(v.active),
            usageCount: Number(v.usageCount ?? 0),
            createdAtMs: toTimestampMs(v.createdAt),
            updatedAtMs: toTimestampMs(v.updatedAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function saveAdminCoupon(
  input: Omit<CouponItem, 'id' | 'usageCount'> & { id?: string },
  isExisting: boolean
): Promise<string> {
  const code = clampString(input.code, 40).toUpperCase().replace(/\s+/g, '');
  const id = sanitizeId(input.id || `cpn-${code}`);
  const payload = {
    code,
    description: clampString(input.description, 160),
    discountType: input.discountType === 'flat' ? 'flat' : 'percent',
    discountValue: Math.max(1, Math.round(Number(input.discountValue) || 10)),
    minOrderInr: Math.max(0, Math.round(Number(input.minOrderInr) || 0)),
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };
  if (isExisting) {
    await updateDoc(doc(db, 'coupons', id), payload);
  } else {
    await setDoc(doc(db, 'coupons', id), { ...payload, usageCount: 0, createdAt: serverTimestamp() });
  }
  await logAdminAction(isExisting ? 'Update Coupon' : 'Create Coupon', 'coupons', id, code);
  return id;
}

export async function deleteAdminCoupon(id: string): Promise<void> {
  await deleteDoc(doc(db, 'coupons', id));
  await logAdminAction('Delete Coupon', 'coupons', id, `Deleted coupon ${id}`);
}

// ------------------------------------------------------------------
// Reviews (Approved public read; moderated submissions)
// ------------------------------------------------------------------
export async function fetchApprovedReviews(): Promise<ReviewItem[]> {
  try {
    const q = query(collection(db, 'reviews'), where('approved', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const v = d.data();
        return {
          id: d.id,
          productId: String(v.productId ?? 'general'),
          customerName: String(v.customerName ?? ''),
          customerRole: String(v.customerRole ?? 'Verified Customer'),
          rating: Number(v.rating ?? 5),
          comment: String(v.comment ?? ''),
          approved: Boolean(v.approved),
          createdAtMs: toTimestampMs(v.createdAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return DEFAULT_REVIEWS;
  }
}

export async function submitCustomerReview(input: {
  productId: string;
  customerName: string;
  customerRole: string;
  rating: number;
  comment: string;
}): Promise<void> {
  const id = sanitizeId(`rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  await setDoc(doc(db, 'reviews', id), {
    productId: clampString(input.productId || 'general', 80),
    customerName: clampString(input.customerName, 80),
    customerRole: clampString(input.customerRole || 'RIVO Customer', 80),
    rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
    comment: clampString(input.comment, 800),
    approved: false,
    createdAt: serverTimestamp(),
  });
}

export function subscribeAdminReviews(
  onData: (reviews: ReviewItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'reviews'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs
          .map((d) => {
            const v = d.data();
            return {
              id: d.id,
              productId: String(v.productId ?? 'general'),
              customerName: String(v.customerName ?? ''),
              customerRole: String(v.customerRole ?? ''),
              rating: Number(v.rating ?? 5),
              comment: String(v.comment ?? ''),
              approved: Boolean(v.approved),
              createdAtMs: toTimestampMs(v.createdAt),
            };
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs)
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function moderateAdminReview(id: string, approved: boolean): Promise<void> {
  await updateDoc(doc(db, 'reviews', id), { approved });
  await logAdminAction(approved ? 'Approve Review' : 'Hide Review', 'reviews', id, `Approved: ${approved}`);
}

export async function deleteAdminReview(id: string): Promise<void> {
  await deleteDoc(doc(db, 'reviews', id));
  await logAdminAction('Delete Review', 'reviews', id, `Deleted review ${id}`);
}

// ------------------------------------------------------------------
// Banners (Homepage Promotional Banners)
// ------------------------------------------------------------------
export async function fetchActiveBanners(): Promise<PromoBanner[]> {
  try {
    const q = query(collection(db, 'banners'), where('active', '==', true), limit(10));
    const snap = await getDocs(q);
    if (snap.empty) return DEFAULT_BANNERS;
    return snap.docs.map((d) => {
      const v = d.data();
      return {
        id: d.id,
        placement:
          v.placement === 'hero' || v.placement === 'promo-right' ? v.placement : 'promo-left',
        kicker: String(v.kicker ?? ''),
        title: String(v.title ?? ''),
        subtitle: String(v.subtitle ?? ''),
        ctaLabel: String(v.ctaLabel ?? 'Explore'),
        ctaPath: String(v.ctaPath ?? '/products'),
        imageUrl: String(v.imageUrl ?? ''),
        accent: v.accent === 'violet' ? 'violet' : 'sky',
        active: Boolean(v.active),
        createdAtMs: toTimestampMs(v.createdAt),
        updatedAtMs: toTimestampMs(v.updatedAt),
      };
    });
  } catch {
    return DEFAULT_BANNERS;
  }
}

export function subscribeAdminBanners(
  onData: (banners: PromoBanner[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'banners'), limit(20));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            placement:
              v.placement === 'hero' || v.placement === 'promo-right' ? v.placement : 'promo-left',
            kicker: String(v.kicker ?? ''),
            title: String(v.title ?? ''),
            subtitle: String(v.subtitle ?? ''),
            ctaLabel: String(v.ctaLabel ?? 'Explore'),
            ctaPath: String(v.ctaPath ?? '/products'),
            imageUrl: String(v.imageUrl ?? ''),
            accent: v.accent === 'violet' ? 'violet' : 'sky',
            active: Boolean(v.active),
            createdAtMs: toTimestampMs(v.createdAt),
            updatedAtMs: toTimestampMs(v.updatedAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function saveAdminBanner(
  input: Omit<PromoBanner, 'id'> & { id?: string },
  isExisting: boolean
): Promise<string> {
  const id = sanitizeId(input.id || `banner-${input.placement}-${Date.now().toString(36)}`);
  const payload = {
    placement: input.placement,
    kicker: clampString(input.kicker, 60),
    title: clampString(input.title, 120),
    subtitle: clampString(input.subtitle, 220),
    ctaLabel: clampString(input.ctaLabel || 'Explore', 40),
    ctaPath: clampString(input.ctaPath || '/products', 120),
    imageUrl: clampString(input.imageUrl, 250000),
    accent: input.accent === 'violet' ? 'violet' : 'sky',
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };
  if (isExisting) {
    await updateDoc(doc(db, 'banners', id), payload);
  } else {
    await setDoc(doc(db, 'banners', id), { ...payload, createdAt: serverTimestamp() });
  }
  await logAdminAction(isExisting ? 'Update Banner' : 'Create Banner', 'banners', id, payload.title);
  return id;
}

export async function deleteAdminBanner(id: string): Promise<void> {
  await deleteDoc(doc(db, 'banners', id));
  await logAdminAction('Delete Banner', 'banners', id, `Deleted banner ${id}`);
}

export async function seedStarterBanners(): Promise<void> {
  const batch = writeBatch(db);
  for (const b of DEFAULT_BANNERS) {
    batch.set(doc(db, 'banners', sanitizeId(b.id)), {
      placement: b.placement,
      kicker: b.kicker,
      title: b.title,
      subtitle: b.subtitle,
      ctaLabel: b.ctaLabel,
      ctaPath: b.ctaPath,
      imageUrl: b.imageUrl,
      accent: b.accent,
      active: b.active,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

// ------------------------------------------------------------------
// Store Settings (`settings/store`)
// ------------------------------------------------------------------
export async function fetchStoreSettings(): Promise<StoreSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return DEFAULT_STORE_SETTINGS;
    const d = snap.data();
    return {
      storeName: String(d.storeName || DEFAULT_STORE_SETTINGS.storeName),
      tagline: String(d.tagline || DEFAULT_STORE_SETTINGS.tagline),
      heroKicker: String(d.heroKicker ?? DEFAULT_STORE_SETTINGS.heroKicker),
      heroHeadline: String(d.heroHeadline || DEFAULT_STORE_SETTINGS.heroHeadline),
      heroHighlight: String(d.heroHighlight || DEFAULT_STORE_SETTINGS.heroHighlight),
      heroSubtitle: String(d.heroSubtitle || DEFAULT_STORE_SETTINGS.heroSubtitle),
      heroBannerUrl: String(d.heroBannerUrl || DEFAULT_STORE_SETTINGS.heroBannerUrl),
      featuredHeading: String(d.featuredHeading ?? DEFAULT_STORE_SETTINGS.featuredHeading),
      featuredSubheading: String(d.featuredSubheading ?? DEFAULT_STORE_SETTINGS.featuredSubheading),
      promoTitle: String(d.promoTitle ?? DEFAULT_STORE_SETTINGS.promoTitle),
      promoDetails: String(d.promoDetails ?? DEFAULT_STORE_SETTINGS.promoDetails),
      showPromo: d.showPromo !== false,
      supportEmail: String(d.supportEmail || DEFAULT_STORE_SETTINGS.supportEmail),
      whatsappNumber: String(d.whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber),
      whatsappPrefill: String(d.whatsappPrefill || DEFAULT_STORE_SETTINGS.whatsappPrefill),
      businessAddress: String(d.businessAddress ?? DEFAULT_STORE_SETTINGS.businessAddress),
      businessHours: String(d.businessHours ?? DEFAULT_STORE_SETTINGS.businessHours),
      announcementText: String(d.announcementText ?? DEFAULT_STORE_SETTINGS.announcementText),
      showAnnouncement: d.showAnnouncement !== false,
      acceptingOrders: d.acceptingOrders !== false,
      razorpayEnabled: Boolean(d.razorpayEnabled),
      freeShippingThresholdInr: Number(d.freeShippingThresholdInr ?? 2499),
    };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const payload = {
    storeName: clampString(settings.storeName || 'RIVO', 60),
    tagline: clampString(settings.tagline || DEFAULT_STORE_SETTINGS.tagline, 100),
    heroKicker: clampString(settings.heroKicker || '', 100),
    heroHeadline: clampString(settings.heroHeadline || DEFAULT_STORE_SETTINGS.heroHeadline, 140),
    heroHighlight: clampString(settings.heroHighlight || 'BOLDER.', 60),
    heroSubtitle: clampString(settings.heroSubtitle || DEFAULT_STORE_SETTINGS.heroSubtitle, 380),
    heroBannerUrl: clampString(
      settings.heroBannerUrl || DEFAULT_STORE_SETTINGS.heroBannerUrl,
      250000
    ),
    featuredHeading: clampString(settings.featuredHeading || '', 120),
    featuredSubheading: clampString(settings.featuredSubheading || '', 240),
    promoTitle: clampString(settings.promoTitle || '', 140),
    promoDetails: clampString(settings.promoDetails || '', 300),
    showPromo: Boolean(settings.showPromo),
    supportEmail: clampString(settings.supportEmail || '', 120),
    whatsappNumber: clampString(settings.whatsappNumber || '+91 7462883981', 30),
    whatsappPrefill: clampString(
      settings.whatsappPrefill || DEFAULT_STORE_SETTINGS.whatsappPrefill,
      240
    ),
    businessAddress: clampString(settings.businessAddress || '', 200),
    businessHours: clampString(settings.businessHours || '', 80),
    announcementText: clampString(settings.announcementText || '', 180),
    showAnnouncement: Boolean(settings.showAnnouncement),
    acceptingOrders: Boolean(settings.acceptingOrders),
    razorpayEnabled: Boolean(settings.razorpayEnabled),
    freeShippingThresholdInr: Math.max(0, Math.round(Number(settings.freeShippingThresholdInr) || 0)),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'settings', 'store'), payload);
  await logAdminAction('Update Store Settings', 'settings', 'store', `WhatsApp: ${payload.whatsappNumber}`);
}

// ------------------------------------------------------------------
// Orders & Payments Ledger (Real customer orders; never auto-Paid)
// ------------------------------------------------------------------
export interface CreateOrderInput {
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItemPayload[];
  couponCode?: string;
  discountInr?: number;
  projectBrief: ProjectBrief;
  shippingAddress: ShippingAddress;
  paymentMethodName: string;
  paymentMethodType: OrderPaymentType;
  paymentReference: string;
}

function mapOrderDoc(id: string, d: Record<string, unknown>): RivoOrder {
  const totalInr = Number(d.totalInr ?? 0);
  const discountInr = Number(d.discountInr ?? 0);
  const subtotalInr = Number(d.subtotalInr ?? totalInr + discountInr);
  return {
    id,
    orderCode: String(d.orderCode ?? ''),
    userId: String(d.userId ?? ''),
    customerName: String(d.customerName ?? ''),
    customerEmail: String(d.customerEmail ?? ''),
    customerPhone: String(d.customerPhone ?? ''),
    items: Array.isArray(d.items) ? (d.items as OrderItemPayload[]) : [],
    subtotalInr,
    couponCode: String(d.couponCode ?? ''),
    discountInr,
    totalInr,
    hasDigitalItems: Boolean(d.hasDigitalItems),
    hasPhysicalItems: Boolean(d.hasPhysicalItems),
    projectBrief: (d.projectBrief as ProjectBrief) ?? { brandName: '', goals: '', referenceUrl: '' },
    shippingAddress: (d.shippingAddress as ShippingAddress) ?? {
      line1: '',
      city: '',
      state: '',
      pinCode: '',
    },
    paymentMethodName: String(d.paymentMethodName ?? 'Manual Confirmation'),
    paymentMethodType: (d.paymentMethodType as OrderPaymentType) ?? 'manual',
    paymentReference: String(d.paymentReference ?? ''),
    paymentStatus: (d.paymentStatus as PaymentStatus) ?? 'Unpaid',
    status: normalizeOrderStatus(d.status),
    trackingCode: String(d.trackingCode ?? ''),
    digitalDeliveryNote: String(d.digitalDeliveryNote ?? ''),
    createdAtMs: toTimestampMs(d.createdAt),
    updatedAtMs: toTimestampMs(d.updatedAt),
  };
}

export async function createCustomerOrder(input: CreateOrderInput): Promise<RivoOrder> {
  const suffix =
    Math.random().toString(36).substring(2, 6).toUpperCase() + String(Date.now()).slice(-2);
  const orderCode = `RIVO-${suffix.replace(/[^A-Z0-9]/g, 'X').slice(0, 6)}`;
  const orderId = sanitizeId(`ord-${Date.now()}-${suffix.toLowerCase()}`);

  const cleanItems: OrderItemPayload[] = input.items.slice(0, 25).map((item) => ({
    productId: sanitizeId(item.productId),
    title: clampString(item.title, 120),
    category: clampString(item.category, 80),
    itemType: normalizeItemType(item.itemType),
    variantLabel: clampString(item.variantLabel, 60),
    unitPriceInr: Math.max(1, Math.min(6000000, Math.round(item.unitPriceInr))),
    quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
  }));

  const subtotalInr = cleanItems.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0);
  const discountInr = Math.max(0, Math.min(subtotalInr - 1, Math.round(input.discountInr || 0)));
  const totalInr = Math.max(1, subtotalInr - discountInr);
  const hasDigitalItems = cleanItems.some((item) => item.itemType !== 'physical');
  const hasPhysicalItems = cleanItems.some((item) => item.itemType === 'physical');

  const cleanRef = clampString(input.paymentReference || '', 120);
  const paymentStatus: PaymentStatus = cleanRef.length > 0 ? 'Verification Pending' : 'Unpaid';
  const uid = auth.currentUser?.uid || '';

  const payload = {
    orderCode,
    userId: uid,
    customerName: clampString(input.customerName, 100),
    customerEmail: clampString(input.customerEmail, 120),
    customerPhone: clampString(input.customerPhone, 20),
    items: cleanItems,
    subtotalInr,
    couponCode: clampString(input.couponCode || '', 40).toUpperCase(),
    discountInr,
    totalInr,
    hasDigitalItems,
    hasPhysicalItems,
    projectBrief: {
      brandName: clampString(input.projectBrief.brandName || '', 120),
      goals: clampString(input.projectBrief.goals || '', 1500),
      referenceUrl: clampString(input.projectBrief.referenceUrl || '', 300),
    },
    shippingAddress: {
      line1: clampString(input.shippingAddress.line1 || '', 200),
      city: clampString(input.shippingAddress.city || '', 80),
      state: clampString(input.shippingAddress.state || '', 80),
      pinCode: clampString(input.shippingAddress.pinCode || '', 12),
    },
    paymentMethodName: clampString(input.paymentMethodName || 'Manual UPI / Bank', 80),
    paymentMethodType: input.paymentMethodType || 'manual',
    paymentReference: cleanRef,
    paymentStatus,
    status: 'Pending' as OrderStatus,
    trackingCode: '',
    digitalDeliveryNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'orders', orderId), payload);

  // Record matching transaction in `payments` ledger (never auto-Paid)
  const paymentId = sanitizeId(`pay-${orderId}`);
  try {
    await setDoc(doc(db, 'payments', paymentId), {
      orderId,
      orderCode,
      userId: uid,
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      amountInr: totalInr,
      methodName: payload.paymentMethodName,
      methodType: payload.paymentMethodType,
      transactionId: cleanRef,
      status: paymentStatus,
      verifiedBy: '',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Payment ledger entry skipped:', err);
  }

  const now = Date.now();
  return {
    id: orderId,
    ...payload,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export async function fetchCustomerOrders(uid: string): Promise<RivoOrder[]> {
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapOrderDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export async function fetchCustomerPayments(uid: string): Promise<PaymentTransaction[]> {
  try {
    const q = query(collection(db, 'payments'), where('userId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const v = d.data();
        return {
          id: d.id,
          orderId: String(v.orderId ?? ''),
          orderCode: String(v.orderCode ?? ''),
          userId: String(v.userId ?? ''),
          customerName: String(v.customerName ?? ''),
          customerEmail: String(v.customerEmail ?? ''),
          amountInr: Number(v.amountInr ?? 0),
          methodName: String(v.methodName ?? ''),
          methodType: (v.methodType as OrderPaymentType) ?? 'manual',
          transactionId: String(v.transactionId ?? ''),
          status: (v.status as PaymentStatus) ?? 'Unpaid',
          verifiedBy: String(v.verifiedBy ?? ''),
          adminNote: String(v.adminNote ?? ''),
          createdAtMs: toTimestampMs(v.createdAt),
          updatedAtMs: toTimestampMs(v.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export function subscribeAdminOrders(
  onData: (orders: RivoOrder[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(150));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(snapshot.docs.map((docSnap) => mapOrderDoc(docSnap.id, docSnap.data())));
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export function subscribeAdminPayments(
  onData: (payments: PaymentTransaction[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            orderId: String(v.orderId ?? ''),
            orderCode: String(v.orderCode ?? ''),
            userId: String(v.userId ?? ''),
            customerName: String(v.customerName ?? ''),
            customerEmail: String(v.customerEmail ?? ''),
            amountInr: Number(v.amountInr ?? 0),
            methodName: String(v.methodName ?? ''),
            methodType: (v.methodType as OrderPaymentType) ?? 'manual',
            transactionId: String(v.transactionId ?? ''),
            status: (v.status as PaymentStatus) ?? 'Unpaid',
            verifiedBy: String(v.verifiedBy ?? ''),
            adminNote: String(v.adminNote ?? ''),
            createdAtMs: toTimestampMs(v.createdAt),
            updatedAtMs: toTimestampMs(v.updatedAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  await updateDoc(doc(db, 'orders', orderId), { status, updatedAt: serverTimestamp() });
  await logAdminAction('Update Order Status', 'orders', orderId, `Status -> ${status}`);
}

export async function updateOrderFulfillment(
  orderId: string,
  trackingCode: string,
  digitalDeliveryNote: string
): Promise<void> {
  await updateDoc(doc(db, 'orders', orderId), {
    trackingCode: clampString(trackingCode, 80),
    digitalDeliveryNote: clampString(digitalDeliveryNote, 600),
    updatedAt: serverTimestamp(),
  });
  await logAdminAction('Update Fulfillment', 'orders', orderId, `Tracking: ${trackingCode}`);
}

export async function updateOrderPaymentStatus(
  orderId: string,
  paymentStatus: PaymentStatus,
  adminNote = ''
): Promise<void> {
  const actor = auth.currentUser?.email || ADMIN_EMAIL;
  await updateDoc(doc(db, 'orders', orderId), {
    paymentStatus,
    updatedAt: serverTimestamp(),
  });
  // Sync matching `payments` transaction doc if present
  const payId = sanitizeId(`pay-${orderId}`);
  try {
    await updateDoc(doc(db, 'payments', payId), {
      status: paymentStatus,
      verifiedBy: actor,
      adminNote: clampString(adminNote, 300),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Payment ledger doc may not exist for legacy orders
  }
  await logAdminAction(
    'Verify Payment',
    'payments',
    orderId,
    `Payment -> ${paymentStatus}${adminNote ? ` (${adminNote})` : ''}`
  );
}

export async function deleteAdminOrder(orderId: string): Promise<void> {
  await deleteDoc(doc(db, 'orders', orderId));
  await logAdminAction('Delete Order', 'orders', orderId, `Deleted order ${orderId}`);
}

// ------------------------------------------------------------------
// Support Tickets & Threaded Messages (`supportTickets` + `supportMessages`)
// ------------------------------------------------------------------
export async function createSupportTicket(input: {
  customerName: string;
  customerEmail: string;
  category: string;
  orderCode: string;
  subject: string;
  message: string;
}): Promise<SupportTicket> {
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase() + String(Date.now()).slice(-2);
  const ticketNumber = `RIVO-TKT-${rand.replace(/[^A-Z0-9]/g, 'X').slice(0, 6)}`;
  const id = ticketNumber; // Use exact Ticket Number as doc ID so direct lookup by ticketNumber works cleanly!
  const uid = auth.currentUser?.uid || '';

  const payload = {
    ticketNumber,
    userId: uid,
    customerName: clampString(input.customerName, 100),
    customerEmail: clampString(input.customerEmail, 120),
    category: clampString(input.category || 'Order Help', 60),
    orderCode: clampString(input.orderCode || '', 40).toUpperCase(),
    subject: clampString(input.subject, 160),
    message: clampString(input.message, 2000),
    status: 'Open' as TicketStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await setDoc(doc(db, 'supportTickets', id), payload);

  // Add initial message to thread
  const msgId = sanitizeId(`msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  await setDoc(doc(db, 'supportMessages', msgId), {
    ticketId: id,
    senderRole: 'customer',
    senderName: payload.customerName,
    message: payload.message,
    createdAt: serverTimestamp(),
  });

  const now = Date.now();
  return { id, ...payload, createdAtMs: now, updatedAtMs: now };
}

export async function lookupSupportTicketByNumber(
  ticketNumber: string
): Promise<SupportTicket | null> {
  const clean = ticketNumber.trim().toUpperCase();
  if (!clean) return null;
  const snap = await getDoc(doc(db, 'supportTickets', clean));
  if (!snap.exists()) return null;
  const d = snap.data();
  return {
    id: snap.id,
    ticketNumber: String(d.ticketNumber ?? snap.id),
    userId: String(d.userId ?? ''),
    customerName: String(d.customerName ?? ''),
    customerEmail: String(d.customerEmail ?? ''),
    category: String(d.category ?? 'General'),
    orderCode: String(d.orderCode ?? ''),
    subject: String(d.subject ?? ''),
    message: String(d.message ?? ''),
    status: (d.status as TicketStatus) ?? 'Open',
    createdAtMs: toTimestampMs(d.createdAt),
    updatedAtMs: toTimestampMs(d.updatedAt),
  };
}

export async function fetchCustomerTickets(uid: string): Promise<SupportTicket[]> {
  try {
    const q = query(collection(db, 'supportTickets'), where('userId', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          ticketNumber: String(d.ticketNumber ?? docSnap.id),
          userId: String(d.userId ?? ''),
          customerName: String(d.customerName ?? ''),
          customerEmail: String(d.customerEmail ?? ''),
          category: String(d.category ?? 'General'),
          orderCode: String(d.orderCode ?? ''),
          subject: String(d.subject ?? ''),
          message: String(d.message ?? ''),
          status: (d.status as TicketStatus) ?? 'Open',
          createdAtMs: toTimestampMs(d.createdAt),
          updatedAtMs: toTimestampMs(d.updatedAt),
        };
      })
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch {
    return [];
  }
}

export function subscribeTicketMessages(
  ticketId: string,
  onData: (messages: SupportMessage[]) => void
): () => void {
  const q = query(collection(db, 'supportMessages'), where('ticketId', '==', ticketId), limit(100));
  return onSnapshot(q, (snap) => {
    onData(
      snap.docs
        .map((d) => {
          const v = d.data();
          return {
            id: d.id,
            ticketId: String(v.ticketId ?? ticketId),
            senderRole: v.senderRole === 'admin' ? ('admin' as const) : ('customer' as const),
            senderName: String(v.senderName ?? ''),
            message: String(v.message ?? ''),
            createdAtMs: toTimestampMs(v.createdAt),
          };
        })
        .sort((a, b) => a.createdAtMs - b.createdAtMs)
    );
  });
}

export async function postSupportMessage(
  ticketId: string,
  senderRole: 'customer' | 'admin',
  senderName: string,
  message: string
): Promise<void> {
  const msgId = sanitizeId(`msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  await setDoc(doc(db, 'supportMessages', msgId), {
    ticketId: clampString(ticketId, 80),
    senderRole,
    senderName: clampString(senderName, 100),
    message: clampString(message, 2000),
    createdAt: serverTimestamp(),
  });
  if (senderRole === 'admin') {
    await logAdminAction('Reply Support Ticket', 'supportTickets', ticketId, clampString(message, 120));
  }
}

export function subscribeAdminTickets(
  onData: (tickets: SupportTicket[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'supportTickets'), orderBy('createdAt', 'desc'), limit(120));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ticketNumber: String(d.ticketNumber ?? docSnap.id),
            userId: String(d.userId ?? ''),
            customerName: String(d.customerName ?? ''),
            customerEmail: String(d.customerEmail ?? ''),
            category: String(d.category ?? 'General'),
            orderCode: String(d.orderCode ?? ''),
            subject: String(d.subject ?? ''),
            message: String(d.message ?? ''),
            status: (d.status as TicketStatus) ?? 'Open',
            createdAtMs: toTimestampMs(d.createdAt),
            updatedAtMs: toTimestampMs(d.updatedAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function updateSupportTicketStatus(
  ticketId: string,
  status: TicketStatus
): Promise<void> {
  await updateDoc(doc(db, 'supportTickets', ticketId), {
    status,
    updatedAt: serverTimestamp(),
  });
  await logAdminAction('Update Ticket Status', 'supportTickets', ticketId, `Status -> ${status}`);
}

export async function deleteAdminTicket(ticketId: string): Promise<void> {
  await deleteDoc(doc(db, 'supportTickets', ticketId));
  await logAdminAction('Delete Support Ticket', 'supportTickets', ticketId, `Deleted ${ticketId}`);
}

// ------------------------------------------------------------------
// Contact Inquiries
// ------------------------------------------------------------------
export interface CreateInquiryInput {
  customerName: string;
  businessName: string;
  contactInfo: string;
  category: string;
  message: string;
}

export async function createCustomerInquiry(input: CreateInquiryInput): Promise<CustomerInquiry> {
  const suffix = Math.random().toString(36).substring(2, 6);
  const inquiryId = sanitizeId(`inq-${Date.now()}-${suffix}`);
  const payload = {
    customerName: clampString(input.customerName, 100),
    businessName: clampString(input.businessName || '', 120),
    contactInfo: clampString(input.contactInfo, 120),
    category: clampString(input.category || 'General', 60),
    message: clampString(input.message, 1500),
    status: 'New' as InquiryStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'inquiries', inquiryId), payload);
  const now = Date.now();
  return { id: inquiryId, ...payload, createdAtMs: now, updatedAtMs: now };
}

export function subscribeAdminInquiries(
  onData: (inquiries: CustomerInquiry[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((docSnap) => {
          const d = docSnap.data();
          const st = String(d.status ?? 'New');
          const status: InquiryStatus = st === 'Replied' || st === 'Archived' ? st : 'New';
          return {
            id: docSnap.id,
            customerName: String(d.customerName ?? ''),
            businessName: String(d.businessName ?? ''),
            contactInfo: String(d.contactInfo ?? ''),
            category: String(d.category ?? 'General'),
            message: String(d.message ?? ''),
            status,
            createdAtMs: toTimestampMs(d.createdAt),
            updatedAtMs: toTimestampMs(d.updatedAt),
          };
        })
      );
    },
    (error) => onError(error instanceof Error ? error : new Error(String(error)))
  );
}

export async function updateInquiryStatus(inquiryId: string, status: InquiryStatus): Promise<void> {
  await updateDoc(doc(db, 'inquiries', inquiryId), { status, updatedAt: serverTimestamp() });
  await logAdminAction('Update Inquiry Status', 'inquiries', inquiryId, `Status -> ${status}`);
}

export async function deleteAdminInquiry(inquiryId: string): Promise<void> {
  await deleteDoc(doc(db, 'inquiries', inquiryId));
  await logAdminAction('Delete Inquiry', 'inquiries', inquiryId, `Deleted inquiry ${inquiryId}`);
}
