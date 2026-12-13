import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  MessageCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { createCustomerOrder } from '../lib/firebase';
import {
  buildWhatsAppLink,
  CartItem,
  CouponItem,
  formatInr,
  OrderPaymentType,
  PaymentMethod,
  RivoOrder,
  StoreSettings,
  UserProfile,
} from '../types/rivo';
import { ProductVisual } from './ProductVisual';

interface CartCheckoutDrawerProps {
  open: boolean;
  items: CartItem[];
  paymentMethods: PaymentMethod[];
  coupons: CouponItem[];
  settings: StoreSettings;
  userProfile: UserProfile | null;
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveItem: (key: string) => void;
  onClearCart: () => void;
  onNavigate: (path: string) => void;
}

export const CartCheckoutDrawer: React.FC<CartCheckoutDrawerProps> = ({
  open,
  items,
  paymentMethods,
  coupons,
  settings,
  userProfile,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onNavigate,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'confirmed'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [brandName, setBrandName] = useState('');
  const [goals, setGoals] = useState('');
  const [referenceUrl, setReferenceUrl] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<CouponItem | null>(null);
  const [couponError, setCouponError] = useState('');

  const [selectedMethodId, setSelectedMethodId] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [copiedKey, setCopiedKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<RivoOrder | null>(null);

  useEffect(() => {
    if (userProfile) {
      setCustomerName((prev) => prev || userProfile.displayName);
      setCustomerEmail((prev) => prev || userProfile.email);
      setCustomerPhone((prev) => prev || userProfile.phone);
      setLine1((prev) => prev || userProfile.address);
      setCity((prev) => prev || userProfile.city);
      setStateName((prev) => prev || userProfile.state);
      setPinCode((prev) => prev || userProfile.pinCode);
    }
  }, [userProfile]);

  useEffect(() => {
    if (!selectedMethodId && paymentMethods.length > 0) {
      setSelectedMethodId(paymentMethods[0].id);
    }
  }, [paymentMethods, selectedMethodId]);

  const subtotalInr = useMemo(
    () => items.reduce((sum, item) => sum + item.unitPriceInr * item.quantity, 0),
    [items]
  );

  const discountInr = useMemo(() => {
    if (!appliedCoupon || subtotalInr < appliedCoupon.minOrderInr) return 0;
    if (appliedCoupon.discountType === 'flat') {
      return Math.min(subtotalInr - 1, appliedCoupon.discountValue);
    }
    return Math.min(subtotalInr - 1, Math.round((subtotalInr * appliedCoupon.discountValue) / 100));
  }, [appliedCoupon, subtotalInr]);

  const totalInr = Math.max(0, subtotalInr - discountInr);
  const hasPhysical = items.some((i) => i.itemType === 'physical');
  const hasDigital = items.some((i) => i.itemType !== 'physical');
  const activeMethod = paymentMethods.find((m) => m.id === selectedMethodId) || paymentMethods[0];

  if (!open) return null;

  const handleApplyCoupon = () => {
    setCouponError('');
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    const match = coupons.find((c) => c.active && c.code.toUpperCase() === code);
    if (!match) {
      setCouponError('Invalid or expired coupon code.');
      setAppliedCoupon(null);
      return;
    }
    if (subtotalInr < match.minOrderInr) {
      setCouponError(`Minimum order of ${formatInr(match.minOrderInr)} required for ${match.code}.`);
      setAppliedCoupon(null);
      return;
    }
    setAppliedCoupon(match);
  };

  const copyText = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!settings.acceptingOrders) {
      setErrorMsg('New orders are temporarily paused by the store owner. Please contact us on WhatsApp.');
      return;
    }

    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (customerPhone.trim().length < 7) {
      setErrorMsg('Please enter a valid phone / WhatsApp number.');
      return;
    }
    if (hasPhysical && (!line1.trim() || !city.trim() || !pinCode.trim())) {
      setErrorMsg('Please complete your shipping address for physical gaming hardware.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await createCustomerOrder({
        customerName,
        customerEmail,
        customerPhone,
        items: items.map((i) => ({
          productId: i.productId,
          title: i.title,
          category: i.category,
          itemType: i.itemType,
          variantLabel: i.variantLabel,
          unitPriceInr: i.unitPriceInr,
          quantity: i.quantity,
        })),
        couponCode: appliedCoupon?.code || '',
        discountInr,
        projectBrief: { brandName, goals, referenceUrl },
        shippingAddress: { line1, city, state: stateName, pinCode },
        paymentMethodName: activeMethod?.name || 'Manual UPI / Bank',
        paymentMethodType: (activeMethod?.type as OrderPaymentType) || 'manual',
        paymentReference,
      });

      setConfirmedOrder(order);
      onClearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setPaymentReference('');
      setStep('confirmed');
    } catch {
      setErrorMsg('Could not submit your order right now. Please check your details and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const closeAll = () => {
    if (step === 'confirmed') setStep('cart');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart and Checkout"
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-800 bg-[#0B1426] text-slate-100 shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-[#070D19] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-sky-400" />
            <h2 className="font-display text-lg font-bold text-white">
              {step === 'cart' && `Your Cart (${items.reduce((a, b) => a + b.quantity, 0)})`}
              {step === 'checkout' && 'Secure Checkout'}
              {step === 'confirmed' && 'Order Confirmed'}
            </h2>
          </div>
          <button
            type="button"
            onClick={closeAll}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {step === 'cart' && (
            <>
              {items.length === 0 ? (
                <div className="py-16 text-center">
                  <ShoppingBag className="mx-auto h-10 w-10 text-slate-600" />
                  <p className="mt-4 font-display text-lg font-bold text-white">
                    Your cart is empty
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    Add gaming gear, ₹2,000 demo websites, or creative service packs to begin.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      closeAll();
                      onNavigate('/products');
                    }}
                    className="mt-5 rounded-lg bg-sky-500 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-sky-400"
                  >
                    Explore Products
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.key}
                      className="flex gap-3.5 rounded-xl border border-slate-800 bg-[#0E172A] p-3"
                    >
                      <div className="h-18 w-20 shrink-0 overflow-hidden rounded-lg bg-slate-950">
                        <ProductVisual
                          imageUrl={item.imageUrl}
                          visualKey={item.visualKey}
                          title={item.title}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="line-clamp-1 font-display text-sm font-bold text-white">
                            {item.title}
                          </p>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.key)}
                            aria-label="Remove item"
                            className="text-slate-500 hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-400">{item.variantLabel}</p>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="font-mono text-sm font-bold text-sky-400 tabular-nums">
                            {formatInr(item.unitPriceInr * item.quantity)}
                          </span>
                          <div className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-[#070D19] px-1.5 py-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, -1)}
                              aria-label="Decrease quantity"
                              className="p-1 text-slate-300 hover:text-white"
                            >
                              <Minus className="h-3 w-3" />
                            </button>
                            <span className="min-w-5 text-center font-mono text-xs font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.key, 1)}
                              aria-label="Increase quantity"
                              className="p-1 text-slate-300 hover:text-white"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}

                  {/* Coupon Code Box */}
                  <div className="rounded-xl border border-slate-800 bg-[#070D19] p-3.5">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                      <Tag className="h-3.5 w-3.5 text-sky-400" />
                      Have a Discount Coupon?
                    </p>
                    <div className="mt-2 flex gap-2">
                      <input
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter coupon code"
                        className="h-9 flex-1 rounded-lg border border-slate-700 bg-[#0E172A] px-3 font-mono text-xs uppercase text-white focus:border-sky-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        className="rounded-lg bg-slate-800 px-4 text-xs font-bold text-sky-400 hover:bg-slate-700"
                      >
                        Apply
                      </button>
                    </div>
                    {couponError && <p className="mt-1.5 text-xs text-rose-400">{couponError}</p>}
                    {appliedCoupon && (
                      <div className="mt-2 flex items-center justify-between text-xs text-emerald-400">
                        <span>
                          Applied {appliedCoupon.code} (-{formatInr(discountInr)})
                        </span>
                        <button
                          type="button"
                          onClick={() => setAppliedCoupon(null)}
                          className="text-slate-400 hover:text-white"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {step === 'checkout' && (
            <form id="rivo-checkout-form" onSubmit={handlePlaceOrder} className="space-y-5">
              {errorMsg && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
                  {errorMsg}
                </div>
              )}

              {/* Contact Info */}
              <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0E172A] p-4">
                <p className="text-xs font-bold tracking-wider text-sky-400 uppercase">
                  1. Customer Information
                </p>
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Full Name *"
                  className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    required
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email Address *"
                    className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="WhatsApp / Phone *"
                    className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Shipping for Physical Items */}
              {hasPhysical && (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0E172A] p-4">
                  <p className="text-xs font-bold tracking-wider text-sky-400 uppercase">
                    2. Shipping Address (India)
                  </p>
                  <input
                    required
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                    placeholder="House / Street / Area *"
                    className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
                  />
                  <div className="grid grid-cols-3 gap-2.5">
                    <input
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City *"
                      className="h-10 rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
                    />
                    <input
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="State"
                      className="h-10 rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
                    />
                    <input
                      required
                      value={pinCode}
                      onChange={(e) => setPinCode(e.target.value)}
                      placeholder="PIN Code *"
                      className="h-10 rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
                    />
                  </div>
                </div>
              )}

              {/* Digital / Project Brief */}
              {hasDigital && (
                <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0E172A] p-4">
                  <p className="text-xs font-bold tracking-wider text-sky-400 uppercase">
                    Project / Digital Delivery Notes
                  </p>
                  <input
                    value={brandName}
                    onChange={(e) => setBrandName(e.target.value)}
                    placeholder="Brand / Channel / Gamer Tag (optional)"
                    className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
                  />
                  <textarea
                    rows={2}
                    value={goals}
                    onChange={(e) => setGoals(e.target.value)}
                    placeholder="Notes for website customization, gaming ID details, or delivery..."
                    className="w-full rounded-lg border border-slate-700 bg-[#070D19] p-3 text-sm text-white"
                  />
                  <input
                    value={referenceUrl}
                    onChange={(e) => setReferenceUrl(e.target.value)}
                    placeholder="Reference link / Instagram / Logo URL (optional)"
                    className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
                  />
                </div>
              )}

              {/* Payment Method Selector */}
              <div className="space-y-3 rounded-xl border border-slate-800 bg-[#0E172A] p-4">
                <p className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-sky-400 uppercase">
                  <CreditCard className="h-3.5 w-3.5" />
                  Payment Method
                </p>

                <div className="space-y-2">
                  {paymentMethods.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelectedMethodId(m.id)}
                      className={`flex w-full items-center justify-between rounded-lg border p-3 text-left text-xs transition-colors ${
                        activeMethod?.id === m.id
                          ? 'border-sky-400 bg-sky-500/15 text-white'
                          : 'border-slate-700 bg-[#070D19] text-slate-300'
                      }`}
                    >
                      <span className="font-bold">{m.name}</span>
                      <span className="font-mono text-[10px] uppercase text-sky-400">
                        {m.type}
                      </span>
                    </button>
                  ))}
                </div>

                {activeMethod && (
                  <div className="rounded-lg border border-slate-700 bg-[#070D19] p-3.5 text-xs text-slate-300 space-y-2">
                    {activeMethod.upiId && (
                      <div className="flex items-center justify-between gap-2">
                        <span>
                          UPI ID: <strong className="font-mono text-white">{activeMethod.upiId}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText('upi', activeMethod.upiId)}
                          className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] font-semibold text-sky-400"
                        >
                          {copiedKey === 'upi' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                          {copiedKey === 'upi' ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    )}
                    {activeMethod.qrImageUrl && (
                      <div className="pt-1">
                        <img
                          src={activeMethod.qrImageUrl}
                          alt={`${activeMethod.name} QR Code`}
                          referrerPolicy="no-referrer"
                          className="mx-auto h-40 w-40 rounded-lg border border-slate-700 bg-white p-1.5 object-contain"
                        />
                      </div>
                    )}
                    {activeMethod.bankName && activeMethod.type === 'bank' && (
                      <div className="space-y-1 font-mono text-[11px]">
                        <p>Bank: {activeMethod.bankName}</p>
                        {activeMethod.accountName && <p>A/C Name: {activeMethod.accountName}</p>}
                        {activeMethod.accountNumber && <p>A/C No: {activeMethod.accountNumber}</p>}
                        {activeMethod.ifscCode && <p>IFSC: {activeMethod.ifscCode}</p>}
                      </div>
                    )}
                    {activeMethod.instructions && (
                      <p className="text-slate-400">{activeMethod.instructions}</p>
                    )}
                  </div>
                )}

                {activeMethod?.type !== 'cod' && (
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-300">
                      UPI UTR / Transaction ID (Verified manually by RIVO Admin)
                    </label>
                    <input
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      placeholder="Paste 12-digit UTR or Transaction Reference"
                      className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 font-mono text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                    <p className="mt-1 text-[11px] text-slate-400">
                      Submitted references start as <strong>Verification Pending</strong> until confirmed by RIVO.
                    </p>
                  </div>
                )}
              </div>
            </form>
          )}

          {step === 'confirmed' && confirmedOrder && (
            <div className="py-6 text-center">
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-400" />
              <h3 className="mt-4 font-display text-2xl font-extrabold text-white">
                Order Placed!
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                Your order code is{' '}
                <span className="font-mono font-bold text-sky-400">
                  {confirmedOrder.orderCode}
                </span>
              </p>

              <div className="mt-6 space-y-2 rounded-xl border border-slate-800 bg-[#0E172A] p-4 text-left text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Payable</span>
                  <span className="font-mono font-bold text-white tabular-nums">
                    {formatInr(confirmedOrder.totalInr)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Payment Status</span>
                  <span className="font-semibold text-amber-400">
                    {confirmedOrder.paymentStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Order Status</span>
                  <span className="font-semibold text-sky-400">{confirmedOrder.status}</span>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <a
                  href={buildWhatsAppLink(
                    settings.whatsappNumber,
                    `Hello RIVO Support, I just placed order ${confirmedOrder.orderCode} (${formatInr(confirmedOrder.totalInr)}). UTR: ${confirmedOrder.paymentReference || 'Pending'}.`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" />
                  Share Receipt on WhatsApp ({settings.whatsappNumber})
                </a>

                <button
                  type="button"
                  onClick={() => {
                    closeAll();
                    onNavigate('/account');
                  }}
                  className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-slate-700 bg-[#070D19] text-xs font-bold text-white hover:border-sky-400"
                >
                  Track Order in My Account
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        {step !== 'confirmed' && items.length > 0 && (
          <div className="border-t border-slate-800 bg-[#070D19] p-5">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatInr(subtotalInr)}</span>
              </div>
              {discountInr > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Coupon ({appliedCoupon?.code})</span>
                  <span className="font-mono tabular-nums">-{formatInr(discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1.5 text-base font-extrabold text-white">
                <span>Total</span>
                <span className="font-display tabular-nums">{formatInr(totalInr)}</span>
              </div>
            </div>

            {!settings.acceptingOrders ? (
              <div className="mt-4 space-y-2.5 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-center">
                <p className="text-xs font-semibold text-amber-200">
                  New online orders are temporarily paused by the store owner.
                </p>
                <a
                  href={buildWhatsAppLink(
                    settings.whatsappNumber,
                    `Hello RIVO, I would like to inquire about ordering (${items.map((i) => i.title).join(', ')}).`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" />
                  Inquire on WhatsApp ({settings.whatsappNumber})
                </a>
              </div>
            ) : step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="mt-4 h-12 w-full rounded-xl bg-sky-500 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-400"
              >
                Proceed to Checkout →
              </button>
            ) : (
              <div className="mt-4 flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="h-12 rounded-xl border border-slate-700 px-4 text-xs font-bold text-slate-300 hover:text-white"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="rivo-checkout-form"
                  disabled={submitting}
                  className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 text-sm font-bold text-slate-950 transition-colors hover:bg-sky-400 disabled:opacity-60"
                >
                  <ShieldCheck className="h-4.5 w-4.5" />
                  {submitting ? 'Placing Order...' : `Confirm Order · ${formatInr(totalInr)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
