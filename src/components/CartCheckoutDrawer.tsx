import {
  ArrowLeft,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { createCustomerOrder } from '../lib/firebase';
import {
  CartItem,
  formatInr,
  OrderPaymentType,
  PaymentMethod,
  RivoOrder,
  StoreSettings,
} from '../types/rivo';
import { ProductVisual } from './ProductVisual';

type DrawerStep = 'cart' | 'checkout' | 'confirmation';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  paymentMethods: PaymentMethod[];
  storeSettings: StoreSettings;
  onClose: () => void;
  onUpdateQuantity: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

const PAYMENT_TYPE_LABEL: Record<string, string> = {
  upi: 'UPI / QR',
  bank: 'Bank Transfer',
  link: 'Online Payment Link',
  cod: 'Cash on Delivery',
  custom: 'Custom Method',
};

export function CartCheckoutDrawer({
  open,
  items,
  paymentMethods,
  storeSettings,
  onClose,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<DrawerStep>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');

  // Digital brief fields
  const [brandName, setBrandName] = useState('');
  const [goals, setGoals] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');

  // Physical shipping fields
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');

  // Payment fields
  const [selectedMethodId, setSelectedMethodId] = useState<string>('');
  const [paymentReference, setPaymentReference] = useState('');
  const [copiedDetail, setCopiedDetail] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<RivoOrder | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const hasDigitalItems = items.some((i) => i.itemType === 'digital');
  const hasPhysicalItems = items.some((i) => i.itemType === 'physical');
  const subtotalInr = items.reduce((sum, i) => sum + i.unitPriceInr * i.quantity, 0);

  // Sync default payment method selection
  useEffect(() => {
    if (paymentMethods.length > 0) {
      const stillValid = paymentMethods.some((m) => m.id === selectedMethodId);
      if (!stillValid) {
        setSelectedMethodId(paymentMethods[0].id);
      }
    } else {
      setSelectedMethodId('manual-confirm');
    }
  }, [paymentMethods, selectedMethodId]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && items.length === 0 && step === 'checkout') {
      setStep('cart');
    }
  }, [open, items.length, step]);

  if (!open) return null;

  const activePaymentMethod = paymentMethods.find((m) => m.id === selectedMethodId) ?? null;

  const handleClose = () => {
    if (step === 'confirmation') {
      setStep('cart');
      setConfirmedOrder(null);
    }
    setFormError(null);
    onClose();
  };

  const handleCopyText = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedDetail(key);
      window.setTimeout(() => setCopiedDetail(null), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!storeSettings.acceptingOrders) {
      setFormError('Rivo is temporarily paused for new orders. Please check back shortly.');
      return;
    }

    const trimmedName = customerName.trim();
    const trimmedEmail = customerEmail.trim();
    const trimmedPhone = customerPhone.trim();

    if (trimmedName.length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!PHONE_PATTERN.test(trimmedPhone)) {
      setFormError('Please enter a valid phone or WhatsApp number (7–20 digits).');
      return;
    }
    if (hasDigitalItems && goals.trim().length < 5) {
      setFormError('Please share a brief overview of your project goals for digital services.');
      return;
    }
    if (hasPhysicalItems) {
      if (line1.trim().length < 4 || city.trim().length < 2 || stateName.trim().length < 2) {
        setFormError('Please enter your complete shipping address, city, and state.');
        return;
      }
      if (pinCode.trim().length < 6 || pinCode.trim().length > 10) {
        setFormError('Please enter a valid PIN code for shipping.');
        return;
      }
    }

    const paymentMethodName = activePaymentMethod
      ? activePaymentMethod.name
      : 'Confirm on WhatsApp / Email';
    const paymentMethodType: OrderPaymentType = activePaymentMethod
      ? activePaymentMethod.type
      : 'manual';

    setSubmitting(true);
    try {
      const created = await createCustomerOrder({
        customerName: trimmedName,
        customerEmail: trimmedEmail,
        customerPhone: trimmedPhone,
        items: items.map((item) => ({
          productId: item.productId,
          title: item.title,
          category: item.category,
          itemType: item.itemType,
          variantLabel: item.variantLabel,
          unitPriceInr: item.unitPriceInr,
          quantity: item.quantity,
        })),
        projectBrief: hasDigitalItems
          ? {
              brandName: brandName.trim(),
              goals: goals.trim(),
              referenceUrl: referenceUrl.trim(),
            }
          : { brandName: '', goals: '', referenceUrl: '' },
        shippingAddress: hasPhysicalItems
          ? {
              line1: line1.trim(),
              city: city.trim(),
              state: stateName.trim(),
              pinCode: pinCode.trim(),
            }
          : { line1: '', city: '', state: '', pinCode: '' },
        paymentMethodName,
        paymentMethodType,
        paymentReference: paymentReference.trim(),
      });

      setConfirmedOrder(created);
      onClearCart();
      setStep('confirmation');
      setBrandName('');
      setGoals('');
      setReferenceUrl('');
      setLine1('');
      setCity('');
      setStateName('');
      setPinCode('');
      setPaymentReference('');
    } catch (err) {
      console.error('Order submission failed:', err);
      setFormError(
        'Could not place your order right now. Please verify your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!confirmedOrder) return;
    try {
      await navigator.clipboard.writeText(confirmedOrder.orderCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted frames
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart and checkout"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl border-l border-slate-200">
        {/* Drawer Header */}
        <div className="px-6 h-16 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            {step === 'checkout' && (
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setStep('cart');
                }}
                className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-950 transition-colors"
                aria-label="Back to cart"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-lg font-bold text-slate-950">
              {step === 'cart' && `Your Cart (${items.reduce((s, i) => s + i.quantity, 0)})`}
              {step === 'checkout' && 'Checkout & Payment'}
              {step === 'confirmation' && 'Order Confirmed'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close drawer"
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-500 hover:text-slate-950 hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-16">
                  <ShoppingBag className="w-10 h-10 text-slate-300" aria-hidden="true" />
                  <p className="mt-4 font-display text-lg font-semibold text-slate-900">
                    Your cart is empty
                  </p>
                  <p className="mt-1 text-sm text-slate-500 max-w-xs">
                    Browse Rivo websites, IDs, logos, plugins, UGC ads, faceless videos, or gaming
                    gear to get started.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors"
                  >
                    Browse Catalog
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-4 pb-4 border-b border-slate-100 last:border-b-0"
                    >
                      <div className="w-20 h-16 rounded-lg overflow-hidden border border-slate-200 shrink-0 bg-slate-50">
                        <ProductVisual
                          imageUrl={item.imageUrl}
                          visualKey={item.visualKey}
                          title={item.title}
                          category={item.category}
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display text-sm font-semibold text-slate-950 leading-snug">
                            {item.title}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            aria-label={`Remove ${item.title}`}
                            className="p-1 text-slate-400 hover:text-red-600 transition-colors shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="mt-0.5 text-xs text-slate-500">
                          {item.variantLabel} · {item.deliveryEstimate}
                        </p>

                        <div className="mt-3 flex items-center justify-between gap-3">
                          <div className="inline-flex items-center border border-slate-200 rounded-lg">
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.key, -1)}
                              aria-label="Decrease quantity"
                              className="w-8 h-8 inline-flex items-center justify-center text-slate-600 hover:text-slate-950"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-8 text-center text-xs font-semibold tabular-nums text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQuantity(item.key, 1)}
                              aria-label="Increase quantity"
                              className="w-8 h-8 inline-flex items-center justify-center text-slate-600 hover:text-slate-950"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <span className="font-display text-sm font-bold text-slate-950 tabular-nums">
                            {formatInr(item.unitPriceInr * item.quantity)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="rivo-checkout-form" onSubmit={handleSubmitOrder} className="space-y-6">
              {!storeSettings.acceptingOrders && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-900">
                  Orders are currently paused by the store owner. Please reach out to{' '}
                  {storeSettings.supportEmail || 'support'} for assistance.
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800"
                >
                  {formError}
                </div>
              )}

              {/* Contact Details */}
              <div className="space-y-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Contact Information
                </h3>

                <div>
                  <label
                    htmlFor="checkout-name"
                    className="block text-sm font-medium text-slate-800"
                  >
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    maxLength={100}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="checkout-email"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Email Address
                    </label>
                    <input
                      id="checkout-email"
                      type="email"
                      required
                      maxLength={120}
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="checkout-phone"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Phone / WhatsApp
                    </label>
                    <input
                      id="checkout-phone"
                      type="tel"
                      required
                      maxLength={20}
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Conditional Project Brief for Digital Services */}
              {hasDigitalItems && (
                <div className="pt-5 border-t border-slate-200 space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Project Brief (Digital Services)
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Share your brand direction so our team can start immediately.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="brief-brand"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Brand or Channel Name
                    </label>
                    <input
                      id="brief-brand"
                      type="text"
                      maxLength={120}
                      value={brandName}
                      onChange={(e) => setBrandName(e.target.value)}
                      placeholder="e.g. Nova Fit Studio"
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="brief-goals"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Requirements &amp; Style Notes
                    </label>
                    <textarea
                      id="brief-goals"
                      required
                      rows={3}
                      maxLength={1500}
                      value={goals}
                      onChange={(e) => setGoals(e.target.value)}
                      placeholder="Describe your target audience, preferred colors, tone, or key deliverables..."
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none resize-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="brief-ref"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Reference Link (Optional)
                    </label>
                    <input
                      id="brief-ref"
                      type="text"
                      maxLength={300}
                      value={referenceUrl}
                      onChange={(e) => setReferenceUrl(e.target.value)}
                      placeholder="https://instagram.com/yourhandle or inspiration URL"
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* Conditional Shipping Address for Physical Gaming Equipment */}
              {hasPhysicalItems && (
                <div className="pt-5 border-t border-slate-200 space-y-4">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Shipping Address (Gaming Equipment)
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Free insured pan-India courier dispatch on all gaming hardware.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="ship-line1"
                      className="block text-sm font-medium text-slate-800"
                    >
                      Street Address &amp; Landmark
                    </label>
                    <input
                      id="ship-line1"
                      type="text"
                      required
                      maxLength={200}
                      value={line1}
                      onChange={(e) => setLine1(e.target.value)}
                      placeholder="House/Flat No., Street, Area"
                      className="mt-1.5 w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label
                        htmlFor="ship-city"
                        className="block text-sm font-medium text-slate-800"
                      >
                        City
                      </label>
                      <input
                        id="ship-city"
                        type="text"
                        required
                        maxLength={80}
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Mumbai"
                        className="mt-1.5 w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ship-state"
                        className="block text-sm font-medium text-slate-800"
                      >
                        State
                      </label>
                      <input
                        id="ship-state"
                        type="text"
                        required
                        maxLength={80}
                        value={stateName}
                        onChange={(e) => setStateName(e.target.value)}
                        placeholder="Maharashtra"
                        className="mt-1.5 w-full px-3.5 py-2.5 text-sm text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="ship-pin"
                        className="block text-sm font-medium text-slate-800"
                      >
                        PIN Code
                      </label>
                      <input
                        id="ship-pin"
                        type="text"
                        required
                        maxLength={12}
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value)}
                        placeholder="400001"
                        className="mt-1.5 w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Dynamic Payment Method Selection (Controlled from Admin Portal) */}
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Payment Method
                  </h3>
                  <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                    Payable: {formatInr(subtotalInr)}
                  </span>
                </div>

                {paymentMethods.length > 0 ? (
                  <>
                    <div className="space-y-2">
                      {paymentMethods.map((method) => {
                        const isSelected = selectedMethodId === method.id;
                        return (
                          <button
                            key={method.id}
                            type="button"
                            onClick={() => setSelectedMethodId(method.id)}
                            className={`w-full text-left px-4 py-3 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                              isSelected
                                ? 'border-sky-600 bg-sky-50/70'
                                : 'border-slate-200 bg-white hover:border-slate-300'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <CreditCard
                                className={`w-4 h-4 shrink-0 ${
                                  isSelected ? 'text-sky-700' : 'text-slate-400'
                                }`}
                              />
                              <span className="text-sm font-semibold text-slate-950 truncate">
                                {method.name}
                              </span>
                            </div>
                            <span className="text-xs text-slate-500 shrink-0">
                              {PAYMENT_TYPE_LABEL[method.type] || 'Payment'}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Active Payment Method Instructions & QR / Bank / Link Details */}
                    {activePaymentMethod && (
                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-sm">
                        {activePaymentMethod.type === 'upi' && (
                          <>
                            {activePaymentMethod.qrImageUrl && (
                              <div className="flex flex-col items-center p-3 bg-white rounded-lg border border-slate-200">
                                <img
                                  src={activePaymentMethod.qrImageUrl}
                                  alt={`${activePaymentMethod.name} QR Code`}
                                  referrerPolicy="no-referrer"
                                  className="w-44 h-44 object-contain"
                                />
                                <span className="mt-2 text-xs text-slate-500">
                                  Scan with GPay, PhonePe, Paytm, or any UPI app
                                </span>
                              </div>
                            )}

                            {activePaymentMethod.upiId && (
                              <div className="flex items-center justify-between gap-2 p-3 bg-white rounded-lg border border-slate-200">
                                <div className="min-w-0">
                                  <span className="block text-[11px] uppercase tracking-wider text-slate-400">
                                    UPI ID
                                  </span>
                                  <span className="font-mono text-sm font-semibold text-slate-950 break-all">
                                    {activePaymentMethod.upiId}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyText(activePaymentMethod.upiId, 'upi')
                                  }
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-md shrink-0"
                                >
                                  {copiedDetail === 'upi' ? (
                                    <>
                                      <Check className="w-3.5 h-3.5 text-sky-600" />
                                      <span>Copied</span>
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-3.5 h-3.5" />
                                      <span>Copy</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            )}

                            {activePaymentMethod.accountName && (
                              <p className="text-xs text-slate-600">
                                Account Name:{' '}
                                <span className="font-semibold text-slate-900">
                                  {activePaymentMethod.accountName}
                                </span>
                              </p>
                            )}
                          </>
                        )}

                        {activePaymentMethod.type === 'bank' && (
                          <div className="space-y-1.5 text-xs text-slate-700">
                            {activePaymentMethod.bankName && (
                              <div>
                                Bank:{' '}
                                <span className="font-semibold text-slate-950">
                                  {activePaymentMethod.bankName}
                                </span>
                              </div>
                            )}
                            {activePaymentMethod.accountName && (
                              <div>
                                Account Holder:{' '}
                                <span className="font-semibold text-slate-950">
                                  {activePaymentMethod.accountName}
                                </span>
                              </div>
                            )}
                            {activePaymentMethod.accountNumber && (
                              <div className="flex items-center justify-between gap-2">
                                <span>
                                  A/C No:{' '}
                                  <span className="font-mono font-semibold text-slate-950">
                                    {activePaymentMethod.accountNumber}
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCopyText(activePaymentMethod.accountNumber, 'ac')
                                  }
                                  className="text-sky-700 font-semibold hover:underline"
                                >
                                  {copiedDetail === 'ac' ? 'Copied' : 'Copy'}
                                </button>
                              </div>
                            )}
                            {activePaymentMethod.ifscCode && (
                              <div>
                                IFSC:{' '}
                                <span className="font-mono font-semibold text-slate-950">
                                  {activePaymentMethod.ifscCode}
                                </span>
                              </div>
                            )}
                          </div>
                        )}

                        {activePaymentMethod.type === 'link' && activePaymentMethod.paymentLink && (
                          <div className="space-y-2">
                            <a
                              href={activePaymentMethod.paymentLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-sky-700 rounded-lg transition-colors"
                            >
                              <span>Pay via {activePaymentMethod.name}</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                            <p className="text-xs text-slate-500">
                              Complete payment in the new tab, then paste your Transaction ID below.
                            </p>
                          </div>
                        )}

                        {activePaymentMethod.instructions && (
                          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-wrap">
                            {activePaymentMethod.instructions}
                          </p>
                        )}

                        {activePaymentMethod.type !== 'cod' && (
                          <div className="pt-2">
                            <label
                              htmlFor="payment-ref"
                              className="block text-xs font-semibold text-slate-700"
                            >
                              UTR / Transaction Reference ID (Optional)
                            </label>
                            <input
                              id="payment-ref"
                              type="text"
                              maxLength={120}
                              value={paymentReference}
                              onChange={(e) => setPaymentReference(e.target.value)}
                              placeholder="Enter 12-digit UTR or payment reference if already paid"
                              className="mt-1 w-full px-3 py-2 text-xs font-mono bg-white border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 leading-relaxed">
                    Submit your order now—our team will send you a direct UPI / payment link on
                    WhatsApp or email to confirm your booking.
                  </div>
                )}
              </div>

              {/* Compact Order Summary */}
              <div className="pt-5 border-t border-slate-200">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Order Summary
                </h3>
                <ul className="mt-3 space-y-2 text-sm">
                  {items.map((item) => (
                    <li key={item.key} className="flex justify-between gap-4 text-slate-700">
                      <span className="truncate">
                        {item.quantity} × {item.title} ({item.variantLabel})
                      </span>
                      <span className="font-semibold tabular-nums shrink-0 text-slate-950">
                        {formatInr(item.unitPriceInr * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </form>
          )}

          {step === 'confirmation' && confirmedOrder && (
            <div className="py-4 space-y-6">
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-700">
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Order Received</span>
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-slate-950">
                  Thank you, {confirmedOrder.customerName}
                </h3>
                <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                  Your Rivo order is saved and queued for review. We will reach out shortly via
                  WhatsApp or email ({confirmedOrder.customerEmail}) to confirm next steps.
                </p>

                <div className="mt-4 pt-4 border-t border-slate-200 flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-[11px] uppercase tracking-wider text-slate-500">
                      Order Reference
                    </span>
                    <span className="font-mono text-base font-semibold text-slate-950">
                      {confirmedOrder.orderCode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-sky-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy ID</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                  <span>Payment: {confirmedOrder.paymentMethodName}</span>
                  <span className="font-semibold text-slate-900">
                    {confirmedOrder.paymentStatus}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Itemized Receipt
                </h4>
                <ul className="mt-3 divide-y divide-slate-100 border-t border-b border-slate-200">
                  {confirmedOrder.items.map((item, idx) => (
                    <li
                      key={`${item.productId}-${idx}`}
                      className="py-3 flex justify-between gap-3 text-sm"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{item.title}</div>
                        <div className="text-xs text-slate-500">
                          {item.variantLabel} · Qty {item.quantity}
                        </div>
                      </div>
                      <span className="font-semibold tabular-nums text-slate-950 shrink-0">
                        {formatInr(item.unitPriceInr * item.quantity)}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex items-center justify-between text-base font-bold text-slate-950">
                  <span>Total (INR)</span>
                  <span className="font-display tabular-nums">
                    {formatInr(confirmedOrder.totalInr)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="px-6 py-5 border-t border-slate-200 bg-slate-50/70 shrink-0">
          {step === 'cart' && items.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium text-slate-600">Subtotal (INR)</span>
                  <span className="block text-xs text-slate-500">
                    {hasPhysicalItems
                      ? 'Includes free pan-India shipping'
                      : 'Direct digital delivery included'}
                  </span>
                </div>
                <span className="font-display text-xl font-bold text-slate-950 tabular-nums">
                  {formatInr(subtotalInr)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 px-5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors min-h-[46px]"
              >
                Proceed to Checkout
              </button>
            </div>
          )}

          {step === 'checkout' && (
            <button
              type="submit"
              form="rivo-checkout-form"
              disabled={submitting || !storeSettings.acceptingOrders}
              className="w-full py-3 px-5 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-60 rounded-lg transition-colors min-h-[46px]"
            >
              {submitting ? 'Submitting Order...' : `Place Order — ${formatInr(subtotalInr)}`}
            </button>
          )}

          {step === 'confirmation' && (
            <button
              type="button"
              onClick={handleClose}
              className="w-full py-3 px-5 text-sm font-semibold text-white bg-slate-950 hover:bg-sky-700 rounded-lg transition-colors min-h-[46px]"
            >
              Continue Browsing Rivo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
