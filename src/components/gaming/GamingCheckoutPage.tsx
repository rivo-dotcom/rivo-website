import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  XCircle,
} from 'lucide-react';
import {
  createBackendRazorpayGamingOrder,
  createPendingGamingOrder,
  markGamingOrderFailed,
  releaseGamingListingReservation,
  reserveGamingListingAtomic,
  verifyAndFinalizeGamingRazorpayPayment,
} from '../../lib/gamingFirebase';
import {
  GAMING_PAYMENT_METHOD_OPTIONS,
  GamingListing,
  GamingOrder,
  GamingPaymentMethodOption,
} from '../../types/gaming';
import { formatInr, PaymentMethod, StoreSettings, UserProfile } from '../../types/rivo';
import { GamingInvoiceModal } from './GamingInvoiceModal';

interface RazorpayCheckoutResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (payload: { error?: { description?: string } }) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.Razorpay) return true;
  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface GamingCheckoutPageProps {
  listing: GamingListing | null;
  user: User | null;
  userProfile: UserProfile | null;
  settings: StoreSettings;
  paymentMethods: PaymentMethod[];
  onNavigate: (path: string) => void;
}

export const GamingCheckoutPage: React.FC<GamingCheckoutPageProps> = ({
  listing,
  user,
  userProfile,
  settings,
  paymentMethods,
  onNavigate,
}) => {
  const [gatewayConfig, setGatewayConfig] = useState<{
    loaded: boolean;
    razorpayConfigured: boolean;
    razorpayKeyId: string;
  }>({ loaded: false, razorpayConfigured: false, razorpayKeyId: '' });

  const [customerName, setCustomerName] = useState(
    userProfile?.displayName || user?.displayName || ''
  );
  const [customerEmail, setCustomerEmail] = useState(userProfile?.email || user?.email || '');
  const [customerPhone, setCustomerPhone] = useState(userProfile?.phone || '');
  const [selectedMethod, setSelectedMethod] = useState<GamingPaymentMethodOption>('UPI');
  const [manualUtr, setManualUtr] = useState('');
  const [acceptPolicy, setAcceptPolicy] = useState(true);

  const [phase, setPhase] = useState<
    'checkout' | 'processing' | 'verifying' | 'success' | 'pending-manual' | 'failed'
  >('checkout');
  const [errorMsg, setErrorMsg] = useState('');
  const [completedOrder, setCompletedOrder] = useState<GamingOrder | null>(null);
  const [showInvoice, setShowInvoice] = useState(false);

  const upiMethod = paymentMethods.find((m) => m.type === 'upi' && m.enabled);

  useEffect(() => {
    setCustomerName((prev) => prev || userProfile?.displayName || user?.displayName || '');
    setCustomerEmail((prev) => prev || userProfile?.email || user?.email || '');
    setCustomerPhone((prev) => prev || userProfile?.phone || '');
  }, [user, userProfile]);

  useEffect(() => {
    fetch('/api/gaming/payments/config')
      .then((r) => r.json())
      .then((d: { razorpayConfigured?: boolean; razorpayKeyId?: string }) => {
        setGatewayConfig({
          loaded: true,
          razorpayConfigured: Boolean(d.razorpayConfigured && d.razorpayKeyId),
          razorpayKeyId: String(d.razorpayKeyId || ''),
        });
      })
      .catch(() => {
        setGatewayConfig({ loaded: true, razorpayConfigured: false, razorpayKeyId: '' });
      });
  }, []);

  if (!listing) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 font-display text-2xl font-bold text-slate-950">Listing Unavailable</h1>
        <p className="mt-2 text-xs text-slate-600">
          This gaming listing could not be found. Return to the Gaming Marketplace to browse active deals.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/gaming-marketplace')}
          className="mt-5 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
        >
          Back to Gaming Marketplace
        </button>
      </div>
    );
  }

  // Require authenticated account so digital delivery can be securely locked to buyer UID
  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <Lock className="mx-auto h-10 w-10 text-sky-600" />
          <h1 className="mt-3 font-display text-2xl font-extrabold text-slate-950">
            Sign In Required for Secure Delivery
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Gaming Marketplace purchases are bound to your verified RIVO account so encrypted digital delivery unlocks exclusively in your <strong>My Purchases</strong> vault and no duplicate buyer can claim your item.
          </p>
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => onNavigate('/account')}
              className="rounded-xl bg-slate-950 px-6 py-3 text-xs font-bold text-white hover:bg-sky-600"
            >
              Sign In / Create Account →
            </button>
            <button
              type="button"
              onClick={() => onNavigate(`/gaming-marketplace/item/${listing.id}`)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold text-slate-700 hover:border-sky-600"
            >
              Back to Listing
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isUnavailable =
    listing.status === 'sold' ||
    (listing.status === 'reserved' &&
      listing.reservedByUid !== user.uid &&
      (listing.reservedUntilMs || 0) > Date.now());

  const handleRazorpayCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (customerName.trim().length < 2 || !customerEmail.includes('@') || customerPhone.trim().length < 7) {
      setErrorMsg('Please enter your full name, valid email address, and mobile number.');
      return;
    }
    if (!acceptPolicy) {
      setErrorMsg('Please confirm the authorized transfer & single-quantity digital order terms.');
      return;
    }

    setPhase('processing');
    let pendingOrder: GamingOrder | null = null;

    try {
      // 1. Atomic Firestore transaction lock preventing duplicate purchases
      const reservedListing = await reserveGamingListingAtomic(listing.id, user.uid);

      // 2. Create Pending order in Firestore (NEVER Paid on creation)
      pendingOrder = await createPendingGamingOrder({
        listing: reservedListing,
        userId: user.uid,
        customerName,
        customerEmail,
        customerPhone,
        paymentMethod: selectedMethod,
        paymentGateway: 'razorpay',
      });

      // 3. Initialize real Razorpay order on Express backend
      const rzpOrder = await createBackendRazorpayGamingOrder({
        listingId: reservedListing.id,
        orderId: pendingOrder.id,
        orderCode: pendingOrder.orderCode,
        amountInr: pendingOrder.totalInr,
      });

      // 4. Load Razorpay Checkout SDK
      const sdkLoaded = await loadRazorpayScript();
      if (!sdkLoaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay Checkout SDK. Check your internet connection.');
      }

      const methodPref =
        selectedMethod === 'Debit Card' || selectedMethod === 'Credit Card'
          ? 'card'
          : selectedMethod === 'Netbanking / Other'
            ? 'netbanking'
            : 'upi';

      const orderSnapshot = pendingOrder;
      const rzp = new window.Razorpay({
        key: gatewayConfig.razorpayKeyId,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        name: `${settings.storeName || 'RIVO'} Gaming Marketplace`,
        description: `${reservedListing.title} (${orderSnapshot.orderCode})`,
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: customerName.trim(),
          email: customerEmail.trim(),
          contact: customerPhone.trim(),
          method: methodPref,
        },
        theme: { color: '#0284C7' },
        modal: {
          ondismiss: () => {
            void markGamingOrderFailed(orderSnapshot, 'Payment cancelled before completion.');
            setErrorMsg('Payment window was closed before completing checkout. Reservation released.');
            setPhase('failed');
          },
        },
        handler: async (response: RazorpayCheckoutResponse) => {
          setPhase('verifying');
          try {
            const finalized = await verifyAndFinalizeGamingRazorpayPayment({
              order: orderSnapshot,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            setCompletedOrder(finalized);
            setPhase('success');
          } catch (verifyErr) {
            const reason =
              verifyErr instanceof Error
                ? verifyErr.message
                : 'Backend payment verification failed.';
            await markGamingOrderFailed(orderSnapshot, reason);
            setErrorMsg(reason);
            setPhase('failed');
          }
        },
      });

      rzp.on('payment.failed', (failurePayload) => {
        const desc =
          failurePayload?.error?.description || 'Payment failed at the gateway. No charges finalized.';
        void markGamingOrderFailed(orderSnapshot, desc);
        setErrorMsg(desc);
        setPhase('failed');
      });

      rzp.open();
    } catch (err) {
      if (pendingOrder) {
        await markGamingOrderFailed(
          pendingOrder,
          err instanceof Error ? err.message : 'Checkout initialization failed.'
        );
      } else {
        await releaseGamingListingReservation(listing.id, user.uid);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Could not start payment checkout.');
      setPhase('failed');
    }
  };

  // Manual UPI / GPay / PhonePe / Paytm fallback ONLY when Razorpay keys are not yet configured
  // NEVER marks paid automatically — strictly requires authenticated Admin verification
  const handleManualUpiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (customerName.trim().length < 2 || !customerEmail.includes('@') || customerPhone.trim().length < 7) {
      setErrorMsg('Please enter your name, email, and phone number.');
      return;
    }
    if (manualUtr.trim().length < 8) {
      setErrorMsg('Enter your valid 12-digit UPI UTR / transaction reference number.');
      return;
    }

    setPhase('processing');
    try {
      const reservedListing = await reserveGamingListingAtomic(listing.id, user.uid);
      const order = await createPendingGamingOrder({
        listing: reservedListing,
        userId: user.uid,
        customerName,
        customerEmail,
        customerPhone,
        paymentMethod: selectedMethod,
        paymentGateway: 'upi-manual',
        paymentReference: manualUtr.trim(),
      });
      setCompletedOrder(order);
      setPhase('pending-manual');
    } catch (err) {
      await releaseGamingListingReservation(listing.id, user.uid);
      setErrorMsg(err instanceof Error ? err.message : 'Could not reserve listing.');
      setPhase('failed');
    }
  };

  // =========================================================================
  // PAYMENT SUCCESS PAGE (Server-Verified Payment + Automatic Delivery + Invoice)
  // =========================================================================
  if (phase === 'success' && completedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-emerald-200 bg-white p-7 shadow-sm sm:p-9">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <p className="mt-4 text-xs font-bold tracking-[0.2em] text-emerald-700 uppercase">
              Payment Verified &amp; Order Confirmed
            </p>
            <h1 className="mt-1 font-display text-3xl font-black text-slate-950">
              Purchase Complete
            </h1>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-600">
              Your Razorpay payment was cryptographically verified on our server. This listing is now locked exclusively to your account and your encrypted digital delivery is ready in <strong>My Purchases</strong>.
            </p>
          </div>

          <div className="mt-7 grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
            <div>
              <p className="text-slate-500">Order ID</p>
              <p className="font-mono font-bold text-slate-950">{completedOrder.orderCode}</p>
            </div>
            <div>
              <p className="text-slate-500">Invoice / Receipt</p>
              <p className="font-mono font-bold text-sky-700">{completedOrder.receiptNumber}</p>
            </div>
            <div>
              <p className="text-slate-500">Razorpay Payment ID</p>
              <p className="font-mono font-bold text-slate-900">{completedOrder.razorpayPaymentId}</p>
            </div>
            <div>
              <p className="text-slate-500">Total Paid</p>
              <p className="font-display text-base font-black text-slate-950 tabular-nums">
                {formatInr(completedOrder.totalInr)}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => onNavigate('/account?tab=gaming-purchases')}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-950 py-3.5 text-xs font-extrabold text-white hover:bg-sky-600"
            >
              <Lock className="h-4 w-4" />
              Access Secure Delivery in My Purchases
            </button>
            <button
              type="button"
              onClick={() => setShowInvoice(true)}
              className="flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-xs font-bold text-slate-800 hover:border-sky-600 hover:text-sky-700"
            >
              <FileText className="h-4 w-4" />
              View / Print Invoice
            </button>
          </div>
        </div>

        {showInvoice && (
          <GamingInvoiceModal
            order={completedOrder}
            settings={settings}
            onClose={() => setShowInvoice(false)}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // ADMIN-VERIFICATION PENDING PAGE (When Razorpay is not yet configured)
  // =========================================================================
  if (phase === 'pending-manual' && completedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="rounded-2xl border border-amber-200 bg-white p-7 shadow-sm sm:p-9">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
              <ShieldCheck className="h-8 w-8" />
            </div>
            <p className="mt-4 text-xs font-bold tracking-[0.2em] text-amber-700 uppercase">
              Listing Reserved · Awaiting Verification
            </p>
            <h1 className="mt-1 font-display text-2xl font-black text-slate-950">
              Order {completedOrder.orderCode} Submitted
            </h1>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-slate-600">
              Your single-quantity listing has been reserved to prevent duplicate purchases. Because orders are never marked paid from the frontend alone, your encrypted delivery will unlock in <strong>My Purchases</strong> as soon as our admin verifies UTR <span className="font-mono font-bold text-slate-900">{completedOrder.paymentReference}</span>.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => onNavigate('/account?tab=gaming-purchases')}
              className="rounded-xl bg-slate-950 px-6 py-3 text-xs font-bold text-white hover:bg-sky-600"
            >
              Track in My Purchases →
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/gaming-marketplace')}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold text-slate-700"
            >
              Back to Gaming Marketplace
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // PAYMENT FAILURE PAGE
  // =========================================================================
  if (phase === 'failed') {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-rose-200 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <XCircle className="h-8 w-8" />
          </div>
          <p className="mt-4 text-xs font-bold tracking-[0.2em] text-rose-600 uppercase">
            Payment Not Completed
          </p>
          <h1 className="mt-1 font-display text-2xl font-black text-slate-950">
            Transaction Could Not Be Verified
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            {errorMsg || 'Your payment was cancelled or declined. Your listing reservation has been released.'}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setPhase('checkout');
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-6 py-3 text-xs font-bold text-white hover:bg-sky-600"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Payment
            </button>
            <button
              type="button"
              onClick={() => onNavigate(`/gaming-marketplace/item/${listing.id}`)}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-xs font-bold text-slate-700"
            >
              Return to Listing
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // MAIN DEDICATED GAMING CHECKOUT FORM
  // =========================================================================
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        type="button"
        onClick={() => onNavigate(`/gaming-marketplace/item/${listing.id}`)}
        className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-700 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Listing Details
      </button>

      <div className="mt-4 grid gap-8 lg:grid-cols-12">
        {/* Left: Checkout Form */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:p-7">
            <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">
              Dedicated Gaming Marketplace Checkout
            </p>
            <h1 className="mt-1 font-display text-2xl font-black text-slate-950">
              Secure Indian Payment &amp; Delivery
            </h1>

            {isUnavailable && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700">
                This single-quantity listing is currently {listing.status}. Duplicate purchases are blocked automatically.
              </div>
            )}

            {errorMsg && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            <form
              onSubmit={
                gatewayConfig.razorpayConfigured ? handleRazorpayCheckout : handleManualUpiSubmit
              }
              className="mt-6 space-y-5"
            >
              {/* Buyer Details */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Full Name *
                  </label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Your full name"
                    className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    WhatsApp / Mobile Number *
                  </label>
                  <input
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-11 w-full rounded-lg border border-slate-300 px-3.5 font-mono text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Account Email (Delivery &amp; Receipt Linked) *
                </label>
                <input
                  required
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="h-11 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                />
              </div>

              {/* Payment Method Options */}
              <div>
                <label className="mb-2 block text-xs font-bold tracking-wider text-slate-700 uppercase">
                  Choose Indian Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {GAMING_PAYMENT_METHOD_OPTIONS.map((method) => {
                    const active = selectedMethod === method;
                    const isCard = method.includes('Card');
                    return (
                      <button
                        key={method}
                        type="button"
                        onClick={() => setSelectedMethod(method)}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition-colors ${
                          active
                            ? 'border-sky-600 bg-sky-50 text-sky-800'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {isCard ? (
                          <CreditCard className="h-4 w-4 shrink-0 text-sky-600" />
                        ) : (
                          <Smartphone className="h-4 w-4 shrink-0 text-sky-600" />
                        )}
                        <span className="truncate">{method}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gateway Status / Real Razorpay vs Admin-Verified Manual UPI */}
              {gatewayConfig.loaded && gatewayConfig.razorpayConfigured ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900">
                  <p className="font-bold">
                    Razorpay Secure Indian Gateway Active ({selectedMethod})
                  </p>
                  <p className="mt-1 leading-relaxed text-emerald-800">
                    Clicking pay opens Razorpay&apos;s official encrypted checkout supporting UPI, Google Pay, PhonePe, Paytm, Debit/Credit Cards, and Netbanking. Delivery unlocks automatically after server-side signature verification.
                  </p>
                </div>
              ) : gatewayConfig.loaded ? (
                <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/80 p-4 text-xs text-slate-800">
                  <p className="font-bold text-amber-900">
                    Instant Razorpay Keys Not Configured Yet — Admin-Verified UPI Checkout
                  </p>
                  <p className="leading-relaxed text-amber-900/90">
                    Add <code className="font-mono font-bold">RAZORPAY_KEY_ID</code> &amp;{' '}
                    <code className="font-mono font-bold">RAZORPAY_KEY_SECRET</code> in server environment variables for instant automatic Razorpay checkout. Or pay via UPI ({upiMethod?.upiId || 'rivo@upi'}) and submit your 12-digit UTR below for Admin verification &amp; encrypted release:
                  </p>
                  <input
                    required
                    value={manualUtr}
                    onChange={(e) => setManualUtr(e.target.value)}
                    placeholder="Enter 12-digit UPI UTR / Reference Number *"
                    className="h-10 w-full rounded-lg border border-amber-300 bg-white px-3 font-mono text-xs text-slate-950 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              ) : null}

              <label className="flex items-start gap-2.5 text-xs text-slate-600">
                <input
                  type="checkbox"
                  checked={acceptPolicy}
                  onChange={(e) => setAcceptPolicy(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I understand this is a single-quantity digital gaming item, payment is verified on the server before release, and encrypted delivery details will appear securely in my RIVO Account → My Purchases.
                </span>
              </label>

              <button
                type="submit"
                disabled={isUnavailable || phase === 'processing' || phase === 'verifying'}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 py-3.5 text-sm font-extrabold text-white transition-colors hover:bg-sky-600 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                {phase === 'processing'
                  ? 'Locking Listing & Initializing Payment...'
                  : phase === 'verifying'
                    ? 'Verifying Payment Signature on Server...'
                    : gatewayConfig.razorpayConfigured
                      ? `Pay ${formatInr(listing.priceInr)} Securely via Razorpay`
                      : `Reserve Listing & Submit Verified UPI (${formatInr(listing.priceInr)})`}
              </button>
            </form>
          </div>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <h2 className="font-display text-base font-bold text-slate-950">Order Summary</h2>
            <div className="mt-4 flex gap-3.5">
              <img
                src={listing.coverImageUrl}
                alt={listing.title}
                referrerPolicy="no-referrer"
                className="h-20 w-24 shrink-0 rounded-xl border border-slate-200 object-cover"
              />
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-sky-700 uppercase">
                  {listing.categoryName}
                </p>
                <p className="mt-0.5 font-display text-sm font-extrabold text-slate-950 line-clamp-2">
                  {listing.title}
                </p>
                <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                  Single-Quantity · Exclusive Ownership
                </p>
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-slate-200 pt-4 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Regular Price</span>
                <span className="font-mono tabular-nums">{formatInr(listing.regularPriceInr)}</span>
              </div>
              {listing.regularPriceInr > listing.priceInr && (
                <div className="flex justify-between text-emerald-700">
                  <span>Marketplace Discount</span>
                  <span className="font-mono tabular-nums">
                    − {formatInr(listing.regularPriceInr - listing.priceInr)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-black text-slate-950">
                <span>Total Payable</span>
                <span className="font-mono tabular-nums">{formatInr(listing.priceInr)}</span>
              </div>
            </div>

            <div className="mt-5 space-y-2 rounded-xl border border-slate-200 bg-white p-4 text-[11px] text-slate-600">
              <p className="flex items-center gap-1.5 font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-sky-600" />
                Protected Checkout Guarantees
              </p>
              <p>• Atomic database reservation blocks duplicate purchases.</p>
              <p>• Server-side HMAC-SHA256 + Razorpay API payment verification.</p>
              <p>• Official printable INR receipt generated upon verification.</p>
              <p>• AES-256-GCM encrypted credentials unlocked only to your login.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
