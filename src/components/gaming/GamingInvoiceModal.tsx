import React from 'react';
import { CheckCircle2, Printer, ShieldCheck, X } from 'lucide-react';
import { GamingOrder } from '../../types/gaming';
import { formatInr, StoreSettings } from '../../types/rivo';

interface GamingInvoiceModalProps {
  order: GamingOrder;
  settings: StoreSettings;
  onClose: () => void;
}

export const GamingInvoiceModal: React.FC<GamingInvoiceModalProps> = ({
  order,
  settings,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 overflow-y-auto">
      <div className="my-8 w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Top Action Bar (hidden when printing) */}
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4 print:hidden">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
            <ShieldCheck className="h-4 w-4 text-sky-600" />
            Official RIVO Gaming Marketplace Invoice
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 py-2 text-xs font-bold text-white hover:bg-sky-600"
            >
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:text-slate-950"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Body */}
        <div className="space-y-6 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div>
              <p className="font-display text-2xl font-black tracking-[0.14em] text-slate-950">
                {settings.storeName || 'RIVO'}
              </p>
              <p className="text-[11px] font-bold tracking-[0.18em] text-sky-700 uppercase">
                Gaming Marketplace Receipt
              </p>
              <p className="mt-2 text-xs text-slate-500">{settings.businessAddress}</p>
              <p className="text-xs text-slate-500">
                {settings.supportEmail} · {settings.whatsappNumber}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <p className="font-mono text-xs font-bold text-slate-500 uppercase">Invoice / Receipt</p>
              <p className="mt-0.5 font-mono text-sm font-black text-slate-950">
                {order.receiptNumber || order.orderCode}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Order ID: <span className="font-mono font-bold text-slate-800">{order.orderCode}</span>
              </p>
              <p className="text-xs text-slate-500">
                Date:{' '}
                {new Date(order.createdAtMs).toLocaleString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <p className="font-bold tracking-wider text-slate-500 uppercase">Billed To</p>
              <p className="mt-1.5 font-display text-sm font-bold text-slate-950">
                {order.customerName}
              </p>
              <p className="text-slate-600">{order.customerEmail}</p>
              <p className="text-slate-600">{order.customerPhone}</p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs">
              <p className="font-bold tracking-wider text-slate-500 uppercase">Payment Details</p>
              <p className="mt-1.5 font-semibold text-slate-900">
                Method: {order.paymentMethod} ({order.paymentGateway === 'razorpay' ? 'Razorpay' : 'Verified UPI'})
              </p>
              <p className="font-mono text-slate-600">
                Ref: {order.razorpayPaymentId || order.paymentReference || 'Pending'}
              </p>
              <p className="mt-1 inline-flex items-center gap-1 font-bold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Status: {order.paymentStatus}
                {order.verifiedByServer ? ' (Server Verified)' : ''}
              </p>
            </div>
          </div>

          {/* Line Item Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Gaming Listing</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3 text-right">Amount (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="px-4 py-3.5 font-bold text-slate-950">{order.listingTitle}</td>
                  <td className="px-4 py-3.5 text-slate-600">{order.categoryName}</td>
                  <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-950 tabular-nums">
                    {formatInr(order.regularPriceInr)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="ml-auto max-w-xs space-y-2 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Listing Price</span>
              <span className="font-mono tabular-nums">{formatInr(order.regularPriceInr)}</span>
            </div>
            {order.discountInr > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span className="font-mono tabular-nums">− {formatInr(order.discountInr)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-black text-slate-950">
              <span>Total Paid</span>
              <span className="font-mono tabular-nums">{formatInr(order.totalInr)}</span>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 text-[11px] text-slate-500">
            Note: Digital delivery credentials are never printed on invoices or receipts. Access your encrypted delivery securely inside your RIVO Account → My Purchases.
          </div>
        </div>
      </div>
    </div>
  );
};
