import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  FileText,
  Gamepad2,
  Heart,
  LifeBuoy,
  Lock,
  LogOut,
  Package,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  fetchCustomerOrders,
  fetchCustomerPayments,
  fetchCustomerTickets,
  registerCustomerWithEmail,
  saveUserProfile,
  sendAdminResetPassword,
  signInWithEmail,
  signInWithGoogle,
  signOutUser,
} from '../../lib/firebase';
import {
  decryptVerifiedGamingDelivery,
  fetchCustomerGamingDeliveries,
  fetchCustomerGamingOrders,
} from '../../lib/gamingFirebase';
import {
  DecryptedGamingDelivery,
  GamingDeliveryVault,
  GamingOrder,
} from '../../types/gaming';
import {
  DEFAULT_STORE_SETTINGS,
  formatInr,
  PaymentTransaction,
  RivoOrder,
  RivoProduct,
  StoreSettings,
  SupportTicket,
  UserProfile,
} from '../../types/rivo';
import { GamingInvoiceModal } from '../gaming/GamingInvoiceModal';

interface CustomerAccountPageProps {
  user: User | null;
  profile: UserProfile | null;
  products: RivoProduct[];
  settings?: StoreSettings;
  initialTab?: string;
  wishlistIds: string[];
  isAdmin?: boolean;
  onToggleWishlist: (productId: string) => void;
  onQuickAddProduct: (product: RivoProduct) => void;
  onProfileSaved: (updated: UserProfile) => void;
  onNavigate: (path: string) => void;
}

const ORDER_STEPS = ['Pending', 'Confirmed', 'Processing', 'Shipped', 'Delivered'];

export const CustomerAccountPage: React.FC<CustomerAccountPageProps> = ({
  user,
  profile,
  products,
  settings = DEFAULT_STORE_SETTINGS,
  initialTab = '',
  wishlistIds,
  isAdmin = false,
  onToggleWishlist,
  onQuickAddProduct,
  onProfileSaved,
  onNavigate,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'reset'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authInfo, setAuthInfo] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [tab, setTab] = useState<
    'gaming-purchases' | 'orders' | 'payments' | 'wishlist' | 'tickets' | 'profile'
  >(() => {
    if (initialTab === 'gaming-purchases') return 'gaming-purchases';
    if (initialTab === 'wishlist') return 'wishlist';
    if (initialTab === 'payments') return 'payments';
    if (initialTab === 'tickets') return 'tickets';
    if (initialTab === 'profile') return 'profile';
    return 'orders';
  });
  const [orders, setOrders] = useState<RivoOrder[]>([]);
  const [gamingOrders, setGamingOrders] = useState<GamingOrder[]>([]);
  const [gamingDeliveries, setGamingDeliveries] = useState<GamingDeliveryVault[]>([]);
  const [revealedDeliveries, setRevealedDeliveries] = useState<
    Record<string, DecryptedGamingDelivery>
  >({});
  const [decryptingId, setDecryptingId] = useState<string | null>(null);
  const [decryptError, setDecryptError] = useState<Record<string, string>>({});
  const [copiedField, setCopiedField] = useState('');
  const [invoiceOrder, setInvoiceOrder] = useState<GamingOrder | null>(null);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (initialTab === 'gaming-purchases') setTab('gaming-purchases');
    else if (initialTab === 'wishlist') setTab('wishlist');
  }, [initialTab]);

  const [editProfile, setEditProfile] = useState<UserProfile>({
    uid: '',
    displayName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
    wishlist: [],
  });
  const [profileSavedMsg, setProfileSavedMsg] = useState('');

  useEffect(() => {
    if (profile) setEditProfile(profile);
  }, [profile]);

  useEffect(() => {
    if (!user) {
      setOrders([]);
      setGamingOrders([]);
      setGamingDeliveries([]);
      setRevealedDeliveries({});
      setPayments([]);
      setTickets([]);
      return;
    }
    setLoadingData(true);
    Promise.all([
      fetchCustomerOrders(user.uid),
      fetchCustomerPayments(user.uid),
      fetchCustomerTickets(user.uid),
      fetchCustomerGamingOrders(user.uid),
      fetchCustomerGamingDeliveries(user.uid),
    ])
      .then(([ord, pay, tkt, gOrd, gDel]) => {
        setOrders(ord);
        setPayments(pay);
        setTickets(tkt);
        setGamingOrders(gOrd);
        setGamingDeliveries(gDel);
      })
      .finally(() => setLoadingData(false));
  }, [user]);

  const handleRevealDelivery = async (order: GamingOrder) => {
    if (revealedDeliveries[order.id]) {
      setRevealedDeliveries((prev) => {
        const next = { ...prev };
        delete next[order.id];
        return next;
      });
      return;
    }
    const vault = gamingDeliveries.find(
      (v) => v.listingId === order.listingId || v.orderId === order.id
    );
    if (!vault) {
      setDecryptError((prev) => ({
        ...prev,
        [order.id]:
          'Encrypted delivery vault is being prepared by the admin or has not been attached yet.',
      }));
      return;
    }
    setDecryptError((prev) => ({ ...prev, [order.id]: '' }));
    setDecryptingId(order.id);
    try {
      const decrypted = await decryptVerifiedGamingDelivery({ order, vault });
      setRevealedDeliveries((prev) => ({ ...prev, [order.id]: decrypted }));
    } catch (err) {
      setDecryptError((prev) => ({
        ...prev,
        [order.id]:
          err instanceof Error ? err.message : 'Could not verify and decrypt delivery details.',
      }));
    } finally {
      setDecryptingId(null);
    }
  };

  const copySecureValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedField(key);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthInfo('');
    setAuthBusy(true);
    try {
      if (authMode === 'register') {
        if (authPassword.length < 6) {
          setAuthError('Password must be at least 6 characters.');
          return;
        }
        await registerCustomerWithEmail(authName, authEmail, authPassword);
      } else if (authMode === 'login') {
        await signInWithEmail(authEmail, authPassword);
      } else {
        await sendAdminResetPassword(authEmail);
        setAuthInfo('Password reset link sent to your email address.');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setAuthError(msg.replace('Firebase: ', ''));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Domain "${window.location.hostname}" is not yet authorized in Firebase Console → Authentication → Settings → Authorized Domains. Copy the domain from the top banner.`
        );
      } else {
        const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
        setAuthError(msg.replace('Firebase: ', ''));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const next: UserProfile = { ...editProfile, uid: user.uid, wishlist: wishlistIds };
    await saveUserProfile(next);
    onProfileSaved(next);
    setProfileSavedMsg('Profile updated.');
    setTimeout(() => setProfileSavedMsg(''), 2500);
  };

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  // Unauthenticated Customer Login / Register View
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">
            RIVO Customer Portal
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold text-slate-950">
            {authMode === 'login' && 'Sign in to your account'}
            {authMode === 'register' && 'Create a RIVO account'}
            {authMode === 'reset' && 'Reset your password'}
          </h1>
          <p className="mt-1.5 text-xs text-slate-600">
            Track orders, view payment status, download digital deliverables, and manage your wishlist.
          </p>

          {authError && (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {authError}
            </div>
          )}
          {authInfo && (
            <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
              {authInfo}
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3.5">
            {authMode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                <input
                  required
                  value={authName}
                  onChange={(e) => setAuthName(e.target.value)}
                  placeholder="Your full name"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Email</label>
              <input
                required
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="you@example.com"
                className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
              />
            </div>

            {authMode !== 'reset' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
                <input
                  required
                  type="password"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authBusy}
              className="h-11 w-full rounded-lg bg-slate-950 text-sm font-bold text-white transition-colors hover:bg-sky-600 disabled:opacity-60"
            >
              {authBusy
                ? 'Please wait...'
                : authMode === 'login'
                  ? 'Sign In'
                  : authMode === 'register'
                    ? 'Create Account'
                    : 'Send Reset Link'}
            </button>
          </form>

          {authMode !== 'reset' && (
            <button
              type="button"
              disabled={authBusy}
              onClick={handleGoogleSignIn}
              className="mt-3 h-11 w-full rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 transition-colors hover:border-sky-600 hover:text-sky-700"
            >
              Continue with Google
            </button>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-600">
            {authMode === 'login' ? (
              <>
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className="font-semibold text-sky-600 hover:underline"
                >
                  Create an account
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('reset')}
                  className="hover:text-slate-950"
                >
                  Forgot password?
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className="font-semibold text-sky-600 hover:underline"
              >
                ← Back to Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">My Account</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold text-slate-950">
            Welcome, {profile?.displayName || user.displayName || 'RIVO Member'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">{user.email}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {isAdmin && (
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-sky-600"
            >
              <ShieldCheck className="h-4 w-4" />
              Open Admin Panel →
            </button>
          )}
          <button
            type="button"
            onClick={() => signOutUser()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-rose-400 hover:text-rose-600"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ['gaming-purchases', `My Purchases (${gamingOrders.length})`, Gamepad2],
            ['orders', `Store Orders (${orders.length})`, Package],
            ['payments', `Payments (${payments.length})`, CreditCard],
            ['wishlist', `Wishlist (${wishlistProducts.length})`, Heart],
            ['tickets', `Support Tickets (${tickets.length})`, LifeBuoy],
            ['profile', 'Profile & Address', UserIcon],
          ] as const
        ).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-bold transition-colors ${
              tab === key
                ? 'border-sky-600 bg-sky-50 text-sky-700'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {tab === 'gaming-purchases' && (
          <div className="space-y-4">
            {loadingData ? (
              <p className="text-sm text-slate-500">Loading your gaming purchases...</p>
            ) : gamingOrders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center">
                <Gamepad2 className="mx-auto h-10 w-10 text-slate-400" />
                <p className="mt-3 font-display text-lg font-bold text-slate-950">
                  No Gaming Marketplace Purchases Yet
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Verified purchases from Gaming IDs &amp; Gaming Deals appear here with printable invoices and AES-256-GCM encrypted delivery access.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/gaming-marketplace')}
                  className="mt-4 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
                >
                  Browse Gaming IDs &amp; Gaming Deals
                </button>
              </div>
            ) : (
              gamingOrders.map((ord) => {
                const decrypted = revealedDeliveries[ord.id];
                const isPaidDelivered = ord.paymentStatus === 'Paid' && ord.deliveryReleased;
                const vault = gamingDeliveries.find(
                  (v) => v.listingId === ord.listingId || v.orderId === ord.id
                );

                return (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                      <div className="flex items-start gap-3.5">
                        {ord.listingImageUrl && (
                          <img
                            src={ord.listingImageUrl}
                            alt={ord.listingTitle}
                            referrerPolicy="no-referrer"
                            className="h-16 w-20 shrink-0 rounded-xl border border-slate-200 object-cover"
                          />
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-sky-700">
                              {ord.orderCode}
                            </span>
                            {ord.receiptNumber && (
                              <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600">
                                {ord.receiptNumber}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1 font-display text-base font-extrabold text-slate-950">
                            {ord.listingTitle}
                          </h3>
                          <p className="text-xs text-slate-500">
                            {ord.categoryName} ·{' '}
                            {new Date(ord.createdAtMs).toLocaleString('en-IN', {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="font-display text-lg font-black text-slate-950 tabular-nums">
                          {formatInr(ord.totalInr)}
                        </p>
                        <p className="text-xs font-bold">
                          <span
                            className={
                              ord.paymentStatus === 'Paid'
                                ? 'text-emerald-700'
                                : ord.paymentStatus === 'Failed' || ord.paymentStatus === 'Refunded'
                                  ? 'text-rose-600'
                                  : 'text-amber-600'
                            }
                          >
                            {ord.paymentStatus}
                          </span>{' '}
                          · <span className="text-slate-600">{ord.orderStatus}</span>
                        </p>
                        <p className="text-[11px] text-slate-500">{ord.paymentMethod}</p>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      {isPaidDelivered ? (
                        <button
                          type="button"
                          disabled={decryptingId === ord.id}
                          onClick={() => void handleRevealDelivery(ord)}
                          className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-sky-600 disabled:opacity-60"
                        >
                          {decrypted ? (
                            <>
                              <EyeOff className="h-4 w-4" /> Hide Secure Delivery
                            </>
                          ) : (
                            <>
                              <Lock className="h-4 w-4 text-sky-300" />
                              {decryptingId === ord.id
                                ? 'Decrypting Vault...'
                                : 'Reveal Secure Delivery'}
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                          <ShieldCheck className="h-4 w-4" />
                          Delivery unlocks automatically once payment is verified
                        </span>
                      )}

                      {ord.paymentStatus === 'Paid' && (
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(ord)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 hover:border-sky-600 hover:text-sky-700"
                        >
                          <FileText className="h-4 w-4 text-sky-600" />
                          Invoice / Receipt
                        </button>
                      )}
                    </div>

                    {decryptError[ord.id] && (
                      <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                        {decryptError[ord.id]}
                      </div>
                    )}

                    {/* Decrypted Delivery Panel (In-Memory Only — Never Stored in Browser Storage) */}
                    {decrypted && (
                      <div className="mt-4 space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-emerald-200 pb-2">
                          <span className="inline-flex items-center gap-1.5 font-bold text-emerald-900">
                            <Eye className="h-4 w-4 text-emerald-700" />
                            Verified Encrypted Delivery Unlocked (Session Memory Only)
                          </span>
                          {vault && (
                            <span className="font-mono text-[10px] text-emerald-800">
                              AES-256-GCM · Views: {(vault.viewCount || 0) + 1}
                            </span>
                          )}
                        </div>

                        {decrypted.accountIdentifier && (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold text-slate-500 uppercase">
                                Account / Transfer Identifier
                              </p>
                              <p className="truncate font-mono text-xs font-bold text-slate-950">
                                {decrypted.accountIdentifier}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void copySecureValue(`${ord.id}-id`, decrypted.accountIdentifier)
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:border-sky-500"
                            >
                              <Copy className="h-3 w-3" />
                              {copiedField === `${ord.id}-id` ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        )}

                        {decrypted.accessCredential && (
                          <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-bold text-slate-500 uppercase">
                                Secure Access / Transfer Key
                              </p>
                              <p className="truncate font-mono text-xs font-bold text-slate-950">
                                {decrypted.accessCredential}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void copySecureValue(`${ord.id}-cred`, decrypted.accessCredential)
                              }
                              className="inline-flex shrink-0 items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-bold text-slate-700 hover:border-sky-500"
                            >
                              <Copy className="h-3 w-3" />
                              {copiedField === `${ord.id}-cred` ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        )}

                        {decrypted.recoveryNotes && (
                          <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
                            <p className="text-[10px] font-bold text-slate-500 uppercase">
                              Recovery &amp; Security Notes
                            </p>
                            <p className="mt-0.5 whitespace-pre-wrap text-slate-800">
                              {decrypted.recoveryNotes}
                            </p>
                          </div>
                        )}

                        {decrypted.transferSteps && (
                          <div className="rounded-lg border border-emerald-200 bg-white px-3 py-2">
                            <p className="text-[10px] font-bold text-slate-500 uppercase">
                              Official Transfer Instructions
                            </p>
                            <p className="mt-0.5 whitespace-pre-wrap text-slate-800">
                              {decrypted.transferSteps}
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'orders' && (
          <div className="space-y-4">
            {loadingData ? (
              <p className="text-sm text-slate-500">Loading your orders...</p>
            ) : orders.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center">
                <Package className="mx-auto h-9 w-9 text-slate-400" />
                <p className="mt-3 font-display text-lg font-bold text-slate-950">No orders yet</p>
                <p className="mt-1 text-xs text-slate-600">
                  Orders placed while signed in appear here with live tracking and digital downloads.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('/products')}
                  className="mt-4 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
                >
                  Browse Store
                </button>
              </div>
            ) : (
              orders.map((ord) => {
                const activeIdx = Math.max(0, ORDER_STEPS.indexOf(ord.status));
                return (
                  <div
                    key={ord.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                      <div>
                        <p className="font-mono text-sm font-bold text-sky-700">{ord.orderCode}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(ord.createdAtMs).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 text-xs text-slate-600">
                        <span>
                          Payment:{' '}
                          <strong className="text-amber-600">{ord.paymentStatus}</strong>
                        </span>
                        <span className="font-display text-lg font-extrabold text-slate-950 tabular-nums">
                          {formatInr(ord.totalInr)}
                        </span>
                      </div>
                    </div>

                    {/* Progress Steps */}
                    {ord.status !== 'Cancelled' && (
                      <div className="mt-4 grid grid-cols-5 gap-2 text-center text-[11px]">
                        {ORDER_STEPS.map((st, idx) => (
                          <div key={st}>
                            <div
                              className={`h-1.5 rounded-full ${
                                idx <= activeIdx ? 'bg-sky-600' : 'bg-slate-200'
                              }`}
                            />
                            <p
                              className={`mt-1.5 font-semibold ${
                                idx <= activeIdx ? 'text-slate-950' : 'text-slate-400'
                              }`}
                            >
                              {st}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Line Items */}
                    <div className="mt-4 space-y-1.5 text-xs text-slate-700">
                      {ord.items.map((it, i) => (
                        <div key={i} className="flex justify-between">
                          <span>
                            {it.title} ({it.variantLabel}) × {it.quantity}
                          </span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {formatInr(it.unitPriceInr * it.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>

                    {(ord.trackingCode || ord.digitalDeliveryNote) && (
                      <div className="mt-4 rounded-xl border border-sky-200 bg-sky-50 p-3 text-xs text-sky-900 space-y-1">
                        {ord.trackingCode && (
                          <p>
                            Courier Tracking: <strong className="font-mono">{ord.trackingCode}</strong>
                          </p>
                        )}
                        {ord.digitalDeliveryNote && <p>Delivery Note: {ord.digitalDeliveryNote}</p>}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === 'payments' && (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {payments.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">No payment records yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
                    <tr>
                      <th className="px-4 py-3">Order</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">UTR / Ref</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-4 py-3 font-mono font-bold text-sky-700">
                          {p.orderCode}
                        </td>
                        <td className="px-4 py-3 text-slate-800">{p.methodName}</td>
                        <td className="px-4 py-3 font-mono text-slate-500">
                          {p.transactionId || '—'}
                        </td>
                        <td className="px-4 py-3 font-mono font-bold text-slate-950 tabular-nums">
                          {formatInr(p.amountInr)}
                        </td>
                        <td className="px-4 py-3 font-semibold text-amber-600">{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'wishlist' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wishlistProducts.length === 0 ? (
              <div className="col-span-full rounded-2xl border border-slate-200 bg-slate-50 p-10 text-center text-sm text-slate-500">
                Your wishlist is empty. Tap the heart icon on any product to save it here.
              </div>
            ) : (
              wishlistProducts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col rounded-xl border border-slate-200 bg-white p-4"
                >
                  <img
                    src={p.imageUrl}
                    alt={p.title}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full rounded-lg bg-slate-100 object-cover"
                  />
                  <h3 className="mt-3 font-display text-sm font-bold text-slate-950">{p.title}</h3>
                  <p className="mt-1 font-mono text-sm font-bold text-sky-700 tabular-nums">
                    {formatInr(p.priceInr)}
                  </p>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onQuickAddProduct(p)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-950 py-2 text-xs font-bold text-white hover:bg-sky-600"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(p.id)}
                      aria-label="Remove from wishlist"
                      className="rounded-lg border border-slate-300 bg-white px-3 text-slate-500 hover:border-rose-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'tickets' && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onNavigate('/support')}
                className="rounded-lg bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-sky-600"
              >
                + Open New Support Ticket
              </button>
            </div>
            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                No support tickets submitted under this account yet.
              </div>
            ) : (
              tickets.map((t) => (
                <div
                  key={t.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4"
                >
                  <div>
                    <p className="font-mono text-xs font-bold text-sky-700">{t.ticketNumber}</p>
                    <p className="font-display text-sm font-bold text-slate-950">{t.subject}</p>
                    <p className="text-xs text-slate-500">{t.category}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold text-amber-600">{t.status}</span>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/support?ticket=${t.ticketNumber}`)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-sky-600 hover:text-sky-700"
                    >
                      Open Thread →
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <form
            onSubmit={handleSaveProfile}
            className="max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-6"
          >
            <h2 className="font-display text-lg font-bold text-slate-950">Profile &amp; Saved Address</h2>
            {profileSavedMsg && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {profileSavedMsg}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                value={editProfile.displayName}
                onChange={(e) => setEditProfile({ ...editProfile, displayName: e.target.value })}
                placeholder="Display Name"
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
              />
              <input
                value={editProfile.phone}
                onChange={(e) => setEditProfile({ ...editProfile, phone: e.target.value })}
                placeholder="Phone / WhatsApp"
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
              />
            </div>
            <input
              value={editProfile.address}
              onChange={(e) => setEditProfile({ ...editProfile, address: e.target.value })}
              placeholder="Street Address"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                value={editProfile.city}
                onChange={(e) => setEditProfile({ ...editProfile, city: e.target.value })}
                placeholder="City"
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
              />
              <input
                value={editProfile.state}
                onChange={(e) => setEditProfile({ ...editProfile, state: e.target.value })}
                placeholder="State"
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
              />
              <input
                value={editProfile.pinCode}
                onChange={(e) => setEditProfile({ ...editProfile, pinCode: e.target.value })}
                placeholder="PIN Code"
                className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg bg-slate-950 px-6 py-2.5 text-xs font-bold text-white transition-colors hover:bg-sky-600"
            >
              Save Profile Changes
            </button>
          </form>
        )}
      </div>

      {invoiceOrder && (
        <GamingInvoiceModal
          order={invoiceOrder}
          settings={settings}
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </div>
  );
};
