import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Edit3,
  Plus,
  Power,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  createCustomerOrder,
  deleteAdminCoupon,
  deleteAdminOrder,
  deleteAdminPaymentMethod,
  deleteAdminReview,
  moderateAdminReview,
  saveAdminCoupon,
  saveAdminPaymentMethod,
  saveStoreSettings,
  seedStarterPaymentMethods,
  toggleAdminPaymentMethod,
  updateAdminOrderDetails,
  updateOrderFulfillment,
  updateOrderPaymentStatus,
  updateOrderStatus,
} from '../../lib/firebase';
import { compressGalleryImage } from '../../lib/imageUpload';
import {
  CouponItem,
  formatInr,
  ItemType,
  ORDER_STATUSES,
  OrderPaymentType,
  OrderStatus,
  PaymentMethod,
  PaymentMethodType,
  PaymentTransaction,
  ReviewItem,
  RivoOrder,
  RivoProduct,
  StoreSettings,
  UserProfile,
} from '../../types/rivo';

// ============================================================================
// 1. ORDERS MANAGER (Store Order ON/OFF + Manual Order Entry + Filters + Fulfillment)
// ============================================================================
export const AdminOrdersManager: React.FC<{
  orders: RivoOrder[];
  products?: RivoProduct[];
  settings?: StoreSettings;
  onSettingsUpdated?: (next: StoreSettings) => void;
}> = ({ orders, products = [], settings, onSettingsUpdated }) => {
  const [trackingDraft, setTrackingDraft] = useState<Record<string, string>>({});
  const [deliveryDraft, setDeliveryDraft] = useState<Record<string, string>>({});
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [togglingStore, setTogglingStore] = useState(false);
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    totalInr: 0,
  });
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(null);

  const orderStats = useMemo(() => {
    const pending = orders.filter((o) => o.status === 'Pending').length;
    const active = orders.filter((o) =>
      ['Confirmed', 'Processing', 'Shipped'].includes(o.status)
    ).length;
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    const revenue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + o.totalInr, 0);
    return { total: orders.length, pending, active, delivered, revenue };
  }, [orders]);

  // Manual Order Creator state
  const [showManualForm, setShowManualForm] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState('custom');
  const [customTitle, setCustomTitle] = useState('');
  const [customPriceInr, setCustomPriceInr] = useState(1999);
  const [customQty, setCustomQty] = useState(1);
  const [customItemType, setCustomItemType] = useState<ItemType>('digital');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [custEmail, setCustEmail] = useState('');
  const [payMethodType, setPayMethodType] = useState<OrderPaymentType>('upi');
  const [payRef, setPayRef] = useState('');
  const [orderNotes, setOrderNotes] = useState('');
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [orderFeedback, setOrderFeedback] = useState('');

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (statusFilter !== 'All' && ord.status !== statusFilter) return false;
      if (
        q &&
        !ord.orderCode.toLowerCase().includes(q) &&
        !ord.customerName.toLowerCase().includes(q) &&
        !ord.customerPhone.toLowerCase().includes(q) &&
        !ord.customerEmail.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [orders, statusFilter, searchQuery]);

  const handleToggleAcceptingOrders = async () => {
    if (!settings) return;
    setTogglingStore(true);
    try {
      const next: StoreSettings = {
        ...settings,
        acceptingOrders: !settings.acceptingOrders,
      };
      await saveStoreSettings(next);
      onSettingsUpdated?.(next);
    } finally {
      setTogglingStore(false);
    }
  };

  const handlePickProduct = (productId: string) => {
    setSelectedProductId(productId);
    if (productId === 'custom') return;
    const found = products.find((p) => p.id === productId);
    if (found) {
      setCustomTitle(found.title);
      setCustomPriceInr(found.priceInr);
      setCustomItemType(found.itemType);
    }
  };

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const matched = products.find((p) => p.id === selectedProductId);
    const title = customTitle.trim() || matched?.title || 'RIVO Custom Order';
    setCreatingOrder(true);
    setOrderFeedback('');
    try {
      const created = await createCustomerOrder({
        customerName: custName.trim(),
        customerEmail: custEmail.trim() || 'manual-order@rivo.in',
        customerPhone: custPhone.trim(),
        items: [
          {
            productId: matched?.id || `manual-${Date.now()}`,
            title,
            category: matched?.category || 'Manual Admin Order',
            itemType: matched?.itemType || customItemType,
            variantLabel: 'Standard',
            unitPriceInr: Math.max(1, Number(customPriceInr) || 1),
            quantity: Math.max(1, Number(customQty) || 1),
          },
        ],
        projectBrief: { brandName: '', goals: orderNotes, referenceUrl: '' },
        shippingAddress: { line1: '', city: '', state: '', pinCode: '' },
        paymentMethodName:
          payMethodType === 'upi'
            ? 'UPI Direct'
            : payMethodType === 'bank'
              ? 'Bank Transfer'
              : payMethodType === 'cod'
                ? 'Cash on Delivery'
                : 'Manual Entry',
        paymentMethodType: payMethodType,
        paymentReference: payRef.trim(),
      });
      setOrderFeedback(`Order ${created.orderCode} created successfully.`);
      setCustName('');
      setCustPhone('');
      setCustEmail('');
      setPayRef('');
      setOrderNotes('');
      setCustomTitle('');
      setSelectedProductId('custom');
      setShowManualForm(false);
    } finally {
      setCreatingOrder(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-950">
            Customer Orders &amp; Order Controls
          </h2>
          <p className="text-xs text-slate-500">
            Pause or resume new store orders, add manual WhatsApp/DM orders, verify payments, and manage fulfillment.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowManualForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-700"
        >
          <Plus className="h-4 w-4" />
          {showManualForm ? 'Close Manual Order' : 'Add Manual Order'}
        </button>
      </div>

      {/* Orders Summary Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Total Orders</p>
          <p className="mt-1 font-display text-xl font-extrabold text-slate-950 tabular-nums">{orderStats.total}</p>
        </div>
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">Pending</p>
          <p className="mt-1 font-display text-xl font-extrabold text-amber-900 tabular-nums">{orderStats.pending}</p>
        </div>
        <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">In Progress</p>
          <p className="mt-1 font-display text-xl font-extrabold text-sky-900 tabular-nums">{orderStats.active}</p>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">Delivered</p>
          <p className="mt-1 font-display text-xl font-extrabold text-emerald-900 tabular-nums">{orderStats.delivered}</p>
        </div>
        <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-900 p-3 text-white sm:col-span-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">Order Value</p>
          <p className="mt-1 font-display text-xl font-extrabold tabular-nums">{formatInr(orderStats.revenue)}</p>
        </div>
      </div>

      {/* Store-Wide Order Acceptance Control Banner */}
      {settings && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 ${
            settings.acceptingOrders
              ? 'border-emerald-200 bg-emerald-50/70'
              : 'border-rose-200 bg-rose-50/80'
          }`}
        >
          <div>
            <p
              className={`font-display text-sm font-bold ${
                settings.acceptingOrders ? 'text-emerald-950' : 'text-rose-950'
              }`}
            >
              Store Checkout Status:{' '}
              {settings.acceptingOrders ? 'ACCEPTING NEW ORDERS' : 'ORDERS PAUSED'}
            </p>
            <p className="text-xs text-slate-600">
              {settings.acceptingOrders
                ? 'Customers can freely place new orders on the storefront.'
                : 'New orders are currently paused on checkout; customers see a pause notice and WhatsApp inquiry option.'}
            </p>
          </div>
          <button
            type="button"
            disabled={togglingStore}
            onClick={() => void handleToggleAcceptingOrders()}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold text-white transition-colors disabled:opacity-60 ${
              settings.acceptingOrders
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            <Power className="h-3.5 w-3.5" />
            {settings.acceptingOrders ? 'Pause Store Orders' : 'Resume Accepting Orders'}
          </button>
        </div>
      )}

      {orderFeedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
          {orderFeedback}
        </div>
      )}

      {/* Manual Order Creation Form */}
      {showManualForm && (
        <form
          onSubmit={handleCreateManualOrder}
          className="space-y-3 rounded-xl border border-sky-200 bg-white p-5"
        >
          <h3 className="font-display text-sm font-bold text-slate-900">
            Create Manual Order (WhatsApp / DM / Offline Client)
          </h3>

          <div className="grid gap-3 md:grid-cols-4">
            <select
              value={selectedProductId}
              onChange={(e) => handlePickProduct(e.target.value)}
              className="h-10 rounded-lg border border-slate-300 px-3 text-xs font-semibold md:col-span-2"
            >
              <option value="custom">Custom Item / Service</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({formatInr(p.priceInr)})
                </option>
              ))}
            </select>
            <input
              required
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Item / Service Name *"
              className="h-10 rounded-lg border border-slate-300 px-3 text-xs md:col-span-2"
            />
            <input
              required
              type="number"
              min={1}
              value={customPriceInr}
              onChange={(e) => setCustomPriceInr(Number(e.target.value))}
              placeholder="Unit Price (₹) *"
              className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-xs font-bold"
            />
            <input
              required
              type="number"
              min={1}
              value={customQty}
              onChange={(e) => setCustomQty(Number(e.target.value))}
              placeholder="Qty"
              className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-xs"
            />
            <select
              value={customItemType}
              onChange={(e) => setCustomItemType(e.target.value as ItemType)}
              className="h-10 rounded-lg border border-slate-300 px-3 text-xs"
            >
              <option value="digital">Digital</option>
              <option value="service">Service</option>
              <option value="physical">Physical Gear</option>
            </select>
            <select
              value={payMethodType}
              onChange={(e) => setPayMethodType(e.target.value as OrderPaymentType)}
              className="h-10 rounded-lg border border-slate-300 px-3 text-xs"
            >
              <option value="upi">UPI Direct</option>
              <option value="bank">Bank Transfer</option>
              <option value="cod">Cash on Delivery</option>
              <option value="manual">Manual / Cash</option>
            </select>
          </div>

          <div className="grid gap-3 md:grid-cols-4">
            <input
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="Customer Name *"
              className="h-10 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <input
              required
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
              placeholder="Phone / WhatsApp *"
              className="h-10 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <input
              type="email"
              value={custEmail}
              onChange={(e) => setCustEmail(e.target.value)}
              placeholder="Email (optional)"
              className="h-10 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <input
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              placeholder="UTR / Reference (optional)"
              className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              placeholder="Order / delivery notes (optional)"
              className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <button
              type="submit"
              disabled={creatingOrder}
              className="h-10 rounded-lg bg-slate-900 px-5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-60"
            >
              {creatingOrder
                ? 'Creating...'
                : `Create Order · ${formatInr((Number(customPriceInr) || 0) * (Number(customQty) || 1))}`}
            </button>
          </div>
        </form>
      )}

      {/* Status Filter & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...ORDER_STATUSES] as const).map((status) => {
            const count =
              status === 'All'
                ? orders.length
                : orders.filter((o) => o.status === status).length;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  statusFilter === status
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search order code, phone..."
            className="h-9 w-56 rounded-lg border border-slate-300 pl-8 pr-3 text-xs"
          />
        </div>
      </div>

      {filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          {orders.length === 0
            ? 'No customer orders yet. Real storefront orders or manual orders appear here immediately.'
            : 'No orders match your current filter.'}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((ord) => (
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
                    onClick={() => {
                      if (editingOrderId === ord.id) {
                        setEditingOrderId(null);
                      } else {
                        setEditingOrderId(ord.id);
                        setEditDraft({
                          customerName: ord.customerName,
                          customerPhone: ord.customerPhone,
                          customerEmail: ord.customerEmail,
                          totalInr: ord.totalInr,
                        });
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit
                  </button>
                  {confirmDeleteOrderId === ord.id ? (
                    <span className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteAdminOrder(ord.id);
                          setConfirmDeleteOrderId(null);
                        }}
                        className="rounded-lg bg-rose-600 px-2.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
                      >
                        Delete?
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOrderId(null)}
                        className="rounded-lg border border-slate-200 px-2 py-2 text-xs text-slate-600"
                      >
                        Cancel
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteOrderId(ord.id)}
                      aria-label="Delete order"
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {editingOrderId === ord.id && (
                <div className="mt-3 grid gap-2 rounded-lg border border-sky-200 bg-sky-50/50 p-3 sm:grid-cols-12">
                  <input
                    value={editDraft.customerName}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, customerName: e.target.value }))
                    }
                    placeholder="Customer Name"
                    className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs sm:col-span-3"
                  />
                  <input
                    value={editDraft.customerPhone}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, customerPhone: e.target.value }))
                    }
                    placeholder="Phone"
                    className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs sm:col-span-3"
                  />
                  <input
                    value={editDraft.customerEmail}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, customerEmail: e.target.value }))
                    }
                    placeholder="Email"
                    className="h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs sm:col-span-3"
                  />
                  <input
                    type="number"
                    min={1}
                    value={editDraft.totalInr}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, totalInr: Number(e.target.value) }))
                    }
                    placeholder="Total ₹"
                    className="h-9 rounded-lg border border-sky-300 bg-white px-2.5 font-mono text-xs font-bold sm:col-span-1"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await updateAdminOrderDetails(ord.id, editDraft);
                      setEditingOrderId(null);
                    }}
                    className="h-9 rounded-lg bg-sky-600 px-3 text-xs font-bold text-white hover:bg-sky-700 sm:col-span-2"
                  >
                    Save Order
                  </button>
                </div>
              )}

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
