import React, { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CheckCircle2,
  Clock,
  IndianRupee,
  LifeBuoy,
  ShoppingBag,
  Users,
} from 'lucide-react';
import {
  formatInr,
  RivoOrder,
  RivoProduct,
  SupportTicket,
  UserProfile,
} from '../../types/rivo';

interface AdminOverviewProps {
  orders: RivoOrder[];
  products: RivoProduct[];
  users: UserProfile[];
  tickets: SupportTicket[];
  onNavigateTab: (tab: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  orders,
  products,
  users,
  tickets,
  onNavigateTab,
}) => {
  const stats = useMemo(() => {
    const paidOrders = orders.filter((o) => o.paymentStatus === 'Paid');
    const verifiedRevenue = paidOrders.reduce((s, o) => s + o.totalInr, 0);
    const pendingOrders = orders.filter(
      (o) => o.status === 'Pending' || o.paymentStatus === 'Verification Pending'
    ).length;
    const completedOrders = orders.filter((o) => o.status === 'Delivered').length;
    const openTickets = tickets.filter((t) => t.status === 'Open' || t.status === 'In Progress').length;
    const uniqueEmails = new Set([
      ...users.map((u) => u.email.toLowerCase()),
      ...orders.map((o) => o.customerEmail.toLowerCase()),
    ]);
    return {
      verifiedRevenue,
      totalOrders: orders.length,
      totalCustomers: uniqueEmails.size,
      pendingOrders,
      completedOrders,
      openTickets,
    };
  }, [orders, users, tickets]);

  const revenueSeries = useMemo(() => {
    const map = new Map<string, number>();
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      map.set(label, 0);
    }
    for (const o of orders) {
      if (o.status === 'Cancelled') continue;
      const label = new Date(o.createdAtMs).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
      if (map.has(label)) {
        map.set(label, (map.get(label) || 0) + o.totalInr);
      }
    }
    return Array.from(map.entries()).map(([date, amount]) => ({ date, amount }));
  }, [orders]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({
        name: name.length > 14 ? `${name.slice(0, 14)}…` : name,
        count,
      }))
      .slice(0, 8);
  }, [products]);

  const kpis = [
    {
      label: 'Verified Revenue',
      value: formatInr(stats.verifiedRevenue),
      icon: IndianRupee,
      accent: 'text-emerald-600 bg-emerald-50',
      tab: 'payments',
    },
    {
      label: 'Total Orders',
      value: String(stats.totalOrders),
      icon: ShoppingBag,
      accent: 'text-sky-600 bg-sky-50',
      tab: 'orders',
    },
    {
      label: 'Total Customers',
      value: String(stats.totalCustomers),
      icon: Users,
      accent: 'text-indigo-600 bg-indigo-50',
      tab: 'customers',
    },
    {
      label: 'Pending / Verify',
      value: String(stats.pendingOrders),
      icon: Clock,
      accent: 'text-amber-600 bg-amber-50',
      tab: 'orders',
    },
    {
      label: 'Completed Orders',
      value: String(stats.completedOrders),
      icon: CheckCircle2,
      accent: 'text-emerald-600 bg-emerald-50',
      tab: 'orders',
    },
    {
      label: 'Open Tickets',
      value: String(stats.openTickets),
      icon: LifeBuoy,
      accent: 'text-rose-600 bg-rose-50',
      tab: 'support',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigateTab(kpi.tab)}
              className="rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-sky-300"
            >
              <div className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${kpi.accent}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
              <p className="mt-3 text-xs font-medium text-slate-500">{kpi.label}</p>
              <p className="mt-1 font-display text-xl font-extrabold text-slate-950 tabular-nums">
                {kpi.value}
              </p>
            </button>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
          <h2 className="font-display text-base font-bold text-slate-950">
            7-Day Order Volume (INR)
          </h2>
          <p className="text-xs text-slate-500">Live customer order totals across the last 7 days</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip formatter={(val) => formatInr(Number(val ?? 0))} />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#0284c7"
                  fill="#0ea5e9"
                  fillOpacity={0.18}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
          <h2 className="font-display text-base font-bold text-slate-950">
            Catalog by Category
          </h2>
          <p className="text-xs text-slate-500">Active &amp; draft listings per category</p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" fill="#0f172a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-950">Recent Orders</h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              Manage all →
            </button>
          </div>
          {orders.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">
              No real customer orders yet. Real storefront orders appear here immediately.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {orders.slice(0, 5).map((o) => (
                <div key={o.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-mono font-bold text-slate-900">{o.orderCode}</p>
                    <p className="text-slate-500">{o.customerName}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-bold text-slate-950 tabular-nums">
                      {formatInr(o.totalInr)}
                    </p>
                    <p className="text-[11px] font-semibold text-amber-700">
                      {o.paymentStatus} · {o.status}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-slate-950">
              Latest Support Tickets
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('support')}
              className="text-xs font-semibold text-sky-700 hover:underline"
            >
              Open inbox →
            </button>
          </div>
          {tickets.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No support tickets submitted yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {tickets.slice(0, 5).map((t) => (
                <div key={t.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div className="min-w-0 pr-3">
                    <p className="truncate font-semibold text-slate-900">{t.subject}</p>
                    <p className="text-slate-500">
                      {t.ticketNumber} · {t.customerName}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-sky-700">{t.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
