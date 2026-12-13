import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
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
import { DEFAULT_CATALOG } from '../data/defaultCatalog';
import {
  DEFAULT_STORE_SETTINGS,
  OrderItemPayload,
  OrderPaymentType,
  OrderStatus,
  PaymentMethod,
  PaymentMethodType,
  PaymentStatus,
  ProjectBrief,
  RivoCategory,
  RivoOrder,
  RivoProduct,
  ShippingAddress,
  StoreSettings,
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

// Startup connectivity verification per Firebase skill guidelines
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

export async function signInWithGoogle() {
  return signInWithPopup(auth, googleProvider);
}

export async function signOutUser() {
  return signOut(auth);
}

export function isVerifiedAdminEmail(email?: string | null, emailVerified?: boolean | null): boolean {
  return Boolean(emailVerified && email && email.toLowerCase() === ADMIN_EMAIL.toLowerCase());
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 80);
  return cleaned.length > 0 ? cleaned : `rivo-${Date.now()}`;
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function toTimestampMs(val: unknown): number {
  if (val instanceof Timestamp) {
    return val.toMillis();
  }
  if (typeof val === 'number') {
    return val;
  }
  return Date.now();
}

// ------------------------------------------------------------------
// Products
// ------------------------------------------------------------------
export async function fetchActiveProducts(): Promise<RivoProduct[]> {
  const path = 'products';
  try {
    const q = query(collection(db, path), where('active', '==', true), limit(50));
    const snapshot = await getDocs(q);
    return snapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...(docSnap.data() as Omit<RivoProduct, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAdminProducts(
  onData: (products: RivoProduct[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'products';
  const q = query(collection(db, path), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...(docSnap.data() as Omit<RivoProduct, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export interface SaveProductInput {
  id?: string;
  title: string;
  category: RivoCategory;
  itemType: 'digital' | 'physical';
  priceInr: number;
  deliveryEstimate: string;
  summary: string;
  deliverables: string[];
  variants: { label: string; priceDeltaInr: number }[];
  imageUrl: string;
  visualKey: string;
  featured: boolean;
  active: boolean;
}

export async function saveAdminProduct(input: SaveProductInput, isExisting: boolean): Promise<string> {
  const id = sanitizeId(
    input.id || `${input.title.toLowerCase().replace(/\s+/g, '-')}-${Date.now().toString(36)}`
  );
  const path = `products/${id}`;

  const cleanDeliverables = input.deliverables
    .map((d) => clampString(d, 160))
    .filter((d) => d.length > 0)
    .slice(0, 10);
  if (cleanDeliverables.length === 0) {
    cleanDeliverables.push('Standard Rivo deliverables included');
  }

  const cleanVariants = input.variants
    .map((v) => ({
      label: clampString(v.label, 60),
      priceDeltaInr: Math.max(0, Math.min(1000000, Math.round(Number(v.priceDeltaInr) || 0))),
    }))
    .filter((v) => v.label.length > 0)
    .slice(0, 6);
  if (cleanVariants.length === 0) {
    cleanVariants.push({ label: 'Standard', priceDeltaInr: 0 });
  }

  const basePayload = {
    title: clampString(input.title, 120),
    category: input.category,
    itemType: input.itemType,
    priceInr: Math.max(1, Math.min(5000000, Math.round(Number(input.priceInr) || 1))),
    deliveryEstimate: clampString(input.deliveryEstimate, 60),
    summary: clampString(input.summary, 500),
    deliverables: cleanDeliverables,
    variants: cleanVariants,
    imageUrl: clampString(input.imageUrl, 250000),
    visualKey: clampString(input.visualKey, 40),
    featured: Boolean(input.featured),
    active: Boolean(input.active),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isExisting) {
      await updateDoc(doc(db, 'products', id), basePayload);
    } else {
      await setDoc(doc(db, 'products', id), {
        ...basePayload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function toggleAdminProductActive(productId: string, active: boolean): Promise<void> {
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterCatalog(): Promise<void> {
  const path = 'products';
  try {
    const batch = writeBatch(db);
    for (const item of DEFAULT_CATALOG) {
      const ref = doc(db, 'products', sanitizeId(item.id));
      batch.set(ref, {
        title: clampString(item.title, 120),
        category: item.category,
        itemType: item.itemType,
        priceInr: item.priceInr,
        deliveryEstimate: clampString(item.deliveryEstimate, 60),
        summary: clampString(item.summary, 500),
        deliverables: item.deliverables.slice(0, 10).map((d) => clampString(d, 160)),
        variants: item.variants.slice(0, 6).map((v) => ({
          label: clampString(v.label, 60),
          priceDeltaInr: v.priceDeltaInr,
        })),
        imageUrl: clampString(item.imageUrl, 250000),
        visualKey: clampString(item.visualKey, 40),
        featured: item.featured,
        active: item.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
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
  const path = 'paymentMethods';
  try {
    const q = query(collection(db, path), where('enabled', '==', true), limit(25));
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
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeAdminPaymentMethods(
  onData: (methods: PaymentMethod[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'paymentMethods';
  const q = query(collection(db, path), limit(25));
  return onSnapshot(
    q,
    (snapshot) => {
      const methods: PaymentMethod[] = snapshot.docs.map((docSnap) => {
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
      onData(methods);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveAdminPaymentMethod(
  input: SavePaymentMethodInput,
  isExisting: boolean
): Promise<string> {
  const id = sanitizeId(
    input.id || `pay-${input.type}-${Date.now().toString(36)}`
  );
  const path = `paymentMethods/${id}`;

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

  try {
    if (isExisting) {
      await updateDoc(doc(db, 'paymentMethods', id), payload);
    } else {
      await setDoc(doc(db, 'paymentMethods', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, isExisting ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function toggleAdminPaymentMethod(methodId: string, enabled: boolean): Promise<void> {
  const path = `paymentMethods/${methodId}`;
  try {
    await updateDoc(doc(db, 'paymentMethods', methodId), {
      enabled,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminPaymentMethod(methodId: string): Promise<void> {
  const path = `paymentMethods/${methodId}`;
  try {
    await deleteDoc(doc(db, 'paymentMethods', methodId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterPaymentMethods(): Promise<void> {
  const path = 'paymentMethods';
  const starterMethods: Array<SavePaymentMethodInput & { id: string }> = [
    {
      id: 'rivo-upi-qr',
      name: 'UPI / GPay / PhonePe / Paytm',
      type: 'upi',
      upiId: 'rivo@upi',
      accountName: 'Rivo Studio',
      accountNumber: '',
      ifscCode: '',
      bankName: '',
      paymentLink: '',
      qrImageUrl: '',
      instructions:
        'Pay via any UPI app and paste your 12-digit UTR number in checkout for fast confirmation. Edit this method in Admin to add your real UPI ID & QR.',
      enabled: true,
    },
    {
      id: 'rivo-bank-transfer',
      name: 'Bank Transfer (IMPS / NEFT)',
      type: 'bank',
      upiId: '',
      accountName: 'Rivo Studio',
      accountNumber: '',
      ifscCode: '',
      bankName: 'Update Bank in Admin',
      paymentLink: '',
      qrImageUrl: '',
      instructions: 'Direct Indian bank transfer for websites and custom orders.',
      enabled: true,
    },
    {
      id: 'rivo-cod',
      name: 'Cash on Delivery (Gaming Gear)',
      type: 'cod',
      upiId: '',
      accountName: '',
      accountNumber: '',
      ifscCode: '',
      bankName: '',
      paymentLink: '',
      qrImageUrl: '',
      instructions: 'Available on physical gaming equipment shipped across India.',
      enabled: true,
    },
  ];

  try {
    const batch = writeBatch(db);
    for (const m of starterMethods) {
      batch.set(doc(db, 'paymentMethods', sanitizeId(m.id)), {
        name: clampString(m.name, 80),
        type: m.type,
        upiId: clampString(m.upiId, 120),
        accountName: clampString(m.accountName, 120),
        accountNumber: clampString(m.accountNumber, 60),
        ifscCode: clampString(m.ifscCode.toUpperCase(), 30),
        bankName: clampString(m.bankName, 100),
        paymentLink: clampString(m.paymentLink, 400),
        qrImageUrl: clampString(m.qrImageUrl, 250000),
        instructions: clampString(m.instructions, 600),
        enabled: Boolean(m.enabled),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Store Settings (settings/store)
// ------------------------------------------------------------------
export async function fetchStoreSettings(): Promise<StoreSettings> {
  const path = 'settings/store';
  try {
    const snap = await getDoc(doc(db, 'settings', 'store'));
    if (!snap.exists()) {
      return DEFAULT_STORE_SETTINGS;
    }
    const d = snap.data();
    return {
      storeName: String(d.storeName || DEFAULT_STORE_SETTINGS.storeName),
      heroHeadline: String(d.heroHeadline || DEFAULT_STORE_SETTINGS.heroHeadline),
      heroSubtitle: String(d.heroSubtitle || DEFAULT_STORE_SETTINGS.heroSubtitle),
      supportEmail: String(d.supportEmail ?? DEFAULT_STORE_SETTINGS.supportEmail),
      whatsappNumber: String(d.whatsappNumber ?? ''),
      announcementText: String(d.announcementText ?? DEFAULT_STORE_SETTINGS.announcementText),
      showAnnouncement: Boolean(d.showAnnouncement),
      acceptingOrders: d.acceptingOrders !== false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStoreSettings(settings: StoreSettings): Promise<void> {
  const path = 'settings/store';
  const payload = {
    storeName: clampString(settings.storeName || 'RIVO', 60),
    heroHeadline: clampString(settings.heroHeadline || DEFAULT_STORE_SETTINGS.heroHeadline, 140),
    heroSubtitle: clampString(settings.heroSubtitle || DEFAULT_STORE_SETTINGS.heroSubtitle, 320),
    supportEmail: clampString(settings.supportEmail || '', 120),
    whatsappNumber: clampString(settings.whatsappNumber || '', 30),
    announcementText: clampString(settings.announcementText || '', 160),
    showAnnouncement: Boolean(settings.showAnnouncement),
    acceptingOrders: Boolean(settings.acceptingOrders),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'settings', 'store'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ------------------------------------------------------------------
// Orders
// ------------------------------------------------------------------
export interface CreateOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItemPayload[];
  projectBrief: ProjectBrief;
  shippingAddress: ShippingAddress;
  paymentMethodName: string;
  paymentMethodType: OrderPaymentType;
  paymentReference: string;
}

export async function createCustomerOrder(input: CreateOrderInput): Promise<RivoOrder> {
  const suffix =
    Math.random().toString(36).substring(2, 6).toUpperCase() + String(Date.now()).slice(-2);
  const orderCode = `RIVO-${suffix.replace(/[^A-Z0-9]/g, 'X').slice(0, 6)}`;
  const orderId = sanitizeId(`ord-${Date.now()}-${suffix.toLowerCase()}`);
  const path = `orders/${orderId}`;

  const cleanItems: OrderItemPayload[] = input.items.slice(0, 20).map((item) => ({
    productId: sanitizeId(item.productId),
    title: clampString(item.title, 120),
    category: item.category,
    itemType: item.itemType,
    variantLabel: clampString(item.variantLabel, 60),
    unitPriceInr: Math.max(1, Math.min(6000000, Math.round(item.unitPriceInr))),
    quantity: Math.max(1, Math.min(50, Math.round(item.quantity))),
  }));

  const totalInr = cleanItems.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0);
  const hasDigitalItems = cleanItems.some((item) => item.itemType === 'digital');
  const hasPhysicalItems = cleanItems.some((item) => item.itemType === 'physical');

  const cleanBrief: ProjectBrief = {
    brandName: clampString(input.projectBrief.brandName || '', 120),
    goals: clampString(input.projectBrief.goals || '', 1500),
    referenceUrl: clampString(input.projectBrief.referenceUrl || '', 300),
  };

  const cleanAddress: ShippingAddress = {
    line1: clampString(input.shippingAddress.line1 || '', 200),
    city: clampString(input.shippingAddress.city || '', 80),
    state: clampString(input.shippingAddress.state || '', 80),
    pinCode: clampString(input.shippingAddress.pinCode || '', 12),
  };

  const cleanRef = clampString(input.paymentReference || '', 120);
  const paymentStatus: PaymentStatus = cleanRef.length > 0 ? 'Verification Pending' : 'Unpaid';

  const payload = {
    orderCode,
    customerName: clampString(input.customerName, 100),
    customerEmail: clampString(input.customerEmail, 120),
    customerPhone: clampString(input.customerPhone, 20),
    items: cleanItems,
    totalInr,
    hasDigitalItems,
    hasPhysicalItems,
    projectBrief: cleanBrief,
    shippingAddress: cleanAddress,
    paymentMethodName: clampString(input.paymentMethodName || 'Confirm on WhatsApp / Email', 80),
    paymentMethodType: input.paymentMethodType || 'manual',
    paymentReference: cleanRef,
    paymentStatus,
    status: 'Pending' as OrderStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'orders', orderId), payload);
    const now = Date.now();
    return {
      id: orderId,
      orderCode,
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      customerPhone: payload.customerPhone,
      items: cleanItems,
      totalInr,
      hasDigitalItems,
      hasPhysicalItems,
      projectBrief: cleanBrief,
      shippingAddress: cleanAddress,
      paymentMethodName: payload.paymentMethodName,
      paymentMethodType: payload.paymentMethodType,
      paymentReference: cleanRef,
      paymentStatus,
      status: 'Pending',
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeAdminOrders(
  onData: (orders: RivoOrder[]) => void,
  onError: (err: Error) => void
): () => void {
  const path = 'orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snapshot) => {
      const orders: RivoOrder[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          orderCode: String(d.orderCode ?? ''),
          customerName: String(d.customerName ?? ''),
          customerEmail: String(d.customerEmail ?? ''),
          customerPhone: String(d.customerPhone ?? ''),
          items: Array.isArray(d.items) ? (d.items as OrderItemPayload[]) : [],
          totalInr: Number(d.totalInr ?? 0),
          hasDigitalItems: Boolean(d.hasDigitalItems),
          hasPhysicalItems: Boolean(d.hasPhysicalItems),
          projectBrief: (d.projectBrief as ProjectBrief) ?? {
            brandName: '',
            goals: '',
            referenceUrl: '',
          },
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
          status: (d.status as OrderStatus) ?? 'Pending',
          createdAtMs: toTimestampMs(d.createdAt),
          updatedAtMs: toTimestampMs(d.updatedAt),
        };
      });
      onData(orders);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateOrderPaymentStatus(
  orderId: string,
  paymentStatus: PaymentStatus
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      paymentStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await deleteDoc(doc(db, 'orders', orderId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
