export type RivoCategory =
  | 'Websites'
  | 'IDs'
  | 'UGC Ads'
  | 'Faceless Videos'
  | 'Plugins'
  | 'Logos'
  | 'Gaming Equipment'
  | 'Prompts';

export const RIVO_CATEGORIES: RivoCategory[] = [
  'Websites',
  'IDs',
  'UGC Ads',
  'Faceless Videos',
  'Plugins',
  'Logos',
  'Gaming Equipment',
  'Prompts',
];

export type ItemType = 'digital' | 'physical';

export type OrderStatus =
  | 'Pending'
  | 'In Progress'
  | 'Completed'
  | 'Shipped'
  | 'Cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'In Progress',
  'Completed',
  'Shipped',
  'Cancelled',
];

export type PaymentMethodType = 'upi' | 'bank' | 'link' | 'cod' | 'custom';
export type OrderPaymentType = PaymentMethodType | 'manual';

export type PaymentStatus = 'Unpaid' | 'Verification Pending' | 'Paid' | 'Refunded';

export const PAYMENT_STATUSES: PaymentStatus[] = [
  'Unpaid',
  'Verification Pending',
  'Paid',
  'Refunded',
];

export interface PaymentMethod {
  id: string;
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
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface StoreSettings {
  storeName: string;
  heroHeadline: string;
  heroSubtitle: string;
  supportEmail: string;
  whatsappNumber: string;
  announcementText: string;
  showAnnouncement: boolean;
  acceptingOrders: boolean;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'RIVO',
  heroHeadline: 'More than a store for modern creators.',
  heroSubtitle:
    'Order conversion-ready websites, gaming IDs, UGC ads, faceless videos, plugins, logos, and tournament-grade gaming gear—all priced transparently in Indian Rupees.',
  supportEmail: 'aaravojha93@gmail.com',
  whatsappNumber: '',
  announcementText: 'Free insured pan-India shipping on all Rivo gaming equipment.',
  showAnnouncement: false,
  acceptingOrders: true,
};

export interface ProductVariant {
  label: string;
  priceDeltaInr: number;
}

export interface RivoProduct {
  id: string;
  title: string;
  category: RivoCategory;
  itemType: ItemType;
  priceInr: number;
  deliveryEstimate: string;
  summary: string;
  deliverables: string[];
  variants: ProductVariant[];
  imageUrl: string;
  visualKey: string;
  featured: boolean;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string;
  productId: string;
  title: string;
  category: RivoCategory;
  itemType: ItemType;
  variantLabel: string;
  unitPriceInr: number;
  quantity: number;
  imageUrl: string;
  visualKey: string;
  deliveryEstimate: string;
}

export interface OrderItemPayload {
  productId: string;
  title: string;
  category: RivoCategory;
  itemType: ItemType;
  variantLabel: string;
  unitPriceInr: number;
  quantity: number;
}

export interface ProjectBrief {
  brandName: string;
  goals: string;
  referenceUrl: string;
}

export interface ShippingAddress {
  line1: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface RivoOrder {
  id: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItemPayload[];
  totalInr: number;
  hasDigitalItems: boolean;
  hasPhysicalItems: boolean;
  projectBrief: ProjectBrief;
  shippingAddress: ShippingAddress;
  paymentMethodName: string;
  paymentMethodType: OrderPaymentType;
  paymentReference: string;
  paymentStatus: PaymentStatus;
  status: OrderStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatInr(amount: number): string {
  return inrFormatter.format(Math.round(amount));
}
