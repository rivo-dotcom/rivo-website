import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  RotateCcw,
  Star,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  deleteAdminCoupon,
  deleteAdminOrder,
  deleteAdminPaymentMethod,
  deleteAdminReview,
  moderateAdminReview,
  saveAdminCoupon,
  saveAdminPaymentMethod,
  seedStarterPaymentMethods,
  toggleAdminPaymentMethod,
  updateOrderFulfillment,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from '../../lib/firebase';
import { compressGalleryImage } from '../../lib/imageUpload';
import {
  CouponItem,
  formatInr,
  ORDER_STATUSES,
  OrderStatus,
  PaymentMethod,
  PaymentMethodType,
  PaymentTransaction,
  ReviewItem,
  RivoOrder,
  UserProfile,
} from '../../types/rivo';

// ============================================================================
// 1. ORDERS MANAGER
// ============================================================================
export const AdminOrdersManager: React.FC<{ orders: RivoOrder[] }> = ({ orders }) => {
  const [trackingDraft, setTrackingDraft] = useState<Record<string, string>>({});
  const [deliveryDraft, setDeliveryDraft] = useState<Record<string, string>>({});

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-950">Customer Orders</h2>
        <p className="text-xs text-slate-500">
          Update fulfillment statuses, add courier tracking or digital delivery links, and verify payments.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          No customer orders yet. Real storefront orders appear here immediately.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <div key={ord.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <p className="font-mono text-sm font-bold text-sky-700">{ord.orderCode}</p>
                  <p className="font-semibold text-slate-900">
                    {ord.customerName} · {ord.customerPhone}
                  </p>
                  <p className="text-xs text-slate-500">{ord.customerEmail}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-extrabold text-slate-950 tabular-nums">
                    {formatInr(ord.totalInr)}
                  </span>
                  <select
                    value={ord.status}
                    onChange={(e) => void updateOrderStatus(ord.id, e.target.value as OrderStatus)}
                    className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void deleteAdminOrder(ord.id)}
                    aria-label="Delete order"
                    className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid gap-4 text-xs md:grid-cols-2">
                <div>
                  <p className="font-bold text-slate-700">Ordered Items</p>
                  <ul className="mt-1 space-y-1 text-slate-600">
                    {ord.items.map((it, idx) => (
                      <li key={idx}>
                        {it.title} ({it.variantLabel}) × {it.quantity} —{' '}
                        {formatInr(it.unitPriceInr * it.quantity)}
                      </li>
                    ))}
                  </ul>
                  {ord.shippingAddress?.line1 && (
                    <p className="mt-2 text-slate-500">
                      Ship to: {ord.shippingAddress.line1}, {ord.shippingAddress.city}{' '}
                      {ord.shippingAddress.pinCode}
                    </p>
                  )}
                </div>

                <div className="space-y-2 rounded-lg bg-slate-50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">
                      Payment: {ord.paymentMethodName}
                    </span>
                    <span
                      className={`font-bold ${
                        ord.paymentStatus === 'Paid'
                          ? 'text-emerald-700'
                          : ord.paymentStatus === 'Rejected'
                            ? 'text-rose-700'
                            : 'text-amber-700'
                      }`}
                    >
                      {ord.paymentStatus}
                    </span>
                  </div>
                  <p className="font-mono text-[11px] text-slate-600">
                    UTR / Ref: {ord.paymentReference || 'Not submitted'}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => void updateOrderPaymentStatus(ord.id, 'Paid')}
                      className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateOrderPaymentStatus(ord.id, 'Rejected')}
                      className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                    <button
                      type="button"
                      onClick={() => void updateOrderPaymentStatus(ord.id, 'Refunded')}
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Refund
                    </button>
                  </div>
                </div>
              </div>

              {/* Fulfillment Tracking / Digital Delivery */}
              <div className="mt-3 grid gap-2 border-t border-slate-100 pt-3 sm:grid-cols-12">
                <input
                  value={trackingDraft[ord.id] ?? ord.trackingCode}
                  onChange={(e) =>
                    setTrackingDraft({ ...trackingDraft, [ord.id]: e.target.value })
                  }
                  placeholder="Courier Tracking Code (optional)"
                  className="h-9 rounded-lg border border-slate-300 px-3 font-mono text-xs sm:col-span-4"
                />
                <input
                  value={deliveryDraft[ord.id] ?? ord.digitalDeliveryNote}
                  onChange={(e) =>
                    setDeliveryDraft({ ...deliveryDraft, [ord.id]: e.target.value })
                  }
                  placeholder="Digital download link or delivery note visible to customer"
                  className="h-9 rounded-lg border border-slate-300 px-3 text-xs sm:col-span-6"
                />
                <button
                  type="button"
                  onClick={() =>
                    void updateOrderFulfillment(
                      ord.id,
                      trackingDraft[ord.id] ?? ord.trackingCode,
                      deliveryDraft[ord.id] ?? ord.digitalDeliveryNote
                    )
                  }
                  className="h-9 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white hover:bg-sky-700 sm:col-span-2"
                >
                  Save Info
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 2. PAYMENT MANAGEMENT & TRANSACTIONS LEDGER
// ============================================================================
export const AdminPaymentsManager: React.FC<{
  methods: PaymentMethod[];
  transactions: PaymentTransaction[];
}> = ({ methods, transactions }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<PaymentMethodType>('upi');
  const [upiId, setUpiId] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [bankName, setBankName] = useState('');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [instructions, setInstructions] = useState('');

  const handleSaveMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAdminPaymentMethod(
      {
        name,
        type,
        upiId,
        accountName,
        accountNumber,
        ifscCode,
        bankName,
        paymentLink: '',
        qrImageUrl,
        instructions,
        enabled: true,
      },
      false
    );
    setName('');
    setUpiId('');
    setQrImageUrl('');
    setInstructions('');
  };

  return (
    <div className="space-y-8">
      {/* Payment Methods Config */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-950">Payment Methods &amp; UPI QR</h2>
            <p className="text-xs text-slate-500">
              Configure UPI IDs, upload QR codes from album, set Bank Transfer details, or enable COD.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void seedStarterPaymentMethods()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
          >
            <Database className="h-3.5 w-3.5 text-sky-600" />
            Import UPI, Bank &amp; COD
          </button>
        </div>

        <form
          onSubmit={handleSaveMethod}
          className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-3"
        >
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Method Name (e.g. RIVO UPI QR) *"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          />
          <select
            value={type}
            onChange={(e) => setType(e.target.value as PaymentMethodType)}
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="upi">UPI / QR</option>
            <option value="bank">Bank Transfer</option>
            <option value="cod">Cash on Delivery</option>
            <option value="razorpay">Razorpay Gateway</option>
            <option value="link">Payment Link</option>
          </select>
          <input
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="UPI ID (e.g. rivo@okaxis)"
            className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-xs"
          />
          <input
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            placeholder="Bank Name (optional)"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          />
          <input
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            placeholder="Account Holder Name"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          />
          <div className="flex gap-2">
            <input
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="A/C No."
              className="h-10 flex-1 rounded-lg border border-slate-300 px-3 font-mono text-xs"
            />
            <input
              value={ifscCode}
              onChange={(e) => setIfscCode(e.target.value)}
              placeholder="IFSC"
              className="h-10 w-28 rounded-lg border border-slate-300 px-3 font-mono text-xs uppercase"
            />
          </div>
          <input
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Checkout instructions shown to customers"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm md:col-span-2"
          />
          <div className="flex items-center gap-2">
            <label className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-700">
              <Upload className="h-3.5 w-3.5" /> {qrImageUrl ? 'QR Ready' : 'Upload QR'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = await compressGalleryImage(f, 600);
                  setQrImageUrl(r.dataUrl);
                }}
              />
            </label>
            <button
              type="submit"
              className="h-10 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700"
            >
              Add
            </button>
          </div>
        </form>

        <div className="grid gap-3 md:grid-cols-3">
          {methods.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 text-xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <p className="font-display text-sm font-bold text-slate-900">{m.name}</p>
                  <button
                    type="button"
                    onClick={() => void toggleAdminPaymentMethod(m.id, !m.enabled)}
                    className={`font-bold ${m.enabled ? 'text-emerald-700' : 'text-slate-400'}`}
                  >
                    {m.enabled ? 'Active' : 'Disabled'}
                  </button>
                </div>
                {m.upiId && <p className="mt-1 font-mono text-sky-700">UPI: {m.upiId}</p>}
                {m.bankName && <p className="mt-1 text-slate-500">Bank: {m.bankName}</p>}
                {m.qrImageUrl && (
                  <img
                    src={m.qrImageUrl}
                    alt={`${m.name} QR`}
                    referrerPolicy="no-referrer"
                    className="mt-2 h-24 w-24 rounded border border-slate-200 object-contain"
                  />
                )}
              </div>
              <button
                type="button"
                onClick={() => void deleteAdminPaymentMethod(m.id)}
                className="mt-3 self-end text-xs font-semibold text-rose-600 hover:underline"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Transactions Ledger */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold text-slate-950">
          Transaction Verification Ledger
        </h3>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Customer</th>
                  <th className="px-4 py-3">UTR / Ref</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Verify</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                      No payment transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((t) => (
                    <tr key={t.id}>
                      <td className="px-4 py-3 font-mono font-bold text-sky-700">{t.orderCode}</td>
                      <td className="px-4 py-3 text-slate-900">{t.customerName}</td>
                      <td className="px-4 py-3 font-mono text-slate-600">
                        {t.transactionId || '—'}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-950 tabular-nums">
                        {formatInr(t.amountInr)}
                      </td>
                      <td className="px-4 py-3 font-bold text-amber-700">{t.status}</td>
                      <td className="px-4 py-3 text-right space-x-1.5">
                        <button
                          type="button"
                          onClick={() => void updateOrderPaymentStatus(t.orderId, 'Paid')}
                          className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => void updateOrderPaymentStatus(t.orderId, 'Rejected')}
                          className="rounded bg-rose-600 px-2 py-1 text-[11px] font-bold text-white"
                        >
                          Reject
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. COUPONS MANAGER
// ============================================================================
export const AdminCouponsManager: React.FC<{ coupons: CouponItem[] }> = ({ coupons }) => {
  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'flat'>('percent');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrderInr, setMinOrderInr] = useState(1500);
  const [description, setDescription] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAdminCoupon(
      {
        code,
        discountType,
        discountValue,
        minOrderInr,
        description,
        active: true,
      },
      false
    );
    setCode('');
    setDescription('');
  };

  return (
    <div className="space-y-5">
      <h2 className="font-display text-xl font-bold text-slate-950">Coupons &amp; Discounts</h2>

      <form
        onSubmit={handleSave}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-5"
      >
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Code (e.g. RIVO10)"
          className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-xs uppercase"
        />
        <select
          value={discountType}
          onChange={(e) => setDiscountType(e.target.value as 'percent' | 'flat')}
          className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
        >
          <option value="percent">% Percentage Off</option>
          <option value="flat">Flat ₹ Off</option>
        </select>
        <input
          required
          type="number"
          min={1}
          value={discountValue}
          onChange={(e) => setDiscountValue(Number(e.target.value))}
          placeholder="Value"
          className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-sm"
        />
        <input
          type="number"
          min={0}
          value={minOrderInr}
          onChange={(e) => setMinOrderInr(Number(e.target.value))}
          placeholder="Min Order (₹)"
          className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-sm"
        />
        <button
          type="submit"
          className="h-10 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700"
        >
          + Create Coupon
        </button>
      </form>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4"
          >
            <div>
              <p className="font-mono text-base font-bold text-sky-700">{c.code}</p>
              <p className="text-xs text-slate-600">
                {c.discountType === 'percent'
                  ? `${c.discountValue}% off`
                  : `${formatInr(c.discountValue)} off`}{' '}
                · Min {formatInr(c.minOrderInr)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void deleteAdminCoupon(c.id)}
              className="rounded p-1.5 text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 4. CUSTOMERS & REVIEWS MODERATION
// ============================================================================
export const AdminCustomersAndReviews: React.FC<{
  users: UserProfile[];
  orders: RivoOrder[];
  reviews: ReviewItem[];
}> = ({ users, orders, reviews }) => (
  <div className="space-y-8">
    {/* Registered Customers */}
    <div className="space-y-3">
      <h2 className="font-display text-xl font-bold text-slate-950">
        Customers Directory ({users.length} Registered)
      </h2>
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Orders</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                    Registered customer accounts appear here.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const count = orders.filter(
                    (o) =>
                      o.userId === u.uid ||
                      o.customerEmail.toLowerCase() === u.email.toLowerCase()
                  ).length;
                  return (
                    <tr key={u.uid}>
                      <td className="px-4 py-3 font-semibold text-slate-900">{u.displayName}</td>
                      <td className="px-4 py-3 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3 text-slate-600">{u.phone || '—'}</td>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">{count}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>

    {/* Reviews Moderation */}
    <div className="space-y-3">
      <h2 className="font-display text-xl font-bold text-slate-950">
        Reviews Moderation ({reviews.length})
      </h2>
      <div className="space-y-3">
        {reviews.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
            No customer reviews submitted yet.
          </div>
        ) : (
          reviews.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 text-xs"
            >
              <div className="max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-slate-900">{r.customerName}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-500">
                    <Star className="h-3.5 w-3.5 fill-amber-400" /> {r.rating}
                  </span>
                  <span className="font-semibold text-sky-700">
                    {r.approved ? 'Approved Live' : 'Pending Moderation'}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{r.comment}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void moderateAdminReview(r.id, !r.approved)}
                  className="rounded border border-slate-300 px-3 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {r.approved ? 'Hide' : 'Approve'}
                </button>
                <button
                  type="button"
                  onClick={() => void deleteAdminReview(r.id)}
                  className="rounded border border-rose-200 px-2.5 py-1 font-semibold text-rose-600"
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  </div>
);
