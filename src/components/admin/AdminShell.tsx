import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Briefcase,
  CreditCard,
  ExternalLink,
  FolderTree,
  Gamepad2,
  Globe,
  Image as ImageIcon,
  IndianRupee,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Package,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import { DEFAULT_GAMING_CATEGORIES } from '../../data/defaultGaming';
import {
  ensureGamingCategoriesSeeded,
  subscribeAdminGamingOrders,
  subscribeAdminGamingPayments,
  subscribeGamingCategoriesLive,
  subscribeGamingListingsLive,
} from '../../lib/gamingFirebase';
import {
  GamingCategory,
  GamingListing,
  GamingOrder,
  GamingPayment,
} from '../../types/gaming';
import { RIVO_LOGO_IMAGE } from '../../data/defaultCatalog';
import {
  ADMIN_EMAIL,
  ensureStarterCatalogBootstrapped,
  isSuperAdminEmail,
  signOutUser,
  subscribeAdminBanners,
  subscribeAdminCategories,
  subscribeAdminCoupons,
  subscribeAdminDemoWebsites,
  subscribeAdminInquiries,
  subscribeAdminLogs,
  subscribeAdminMediaAssets,
  subscribeAdminOrders,
  subscribeAdminPaymentMethods,
  subscribeAdminPayments,
  subscribeAdminPlans,
  subscribeAdminProducts,
  subscribeAdminRecords,
  subscribeAdminReviews,
  subscribeAdminServices,
  subscribeAdminTickets,
  subscribeAdminUsers,
} from '../../lib/firebase';
import {
  AdminLogEntry,
  AdminRecord,
  CouponItem,
  CustomerInquiry,
  DemoWebsiteItem,
  MediaAsset,
  PaymentMethod,
  PaymentTransaction,
  PromoBanner,
  ReviewItem,
  RivoCategoryItem,
  RivoOrder,
  RivoPlan,
  RivoProduct,
  RivoService,
  StoreSettings,
  SupportTicket,
  UserProfile,
} from '../../types/rivo';
import {
  AdminCategoriesManager,
  AdminDemoWebsitesManager,
  AdminProductsManager,
  AdminServicesManager,
} from './AdminCatalogModules';
import {
  AdminCouponsManager,
  AdminCustomersAndReviews,
  AdminOrdersManager,
  AdminPaymentsManager,
} from './AdminCommerceModules';
import { AdminOverview } from './AdminOverview';
import {
  AdminMediaManager,
  AdminPlansManager,
  AdminPricingManager,
} from './AdminPlansAndPricing';
import {
  AdminContentAndSettings,
  AdminSecurityAndLogs,
  AdminSupportInbox,
} from './AdminSupportAndSettings';

import { AdminGamingManager } from './AdminGamingManager';
import { FirebaseStatusBanner } from '../FirebaseStatusBanner';

interface AdminShellProps {
  user: User | null;
  isLocalBackupMode?: boolean;
  settings: StoreSettings;
  onSettingsUpdated: (next: StoreSettings) => void;
  onSignOut?: () => Promise<void> | void;
  onGoToStorefront: () => void;
}

type AdminTab =
  | 'overview'
  | 'gaming'
  | 'categories'
  | 'products'
  | 'plans'
  | 'pricing'
  | 'orders'
  | 'payments'
  | 'services'
  | 'demos'
  | 'coupons'
  | 'customers'
  | 'support'
  | 'media'
  | 'settings'
  | 'security';

export const AdminShell: React.FC<AdminShellProps> = ({
  user,
  isLocalBackupMode = false,
  settings,
  onSettingsUpdated,
  onSignOut,
  onGoToStorefront,
}) => {
  const effectiveEmail = user?.email || ADMIN_EMAIL;
  const isOwner = isSuperAdminEmail(effectiveEmail);
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [syncError, setSyncError] = useState('');

  const [orders, setOrders] = useState<RivoOrder[]>([]);
  const [payments, setPayments] = useState<PaymentTransaction[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [products, setProducts] = useState<RivoProduct[]>([]);
  const [categories, setCategories] = useState<RivoCategoryItem[]>([]);
  const [plans, setPlans] = useState<RivoPlan[]>([]);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);
  const [services, setServices] = useState<RivoService[]>([]);
  const [demos, setDemos] = useState<DemoWebsiteItem[]>([]);
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [inquiries, setInquiries] = useState<CustomerInquiry[]>([]);
  const [banners, setBanners] = useState<PromoBanner[]>([]);
  const [admins, setAdmins] = useState<AdminRecord[]>([]);
  const [logs, setLogs] = useState<AdminLogEntry[]>([]);
  const [gamingCategories, setGamingCategories] = useState<GamingCategory[]>(DEFAULT_GAMING_CATEGORIES);
  const [gamingListings, setGamingListings] = useState<GamingListing[]>([]);
  const [gamingOrders, setGamingOrders] = useState<GamingOrder[]>([]);
  const [gamingPayments, setGamingPayments] = useState<GamingPayment[]>([]);

  useEffect(() => {
    if (!isLocalBackupMode && user) {
      void ensureStarterCatalogBootstrapped();
      void ensureGamingCategoriesSeeded();
    }
    const onErr = (err: Error) => setSyncError(err.message);
    const unsubs = [
      subscribeAdminOrders(setOrders, onErr),
      subscribeAdminPayments(setPayments, onErr),
      subscribeAdminPaymentMethods(setPaymentMethods, onErr),
      subscribeAdminProducts(setProducts, onErr),
      subscribeAdminCategories(setCategories, onErr),
      subscribeAdminPlans(setPlans, onErr),
      subscribeAdminMediaAssets(setMediaAssets, onErr),
      subscribeAdminServices(setServices, onErr),
      subscribeAdminDemoWebsites(setDemos, onErr),
      subscribeAdminCoupons(setCoupons, onErr),
      subscribeAdminUsers(setUsers, onErr),
      subscribeAdminReviews(setReviews, onErr),
      subscribeAdminTickets(setTickets, onErr),
      subscribeAdminInquiries(setInquiries, onErr),
      subscribeAdminBanners(setBanners, onErr),
      subscribeAdminLogs(setLogs, onErr),
      subscribeGamingCategoriesLive(setGamingCategories, true),
      subscribeGamingListingsLive(setGamingListings, true),
      subscribeAdminGamingOrders(setGamingOrders, onErr),
      subscribeAdminGamingPayments(setGamingPayments, onErr),
    ];
    if (isOwner) {
      unsubs.push(subscribeAdminRecords(setAdmins, onErr));
    }
    return () => unsubs.forEach((u) => u());
  }, [isOwner, isLocalBackupMode, user]);

  const pendingGamingOrderCount = gamingOrders.filter(
    (o) => o.paymentStatus === 'Pending' || o.paymentStatus === 'Verification Pending'
  ).length;

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'gaming', label: 'Gaming Marketplace', icon: Gamepad2, badge: pendingGamingOrderCount },
    { id: 'categories', label: 'Category Management', icon: FolderTree },
    { id: 'products', label: 'Product Management', icon: Package },
    { id: 'plans', label: 'Plan Management', icon: Layers },
    { id: 'pricing', label: 'Pricing Management', icon: IndianRupee },
    { id: 'orders', label: 'Order Management', icon: ShoppingBag, badge: orders.filter((o) => o.status === 'Pending').length },
    { id: 'payments', label: 'Payments & UPI QR', icon: CreditCard, badge: payments.filter((p) => p.status === 'Verification Pending').length },
    { id: 'services', label: 'Services', icon: Briefcase },
    { id: 'demos', label: 'Demo Websites', icon: Globe },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'customers', label: 'Customer Management', icon: Users },
    { id: 'support', label: 'Support Tickets', icon: LifeBuoy, badge: tickets.filter((t) => t.status === 'Open').length },
    { id: 'media', label: 'Image Management', icon: ImageIcon },
    { id: 'settings', label: 'Homepage & Settings', icon: Settings },
    { id: 'security', label: 'Roles & Audit Logs', icon: Shield },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Fixed Dark Midnight-Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0B1324] text-slate-200 transition-transform lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <img
              src={RIVO_LOGO_IMAGE}
              alt="RIVO Admin"
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-lg border border-slate-700 object-cover"
            />
            <div>
              <p className="font-display text-base font-black tracking-[0.14em] text-white">RIVO</p>
              <p className="text-[10px] font-semibold tracking-wider text-sky-400 uppercase">
                Private Admin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="text-slate-400 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="rounded bg-sky-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950 tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-semibold text-white">{effectiveEmail}</p>
            {isOwner && (
              <span className="shrink-0 rounded bg-sky-500/20 px-1.5 py-0.5 text-[10px] font-bold text-sky-300 uppercase">
                Super
              </span>
            )}
          </div>
          {isLocalBackupMode && (
            <p className="mt-1 text-[10px] text-amber-300">Local Fallback Preview Mode</p>
          )}
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={onGoToStorefront}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-700 py-2 text-[11px] font-semibold text-slate-300 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Store
            </button>
            <button
              type="button"
              onClick={() => void (onSignOut ? onSignOut() : signOutUser())}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-slate-800 py-2 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <FirebaseStatusBanner />
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-700 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-lg font-bold text-slate-950">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>
          <span className="hidden font-mono text-xs text-slate-500 sm:inline">
            {isLocalBackupMode ? 'localStorage Fallback Sync' : 'Live Firestore Sync'}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          {syncError && (
            <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              Sync note: {syncError}
            </div>
          )}

          {activeTab === 'overview' && (
            <AdminOverview
              orders={orders}
              products={products}
              users={users}
              tickets={tickets}
              onNavigateTab={(t) => setActiveTab(t as AdminTab)}
            />
          )}
          {activeTab === 'gaming' && (
            <AdminGamingManager
              categories={gamingCategories}
              listings={gamingListings}
              orders={gamingOrders}
              payments={gamingPayments}
              settings={settings}
            />
          )}
          {activeTab === 'orders' && (
            <AdminOrdersManager
              orders={orders}
              products={products}
              settings={settings}
              onSettingsUpdated={onSettingsUpdated}
            />
          )}
          {activeTab === 'payments' && (
            <AdminPaymentsManager methods={paymentMethods} transactions={payments} />
          )}
          {activeTab === 'products' && (
            <AdminProductsManager products={products} categories={categories} />
          )}
          {activeTab === 'categories' && (
            <AdminCategoriesManager categories={categories} products={products} />
          )}
          {activeTab === 'plans' && (
            <AdminPlansManager plans={plans} categories={categories} />
          )}
          {activeTab === 'pricing' && (
            <AdminPricingManager
              plans={plans}
              products={products}
              services={services}
              demos={demos}
              categories={categories}
            />
          )}
          {activeTab === 'services' && <AdminServicesManager services={services} />}
          {activeTab === 'demos' && <AdminDemoWebsitesManager demos={demos} />}
          {activeTab === 'coupons' && <AdminCouponsManager coupons={coupons} />}
          {activeTab === 'customers' && (
            <AdminCustomersAndReviews users={users} orders={orders} reviews={reviews} />
          )}
          {activeTab === 'support' && (
            <AdminSupportInbox tickets={tickets} inquiries={inquiries} />
          )}
          {activeTab === 'media' && <AdminMediaManager assets={mediaAssets} />}
          {activeTab === 'settings' && (
            <AdminContentAndSettings
              settings={settings}
              banners={banners}
              onSettingsUpdated={onSettingsUpdated}
            />
          )}
          {activeTab === 'security' && (
            <AdminSecurityAndLogs
              currentEmail={effectiveEmail}
              admins={admins}
              logs={logs}
            />
          )}
        </main>
      </div>
    </div>
  );
};
