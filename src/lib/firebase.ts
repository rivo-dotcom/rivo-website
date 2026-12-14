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
  Firestore,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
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
  DEFAULT_PLANS,
  DEFAULT_REVIEWS,
  DEFAULT_SERVICES,
} from '../data/defaultCatalog';
import {
  AdminLogEntry,
  AdminRecord,
  CouponItem,
  CustomerInquiry,
  DEFAULT_INSTAGRAM_DISPLAY_NAME,
  DEFAULT_STORE_SETTINGS,
  DemoWebsiteItem,
  getSafeInstagramUrl,
  InquiryStatus,
  ItemType,
  MediaAsset,
  normalizeInstagramUsername,
  OrderItemPayload,
  OrderPaymentType,
  OrderStatus,
  PaymentMethod,
  PaymentMethodType,
  PaymentStatus,
  PaymentTransaction,
  PlanTier,
  ProductSpec,
  ProductVariant,
  ProjectBrief,
  PromoBanner,
  ReviewItem,
  RivoCategoryItem,
  RivoOrder,
  RivoPlan,
  RivoProduct,
  RivoService,
  ShippingAddress,
  StoreSettings,
  SupportMessage,
  SupportTicket,
  TicketStatus,
  UserProfile,
} from '../types/rivo';
import {
  DEFAULT_PAYMENT_METHODS,
  getLocalSuperAdminSession,
  LocalCollectionName,
  readLocalCollection,
  readLocalSettings,
  removeLocalItem,
  reportFirebaseStatus,
  setLocalSuperAdminSession,
  subscribeLocalCollection,
  upsertLocalItem,
  writeLocalCollection,
  writeLocalSettings,
} from './localFallback';

const app = initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    return initializeFirestore(
      app,
      { experimentalAutoDetectLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const SUPER_ADMIN_EMAIL = 'aaravojha93@gmail.com';
export const ADMIN_EMAIL = SUPER_ADMIN_EMAIL;

export function isSuperAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.trim().toLowerCase() === SUPER_ADMIN_EMAIL.toLowerCase());
}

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

export function isOfflineOrTransientError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code).toLowerCase()
      : '';
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return (
    code.includes('unavailable') ||
    code.includes('network') ||
    code.includes('deadline-exceeded') ||
    code.includes('failed-precondition') ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore') ||
    msg.includes('unavailable') ||
    msg.includes('network')
  );
}

function shouldUseLocalOnly(): boolean {
  return !auth.currentUser && getLocalSuperAdminSession();
}

function inspectAuthError(error: unknown): void {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  if (code === 'auth/unauthorized-domain') {
    reportFirebaseStatus(
      'unauthorized-domain',
      'Preview domain is not yet listed in Firebase Authorized Domains.'
    );
  } else if (code === 'auth/network-request-failed') {
    reportFirebaseStatus('offline', 'Firebase Authentication network unreachable.');
  }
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
  if (isOfflineOrTransientError(error)) {
    reportFirebaseStatus('offline', errInfo.error);
    console.warn('Firestore offline fallback active:', path);
  } else {
    console.error('Firestore Error: ', JSON.stringify(errInfo));
  }
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'settings', 'store'));
    reportFirebaseStatus('online');
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline', 'Cloud Firestore temporarily unreachable; localStorage fallback active.');
      console.warn('Firestore temporarily unreachable — RIVO localStorage fallback is active.');
    }
  }
}
void testConnection();

async function tryFirestoreWrite(task: () => Promise<void>, contextPath: string): Promise<void> {
  if (shouldUseLocalOnly()) {
    return;
  }
  try {
    await task();
    reportFirebaseStatus('online');
  } catch (error) {
    if (isOfflineOrTransientError(error) || getLocalSuperAdminSession()) {
      reportFirebaseStatus('offline', `Saved locally (${contextPath})`);
      console.warn(`Saved locally while Firestore is unreachable (${contextPath}):`, error);
      return;
    }
    // Even if Firestore rejects due to unauthenticated preview mode, keep local fallback working cleanly
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    if (code === 'permission-denied' && !auth.currentUser) {
      reportFirebaseStatus('offline', `Saved locally (${contextPath})`);
      return;
    }
    throw error;
  }
}

function subscribeWithLocalFallback<T>(
  collectionName: LocalCollectionName,
  firestoreQuery: ReturnType<typeof query>,
  mapper: (id: string, data: Record<string, unknown>) => T,
  sorter: ((items: T[]) => T[]) | null,
  onData: (items: T[]) => void,
  onError: (err: Error) => void
): () => void {
  const emitLocal = () => {
    const items = readLocalCollection<T>(collectionName);
    onData(sorter ? sorter([...items]) : items);
  };

  if (shouldUseLocalOnly()) {
    emitLocal();
    return subscribeLocalCollection<T>(collectionName, (items) => {
      onData(sorter ? sorter([...items]) : items);
    });
  }

  let fallbackMode = false;
  const unsubLocal = subscribeLocalCollection<T>(collectionName, (items) => {
    if (fallbackMode) {
      onData(sorter ? sorter([...items]) : items);
    }
  });

  const unsubFirestore = onSnapshot(
    firestoreQuery,
    (snap) => {
      fallbackMode = false;
      reportFirebaseStatus('online');
      const mapped = snap.docs.map((d) => mapper(d.id, d.data() as Record<string, unknown>));
      const sorted = sorter ? sorter(mapped) : mapped;
      writeLocalCollection(collectionName, sorted);
      onData(sorted);
    },
    (error) => {
      fallbackMode = true;
      if (isOfflineOrTransientError(error)) {
        reportFirebaseStatus('offline', 'Using local fallback data while Firestore reconnects.');
      }
      emitLocal();
      if (!isOfflineOrTransientError(error)) {
        onError(error instanceof Error ? error : new Error(String(error)));
      }
    }
  );

  return () => {
    unsubLocal();
    unsubFirestore();
  };
}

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
// Authentication Helpers (Customer & Permanent Super Admin)
// ------------------------------------------------------------------
export async function registerCustomerWithEmail(
  name: string,
  email: string,
  password: string
) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await ensureUserProfile(cred.user, name.trim());
    return cred;
  } catch (error) {
    inspectAuthError(error);
    throw error;
  }
}

export async function signInWithEmail(email: string, password: string) {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await ensureUserProfile(cred.user);
    return cred;
  } catch (error) {
    inspectAuthError(error);
    throw error;
  }
}

export async function signInAdminWithEmail(email: string, password: string) {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    return cred;
  } catch (error) {
    inspectAuthError(error);
    throw error;
  }
}

export async function sendAdminResetPassword(email: string) {
  try {
    return await sendPasswordResetEmail(auth, email.trim());
  } catch (error) {
    inspectAuthError(error);
    throw error;
  }
}

export async function sendAdminEmailVerification(user: User) {
  return sendEmailVerification(user);
}

export async function signInWithGoogle() {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    setLocalSuperAdminSession(false);
    await ensureUserProfile(cred.user);
    return cred;
  } catch (error) {
    inspectAuthError(error);
    throw error;
  }
}

export async function signOutUser() {
  setLocalSuperAdminSession(false);
  try {
    await signOut(auth);
  } catch {
    // ignore if already signed out
  }
}

export function isVerifiedAdminEmail(
  email?: string | null,
  _emailVerified?: boolean | null
): boolean {
  // Permanent Super Admin email is always authorized automatically upon sign-in
  return isSuperAdminEmail(email);
}

export async function verifyAdminAccess(user: User | null): Promise<boolean> {
  if (!user) return false;
  // Permanent Super Admin ("aaravojha93@gmail.com") always gets instant, unremovable full access
  if (isSuperAdminEmail(user.email)) return true;
  if (!user.emailVerified) return false;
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
  const actorEmail =
    auth.currentUser?.email || (getLocalSuperAdminSession() ? SUPER_ADMIN_EMAIL : '');
  if (!actorEmail) return;

  const id = sanitizeId(`log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const entry: AdminLogEntry = {
    id,
    action: clampString(action, 120),
    entityType: clampString(entityType, 60),
    entityId: clampString(entityId, 80),
    actorEmail: clampString(actorEmail, 120),
    details: clampString(details, 400),
    createdAtMs: Date.now(),
  };

  upsertLocalItem('adminLogs', entry);

  if (shouldUseLocalOnly()) return;
  try {
    await setDoc(doc(db, 'adminLogs', id), {
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      actorEmail: entry.actorEmail,
      details: entry.details,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Admin audit log cloud write skipped (saved locally):', err);
  }
}

export function subscribeAdminLogs(
  onData: (logs: AdminLogEntry[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'adminLogs'), orderBy('createdAt', 'desc'), limit(100));
  return subscribeWithLocalFallback<AdminLogEntry>(
    'adminLogs',
    q,
    (id, v) => ({
      id,
      action: String(v.action ?? ''),
      entityType: String(v.entityType ?? ''),
      entityId: String(v.entityId ?? ''),
      actorEmail: String(v.actorEmail ?? ''),
      details: String(v.details ?? ''),
      createdAtMs: toTimestampMs(v.createdAt),
    }),
    (items) => items.sort((a, b) => b.createdAtMs - a.createdAtMs),
    onData,
    onError
  );
}

// ------------------------------------------------------------------
// User Profiles & Wishlist (`users/{uid}`)
// ------------------------------------------------------------------
export async function ensureUserProfile(user: User, fallbackName?: string): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  const defaultProfile: UserProfile = {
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

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const d = snap.data();
      const loaded: UserProfile = {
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
      upsertLocalItem('users', loaded);
      return loaded;
    }
    await setDoc(ref, {
      displayName: defaultProfile.displayName,
      email: defaultProfile.email,
      phone: '',
      address: '',
      city: '',
      state: '',
      pinCode: '',
      wishlist: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    upsertLocalItem('users', defaultProfile);
    return defaultProfile;
  } catch (err) {
    if (isOfflineOrTransientError(err)) {
      reportFirebaseStatus('offline', 'Profile loaded from local cache.');
    }
    const localMatch = readLocalCollection<UserProfile>('users').find((u) => u.uid === user.uid);
    if (localMatch) return localMatch;
    upsertLocalItem('users', defaultProfile);
    return defaultProfile;
  }
}

export async function saveUserProfile(profile: UserProfile): Promise<void> {
  const normalized: UserProfile = {
    ...profile,
    displayName: clampString(profile.displayName || 'RIVO Member', 100),
    email: clampString(profile.email, 120),
    phone: clampString(profile.phone, 24),
    address: clampString(profile.address, 200),
    city: clampString(profile.city, 80),
    state: clampString(profile.state, 80),
    pinCode: clampString(profile.pinCode, 12),
    wishlist: (profile.wishlist || []).slice(0, 100),
    updatedAtMs: Date.now(),
  };
  upsertLocalItem('users', normalized);

  await tryFirestoreWrite(async () => {
    await setDoc(
      doc(db, 'users', profile.uid),
      {
        displayName: normalized.displayName,
        email: normalized.email,
        phone: normalized.phone,
        address: normalized.address,
        city: normalized.city,
        state: normalized.state,
        pinCode: normalized.pinCode,
        wishlist: normalized.wishlist,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }, `users/${profile.uid}`);
}

export function subscribeAdminUsers(
  onData: (users: UserProfile[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'users'), limit(150));
  return subscribeWithLocalFallback<UserProfile>(
    'users',
    q,
    (id, d) => ({
      uid: id,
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
    }),
    null,
    onData,
    onError
  );
}

// ------------------------------------------------------------------
// Admin Role Records (`admins/{uid}`) — Primary Super Admin only
// ------------------------------------------------------------------
export function subscribeAdminRecords(
  onData: (admins: AdminRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  if (shouldUseLocalOnly()) {
    onData([]);
    return () => {};
  }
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
    (error) => {
      if (isOfflineOrTransientError(error)) {
        reportFirebaseStatus('offline');
        onData([]);
      } else {
        onError(error instanceof Error ? error : new Error(String(error)));
      }
    }
  );
}

export async function saveAdminRecord(uid: string, email: string, role: 'superadmin' | 'admin') {
  const cleanUid = clampString(uid, 120);
  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'admins', cleanUid), {
      email: clampString(email, 120),
      role,
      addedBy: auth.currentUser?.email || ADMIN_EMAIL,
      createdAt: serverTimestamp(),
    });
  }, `admins/${cleanUid}`);
  await logAdminAction('Grant Admin Access', 'admins', cleanUid, `Granted ${role} to ${email}`);
}

export async function removeAdminRecord(uid: string) {
  if (auth.currentUser && auth.currentUser.uid === uid && isSuperAdminEmail(auth.currentUser.email)) {
    throw new Error(`Permanent Super Admin (${SUPER_ADMIN_EMAIL}) cannot be removed.`);
  }
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'admins', uid));
  }, `admins/${uid}`);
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
    icon: String(d.icon ?? ''),
    highlights: Array.isArray(d.highlights) ? d.highlights.map(String) : [],
    active: Boolean(d.active),
    sortOrder: Number(d.sortOrder ?? 99),
  };
}

export async function fetchActiveCategories(): Promise<RivoCategoryItem[]> {
  if (shouldUseLocalOnly()) {
    return readLocalCollection<RivoCategoryItem>('categories')
      .filter((c) => c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }
  try {
    const q = query(collection(db, 'categories'), where('active', '==', true), limit(100));
    const snap = await getDocs(q);
    const items = snap.docs
      .map((d) => mapCategoryDoc(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (items.length > 0) {
      return items;
    }
    const meta = await getDoc(doc(db, 'settings', 'catalogMeta')).catch(() => null);
    if (meta?.exists() && meta.data()?.initialized === true) {
      return [];
    }
    return readLocalCollection<RivoCategoryItem>('categories')
      .filter((c) => c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<RivoCategoryItem>('categories')
      .filter((c) => c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }
}

export function subscribeAdminCategories(
  onData: (cats: RivoCategoryItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'categories'), limit(120));
  return subscribeWithLocalFallback<RivoCategoryItem>(
    'categories',
    q,
    mapCategoryDoc,
    (items) => items.sort((a, b) => a.sortOrder - b.sortOrder),
    onData,
    onError
  );
}

export async function saveAdminCategory(
  input: Omit<RivoCategoryItem, 'id'> & { id?: string },
  isExisting: boolean
): Promise<string> {
  const slug = slugify(input.slug || input.name) || `category-${Date.now().toString(36)}`;
  const id = sanitizeId(input.id || `cat-${slug}`);
  const localItem: RivoCategoryItem = {
    id,
    name: clampString(input.name, 80),
    slug: clampString(slug, 80),
    group: input.group,
    tagline: clampString(input.tagline, 160),
    description: clampString(input.description, 800),
    imageUrl: clampString(input.imageUrl, 250000),
    icon: clampString(input.icon || '', 40),
    highlights: (input.highlights || []).map((h) => clampString(h, 140)).filter(Boolean).slice(0, 6),
    active: Boolean(input.active),
    sortOrder: Number.isFinite(Number(input.sortOrder)) ? Number(input.sortOrder) : 50,
  };

  upsertLocalItem('categories', localItem);

  const payload = {
    name: localItem.name,
    slug: localItem.slug,
    group: localItem.group,
    tagline: localItem.tagline,
    description: localItem.description,
    imageUrl: localItem.imageUrl,
    icon: localItem.icon || '',
    highlights: localItem.highlights,
    active: localItem.active,
    sortOrder: localItem.sortOrder,
    updatedAt: serverTimestamp(),
    ...(isExisting ? {} : { createdAt: serverTimestamp() }),
  };

  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'categories', id), payload, { merge: true });
  }, `categories/${id}`);

  await logAdminAction(
    isExisting ? 'Update Category' : 'Create Category',
    'categories',
    id,
    `${localItem.name} (/${localItem.slug})`
  );
  return id;
}

export async function toggleAdminCategoryActive(
  id: string,
  active: boolean,
  fallbackCategory?: RivoCategoryItem
): Promise<void> {
  const existing =
    fallbackCategory ||
    readLocalCollection<RivoCategoryItem>('categories').find((c) => c.id === id) ||
    DEFAULT_CATEGORIES.find((c) => c.id === id);

  const updated: RivoCategoryItem = existing
    ? { ...existing, active }
    : {
        id,
        name: id,
        slug: slugify(id),
        group: 'digital',
        tagline: '',
        description: '',
        imageUrl: '',
        icon: '',
        highlights: [],
        active,
        sortOrder: 50,
      };

  upsertLocalItem('categories', updated);

  await tryFirestoreWrite(async () => {
    await setDoc(
      doc(db, 'categories', id),
      {
        name: updated.name,
        slug: updated.slug,
        group: updated.group,
        tagline: updated.tagline,
        description: updated.description,
        imageUrl: updated.imageUrl,
        icon: updated.icon || '',
        highlights: updated.highlights,
        active: updated.active,
        sortOrder: updated.sortOrder,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }, `categories/${id}`);

  await logAdminAction(
    'Toggle Category Availability',
    'categories',
    id,
    active ? 'Live / Available' : 'Hidden / Unavailable'
  );
}

export async function reorderAdminCategory(
  category: RivoCategoryItem,
  newSortOrder: number
): Promise<void> {
  const cleanOrder = Math.max(0, Math.min(9999, Math.round(newSortOrder)));
  const updated: RivoCategoryItem = { ...category, sortOrder: cleanOrder };
  upsertLocalItem('categories', updated);

  await tryFirestoreWrite(async () => {
    await setDoc(
      doc(db, 'categories', category.id),
      {
        name: updated.name,
        slug: updated.slug,
        group: updated.group,
        tagline: updated.tagline,
        description: updated.description,
        imageUrl: updated.imageUrl,
        icon: updated.icon || '',
        highlights: updated.highlights,
        active: updated.active,
        sortOrder: cleanOrder,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }, `categories/${category.id}`);

  await logAdminAction('Reorder Category', 'categories', category.id, `Order -> ${cleanOrder}`);
}

export async function deleteAdminCategory(id: string): Promise<void> {
  removeLocalItem('categories', id);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'categories', id));
  }, `categories/${id}`);
  await logAdminAction('Delete Category', 'categories', id, `Deleted category ${id}`);
}

export async function seedStarterCategories(): Promise<void> {
  writeLocalCollection('categories', DEFAULT_CATEGORIES);
  await tryFirestoreWrite(async () => {
    const batch = writeBatch(db);
    for (const c of DEFAULT_CATEGORIES) {
      batch.set(
        doc(db, 'categories', sanitizeId(c.id)),
        {
          name: c.name,
          slug: c.slug,
          group: c.group,
          tagline: c.tagline,
          description: c.description,
          imageUrl: c.imageUrl,
          icon: c.icon || '',
          highlights: c.highlights,
          active: c.active,
          sortOrder: c.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    await batch.commit();
  }, 'categories/seed');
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
    productUrl: String(d.productUrl ?? ''),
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
  if (shouldUseLocalOnly()) {
    return readLocalCollection<RivoProduct>('products').filter((p) => p.active);
  }
  try {
    const q = query(collection(db, 'products'), where('active', '==', true), limit(150));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((docSnap) => mapProductDoc(docSnap.id, docSnap.data()));
    if (items.length > 0) {
      return items;
    }
    const meta = await getDoc(doc(db, 'settings', 'catalogMeta')).catch(() => null);
    if (meta?.exists() && meta.data()?.initialized === true) {
      return [];
    }
    return readLocalCollection<RivoProduct>('products').filter((p) => p.active);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<RivoProduct>('products').filter((p) => p.active);
  }
}

export function subscribeAdminProducts(
  onData: (products: RivoProduct[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'products'), limit(200));
  return subscribeWithLocalFallback<RivoProduct>('products', q, mapProductDoc, null, onData, onError);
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
  productUrl?: string;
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

  const now = Date.now();
  const existingLocal = readLocalCollection<RivoProduct>('products').find((p) => p.id === id);
  const localItem: RivoProduct = {
    id,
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
    productUrl: clampString(input.productUrl || '', 500),
    stockCount:
      Number(input.stockCount) === 0
        ? 0
        : input.itemType === 'physical'
          ? Math.max(0, Math.round(Number(input.stockCount) || 0))
          : -1,
    digitalDeliveryNote: clampString(input.digitalDeliveryNote || '', 300),
    rating: existingLocal?.rating ?? 4.9,
    reviewCount: existingLocal?.reviewCount ?? 0,
    featured: Boolean(input.featured),
    bestSeller: Boolean(input.bestSeller),
    active: Boolean(input.active),
    createdAtMs: existingLocal?.createdAtMs ?? now,
    updatedAtMs: now,
  };

  upsertLocalItem('products', localItem);

  const payload = {
    title: localItem.title,
    category: localItem.category,
    categorySlug: localItem.categorySlug,
    itemType: localItem.itemType,
    regularPriceInr: localItem.regularPriceInr,
    priceInr: localItem.priceInr,
    deliveryEstimate: localItem.deliveryEstimate,
    summary: localItem.summary,
    deliverables: localItem.deliverables,
    specifications: localItem.specifications,
    variants: localItem.variants,
    imageUrl: localItem.imageUrl,
    galleryImages: localItem.galleryImages,
    visualKey: localItem.visualKey,
    productUrl: localItem.productUrl || '',
    stockCount: localItem.stockCount,
    digitalDeliveryNote: localItem.digitalDeliveryNote,
    featured: localItem.featured,
    bestSeller: localItem.bestSeller,
    active: localItem.active,
    updatedAt: serverTimestamp(),
    ...(isExisting ? {} : { rating: 4.9, reviewCount: 0, createdAt: serverTimestamp() }),
  };

  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'products', id), payload, { merge: true });
  }, `products/${id}`);

  await logAdminAction(
    isExisting ? 'Update Product' : 'Create Product',
    'products',
    id,
    `${localItem.title} · ₹${localItem.priceInr}`
  );
  return id;
}

export async function toggleAdminProductActive(
  productId: string,
  active: boolean,
  fallbackProduct?: RivoProduct
): Promise<void> {
  const existing =
    fallbackProduct ||
    readLocalCollection<RivoProduct>('products').find((p) => p.id === productId) ||
    DEFAULT_CATALOG.find((p) => p.id === productId);

  const updated: RivoProduct | null = existing
    ? { ...existing, active, updatedAtMs: Date.now() }
    : null;

  if (updated) {
    upsertLocalItem('products', updated);
  }

  await tryFirestoreWrite(async () => {
    if (updated) {
      await setDoc(
        doc(db, 'products', productId),
        {
          title: updated.title,
          category: updated.category,
          categorySlug: updated.categorySlug,
          itemType: updated.itemType,
          regularPriceInr: updated.regularPriceInr,
          priceInr: updated.priceInr,
          deliveryEstimate: updated.deliveryEstimate,
          summary: updated.summary,
          deliverables: updated.deliverables,
          specifications: updated.specifications,
          variants: updated.variants,
          imageUrl: updated.imageUrl,
          galleryImages: updated.galleryImages,
          visualKey: updated.visualKey || '',
          productUrl: updated.productUrl || '',
          stockCount: updated.stockCount,
          digitalDeliveryNote: updated.digitalDeliveryNote || '',
          featured: updated.featured,
          bestSeller: updated.bestSeller,
          active,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await updateDoc(doc(db, 'products', productId), { active, updatedAt: serverTimestamp() });
    }
  }, `products/${productId}`);
  await logAdminAction('Toggle Product Status', 'products', productId, `Active: ${active}`);
}

export async function quickUpdateProductControls(
  productId: string,
  patch: {
    priceInr?: number;
    regularPriceInr?: number;
    stockCount?: number;
    active?: boolean;
    featured?: boolean;
    bestSeller?: boolean;
  },
  fallbackProduct?: RivoProduct
): Promise<void> {
  const existing =
    fallbackProduct ||
    readLocalCollection<RivoProduct>('products').find((p) => p.id === productId) ||
    DEFAULT_CATALOG.find((p) => p.id === productId);
  const updates: Record<string, unknown> = {};

  if (typeof patch.priceInr === 'number') {
    const cleanPrice = Math.max(1, Math.min(5000000, Math.round(patch.priceInr)));
    updates.priceInr = cleanPrice;
    const reg =
      typeof patch.regularPriceInr === 'number'
        ? Math.max(cleanPrice, Math.min(6000000, Math.round(patch.regularPriceInr)))
        : Math.max(cleanPrice, existing?.regularPriceInr ?? cleanPrice);
    updates.regularPriceInr = reg;
  } else if (typeof patch.regularPriceInr === 'number') {
    const minPrice = existing?.priceInr ?? 1;
    updates.regularPriceInr = Math.max(
      minPrice,
      Math.min(6000000, Math.round(patch.regularPriceInr))
    );
  }
  if (typeof patch.stockCount === 'number') {
    updates.stockCount = Math.max(-1, Math.round(patch.stockCount));
  }
  if (typeof patch.active === 'boolean') updates.active = patch.active;
  if (typeof patch.featured === 'boolean') updates.featured = patch.featured;
  if (typeof patch.bestSeller === 'boolean') updates.bestSeller = patch.bestSeller;

  const merged: RivoProduct | null = existing
    ? {
        ...existing,
        ...(updates as Partial<RivoProduct>),
        updatedAtMs: Date.now(),
      }
    : null;

  if (merged) {
    upsertLocalItem('products', merged);
  }

  await tryFirestoreWrite(async () => {
    if (merged) {
      await setDoc(
        doc(db, 'products', productId),
        {
          title: merged.title,
          category: merged.category,
          categorySlug: merged.categorySlug,
          itemType: merged.itemType,
          regularPriceInr: merged.regularPriceInr,
          priceInr: merged.priceInr,
          deliveryEstimate: merged.deliveryEstimate,
          summary: merged.summary,
          deliverables: merged.deliverables,
          specifications: merged.specifications,
          variants: merged.variants,
          imageUrl: merged.imageUrl,
          galleryImages: merged.galleryImages,
          visualKey: merged.visualKey || '',
          productUrl: merged.productUrl || '',
          stockCount: merged.stockCount,
          digitalDeliveryNote: merged.digitalDeliveryNote || '',
          featured: merged.featured,
          bestSeller: merged.bestSeller,
          active: merged.active,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await updateDoc(doc(db, 'products', productId), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
    }
  }, `products/${productId}`);

  await logAdminAction(
    'Quick Update Product',
    'products',
    productId,
    Object.entries(updates)
      .map(([k, v]) => `${k}=${String(v)}`)
      .join(', ')
  );
}

export async function deleteAdminProduct(productId: string): Promise<void> {
  removeLocalItem('products', productId);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'products', productId));
  }, `products/${productId}`);
  await logAdminAction('Delete Product', 'products', productId, `Removed product ${productId}`);
}

export async function seedStarterCatalog(): Promise<void> {
  writeLocalCollection('products', DEFAULT_CATALOG);
  await tryFirestoreWrite(async () => {
    const batch = writeBatch(db);
    for (const item of DEFAULT_CATALOG) {
      batch.set(
        doc(db, 'products', sanitizeId(item.id)),
        {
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
          productUrl: item.productUrl || '',
          stockCount: item.stockCount,
          digitalDeliveryNote: item.digitalDeliveryNote,
          rating: item.rating,
          reviewCount: item.reviewCount,
          featured: item.featured,
          bestSeller: item.bestSeller,
          active: item.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    await batch.commit();
  }, 'products/seed');
  await logAdminAction('Seed Products', 'products', 'all', `Seeded ${DEFAULT_CATALOG.length} products`);
}

// ------------------------------------------------------------------
// Plans (Independent Per-Category Pricing & Subscription Plans)
// ------------------------------------------------------------------
export interface SavePlanInput {
  id?: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  tier: PlanTier;
  regularPriceInr: number;
  priceInr: number;
  billingCycle: string;
  description: string;
  features: string[];
  popular: boolean;
  active: boolean;
  sortOrder: number;
}

function normalizePlanTier(raw: unknown): PlanTier {
  if (raw === 'Basic' || raw === 'Standard' || raw === 'Premium' || raw === 'Custom') {
    return raw;
  }
  return 'Standard';
}

function mapPlanDoc(id: string, d: Record<string, unknown>): RivoPlan {
  const priceInr = Math.max(1, Number(d.priceInr ?? 999));
  const regularPriceInr = Math.max(priceInr, Number(d.regularPriceInr ?? priceInr));
  const catSlug = String(d.categorySlug ?? 'faceless-videos');
  return {
    id,
    categoryId: String(d.categoryId ?? catSlug),
    categorySlug: catSlug,
    categoryName: String(d.categoryName ?? ''),
    name: String(d.name ?? ''),
    tier: normalizePlanTier(d.tier),
    regularPriceInr,
    priceInr,
    billingCycle: String(d.billingCycle ?? 'One-Time'),
    description: String(d.description ?? ''),
    features: Array.isArray(d.features) ? d.features.map(String).filter(Boolean) : [],
    popular: Boolean(d.popular),
    active: Boolean(d.active),
    sortOrder: Number(d.sortOrder ?? 10),
    createdAtMs: toTimestampMs(d.createdAt),
    updatedAtMs: toTimestampMs(d.updatedAt),
  };
}

export async function fetchActivePlans(): Promise<RivoPlan[]> {
  if (shouldUseLocalOnly()) {
    return readLocalCollection<RivoPlan>('plans')
      .filter((p) => p.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }
  try {
    const q = query(collection(db, 'plans'), where('active', '==', true), limit(200));
    const snap = await getDocs(q);
    const items = snap.docs
      .map((d) => mapPlanDoc(d.id, d.data()))
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (items.length > 0) {
      return items;
    }
    const meta = await getDoc(doc(db, 'settings', 'catalogMeta')).catch(() => null);
    if (meta?.exists() && meta.data()?.initialized === true) {
      return [];
    }
    return readLocalCollection<RivoPlan>('plans')
      .filter((p) => p.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<RivoPlan>('plans')
      .filter((p) => p.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }
}

export function subscribeAdminPlans(
  onData: (plans: RivoPlan[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'plans'), limit(250));
  return subscribeWithLocalFallback<RivoPlan>(
    'plans',
    q,
    mapPlanDoc,
    (items) => items.sort((a, b) => a.sortOrder - b.sortOrder),
    onData,
    onError
  );
}

export async function saveAdminPlan(input: SavePlanInput, isExisting: boolean): Promise<string> {
  const cleanCatSlug = clampString(slugify(input.categorySlug || input.categoryName || 'general'), 80);
  const id = sanitizeId(input.id || `plan-${cleanCatSlug}-${input.name}-${Date.now().toString(36)}`);
  const sellingPrice = Math.max(1, Math.min(5000000, Math.round(Number(input.priceInr) || 1)));
  const regularPrice = Math.max(
    sellingPrice,
    Math.min(6000000, Math.round(Number(input.regularPriceInr) || sellingPrice))
  );
  const cleanFeatures = (input.features || [])
    .map((f) => clampString(f, 160))
    .filter(Boolean)
    .slice(0, 25);

  const now = Date.now();
  const existingLocal = readLocalCollection<RivoPlan>('plans').find((p) => p.id === id);
  const localItem: RivoPlan = {
    id,
    categoryId: cleanCatSlug,
    categorySlug: cleanCatSlug,
    categoryName: clampString(input.categoryName || cleanCatSlug, 80),
    name: clampString(input.name, 120),
    tier: normalizePlanTier(input.tier),
    regularPriceInr: regularPrice,
    priceInr: sellingPrice,
    billingCycle: clampString(input.billingCycle || 'One-Time', 60),
    description: clampString(input.description, 800),
    features: cleanFeatures,
    popular: Boolean(input.popular),
    active: Boolean(input.active),
    sortOrder: Number.isFinite(Number(input.sortOrder)) ? Number(input.sortOrder) : 10,
    createdAtMs: existingLocal?.createdAtMs ?? now,
    updatedAtMs: now,
  };

  upsertLocalItem('plans', localItem);

  const payload = {
    categorySlug: localItem.categorySlug,
    categoryName: localItem.categoryName,
    name: localItem.name,
    tier: localItem.tier,
    regularPriceInr: localItem.regularPriceInr,
    priceInr: localItem.priceInr,
    billingCycle: localItem.billingCycle,
    description: localItem.description,
    features: localItem.features,
    popular: localItem.popular,
    active: localItem.active,
    sortOrder: localItem.sortOrder,
    updatedAt: serverTimestamp(),
    ...(isExisting ? {} : { createdAt: serverTimestamp() }),
  };

  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'plans', id), payload, { merge: true });
  }, `plans/${id}`);

  await logAdminAction(
    isExisting ? 'Update Plan' : 'Create Plan',
    'plans',
    id,
    `${localItem.categoryName} · ${localItem.name} (${localItem.tier}) · ₹${localItem.priceInr}`
  );
  return id;
}

export async function quickUpdatePlanControls(
  planId: string,
  patch: {
    priceInr?: number;
    regularPriceInr?: number;
    active?: boolean;
    popular?: boolean;
    sortOrder?: number;
  },
  fallbackPlan?: RivoPlan
): Promise<void> {
  const existing =
    fallbackPlan ||
    readLocalCollection<RivoPlan>('plans').find((p) => p.id === planId) ||
    DEFAULT_PLANS.find((p) => p.id === planId);
  if (!existing) return;

  const nextPrice =
    typeof patch.priceInr === 'number'
      ? Math.max(1, Math.min(5000000, Math.round(patch.priceInr)))
      : existing.priceInr;
  const nextRegular =
    typeof patch.regularPriceInr === 'number'
      ? Math.max(nextPrice, Math.min(6000000, Math.round(patch.regularPriceInr)))
      : Math.max(nextPrice, existing.regularPriceInr);

  const merged: RivoPlan = {
    ...existing,
    priceInr: nextPrice,
    regularPriceInr: nextRegular,
    active: typeof patch.active === 'boolean' ? patch.active : existing.active,
    popular: typeof patch.popular === 'boolean' ? patch.popular : existing.popular,
    sortOrder: typeof patch.sortOrder === 'number' ? Math.max(0, Math.round(patch.sortOrder)) : existing.sortOrder,
    updatedAtMs: Date.now(),
  };

  upsertLocalItem('plans', merged);

  await tryFirestoreWrite(async () => {
    await setDoc(
      doc(db, 'plans', planId),
      {
        categorySlug: merged.categorySlug,
        categoryName: merged.categoryName,
        name: merged.name,
        tier: merged.tier,
        regularPriceInr: merged.regularPriceInr,
        priceInr: merged.priceInr,
        billingCycle: merged.billingCycle,
        description: merged.description,
        features: merged.features,
        popular: merged.popular,
        active: merged.active,
        sortOrder: merged.sortOrder,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }, `plans/${planId}`);

  await logAdminAction(
    'Update Plan',
    'plans',
    planId,
    `${merged.name} · ₹${merged.priceInr} · Active=${merged.active}`
  );
}

export async function deleteAdminPlan(planId: string): Promise<void> {
  removeLocalItem('plans', planId);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'plans', planId));
  }, `plans/${planId}`);
  await logAdminAction('Delete Plan', 'plans', planId, `Deleted plan ${planId}`);
}

export async function seedStarterPlans(): Promise<void> {
  writeLocalCollection('plans', DEFAULT_PLANS);
  await tryFirestoreWrite(async () => {
    const batch = writeBatch(db);
    for (const p of DEFAULT_PLANS) {
      batch.set(
        doc(db, 'plans', sanitizeId(p.id)),
        {
          categorySlug: p.categorySlug,
          categoryName: p.categoryName,
          name: p.name,
          tier: p.tier,
          regularPriceInr: p.regularPriceInr,
          priceInr: p.priceInr,
          billingCycle: p.billingCycle,
          description: p.description,
          features: p.features,
          popular: p.popular,
          active: p.active,
          sortOrder: p.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    await batch.commit();
  }, 'plans/seed');
  await logAdminAction('Seed Plans', 'plans', 'all', `Seeded ${DEFAULT_PLANS.length} starter plans`);
}

// ------------------------------------------------------------------
// Media Assets (Admin Image Management Library)
// ------------------------------------------------------------------
function mapMediaAssetDoc(id: string, d: Record<string, unknown>): MediaAsset {
  const folderRaw = String(d.folder ?? 'general');
  const folder: MediaAsset['folder'] =
    folderRaw === 'category' ||
    folderRaw === 'product' ||
    folderRaw === 'banner' ||
    folderRaw === 'plan'
      ? folderRaw
      : 'general';
  return {
    id,
    name: String(d.name ?? 'Image'),
    url: String(d.url ?? ''),
    folder,
    altText: String(d.altText ?? ''),
    createdAtMs: toTimestampMs(d.createdAt),
  };
}

export function subscribeAdminMediaAssets(
  onData: (assets: MediaAsset[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'mediaAssets'), limit(120));
  return subscribeWithLocalFallback<MediaAsset>(
    'mediaAssets',
    q,
    mapMediaAssetDoc,
    (items) => items.sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0)),
    onData,
    onError
  );
}

export async function saveAdminMediaAsset(input: {
  id?: string;
  name: string;
  url: string;
  folder: MediaAsset['folder'];
  altText?: string;
}): Promise<string> {
  const id = sanitizeId(input.id || `img-${input.name}-${Date.now().toString(36)}`);
  const localItem: MediaAsset = {
    id,
    name: clampString(input.name || 'Image Asset', 120),
    url: clampString(input.url, 480000),
    folder: input.folder,
    altText: clampString(input.altText || '', 160),
    createdAtMs: Date.now(),
  };
  upsertLocalItem('mediaAssets', localItem);

  await tryFirestoreWrite(async () => {
    await setDoc(
      doc(db, 'mediaAssets', id),
      {
        name: localItem.name,
        url: localItem.url,
        folder: localItem.folder,
        altText: localItem.altText,
        createdAt: serverTimestamp(),
      },
      { merge: true }
    );
  }, `mediaAssets/${id}`);

  await logAdminAction('Save Image Asset', 'mediaAssets', id, `${localItem.name} (${localItem.folder})`);
  return id;
}

export async function deleteAdminMediaAsset(id: string): Promise<void> {
  removeLocalItem('mediaAssets', id);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'mediaAssets', id));
  }, `mediaAssets/${id}`);
  await logAdminAction('Delete Image Asset', 'mediaAssets', id, `Deleted asset ${id}`);
}

// ------------------------------------------------------------------
// One-time Guarded Starter Catalog Bootstrap (Admin-only)
// Populates empty Firestore collections once so edits/deletes persist reliably
// ------------------------------------------------------------------
let bootstrapInFlight: Promise<void> | null = null;

export async function ensureStarterCatalogBootstrapped(): Promise<void> {
  if (shouldUseLocalOnly() || !auth.currentUser) return;
  if (bootstrapInFlight) return bootstrapInFlight;

  bootstrapInFlight = (async () => {
    try {
      const isAllowed = await verifyAdminAccess(auth.currentUser);
      if (!isAllowed) return;

      const metaRef = doc(db, 'settings', 'catalogMeta');
      const metaSnap = await getDoc(metaRef);
      if (metaSnap.exists() && metaSnap.data()?.initialized === true) {
        return;
      }

      const [catsSnap, prodsSnap, plansSnap, srvsSnap, demosSnap, bannersSnap, paysSnap] =
        await Promise.all([
          getDocs(query(collection(db, 'categories'), limit(1))),
          getDocs(query(collection(db, 'products'), limit(1))),
          getDocs(query(collection(db, 'plans'), limit(1))),
          getDocs(query(collection(db, 'services'), limit(1))),
          getDocs(query(collection(db, 'demoWebsites'), limit(1))),
          getDocs(query(collection(db, 'banners'), limit(1))),
          getDocs(query(collection(db, 'paymentMethods'), limit(1))),
        ]);

      const tasks: Promise<void>[] = [];
      if (catsSnap.empty) tasks.push(seedStarterCategories());
      if (prodsSnap.empty) tasks.push(seedStarterCatalog());
      if (plansSnap.empty) tasks.push(seedStarterPlans());
      if (srvsSnap.empty) tasks.push(seedStarterServices());
      if (demosSnap.empty) tasks.push(seedStarterDemoWebsites());

      if (bannersSnap.empty) {
        tasks.push(
          (async () => {
            const batch = writeBatch(db);
            for (const b of DEFAULT_BANNERS) {
              batch.set(
                doc(db, 'banners', sanitizeId(b.id)),
                {
                  kicker: b.kicker,
                  title: b.title,
                  subtitle: b.subtitle,
                  ctaLabel: b.ctaLabel,
                  ctaPath: b.ctaPath,
                  imageUrl: b.imageUrl,
                  placement: b.placement,
                  accent: b.accent,
                  active: b.active,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                },
                { merge: true }
              );
            }
            await batch.commit();
          })()
        );
      }

      if (paysSnap.empty) {
        tasks.push(
          (async () => {
            const batch = writeBatch(db);
            for (const m of DEFAULT_PAYMENT_METHODS) {
              batch.set(
                doc(db, 'paymentMethods', sanitizeId(m.id)),
                {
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
                },
                { merge: true }
              );
            }
            await batch.commit();
          })()
        );
      }

      if (tasks.length > 0) {
        await Promise.allSettled(tasks);
      }

      await setDoc(
        metaRef,
        {
          initialized: true,
          bootstrappedBy: auth.currentUser?.email || SUPER_ADMIN_EMAIL,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('Starter catalog bootstrap skipped:', err);
    }
  })();

  try {
    await bootstrapInFlight;
  } finally {
    bootstrapInFlight = null;
  }
}

// ------------------------------------------------------------------
// Services
// ------------------------------------------------------------------
function mapServiceDoc(id: string, d: Record<string, unknown>): RivoService {
  return {
    id,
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
}

export async function fetchActiveServices(): Promise<RivoService[]> {
  if (shouldUseLocalOnly()) {
    return readLocalCollection<RivoService>('services').filter((s) => s.active);
  }
  try {
    const q = query(collection(db, 'services'), where('active', '==', true), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs.map((docSnap) => mapServiceDoc(docSnap.id, docSnap.data()));
    if (items.length > 0) {
      writeLocalCollection('services', items);
      return items;
    }
    return readLocalCollection<RivoService>('services').filter((s) => s.active);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<RivoService>('services').filter((s) => s.active);
  }
}

export function subscribeAdminServices(
  onData: (services: RivoService[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'services'), limit(60));
  return subscribeWithLocalFallback<RivoService>('services', q, mapServiceDoc, null, onData, onError);
}

export async function saveAdminService(
  input: Omit<RivoService, 'id'> & { id?: string },
  isExisting: boolean
): Promise<string> {
  const id = sanitizeId(input.id || `srv-${input.title}-${Date.now().toString(36)}`);
  const now = Date.now();
  const localItem: RivoService = {
    id,
    title: clampString(input.title, 140),
    categorySlug: clampString(input.categorySlug || 'website-development', 80),
    priceInr: Math.max(1, Math.min(5000000, Math.round(Number(input.priceInr) || 1))),
    turnaround: clampString(input.turnaround || '3–5 days', 60),
    summary: clampString(input.summary, 600),
    deliverables: (input.deliverables || []).map((d) => clampString(d, 140)).filter(Boolean).slice(0, 8),
    imageUrl: clampString(input.imageUrl, 250000),
    featured: Boolean(input.featured),
    active: Boolean(input.active),
    createdAtMs: now,
    updatedAtMs: now,
  };
  upsertLocalItem('services', localItem);

  const payload = {
    title: localItem.title,
    categorySlug: localItem.categorySlug,
    priceInr: localItem.priceInr,
    turnaround: localItem.turnaround,
    summary: localItem.summary,
    deliverables: localItem.deliverables,
    imageUrl: localItem.imageUrl,
    featured: localItem.featured,
    active: localItem.active,
    updatedAt: serverTimestamp(),
  };

  await tryFirestoreWrite(async () => {
    await setDoc(
      doc(db, 'services', id),
      { ...payload, ...(isExisting ? {} : { createdAt: serverTimestamp() }) },
      { merge: true }
    );
  }, `services/${id}`);

  await logAdminAction(
    isExisting ? 'Update Service' : 'Create Service',
    'services',
    id,
    `${localItem.title} · ₹${localItem.priceInr}`
  );
  return id;
}

export async function toggleAdminServiceActive(serviceId: string, active: boolean): Promise<void> {
  const existing =
    readLocalCollection<RivoService>('services').find((s) => s.id === serviceId) ||
    DEFAULT_SERVICES.find((s) => s.id === serviceId);
  if (existing) {
    upsertLocalItem('services', { ...existing, active, updatedAtMs: Date.now() });
  }
  await tryFirestoreWrite(async () => {
    if (existing) {
      await setDoc(
        doc(db, 'services', serviceId),
        {
          title: existing.title,
          categorySlug: existing.categorySlug,
          priceInr: existing.priceInr,
          turnaround: existing.turnaround,
          summary: existing.summary,
          deliverables: existing.deliverables,
          imageUrl: existing.imageUrl,
          featured: existing.featured,
          active,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await updateDoc(doc(db, 'services', serviceId), { active, updatedAt: serverTimestamp() });
    }
  }, `services/${serviceId}`);
  await logAdminAction(
    'Toggle Service Availability',
    'services',
    serviceId,
    active ? 'Available' : 'Unavailable'
  );
}

export async function quickUpdateServicePrice(serviceId: string, priceInr: number): Promise<void> {
  const cleanPrice = Math.max(1, Math.min(5000000, Math.round(priceInr)));
  const existing =
    readLocalCollection<RivoService>('services').find((s) => s.id === serviceId) ||
    DEFAULT_SERVICES.find((s) => s.id === serviceId);
  if (existing) {
    upsertLocalItem('services', { ...existing, priceInr: cleanPrice, updatedAtMs: Date.now() });
  }
  await tryFirestoreWrite(async () => {
    if (existing) {
      await setDoc(
        doc(db, 'services', serviceId),
        {
          title: existing.title,
          categorySlug: existing.categorySlug,
          priceInr: cleanPrice,
          turnaround: existing.turnaround,
          summary: existing.summary,
          deliverables: existing.deliverables,
          imageUrl: existing.imageUrl,
          featured: existing.featured,
          active: existing.active,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await updateDoc(doc(db, 'services', serviceId), {
        priceInr: cleanPrice,
        updatedAt: serverTimestamp(),
      });
    }
  }, `services/${serviceId}`);
  await logAdminAction('Update Service Price', 'services', serviceId, `₹${cleanPrice}`);
}

export async function deleteAdminService(id: string): Promise<void> {
  removeLocalItem('services', id);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'services', id));
  }, `services/${id}`);
  await logAdminAction('Delete Service', 'services', id, `Deleted service ${id}`);
}

export async function seedStarterServices(): Promise<void> {
  writeLocalCollection('services', DEFAULT_SERVICES);
  await tryFirestoreWrite(async () => {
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
  }, 'services/seed');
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

function mapDemoDoc(id: string, d: Record<string, unknown>): DemoWebsiteItem {
  return {
    id,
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
}

export async function fetchActiveDemoWebsites(): Promise<DemoWebsiteItem[]> {
  if (shouldUseLocalOnly()) {
    return readLocalCollection<DemoWebsiteItem>('demoWebsites')
      .filter((d) => d.active)
      .sort((a, b) => (a.sortOrder ?? 50) - (b.sortOrder ?? 50));
  }
  try {
    const q = query(collection(db, 'demoWebsites'), where('active', '==', true), limit(40));
    const snapshot = await getDocs(q);
    const items = snapshot.docs
      .map((docSnap) => mapDemoDoc(docSnap.id, docSnap.data()))
      .sort((a, b) => (a.sortOrder ?? 50) - (b.sortOrder ?? 50));
    if (items.length > 0) {
      writeLocalCollection('demoWebsites', items);
      return items;
    }
    return readLocalCollection<DemoWebsiteItem>('demoWebsites')
      .filter((d) => d.active)
      .sort((a, b) => (a.sortOrder ?? 50) - (b.sortOrder ?? 50));
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<DemoWebsiteItem>('demoWebsites')
      .filter((d) => d.active)
      .sort((a, b) => (a.sortOrder ?? 50) - (b.sortOrder ?? 50));
  }
}

export function subscribeAdminDemoWebsites(
  onData: (demos: DemoWebsiteItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'demoWebsites'), limit(50));
  return subscribeWithLocalFallback<DemoWebsiteItem>(
    'demoWebsites',
    q,
    mapDemoDoc,
    (items) => items.sort((a, b) => (a.sortOrder ?? 50) - (b.sortOrder ?? 50)),
    onData,
    onError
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

  const now = Date.now();
  const localItem: DemoWebsiteItem = {
    id,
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
    createdAtMs: now,
    updatedAtMs: now,
  };
  upsertLocalItem('demoWebsites', localItem);

  const payload = {
    title: localItem.title,
    niche: localItem.niche,
    startingPriceInr: localItem.startingPriceInr,
    deliveryDays: localItem.deliveryDays,
    imageUrl: localItem.imageUrl,
    livePreviewUrl: localItem.livePreviewUrl,
    summary: localItem.summary,
    highlights: localItem.highlights,
    active: localItem.active,
    sortOrder: localItem.sortOrder,
    updatedAt: serverTimestamp(),
  };

  await tryFirestoreWrite(async () => {
    await setDoc(
      doc(db, 'demoWebsites', id),
      { ...payload, ...(isExisting ? {} : { createdAt: serverTimestamp() }) },
      { merge: true }
    );
  }, `demoWebsites/${id}`);

  await logAdminAction(
    isExisting ? 'Update Demo Website' : 'Create Demo Website',
    'demoWebsites',
    id,
    `${localItem.title} · ₹${localItem.startingPriceInr}`
  );
  return id;
}

export async function toggleAdminDemoWebsiteActive(demoId: string, active: boolean): Promise<void> {
  const existing =
    readLocalCollection<DemoWebsiteItem>('demoWebsites').find((d) => d.id === demoId) ||
    DEFAULT_DEMO_WEBSITES.find((d) => d.id === demoId);
  if (existing) {
    upsertLocalItem('demoWebsites', { ...existing, active, updatedAtMs: Date.now() });
  }
  await tryFirestoreWrite(async () => {
    if (existing) {
      await setDoc(
        doc(db, 'demoWebsites', demoId),
        {
          title: existing.title,
          niche: existing.niche,
          startingPriceInr: existing.startingPriceInr,
          deliveryDays: existing.deliveryDays,
          imageUrl: existing.imageUrl,
          livePreviewUrl: existing.livePreviewUrl || '',
          summary: existing.summary,
          highlights: existing.highlights,
          active,
          sortOrder: existing.sortOrder ?? 50,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await updateDoc(doc(db, 'demoWebsites', demoId), { active, updatedAt: serverTimestamp() });
    }
  }, `demoWebsites/${demoId}`);
  await logAdminAction('Toggle Demo Status', 'demoWebsites', demoId, `Active: ${active}`);
}

export async function quickUpdateDemoPrice(
  demoId: string,
  startingPriceInr: number
): Promise<void> {
  const cleanPrice = Math.max(1, Math.min(5000000, Math.round(startingPriceInr)));
  const existing =
    readLocalCollection<DemoWebsiteItem>('demoWebsites').find((d) => d.id === demoId) ||
    DEFAULT_DEMO_WEBSITES.find((d) => d.id === demoId);
  if (existing) {
    upsertLocalItem('demoWebsites', {
      ...existing,
      startingPriceInr: cleanPrice,
      updatedAtMs: Date.now(),
    });
  }
  await tryFirestoreWrite(async () => {
    if (existing) {
      await setDoc(
        doc(db, 'demoWebsites', demoId),
        {
          title: existing.title,
          niche: existing.niche,
          startingPriceInr: cleanPrice,
          deliveryDays: existing.deliveryDays,
          imageUrl: existing.imageUrl,
          livePreviewUrl: existing.livePreviewUrl || '',
          summary: existing.summary,
          highlights: existing.highlights,
          active: existing.active,
          sortOrder: existing.sortOrder ?? 50,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await updateDoc(doc(db, 'demoWebsites', demoId), {
        startingPriceInr: cleanPrice,
        updatedAt: serverTimestamp(),
      });
    }
  }, `demoWebsites/${demoId}`);
  await logAdminAction('Update Demo Price', 'demoWebsites', demoId, `₹${cleanPrice}`);
}

export async function deleteAdminDemoWebsite(demoId: string): Promise<void> {
  removeLocalItem('demoWebsites', demoId);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'demoWebsites', demoId));
  }, `demoWebsites/${demoId}`);
  await logAdminAction('Delete Demo Website', 'demoWebsites', demoId, `Deleted demo ${demoId}`);
}

export async function seedStarterDemoWebsites(): Promise<void> {
  writeLocalCollection('demoWebsites', DEFAULT_DEMO_WEBSITES);
  await tryFirestoreWrite(async () => {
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
  }, 'demoWebsites/seed');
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

function mapPaymentMethodDoc(id: string, d: Record<string, unknown>): PaymentMethod {
  return {
    id,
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
}

export async function fetchEnabledPaymentMethods(): Promise<PaymentMethod[]> {
  if (shouldUseLocalOnly()) {
    return readLocalCollection<PaymentMethod>('paymentMethods').filter((m) => m.enabled);
  }
  try {
    const q = query(collection(db, 'paymentMethods'), where('enabled', '==', true), limit(25));
    const snapshot = await getDocs(q);
    const items = snapshot.docs.map((docSnap) => mapPaymentMethodDoc(docSnap.id, docSnap.data()));
    if (items.length > 0) {
      writeLocalCollection('paymentMethods', items);
      return items;
    }
    return readLocalCollection<PaymentMethod>('paymentMethods').filter((m) => m.enabled);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<PaymentMethod>('paymentMethods').filter((m) => m.enabled);
  }
}

export function subscribeAdminPaymentMethods(
  onData: (methods: PaymentMethod[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'paymentMethods'), limit(25));
  return subscribeWithLocalFallback<PaymentMethod>(
    'paymentMethods',
    q,
    mapPaymentMethodDoc,
    null,
    onData,
    onError
  );
}

export async function saveAdminPaymentMethod(
  input: SavePaymentMethodInput,
  isExisting: boolean
): Promise<string> {
  const id = sanitizeId(input.id || `pay-${input.type}-${Date.now().toString(36)}`);
  const now = Date.now();
  const localItem: PaymentMethod = {
    id,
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
    createdAtMs: now,
    updatedAtMs: now,
  };
  upsertLocalItem('paymentMethods', localItem);

  const payload = {
    name: localItem.name,
    type: localItem.type,
    upiId: localItem.upiId,
    accountName: localItem.accountName,
    accountNumber: localItem.accountNumber,
    ifscCode: localItem.ifscCode,
    bankName: localItem.bankName,
    paymentLink: localItem.paymentLink,
    qrImageUrl: localItem.qrImageUrl,
    instructions: localItem.instructions,
    enabled: localItem.enabled,
    updatedAt: serverTimestamp(),
  };

  await tryFirestoreWrite(async () => {
    if (isExisting) {
      await updateDoc(doc(db, 'paymentMethods', id), payload);
    } else {
      await setDoc(doc(db, 'paymentMethods', id), { ...payload, createdAt: serverTimestamp() });
    }
  }, `paymentMethods/${id}`);

  await logAdminAction(
    isExisting ? 'Update Payment Method' : 'Create Payment Method',
    'paymentMethods',
    id,
    localItem.name
  );
  return id;
}

export async function toggleAdminPaymentMethod(methodId: string, enabled: boolean): Promise<void> {
  const existing = readLocalCollection<PaymentMethod>('paymentMethods').find((m) => m.id === methodId);
  if (existing) {
    upsertLocalItem('paymentMethods', { ...existing, enabled, updatedAtMs: Date.now() });
  }
  await tryFirestoreWrite(async () => {
    await updateDoc(doc(db, 'paymentMethods', methodId), { enabled, updatedAt: serverTimestamp() });
  }, `paymentMethods/${methodId}`);
  await logAdminAction('Toggle Payment Method', 'paymentMethods', methodId, `Enabled: ${enabled}`);
}

export async function deleteAdminPaymentMethod(methodId: string): Promise<void> {
  removeLocalItem('paymentMethods', methodId);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'paymentMethods', methodId));
  }, `paymentMethods/${methodId}`);
  await logAdminAction('Delete Payment Method', 'paymentMethods', methodId, `Deleted ${methodId}`);
}

export async function seedStarterPaymentMethods(): Promise<void> {
  writeLocalCollection('paymentMethods', DEFAULT_PAYMENT_METHODS);
  await tryFirestoreWrite(async () => {
    const batch = writeBatch(db);
    for (const m of DEFAULT_PAYMENT_METHODS) {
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
  }, 'paymentMethods/seed');
  await logAdminAction('Seed Payment Methods', 'paymentMethods', 'all', 'Seeded UPI, Bank & COD');
}

// ------------------------------------------------------------------
// Coupons
// ------------------------------------------------------------------
function mapCouponDoc(id: string, v: Record<string, unknown>): CouponItem {
  return {
    id,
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
}

export async function fetchActiveCoupons(): Promise<CouponItem[]> {
  if (shouldUseLocalOnly()) {
    return readLocalCollection<CouponItem>('coupons').filter((c) => c.active);
  }
  try {
    const q = query(collection(db, 'coupons'), where('active', '==', true), limit(30));
    const snap = await getDocs(q);
    const items = snap.docs.map((d) => mapCouponDoc(d.id, d.data()));
    if (items.length > 0) writeLocalCollection('coupons', items);
    return items;
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<CouponItem>('coupons').filter((c) => c.active);
  }
}

export function subscribeAdminCoupons(
  onData: (coupons: CouponItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'coupons'), limit(50));
  return subscribeWithLocalFallback<CouponItem>('coupons', q, mapCouponDoc, null, onData, onError);
}

export async function saveAdminCoupon(
  input: Omit<CouponItem, 'id' | 'usageCount'> & { id?: string },
  isExisting: boolean
): Promise<string> {
  const code = clampString(input.code, 40).toUpperCase().replace(/\s+/g, '');
  const id = sanitizeId(input.id || `cpn-${code}`);
  const now = Date.now();
  const localItem: CouponItem = {
    id,
    code,
    description: clampString(input.description, 160),
    discountType: input.discountType === 'flat' ? 'flat' : 'percent',
    discountValue: Math.max(1, Math.round(Number(input.discountValue) || 10)),
    minOrderInr: Math.max(0, Math.round(Number(input.minOrderInr) || 0)),
    active: Boolean(input.active),
    usageCount: 0,
    createdAtMs: now,
    updatedAtMs: now,
  };
  upsertLocalItem('coupons', localItem);

  const payload = {
    code: localItem.code,
    description: localItem.description,
    discountType: localItem.discountType,
    discountValue: localItem.discountValue,
    minOrderInr: localItem.minOrderInr,
    active: localItem.active,
    updatedAt: serverTimestamp(),
  };

  await tryFirestoreWrite(async () => {
    if (isExisting) {
      await updateDoc(doc(db, 'coupons', id), payload);
    } else {
      await setDoc(doc(db, 'coupons', id), { ...payload, usageCount: 0, createdAt: serverTimestamp() });
    }
  }, `coupons/${id}`);

  await logAdminAction(isExisting ? 'Update Coupon' : 'Create Coupon', 'coupons', id, code);
  return id;
}

export async function deleteAdminCoupon(id: string): Promise<void> {
  removeLocalItem('coupons', id);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'coupons', id));
  }, `coupons/${id}`);
  await logAdminAction('Delete Coupon', 'coupons', id, `Deleted coupon ${id}`);
}

// ------------------------------------------------------------------
// Reviews (Approved public read; moderated submissions)
// ------------------------------------------------------------------
function mapReviewDoc(id: string, v: Record<string, unknown>): ReviewItem {
  return {
    id,
    productId: String(v.productId ?? 'general'),
    customerName: String(v.customerName ?? ''),
    customerRole: String(v.customerRole ?? 'Verified Customer'),
    rating: Number(v.rating ?? 5),
    comment: String(v.comment ?? ''),
    approved: Boolean(v.approved),
    createdAtMs: toTimestampMs(v.createdAt),
  };
}

export async function fetchApprovedReviews(): Promise<ReviewItem[]> {
  if (shouldUseLocalOnly()) {
    return readLocalCollection<ReviewItem>('reviews')
      .filter((r) => r.approved)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }
  try {
    const q = query(collection(db, 'reviews'), where('approved', '==', true), limit(50));
    const snap = await getDocs(q);
    const items = snap.docs
      .map((d) => mapReviewDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
    if (items.length > 0) {
      writeLocalCollection('reviews', items);
      return items;
    }
    return readLocalCollection<ReviewItem>('reviews').filter((r) => r.approved);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    const local = readLocalCollection<ReviewItem>('reviews').filter((r) => r.approved);
    return local.length > 0 ? local : DEFAULT_REVIEWS;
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
  const localItem: ReviewItem = {
    id,
    productId: clampString(input.productId || 'general', 80),
    customerName: clampString(input.customerName, 80),
    customerRole: clampString(input.customerRole || 'RIVO Customer', 80),
    rating: Math.max(1, Math.min(5, Math.round(Number(input.rating) || 5))),
    comment: clampString(input.comment, 800),
    approved: false,
    createdAtMs: Date.now(),
  };
  upsertLocalItem('reviews', localItem);

  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'reviews', id), {
      productId: localItem.productId,
      customerName: localItem.customerName,
      customerRole: localItem.customerRole,
      rating: localItem.rating,
      comment: localItem.comment,
      approved: false,
      createdAt: serverTimestamp(),
    });
  }, `reviews/${id}`);
}

export function subscribeAdminReviews(
  onData: (reviews: ReviewItem[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'reviews'), limit(100));
  return subscribeWithLocalFallback<ReviewItem>(
    'reviews',
    q,
    mapReviewDoc,
    (items) => items.sort((a, b) => b.createdAtMs - a.createdAtMs),
    onData,
    onError
  );
}

export async function moderateAdminReview(id: string, approved: boolean): Promise<void> {
  const existing = readLocalCollection<ReviewItem>('reviews').find((r) => r.id === id);
  if (existing) {
    upsertLocalItem('reviews', { ...existing, approved });
  }
  await tryFirestoreWrite(async () => {
    await updateDoc(doc(db, 'reviews', id), { approved });
  }, `reviews/${id}`);
  await logAdminAction(approved ? 'Approve Review' : 'Hide Review', 'reviews', id, `Approved: ${approved}`);
}

export async function deleteAdminReview(id: string): Promise<void> {
  removeLocalItem('reviews', id);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'reviews', id));
  }, `reviews/${id}`);
  await logAdminAction('Delete Review', 'reviews', id, `Deleted review ${id}`);
}

// ------------------------------------------------------------------
// Banners (Homepage Promotional Banners)
// ------------------------------------------------------------------
function mapBannerDoc(id: string, v: Record<string, unknown>): PromoBanner {
  return {
    id,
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
}

export async function fetchActiveBanners(): Promise<PromoBanner[]> {
  if (shouldUseLocalOnly()) {
    return readLocalCollection<PromoBanner>('banners').filter((b) => b.active);
  }
  try {
    const q = query(collection(db, 'banners'), where('active', '==', true), limit(10));
    const snap = await getDocs(q);
    if (snap.empty) {
      return readLocalCollection<PromoBanner>('banners').filter((b) => b.active);
    }
    const items = snap.docs.map((d) => mapBannerDoc(d.id, d.data()));
    writeLocalCollection('banners', items);
    return items;
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    const local = readLocalCollection<PromoBanner>('banners').filter((b) => b.active);
    return local.length > 0 ? local : DEFAULT_BANNERS;
  }
}

export function subscribeAdminBanners(
  onData: (banners: PromoBanner[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'banners'), limit(20));
  return subscribeWithLocalFallback<PromoBanner>('banners', q, mapBannerDoc, null, onData, onError);
}

export async function saveAdminBanner(
  input: Omit<PromoBanner, 'id'> & { id?: string },
  isExisting: boolean
): Promise<string> {
  const id = sanitizeId(input.id || `banner-${input.placement}-${Date.now().toString(36)}`);
  const now = Date.now();
  const localItem: PromoBanner = {
    id,
    placement: input.placement,
    kicker: clampString(input.kicker, 60),
    title: clampString(input.title, 120),
    subtitle: clampString(input.subtitle, 220),
    ctaLabel: clampString(input.ctaLabel || 'Explore', 40),
    ctaPath: clampString(input.ctaPath || '/products', 120),
    imageUrl: clampString(input.imageUrl, 250000),
    accent: input.accent === 'violet' ? 'violet' : 'sky',
    active: Boolean(input.active),
    createdAtMs: now,
    updatedAtMs: now,
  };
  upsertLocalItem('banners', localItem);

  const payload = {
    placement: localItem.placement,
    kicker: localItem.kicker,
    title: localItem.title,
    subtitle: localItem.subtitle,
    ctaLabel: localItem.ctaLabel,
    ctaPath: localItem.ctaPath,
    imageUrl: localItem.imageUrl,
    accent: localItem.accent,
    active: localItem.active,
    updatedAt: serverTimestamp(),
  };

  await tryFirestoreWrite(async () => {
    if (isExisting) {
      await updateDoc(doc(db, 'banners', id), payload);
    } else {
      await setDoc(doc(db, 'banners', id), { ...payload, createdAt: serverTimestamp() });
    }
  }, `banners/${id}`);

  await logAdminAction(isExisting ? 'Update Banner' : 'Create Banner', 'banners', id, localItem.title);
  return id;
}

export async function deleteAdminBanner(id: string): Promise<void> {
  removeLocalItem('banners', id);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'banners', id));
  }, `banners/${id}`);
  await logAdminAction('Delete Banner', 'banners', id, `Deleted banner ${id}`);
}

export async function seedStarterBanners(): Promise<void> {
  writeLocalCollection('banners', DEFAULT_BANNERS);
  await tryFirestoreWrite(async () => {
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
  }, 'banners/seed');
}

// ------------------------------------------------------------------
// Store Settings (`settings/store`)
// ------------------------------------------------------------------
export async function fetchStoreSettings(): Promise<StoreSettings> {
  if (shouldUseLocalOnly()) {
    return readLocalSettings();
  }
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) return readLocalSettings();
    const d = snap.data();
    const loaded: StoreSettings = {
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
      instagramUrl: getSafeInstagramUrl(
        typeof d.instagramUrl === 'string' ? d.instagramUrl : DEFAULT_STORE_SETTINGS.instagramUrl
      ),
      instagramUsername: normalizeInstagramUsername(
        typeof d.instagramUsername === 'string'
          ? d.instagramUsername
          : DEFAULT_STORE_SETTINGS.instagramUsername
      ),
      instagramDisplayName: String(
        d.instagramDisplayName || DEFAULT_STORE_SETTINGS.instagramDisplayName
      ),
      showInstagram: d.showInstagram !== false,
      businessAddress: String(d.businessAddress ?? DEFAULT_STORE_SETTINGS.businessAddress),
      businessHours: String(d.businessHours ?? DEFAULT_STORE_SETTINGS.businessHours),
      announcementText: String(d.announcementText ?? DEFAULT_STORE_SETTINGS.announcementText),
      showAnnouncement: d.showAnnouncement !== false,
      acceptingOrders: d.acceptingOrders !== false,
      razorpayEnabled: Boolean(d.razorpayEnabled),
      freeShippingThresholdInr: Number(d.freeShippingThresholdInr ?? 2499),
    };
    writeLocalSettings(loaded);
    return loaded;
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalSettings();
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const cleanSettings: StoreSettings = {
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
    instagramUrl: clampString(getSafeInstagramUrl(settings.instagramUrl), 300),
    instagramUsername: clampString(normalizeInstagramUsername(settings.instagramUsername), 60),
    instagramDisplayName: clampString(
      settings.instagramDisplayName || DEFAULT_INSTAGRAM_DISPLAY_NAME,
      80
    ),
    showInstagram: settings.showInstagram !== false,
    businessAddress: clampString(settings.businessAddress || '', 200),
    businessHours: clampString(settings.businessHours || '', 80),
    announcementText: clampString(settings.announcementText || '', 180),
    showAnnouncement: Boolean(settings.showAnnouncement),
    acceptingOrders: Boolean(settings.acceptingOrders),
    razorpayEnabled: Boolean(settings.razorpayEnabled),
    freeShippingThresholdInr: Math.max(0, Math.round(Number(settings.freeShippingThresholdInr) || 0)),
  };

  writeLocalSettings(cleanSettings);

  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'settings', 'store'), {
      ...cleanSettings,
      updatedAt: serverTimestamp(),
    });
  }, 'settings/store');

  await logAdminAction(
    'Update Store Settings',
    'settings',
    'store',
    `WhatsApp: ${cleanSettings.whatsappNumber} · Instagram: ${cleanSettings.instagramUsername}`
  );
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

function mapPaymentDoc(id: string, v: Record<string, unknown>): PaymentTransaction {
  return {
    id,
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
  const now = Date.now();

  const orderObj: RivoOrder = {
    id: orderId,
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
    status: 'Pending',
    trackingCode: '',
    digitalDeliveryNote: '',
    createdAtMs: now,
    updatedAtMs: now,
  };

  upsertLocalItem('orders', orderObj);

  const paymentId = sanitizeId(`pay-${orderId}`);
  const paymentObj: PaymentTransaction = {
    id: paymentId,
    orderId,
    orderCode,
    userId: uid,
    customerName: orderObj.customerName,
    customerEmail: orderObj.customerEmail,
    amountInr: totalInr,
    methodName: orderObj.paymentMethodName,
    methodType: orderObj.paymentMethodType,
    transactionId: cleanRef,
    status: paymentStatus,
    verifiedBy: '',
    adminNote: '',
    createdAtMs: now,
    updatedAtMs: now,
  };
  upsertLocalItem('payments', paymentObj);

  const firestorePayload = {
    orderCode: orderObj.orderCode,
    userId: orderObj.userId,
    customerName: orderObj.customerName,
    customerEmail: orderObj.customerEmail,
    customerPhone: orderObj.customerPhone,
    items: orderObj.items,
    subtotalInr: orderObj.subtotalInr,
    couponCode: orderObj.couponCode,
    discountInr: orderObj.discountInr,
    totalInr: orderObj.totalInr,
    hasDigitalItems: orderObj.hasDigitalItems,
    hasPhysicalItems: orderObj.hasPhysicalItems,
    projectBrief: orderObj.projectBrief,
    shippingAddress: orderObj.shippingAddress,
    paymentMethodName: orderObj.paymentMethodName,
    paymentMethodType: orderObj.paymentMethodType,
    paymentReference: orderObj.paymentReference,
    paymentStatus: orderObj.paymentStatus,
    status: orderObj.status,
    trackingCode: '',
    digitalDeliveryNote: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'orders', orderId), firestorePayload);
    try {
      await setDoc(doc(db, 'payments', paymentId), {
        orderId,
        orderCode,
        userId: uid,
        customerName: orderObj.customerName,
        customerEmail: orderObj.customerEmail,
        amountInr: totalInr,
        methodName: orderObj.paymentMethodName,
        methodType: orderObj.paymentMethodType,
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
  }, `orders/${orderId}`);

  return orderObj;
}

export async function fetchCustomerOrders(uid: string): Promise<RivoOrder[]> {
  try {
    const q = query(collection(db, 'orders'), where('userId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapOrderDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<RivoOrder>('orders')
      .filter((o) => o.userId === uid)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }
}

export async function fetchCustomerPayments(uid: string): Promise<PaymentTransaction[]> {
  try {
    const q = query(collection(db, 'payments'), where('userId', '==', uid), limit(60));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapPaymentDoc(d.id, d.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<PaymentTransaction>('payments')
      .filter((p) => p.userId === uid)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }
}

export function subscribeAdminOrders(
  onData: (orders: RivoOrder[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(150));
  return subscribeWithLocalFallback<RivoOrder>(
    'orders',
    q,
    mapOrderDoc,
    (items) => items.sort((a, b) => b.createdAtMs - a.createdAtMs),
    onData,
    onError
  );
}

export function subscribeAdminPayments(
  onData: (payments: PaymentTransaction[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(150));
  return subscribeWithLocalFallback<PaymentTransaction>(
    'payments',
    q,
    mapPaymentDoc,
    (items) => items.sort((a, b) => b.createdAtMs - a.createdAtMs),
    onData,
    onError
  );
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const existing = readLocalCollection<RivoOrder>('orders').find((o) => o.id === orderId);
  if (existing) {
    upsertLocalItem('orders', { ...existing, status, updatedAtMs: Date.now() });
  }
  await tryFirestoreWrite(async () => {
    await updateDoc(doc(db, 'orders', orderId), { status, updatedAt: serverTimestamp() });
  }, `orders/${orderId}`);
  await logAdminAction('Update Order Status', 'orders', orderId, `Status -> ${status}`);
}

export async function updateOrderFulfillment(
  orderId: string,
  trackingCode: string,
  digitalDeliveryNote: string
): Promise<void> {
  const cleanTrack = clampString(trackingCode, 80);
  const cleanNote = clampString(digitalDeliveryNote, 600);
  const existing = readLocalCollection<RivoOrder>('orders').find((o) => o.id === orderId);
  if (existing) {
    upsertLocalItem('orders', {
      ...existing,
      trackingCode: cleanTrack,
      digitalDeliveryNote: cleanNote,
      updatedAtMs: Date.now(),
    });
  }
  await tryFirestoreWrite(async () => {
    await updateDoc(doc(db, 'orders', orderId), {
      trackingCode: cleanTrack,
      digitalDeliveryNote: cleanNote,
      updatedAt: serverTimestamp(),
    });
  }, `orders/${orderId}`);
  await logAdminAction('Update Fulfillment', 'orders', orderId, `Tracking: ${cleanTrack}`);
}

export async function updateOrderPaymentStatus(
  orderId: string,
  paymentStatus: PaymentStatus,
  adminNote = ''
): Promise<void> {
  const actor = auth.currentUser?.email || ADMIN_EMAIL;
  const cleanNote = clampString(adminNote, 300);
  const existingOrder = readLocalCollection<RivoOrder>('orders').find((o) => o.id === orderId);
  if (existingOrder) {
    upsertLocalItem('orders', { ...existingOrder, paymentStatus, updatedAtMs: Date.now() });
  }
  const payId = sanitizeId(`pay-${orderId}`);
  const existingPay = readLocalCollection<PaymentTransaction>('payments').find((p) => p.id === payId);
  if (existingPay) {
    upsertLocalItem('payments', {
      ...existingPay,
      status: paymentStatus,
      verifiedBy: actor,
      adminNote: cleanNote,
      updatedAtMs: Date.now(),
    });
  }

  await tryFirestoreWrite(async () => {
    await updateDoc(doc(db, 'orders', orderId), {
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
    try {
      await updateDoc(doc(db, 'payments', payId), {
        status: paymentStatus,
        verifiedBy: actor,
        adminNote: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Payment ledger doc may not exist for legacy orders
    }
  }, `payments/${payId}`);

  await logAdminAction(
    'Verify Payment',
    'payments',
    orderId,
    `Payment -> ${paymentStatus}${cleanNote ? ` (${cleanNote})` : ''}`
  );
}

export async function deleteAdminOrder(orderId: string): Promise<void> {
  removeLocalItem('orders', orderId);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'orders', orderId));
  }, `orders/${orderId}`);
  await logAdminAction('Delete Order', 'orders', orderId, `Deleted order ${orderId}`);
}

// ------------------------------------------------------------------
// Support Tickets & Threaded Messages (`supportTickets` + `supportMessages`)
// ------------------------------------------------------------------
function mapTicketDoc(id: string, d: Record<string, unknown>): SupportTicket {
  return {
    id,
    ticketNumber: String(d.ticketNumber ?? id),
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
  const id = ticketNumber;
  const uid = auth.currentUser?.uid || '';
  const now = Date.now();

  const ticketObj: SupportTicket = {
    id,
    ticketNumber,
    userId: uid,
    customerName: clampString(input.customerName, 100),
    customerEmail: clampString(input.customerEmail, 120),
    category: clampString(input.category || 'Order Help', 60),
    orderCode: clampString(input.orderCode || '', 40).toUpperCase(),
    subject: clampString(input.subject, 160),
    message: clampString(input.message, 2000),
    status: 'Open',
    createdAtMs: now,
    updatedAtMs: now,
  };
  upsertLocalItem('supportTickets', ticketObj);

  const msgId = sanitizeId(`msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const msgObj: SupportMessage = {
    id: msgId,
    ticketId: id,
    senderRole: 'customer',
    senderName: ticketObj.customerName,
    message: ticketObj.message,
    createdAtMs: now,
  };
  upsertLocalItem('supportMessages', msgObj);

  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'supportTickets', id), {
      ticketNumber: ticketObj.ticketNumber,
      userId: ticketObj.userId,
      customerName: ticketObj.customerName,
      customerEmail: ticketObj.customerEmail,
      category: ticketObj.category,
      orderCode: ticketObj.orderCode,
      subject: ticketObj.subject,
      message: ticketObj.message,
      status: ticketObj.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'supportMessages', msgId), {
      ticketId: id,
      senderRole: 'customer',
      senderName: ticketObj.customerName,
      message: ticketObj.message,
      createdAt: serverTimestamp(),
    });
  }, `supportTickets/${id}`);

  return ticketObj;
}

export async function lookupSupportTicketByNumber(
  ticketNumber: string
): Promise<SupportTicket | null> {
  const clean = ticketNumber.trim().toUpperCase();
  if (!clean) return null;
  try {
    const snap = await getDoc(doc(db, 'supportTickets', clean));
    if (snap.exists()) {
      return mapTicketDoc(snap.id, snap.data());
    }
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
  }
  return (
    readLocalCollection<SupportTicket>('supportTickets').find(
      (t) => t.ticketNumber.toUpperCase() === clean || t.id.toUpperCase() === clean
    ) || null
  );
}

export async function fetchCustomerTickets(uid: string): Promise<SupportTicket[]> {
  try {
    const q = query(collection(db, 'supportTickets'), where('userId', '==', uid), limit(40));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => mapTicketDoc(docSnap.id, docSnap.data()))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    if (isOfflineOrTransientError(error)) {
      reportFirebaseStatus('offline');
    }
    return readLocalCollection<SupportTicket>('supportTickets')
      .filter((t) => t.userId === uid)
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  }
}

export function subscribeTicketMessages(
  ticketId: string,
  onData: (messages: SupportMessage[]) => void
): () => void {
  const emitLocal = () => {
    const list = readLocalCollection<SupportMessage>('supportMessages')
      .filter((m) => m.ticketId === ticketId)
      .sort((a, b) => a.createdAtMs - b.createdAtMs);
    onData(list);
  };

  if (shouldUseLocalOnly()) {
    emitLocal();
    return subscribeLocalCollection<SupportMessage>('supportMessages', () => emitLocal());
  }

  let fallbackMode = false;
  const unsubLocal = subscribeLocalCollection<SupportMessage>('supportMessages', () => {
    if (fallbackMode) emitLocal();
  });

  const q = query(collection(db, 'supportMessages'), where('ticketId', '==', ticketId), limit(100));
  const unsubFirestore = onSnapshot(
    q,
    (snap) => {
      fallbackMode = false;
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
    },
    (error) => {
      fallbackMode = true;
      if (isOfflineOrTransientError(error)) {
        reportFirebaseStatus('offline');
      }
      emitLocal();
    }
  );

  return () => {
    unsubLocal();
    unsubFirestore();
  };
}

export async function postSupportMessage(
  ticketId: string,
  senderRole: 'customer' | 'admin',
  senderName: string,
  message: string
): Promise<void> {
  const msgId = sanitizeId(`msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
  const localMsg: SupportMessage = {
    id: msgId,
    ticketId: clampString(ticketId, 80),
    senderRole,
    senderName: clampString(senderName, 100),
    message: clampString(message, 2000),
    createdAtMs: Date.now(),
  };
  upsertLocalItem('supportMessages', localMsg);

  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'supportMessages', msgId), {
      ticketId: localMsg.ticketId,
      senderRole: localMsg.senderRole,
      senderName: localMsg.senderName,
      message: localMsg.message,
      createdAt: serverTimestamp(),
    });
  }, `supportMessages/${msgId}`);

  if (senderRole === 'admin') {
    await logAdminAction('Reply Support Ticket', 'supportTickets', ticketId, clampString(message, 120));
  }
}

export function subscribeAdminTickets(
  onData: (tickets: SupportTicket[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'supportTickets'), orderBy('createdAt', 'desc'), limit(120));
  return subscribeWithLocalFallback<SupportTicket>(
    'supportTickets',
    q,
    mapTicketDoc,
    (items) => items.sort((a, b) => b.createdAtMs - a.createdAtMs),
    onData,
    onError
  );
}

export async function updateSupportTicketStatus(
  ticketId: string,
  status: TicketStatus
): Promise<void> {
  const existing = readLocalCollection<SupportTicket>('supportTickets').find((t) => t.id === ticketId);
  if (existing) {
    upsertLocalItem('supportTickets', { ...existing, status, updatedAtMs: Date.now() });
  }
  await tryFirestoreWrite(async () => {
    await updateDoc(doc(db, 'supportTickets', ticketId), {
      status,
      updatedAt: serverTimestamp(),
    });
  }, `supportTickets/${ticketId}`);
  await logAdminAction('Update Ticket Status', 'supportTickets', ticketId, `Status -> ${status}`);
}

export async function deleteAdminTicket(ticketId: string): Promise<void> {
  removeLocalItem('supportTickets', ticketId);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'supportTickets', ticketId));
  }, `supportTickets/${ticketId}`);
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

function mapInquiryDoc(id: string, d: Record<string, unknown>): CustomerInquiry {
  const st = String(d.status ?? 'New');
  const status: InquiryStatus = st === 'Replied' || st === 'Archived' ? st : 'New';
  return {
    id,
    customerName: String(d.customerName ?? ''),
    businessName: String(d.businessName ?? ''),
    contactInfo: String(d.contactInfo ?? ''),
    category: String(d.category ?? 'General'),
    message: String(d.message ?? ''),
    status,
    createdAtMs: toTimestampMs(d.createdAt),
    updatedAtMs: toTimestampMs(d.updatedAt),
  };
}

export async function createCustomerInquiry(input: CreateInquiryInput): Promise<CustomerInquiry> {
  const suffix = Math.random().toString(36).substring(2, 6);
  const inquiryId = sanitizeId(`inq-${Date.now()}-${suffix}`);
  const now = Date.now();
  const localObj: CustomerInquiry = {
    id: inquiryId,
    customerName: clampString(input.customerName, 100),
    businessName: clampString(input.businessName || '', 120),
    contactInfo: clampString(input.contactInfo, 120),
    category: clampString(input.category || 'General', 60),
    message: clampString(input.message, 1500),
    status: 'New',
    createdAtMs: now,
    updatedAtMs: now,
  };
  upsertLocalItem('inquiries', localObj);

  await tryFirestoreWrite(async () => {
    await setDoc(doc(db, 'inquiries', inquiryId), {
      customerName: localObj.customerName,
      businessName: localObj.businessName,
      contactInfo: localObj.contactInfo,
      category: localObj.category,
      message: localObj.message,
      status: 'New',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }, `inquiries/${inquiryId}`);

  return localObj;
}

export function subscribeAdminInquiries(
  onData: (inquiries: CustomerInquiry[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'inquiries'), orderBy('createdAt', 'desc'), limit(100));
  return subscribeWithLocalFallback<CustomerInquiry>(
    'inquiries',
    q,
    mapInquiryDoc,
    (items) => items.sort((a, b) => b.createdAtMs - a.createdAtMs),
    onData,
    onError
  );
}

export async function updateInquiryStatus(inquiryId: string, status: InquiryStatus): Promise<void> {
  const existing = readLocalCollection<CustomerInquiry>('inquiries').find((i) => i.id === inquiryId);
  if (existing) {
    upsertLocalItem('inquiries', { ...existing, status, updatedAtMs: Date.now() });
  }
  await tryFirestoreWrite(async () => {
    await updateDoc(doc(db, 'inquiries', inquiryId), { status, updatedAt: serverTimestamp() });
  }, `inquiries/${inquiryId}`);
  await logAdminAction('Update Inquiry Status', 'inquiries', inquiryId, `Status -> ${status}`);
}

export async function deleteAdminInquiry(inquiryId: string): Promise<void> {
  removeLocalItem('inquiries', inquiryId);
  await tryFirestoreWrite(async () => {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
  }, `inquiries/${inquiryId}`);
  await logAdminAction('Delete Inquiry', 'inquiries', inquiryId, `Deleted inquiry ${inquiryId}`);
}

export async function updateAdminOrderDetails(
  orderId: string,
  patch: {
    customerName?: string;
    customerPhone?: string;
    customerEmail?: string;
    totalInr?: number;
  }
): Promise<void> {
  const existing = readLocalCollection<RivoOrder>('orders').find((o) => o.id === orderId);
  const cleanUpdates: Partial<RivoOrder> = {};
  if (typeof patch.customerName === 'string' && patch.customerName.trim()) {
    cleanUpdates.customerName = clampString(patch.customerName, 100);
  }
  if (typeof patch.customerPhone === 'string' && patch.customerPhone.trim()) {
    cleanUpdates.customerPhone = clampString(patch.customerPhone, 30);
  }
  if (typeof patch.customerEmail === 'string' && patch.customerEmail.trim()) {
    cleanUpdates.customerEmail = clampString(patch.customerEmail, 120);
  }
  if (typeof patch.totalInr === 'number' && Number.isFinite(patch.totalInr)) {
    cleanUpdates.totalInr = Math.max(1, Math.min(10000000, Math.round(patch.totalInr)));
  }
  if (existing) {
    upsertLocalItem('orders', { ...existing, ...cleanUpdates, updatedAtMs: Date.now() });
  }
  await tryFirestoreWrite(async () => {
    await updateDoc(doc(db, 'orders', orderId), {
      ...cleanUpdates,
      updatedAt: serverTimestamp(),
    });
  }, `orders/${orderId}`);
  await logAdminAction('Update Order Details', 'orders', orderId, JSON.stringify(cleanUpdates));
}

export interface StorefrontLiveHandlers {
  onSettings: (settings: StoreSettings) => void;
  onCategories: (categories: RivoCategoryItem[]) => void;
  onProducts: (products: RivoProduct[]) => void;
  onPlans?: (plans: RivoPlan[]) => void;
  onServices: (services: RivoService[]) => void;
  onDemos: (demos: DemoWebsiteItem[]) => void;
  onBanners: (banners: PromoBanner[]) => void;
  onReviews: (reviews: ReviewItem[]) => void;
  onCoupons: (coupons: CouponItem[]) => void;
  onPaymentMethods: (methods: PaymentMethod[]) => void;
}

export function subscribeStorefrontLive(handlers: StorefrontLiveHandlers): () => void {
  let firestoreBootstrapped = false;

  const emitLocalAll = () => {
    handlers.onSettings(readLocalSettings());
    const cats = readLocalCollection<RivoCategoryItem>('categories')
      .filter((c) => c.active)
      .sort((a, b) => a.sortOrder - b.sortOrder);
    if (cats.length > 0 || firestoreBootstrapped) handlers.onCategories(cats);
    const prods = readLocalCollection<RivoProduct>('products').filter((p) => p.active);
    if (prods.length > 0 || firestoreBootstrapped) handlers.onProducts(prods);
    if (handlers.onPlans) {
      const pls = readLocalCollection<RivoPlan>('plans')
        .filter((p) => p.active)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      if (pls.length > 0 || firestoreBootstrapped) handlers.onPlans(pls);
    }
    const srvs = readLocalCollection<RivoService>('services').filter((s) => s.active);
    if (srvs.length > 0 || firestoreBootstrapped) handlers.onServices(srvs);
    const dms = readLocalCollection<DemoWebsiteItem>('demoWebsites')
      .filter((d) => d.active)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
    if (dms.length > 0 || firestoreBootstrapped) handlers.onDemos(dms);
    const bns = readLocalCollection<PromoBanner>('banners').filter((b) => b.active);
    if (bns.length > 0 || firestoreBootstrapped) handlers.onBanners(bns);
    const revs = readLocalCollection<ReviewItem>('reviews').filter((r) => r.approved);
    if (revs.length > 0) handlers.onReviews(revs);
    handlers.onCoupons(readLocalCollection<CouponItem>('coupons').filter((c) => c.active));
    const pays = readLocalCollection<PaymentMethod>('paymentMethods').filter((m) => m.enabled);
    if (pays.length > 0) handlers.onPaymentMethods(pays);
  };

  const onLocalOrStorage = () => emitLocalAll();
  window.addEventListener('rivo:local-db-change', onLocalOrStorage);
  window.addEventListener('storage', onLocalOrStorage);

  if (shouldUseLocalOnly()) {
    emitLocalAll();
    return () => {
      window.removeEventListener('rivo:local-db-change', onLocalOrStorage);
      window.removeEventListener('storage', onLocalOrStorage);
    };
  }

  const unsubs: (() => void)[] = [];
  const handleErr = (err: unknown) => {
    if (isOfflineOrTransientError(err)) {
      reportFirebaseStatus('offline');
    }
    emitLocalAll();
  };

  // 0. Watch Catalog Bootstrap Sentinel
  unsubs.push(
    onSnapshot(
      doc(db, 'settings', 'catalogMeta'),
      (snap) => {
        firestoreBootstrapped = Boolean(snap.exists() && snap.data()?.initialized === true);
      },
      () => {
        // ignore if meta doc doesn't exist yet
      }
    )
  );

  // 1. Live Store Settings
  unsubs.push(
    onSnapshot(
      doc(db, 'settings', 'store'),
      (snap) => {
        reportFirebaseStatus('online');
        if (!snap.exists()) {
          handlers.onSettings(readLocalSettings());
          return;
        }
        const d = snap.data();
        const loaded: StoreSettings = {
          storeName: String(d.storeName || DEFAULT_STORE_SETTINGS.storeName),
          tagline: String(d.tagline || DEFAULT_STORE_SETTINGS.tagline),
          heroKicker: String(d.heroKicker ?? DEFAULT_STORE_SETTINGS.heroKicker),
          heroHeadline: String(d.heroHeadline || DEFAULT_STORE_SETTINGS.heroHeadline),
          heroHighlight: String(d.heroHighlight || DEFAULT_STORE_SETTINGS.heroHighlight),
          heroSubtitle: String(d.heroSubtitle || DEFAULT_STORE_SETTINGS.heroSubtitle),
          heroBannerUrl: String(d.heroBannerUrl || DEFAULT_STORE_SETTINGS.heroBannerUrl),
          featuredHeading: String(d.featuredHeading ?? DEFAULT_STORE_SETTINGS.featuredHeading),
          featuredSubheading: String(
            d.featuredSubheading ?? DEFAULT_STORE_SETTINGS.featuredSubheading
          ),
          promoTitle: String(d.promoTitle ?? DEFAULT_STORE_SETTINGS.promoTitle),
          promoDetails: String(d.promoDetails ?? DEFAULT_STORE_SETTINGS.promoDetails),
          showPromo: d.showPromo !== false,
          supportEmail: String(d.supportEmail || DEFAULT_STORE_SETTINGS.supportEmail),
          whatsappNumber: String(d.whatsappNumber || DEFAULT_STORE_SETTINGS.whatsappNumber),
          whatsappPrefill: String(d.whatsappPrefill || DEFAULT_STORE_SETTINGS.whatsappPrefill),
          instagramUrl: getSafeInstagramUrl(
            typeof d.instagramUrl === 'string'
              ? d.instagramUrl
              : DEFAULT_STORE_SETTINGS.instagramUrl
          ),
          instagramUsername: normalizeInstagramUsername(
            typeof d.instagramUsername === 'string'
              ? d.instagramUsername
              : DEFAULT_STORE_SETTINGS.instagramUsername
          ),
          instagramDisplayName: String(
            d.instagramDisplayName || DEFAULT_STORE_SETTINGS.instagramDisplayName
          ),
          showInstagram: d.showInstagram !== false,
          businessAddress: String(d.businessAddress ?? DEFAULT_STORE_SETTINGS.businessAddress),
          businessHours: String(d.businessHours ?? DEFAULT_STORE_SETTINGS.businessHours),
          announcementText: String(d.announcementText ?? DEFAULT_STORE_SETTINGS.announcementText),
          showAnnouncement: d.showAnnouncement !== false,
          acceptingOrders: d.acceptingOrders !== false,
          razorpayEnabled: Boolean(d.razorpayEnabled),
          freeShippingThresholdInr: Number(d.freeShippingThresholdInr ?? 2499),
        };
        writeLocalSettings(loaded);
        handlers.onSettings(loaded);
      },
      handleErr
    )
  );

  // 2. Live Active Products
  unsubs.push(
    onSnapshot(
      query(collection(db, 'products'), where('active', '==', true), limit(200)),
      (snap) => {
        reportFirebaseStatus('online');
        const mapped = snap.docs.map((d) => mapProductDoc(d.id, d.data()));
        if (mapped.length > 0 || firestoreBootstrapped) {
          handlers.onProducts(mapped);
        } else {
          const local = readLocalCollection<RivoProduct>('products').filter((p) => p.active);
          if (local.length > 0) handlers.onProducts(local);
        }
      },
      handleErr
    )
  );

  // 3. Live Active Categories
  unsubs.push(
    onSnapshot(
      query(collection(db, 'categories'), where('active', '==', true), limit(120)),
      (snap) => {
        const mapped = snap.docs
          .map((d) => mapCategoryDoc(d.id, d.data()))
          .sort((a, b) => a.sortOrder - b.sortOrder);
        if (mapped.length > 0 || firestoreBootstrapped) {
          handlers.onCategories(mapped);
        } else {
          const local = readLocalCollection<RivoCategoryItem>('categories')
            .filter((c) => c.active)
            .sort((a, b) => a.sortOrder - b.sortOrder);
          if (local.length > 0) handlers.onCategories(local);
        }
      },
      handleErr
    )
  );

  // 3b. Live Active Plans (Per-Category Independent Pricing Plans)
  if (handlers.onPlans) {
    const onPlans = handlers.onPlans;
    unsubs.push(
      onSnapshot(
        query(collection(db, 'plans'), where('active', '==', true), limit(250)),
        (snap) => {
          const mapped = snap.docs
            .map((d) => mapPlanDoc(d.id, d.data()))
            .sort((a, b) => a.sortOrder - b.sortOrder);
          if (mapped.length > 0 || firestoreBootstrapped) {
            onPlans(mapped);
          } else {
            const local = readLocalCollection<RivoPlan>('plans')
              .filter((p) => p.active)
              .sort((a, b) => a.sortOrder - b.sortOrder);
            onPlans(local);
          }
        },
        handleErr
      )
    );
  }

  // 4. Live Active Services
  unsubs.push(
    onSnapshot(
      query(collection(db, 'services'), where('active', '==', true), limit(60)),
      (snap) => {
        const mapped = snap.docs.map((d) => mapServiceDoc(d.id, d.data()));
        if (mapped.length > 0 || firestoreBootstrapped) handlers.onServices(mapped);
      },
      handleErr
    )
  );

  // 5. Live Active Demo Websites
  unsubs.push(
    onSnapshot(
      query(collection(db, 'demoWebsites'), where('active', '==', true), limit(60)),
      (snap) => {
        const mapped = snap.docs
          .map((d) => mapDemoDoc(d.id, d.data()))
          .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
        if (mapped.length > 0 || firestoreBootstrapped) handlers.onDemos(mapped);
      },
      handleErr
    )
  );

  // 6. Live Active Banners
  unsubs.push(
    onSnapshot(
      query(collection(db, 'banners'), where('active', '==', true), limit(20)),
      (snap) => {
        const mapped = snap.docs.map((d) => mapBannerDoc(d.id, d.data()));
        if (mapped.length > 0 || firestoreBootstrapped) handlers.onBanners(mapped);
      },
      handleErr
    )
  );

  // 7. Live Approved Reviews
  unsubs.push(
    onSnapshot(
      query(collection(db, 'reviews'), where('approved', '==', true), limit(60)),
      (snap) => {
        const mapped = snap.docs.map((d) => mapReviewDoc(d.id, d.data()));
        if (mapped.length > 0) handlers.onReviews(mapped);
      },
      handleErr
    )
  );

  // 8. Live Active Coupons
  unsubs.push(
    onSnapshot(
      query(collection(db, 'coupons'), where('active', '==', true), limit(40)),
      (snap) => {
        handlers.onCoupons(snap.docs.map((d) => mapCouponDoc(d.id, d.data())));
      },
      handleErr
    )
  );

  // 9. Live Enabled Payment Methods
  unsubs.push(
    onSnapshot(
      query(collection(db, 'paymentMethods'), where('enabled', '==', true), limit(20)),
      (snap) => {
        const mapped = snap.docs.map((d) => mapPaymentMethodDoc(d.id, d.data()));
        if (mapped.length > 0) handlers.onPaymentMethods(mapped);
      },
      handleErr
    )
  );

  return () => {
    window.removeEventListener('rivo:local-db-change', onLocalOrStorage);
    window.removeEventListener('storage', onLocalOrStorage);
    unsubs.forEach((u) => u());
  };
}

