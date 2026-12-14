export type ItemType = 'digital' | 'physical' | 'service';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export const ORDER_STATUSES: OrderStatus[] = [
  'Pending',
  'Confirmed',
  'Processing',
  'Shipped',
  'Delivered',
  'Cancelled',
];

export type PaymentMethodType = 'upi' | 'bank' | 'link' | 'cod' | 'razorpay' | 'custom';
export type OrderPaymentType = PaymentMethodType | 'manual';

export type PaymentStatus =
  | 'Unpaid'
  | 'Verification Pending'
  | 'Paid'
  | 'Rejected'
  | 'Refunded';

export const PAYMENT_STATUSES: PaymentStatus[] = [
  'Unpaid',
  'Verification Pending',
  'Paid',
  'Rejected',
  'Refunded',
];

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';
export const TICKET_STATUSES: TicketStatus[] = ['Open', 'In Progress', 'Resolved', 'Closed'];

export type InquiryStatus = 'New' | 'Replied' | 'Archived';
export const INQUIRY_STATUSES: InquiryStatus[] = ['New', 'Replied', 'Archived'];

export interface RivoCategoryItem {
  id: string;
  name: string;
  slug: string;
  group: 'digital' | 'service' | 'gaming';
  icon?: string;
  tagline: string;
  description: string;
  imageUrl: string;
  highlights: string[];
  active: boolean;
  sortOrder: number;
}

export type PlanTier = 'Basic' | 'Standard' | 'Premium' | 'Custom';

export const PLAN_TIERS: PlanTier[] = ['Basic', 'Standard', 'Premium', 'Custom'];

export interface RivoPlan {
  id: string;
  categoryId?: string;
  categorySlug: string;
  categoryName: string;
  name: string;
  tier: PlanTier;
  description: string;
  regularPriceInr: number;
  priceInr: number;
  billingCycle: string;
  features: string[];
  popular: boolean;
  active: boolean;
  sortOrder: number;
  ctaLabel?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface MediaAsset {
  id: string;
  name: string;
  url: string;
  folder: 'general' | 'category' | 'product' | 'banner' | 'plan';
  altText?: string;
  sizeKb?: number;
  createdAtMs?: number;
}

export interface ProductVariant {
  label: string;
  priceDeltaInr: number;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface RivoProduct {
  id: string;
  title: string;
  category: string;
  categorySlug: string;
  itemType: ItemType;
  regularPriceInr: number;
  priceInr: number; // Effective selling price (discounted price if on sale)
  deliveryEstimate: string;
  summary: string;
  deliverables: string[];
  specifications: ProductSpec[];
  variants: ProductVariant[];
  imageUrl: string;
  galleryImages: string[];
  visualKey: string;
  productUrl?: string;
  stockCount: number; // Physical inventory; -1 for unlimited digital
  digitalDeliveryNote: string;
  rating: number;
  reviewCount: number;
  featured: boolean;
  bestSeller: boolean;
  active: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface RivoService {
  id: string;
  title: string;
  categorySlug: string;
  priceInr: number;
  turnaround: string;
  summary: string;
  deliverables: string[];
  imageUrl: string;
  featured: boolean;
  active: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface DemoWebsiteItem {
  id: string;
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
  createdAtMs?: number;
  updatedAtMs?: number;
}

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

export interface PaymentTransaction {
  id: string;
  orderId: string;
  orderCode: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  amountInr: number;
  methodName: string;
  methodType: OrderPaymentType;
  transactionId: string;
  status: PaymentStatus;
  verifiedBy: string;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CouponItem {
  id: string;
  code: string;
  description: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  minOrderInr: number;
  active: boolean;
  usageCount: number;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface ReviewItem {
  id: string;
  productId: string;
  customerName: string;
  customerRole: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAtMs: number;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  category: string;
  orderCode: string;
  subject: string;
  message: string;
  status: TicketStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface SupportMessage {
  id: string;
  ticketId: string;
  senderRole: 'customer' | 'admin';
  senderName: string;
  message: string;
  createdAtMs: number;
}

export interface CustomerInquiry {
  id: string;
  customerName: string;
  businessName: string;
  contactInfo: string;
  category: string;
  message: string;
  status: InquiryStatus;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PromoBanner {
  id: string;
  placement: 'hero' | 'promo-left' | 'promo-right';
  kicker: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaPath: string;
  imageUrl: string;
  accent: 'sky' | 'violet';
  active: boolean;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  wishlist: string[];
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface AdminRecord {
  uid: string;
  email: string;
  role: 'superadmin' | 'admin';
  addedBy: string;
  createdAtMs: number;
}

export interface AdminLogEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorEmail: string;
  details: string;
  createdAtMs: number;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  heroKicker: string;
  heroHeadline: string;
  heroHighlight: string;
  heroSubtitle: string;
  heroBannerUrl: string;
  featuredHeading: string;
  featuredSubheading: string;
  promoTitle: string;
  promoDetails: string;
  showPromo: boolean;
  supportEmail: string;
  whatsappNumber: string;
  whatsappPrefill: string;
  instagramUrl: string;
  instagramUsername: string;
  instagramDisplayName: string;
  showInstagram: boolean;
  businessAddress: string;
  businessHours: string;
  announcementText: string;
  showAnnouncement: boolean;
  acceptingOrders: boolean;
  razorpayEnabled: boolean;
  freeShippingThresholdInr: number;
}

export const DEFAULT_INSTAGRAM_URL = 'https://www.instagram.com/rivo.studioo/';
export const DEFAULT_INSTAGRAM_USERNAME = '@rivo.studioo';
export const DEFAULT_INSTAGRAM_DISPLAY_NAME = 'RIVO Studio';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'RIVO',
  tagline: 'GEAR BEYOND LIMITS · DIGITAL STUDIO',
  heroKicker: 'Digital Products · Creative Services · Gaming Store',
  heroHeadline: 'PLAY BOLDER. BUILD LOUDER.',
  heroHighlight: 'BOLDER.',
  heroSubtitle:
    'Premium gaming equipment, verified gaming IDs, custom websites, demo storefronts, UGC ads, faceless videos, logos, and digital plugins — built for creators and gamers across India.',
  heroBannerUrl: '/src/assets/images/rivo_dark_hero_esports_1797165503183.jpg',
  featuredHeading: 'Featured Products & Services',
  featuredSubheading:
    'Transparent INR pricing with instant digital delivery and insured pan-India shipping.',
  promoTitle: 'LIMITED TIME OFFER — UP TO 30% OFF CREATOR & GAMING BUNDLES',
  promoDetails: 'Use code RIVO10 at checkout for an extra 10% off orders above ₹1,500.',
  showPromo: true,
  supportEmail: 'aaravojha93@gmail.com',
  whatsappNumber: '+91 7462883981',
  whatsappPrefill: 'Hello RIVO Support, I need help regarding your products or services.',
  instagramUrl: DEFAULT_INSTAGRAM_URL,
  instagramUsername: DEFAULT_INSTAGRAM_USERNAME,
  instagramDisplayName: DEFAULT_INSTAGRAM_DISPLAY_NAME,
  showInstagram: true,
  businessAddress: 'India · Pan-India Digital Studio & Gaming Fulfillment',
  businessHours: 'Mon–Sun, 9:00 AM – 10:00 PM IST',
  announcementText: 'Level Up Your Setup & Brand · Free Pan-India Shipping on Orders Over ₹2,499',
  showAnnouncement: true,
  acceptingOrders: true,
  razorpayEnabled: false,
  freeShippingThresholdInr: 2499,
};

export interface CartItem {
  key: string;
  productId: string;
  title: string;
  category: string;
  itemType: ItemType;
  variantLabel: string;
  unitPriceInr: number;
  regularPriceInr: number;
  quantity: number;
  imageUrl: string;
  visualKey: string;
  deliveryEstimate: string;
}

export interface OrderItemPayload {
  productId: string;
  title: string;
  category: string;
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
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  items: OrderItemPayload[];
  subtotalInr: number;
  couponCode: string;
  discountInr: number;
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
  trackingCode: string;
  digitalDeliveryNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatInr(amount: number): string {
  return inrFormatter.format(Math.round(Number(amount) || 0));
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = (phone || '+917462883981').replace(/[^0-9]/g, '') || '917462883981';
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getSafeInstagramUrl(rawUrl?: string): string {
  const trimmed = (rawUrl || '').trim();
  if (/^https?:\/\/(www\.)?instagram\.com\/[^\s]+/i.test(trimmed)) {
    return trimmed;
  }
  if (/^https?:\/\/[^\s]+/i.test(trimmed)) {
    return trimmed;
  }
  return DEFAULT_INSTAGRAM_URL;
}

export function normalizeInstagramUsername(rawUsername?: string): string {
  const cleaned = (rawUsername || '').trim().replace(/\s+/g, '');
  if (!cleaned) return DEFAULT_INSTAGRAM_USERNAME;
  return cleaned.startsWith('@') ? cleaned : `@${cleaned}`;
}
