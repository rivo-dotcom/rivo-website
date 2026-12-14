export type GamingCategorySlug = 'free-fire-ids' | 'bgmi-ids' | 'mobile-gaming-ids' | string;

export type GamingListingStatus = 'available' | 'reserved' | 'sold';

export type GamingOrderStatus =
  | 'Pending'
  | 'Payment Verified'
  | 'Delivered'
  | 'Failed'
  | 'Cancelled';

export type GamingPaymentStatus =
  | 'Pending'
  | 'Verification Pending'
  | 'Paid'
  | 'Failed'
  | 'Refunded';

export type GamingPaymentMethodOption =
  | 'UPI'
  | 'Google Pay'
  | 'PhonePe'
  | 'Paytm'
  | 'Debit Card'
  | 'Credit Card'
  | 'Netbanking / Other';

export const GAMING_PAYMENT_METHOD_OPTIONS: GamingPaymentMethodOption[] = [
  'UPI',
  'Google Pay',
  'PhonePe',
  'Paytm',
  'Debit Card',
  'Credit Card',
  'Netbanking / Other',
];

export interface GamingCategory {
  id: string;
  name: string;
  slug: GamingCategorySlug;
  tagline: string;
  description: string;
  imageUrl: string;
  accentColor: 'sky' | 'amber' | 'violet';
  active: boolean;
  sortOrder: number;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface GamingAccountDetail {
  label: string;
  value: string;
}

export interface GamingProductImage {
  id: string;
  listingId: string;
  url: string;
  caption?: string;
  sortOrder: number;
  createdAtMs?: number;
}

export interface GamingListing {
  id: string;
  categorySlug: GamingCategorySlug;
  categoryName: string;
  title: string;
  description: string;
  regularPriceInr: number;
  priceInr: number; // Effective selling / discounted price
  accountDetails: GamingAccountDetail[];
  includedItems: string[];
  coverImageUrl: string;
  galleryThumbnails: string[];
  photoCount: number;
  status: GamingListingStatus;
  featured: boolean;
  active: boolean;
  hasEncryptedDelivery: boolean;
  legalTransferAttested: boolean;
  reservedByUid?: string;
  reservedUntilMs?: number;
  soldToUid?: string;
  soldOrderId?: string;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface EncryptedDeliveryEnvelope {
  ciphertext: string;
  iv: string;
  authTag: string;
  algorithm: 'aes-256-gcm';
  keyVersion: number;
}

export interface GamingDeliveryVault {
  id: string; // Matches listingId
  listingId: string;
  listingTitle: string;
  orderId: string;
  orderCode: string;
  buyerUid: string;
  released: boolean;
  deliveryGrantToken: string;
  encryptedPayload: EncryptedDeliveryEnvelope;
  deliveryInstructions: string;
  legalTransferNote: string;
  viewCount: number;
  lastAccessedAtMs?: number;
  createdAtMs?: number;
  updatedAtMs?: number;
}

export interface DecryptedGamingDelivery {
  accountIdentifier: string;
  accessCredential: string;
  recoveryNotes: string;
  transferSteps: string;
  additionalDetails?: string;
}

export interface GamingOrder {
  id: string;
  orderCode: string; // e.g. RIVO-GM-XXXXXX
  receiptNumber: string; // e.g. INV-RIVO-GM-YYYYMMDD-XXXX
  listingId: string;
  listingTitle: string;
  categorySlug: string;
  categoryName: string;
  listingImageUrl: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  regularPriceInr: number;
  priceInr: number;
  discountInr: number;
  totalInr: number;
  paymentMethod: GamingPaymentMethodOption;
  paymentGateway: 'razorpay' | 'upi-manual';
  razorpayOrderId: string;
  razorpayPaymentId: string;
  paymentReference: string;
  paymentStatus: GamingPaymentStatus;
  orderStatus: GamingOrderStatus;
  verifiedByServer: boolean;
  deliveryReleased: boolean;
  deliveryGrantToken: string;
  failureReason?: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface GamingPayment {
  id: string;
  orderId: string;
  orderCode: string;
  receiptNumber: string;
  listingId: string;
  listingTitle: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  amountInr: number;
  paymentMethod: GamingPaymentMethodOption;
  gateway: 'razorpay' | 'upi-manual';
  razorpayOrderId: string;
  razorpayPaymentId: string;
  signatureVerified: boolean;
  webhookVerified: boolean;
  status: GamingPaymentStatus;
  adminNote: string;
  createdAtMs: number;
  updatedAtMs: number;
}
