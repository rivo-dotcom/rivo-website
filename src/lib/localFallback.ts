import {
  DEFAULT_BANNERS,
  DEFAULT_CATALOG,
  DEFAULT_CATEGORIES,
  DEFAULT_DEMO_WEBSITES,
  DEFAULT_PLANS,
  DEFAULT_REVIEWS,
  DEFAULT_SERVICES,
} from '../data/defaultCatalog';
import { DEFAULT_GAMING_CATEGORIES } from '../data/defaultGaming';
import {
  GamingCategory,
  GamingListing,
  GamingOrder,
  GamingPayment,
  GamingProductImage,
} from '../types/gaming';
import {
  AdminLogEntry,
  CouponItem,
  CustomerInquiry,
  DEFAULT_STORE_SETTINGS,
  DemoWebsiteItem,
  MediaAsset,
  PaymentMethod,
  PaymentTransaction,
  PromoBanner,
  ReviewItem,
  RivoCategoryItem,
  RivoOrder,
  RivoPlan,
  RivoProduct,
  RivoService,
  StoreSettings,
  SupportMessage,
  SupportTicket,
  UserProfile,
} from '../types/rivo';

export type FirebaseConnectionMode = 'online' | 'offline' | 'unauthorized-domain';

export interface FirebaseStatusState {
  mode: FirebaseConnectionMode;
  hostname: string;
  reason: string;
}

const PREFIX = 'rivo_local_db_v1:';
const LOCAL_ADMIN_SESSION_KEY = 'rivo_local_superadmin_session';
const STATUS_EVENT = 'rivo:firebase-status-change';
const DATA_EVENT = 'rivo:local-db-change';

let currentStatus: FirebaseStatusState = {
  mode: 'online',
  hostname: typeof window !== 'undefined' ? window.location.hostname : 'localhost',
  reason: '',
};

export function getFirebaseStatus(): FirebaseStatusState {
  return currentStatus;
}

export function reportFirebaseStatus(mode: FirebaseConnectionMode, reason = ''): void {
  const hostname = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
  // Never downgrade an explicit unauthorized-domain warning to generic offline
  if (currentStatus.mode === 'unauthorized-domain' && mode === 'offline') {
    return;
  }
  if (currentStatus.mode === mode && currentStatus.reason === reason) return;
  currentStatus = { mode, hostname, reason };
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STATUS_EVENT, { detail: currentStatus }));
  }
}

export function subscribeFirebaseStatus(cb: (state: FirebaseStatusState) => void): () => void {
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<FirebaseStatusState>).detail;
    if (detail) cb(detail);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener(STATUS_EVENT, handler);
  }
  cb(currentStatus);
  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(STATUS_EVENT, handler);
    }
  };
}

// ------------------------------------------------------------------
// Local Backup Super Admin Session (used only when Firebase Auth domain is not yet authorized)
// ------------------------------------------------------------------
export function getLocalSuperAdminSession(): boolean {
  try {
    return localStorage.getItem(LOCAL_ADMIN_SESSION_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setLocalSuperAdminSession(active: boolean): void {
  try {
    if (active) {
      localStorage.setItem(LOCAL_ADMIN_SESSION_KEY, 'true');
    } else {
      localStorage.removeItem(LOCAL_ADMIN_SESSION_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

// ------------------------------------------------------------------
// Generic localStorage Collection Store with Live Change Events
// ------------------------------------------------------------------
export const DEFAULT_PAYMENT_METHODS: PaymentMethod[] = [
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
      'Pay via any Indian UPI app and paste your 12-digit UTR number in checkout for manual verification.',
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
    instructions: 'Direct Indian bank transfer for websites, brand kits, and hardware orders.',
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
    instructions: 'Available on physical gaming hardware shipped across India.',
    enabled: true,
  },
];

export type LocalCollectionName =
  | 'categories'
  | 'products'
  | 'plans'
  | 'mediaAssets'
  | 'services'
  | 'demoWebsites'
  | 'orders'
  | 'payments'
  | 'paymentMethods'
  | 'coupons'
  | 'reviews'
  | 'supportTickets'
  | 'supportMessages'
  | 'inquiries'
  | 'banners'
  | 'users'
  | 'adminLogs'
  | 'gamingCategories'
  | 'gamingProducts'
  | 'gamingProductImages'
  | 'gamingOrders'
  | 'gamingPayments';

function getDefaultCollection<T>(name: LocalCollectionName): T[] {
  switch (name) {
    case 'categories':
      return DEFAULT_CATEGORIES as unknown as T[];
    case 'products':
      return DEFAULT_CATALOG as unknown as T[];
    case 'plans':
      return DEFAULT_PLANS as unknown as T[];
    case 'mediaAssets':
      return [] as unknown as T[];
    case 'services':
      return DEFAULT_SERVICES as unknown as T[];
    case 'demoWebsites':
      return DEFAULT_DEMO_WEBSITES as unknown as T[];
    case 'paymentMethods':
      return DEFAULT_PAYMENT_METHODS as unknown as T[];
    case 'banners':
      return DEFAULT_BANNERS as unknown as T[];
    case 'reviews':
      return DEFAULT_REVIEWS as unknown as T[];
    case 'gamingCategories':
      return DEFAULT_GAMING_CATEGORIES as unknown as T[];
    default:
      return [];
  }
}

export function readLocalCollection<T>(name: LocalCollectionName): T[] {
  try {
    const raw = localStorage.getItem(`${PREFIX}${name}`);
    if (!raw) return getDefaultCollection<T>(name);
    const parsed = JSON.parse(raw) as T[];
    return Array.isArray(parsed) ? parsed : getDefaultCollection<T>(name);
  } catch {
    return getDefaultCollection<T>(name);
  }
}

export function writeLocalCollection<T>(name: LocalCollectionName, items: T[]): void {
  try {
    localStorage.setItem(`${PREFIX}${name}`, JSON.stringify(items));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(DATA_EVENT, { detail: { name } }));
    }
  } catch {
    // ignore quota errors
  }
}

export function upsertLocalItem<T extends { id?: string; uid?: string }>(
  name: LocalCollectionName,
  item: T
): void {
  const key = item.id ?? item.uid;
  const list = readLocalCollection<T>(name);
  const idx = list.findIndex((x) => (x.id ?? x.uid) === key);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...item };
  } else {
    list.unshift(item);
  }
  writeLocalCollection(name, list);
}

export function removeLocalItem<T extends { id?: string; uid?: string }>(
  name: LocalCollectionName,
  id: string
): void {
  const list = readLocalCollection<T>(name).filter((x) => (x.id ?? x.uid) !== id);
  writeLocalCollection(name, list);
}

export function readLocalSettings(): StoreSettings {
  try {
    const raw = localStorage.getItem(`${PREFIX}settings`);
    if (!raw) return DEFAULT_STORE_SETTINGS;
    return { ...DEFAULT_STORE_SETTINGS, ...(JSON.parse(raw) as Partial<StoreSettings>) };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
}

export function writeLocalSettings(settings: StoreSettings): void {
  try {
    localStorage.setItem(`${PREFIX}settings`, JSON.stringify(settings));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(DATA_EVENT, { detail: { name: 'settings' } }));
    }
  } catch {
    // ignore storage errors
  }
}

export function subscribeLocalCollection<T>(
  name: LocalCollectionName,
  cb: (items: T[]) => void
): () => void {
  const handler = (e: Event) => {
    const detail = (e as CustomEvent<{ name: string }>).detail;
    if (!detail || detail.name === name) {
      cb(readLocalCollection<T>(name));
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener(DATA_EVENT, handler);
  }
  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(DATA_EVENT, handler);
    }
  };
}

// Re-export concrete typed helpers for readability
export type LocalFallbackTypes = {
  categories: RivoCategoryItem;
  products: RivoProduct;
  plans: RivoPlan;
  mediaAssets: MediaAsset;
  services: RivoService;
  demoWebsites: DemoWebsiteItem;
  orders: RivoOrder;
  payments: PaymentTransaction;
  paymentMethods: PaymentMethod;
  coupons: CouponItem;
  reviews: ReviewItem;
  supportTickets: SupportTicket;
  supportMessages: SupportMessage;
  inquiries: CustomerInquiry;
  banners: PromoBanner;
  users: UserProfile;
  adminLogs: AdminLogEntry;
  gamingCategories: GamingCategory;
  gamingProducts: GamingListing;
  gamingProductImages: GamingProductImage;
  gamingOrders: GamingOrder;
  gamingPayments: GamingPayment;
};
