import React, { useEffect, useState } from 'react';
import {
  Check,
  Database,
  ExternalLink,
  Instagram,
  Send,
  Shield,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  ADMIN_EMAIL,
  deleteAdminBanner,
  deleteAdminInquiry,
  deleteAdminTicket,
  postSupportMessage,
  removeAdminRecord,
  saveAdminBanner,
  saveAdminRecord,
  saveStoreSettings,
  seedStarterBanners,
  subscribeTicketMessages,
  updateInquiryStatus,
  updateSupportTicketStatus,
} from '../../lib/firebase';
import { compressGalleryImage } from '../../lib/imageUpload';
import {
  AdminLogEntry,
  AdminRecord,
  CustomerInquiry,
  DEFAULT_INSTAGRAM_DISPLAY_NAME,
  DEFAULT_INSTAGRAM_URL,
  DEFAULT_INSTAGRAM_USERNAME,
  getSafeInstagramUrl,
  INQUIRY_STATUSES,
  InquiryStatus,
  normalizeInstagramUsername,
  PromoBanner,
  StoreSettings,
  SupportMessage,
  SupportTicket,
  TICKET_STATUSES,
  TicketStatus,
} from '../../types/rivo';

// ============================================================================
// 1. SUPPORT TICKETS & CONTACT INQUIRIES INBOX
// ============================================================================
export const AdminSupportInbox: React.FC<{
  tickets: SupportTicket[];
  inquiries: CustomerInquiry[];
}> = ({ tickets, inquiries }) => {
  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [reply, setReply] = useState('');

  useEffect(() => {
    if (!activeTicket) {
      setMessages([]);
      return;
    }
    const unsub = subscribeTicketMessages(activeTicket.id, setMessages);
    return () => unsub();
  }, [activeTicket]);

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !reply.trim()) return;
    await postSupportMessage(activeTicket.id, 'admin', 'RIVO Support Admin', reply.trim());
    if (activeTicket.status === 'Open') {
      await updateSupportTicketStatus(activeTicket.id, 'In Progress');
    }
    setReply('');
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-xl font-bold text-slate-950">
          Support Tickets Inbox ({tickets.length})
        </h2>
        <p className="text-xs text-slate-500">
          Reply to live customer tickets and update resolution status in real time.
        </p>

        <div className="mt-4 grid gap-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            {tickets.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
                No support tickets yet.
              </div>
            ) : (
              tickets.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTicket(t)}
                  className={`w-full rounded-xl border p-3.5 text-left text-xs transition-colors ${
                    activeTicket?.id === t.id
                      ? 'border-sky-500 bg-sky-50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-bold text-sky-700">{t.ticketNumber}</span>
                    <span className="font-bold text-slate-700">{t.status}</span>
                  </div>
                  <p className="mt-1 font-semibold text-slate-950">{t.subject}</p>
                  <p className="text-slate-500">
                    {t.customerName} · {t.category}
                  </p>
                </button>
              ))
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
            {activeTicket ? (
              <div className="flex h-full flex-col">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <p className="font-mono text-xs font-bold text-sky-700">
                      {activeTicket.ticketNumber}
                    </p>
                    <h3 className="font-display text-base font-bold text-slate-950">
                      {activeTicket.subject}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {activeTicket.customerName} ({activeTicket.customerEmail})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={activeTicket.status}
                      onChange={async (e) => {
                        const next = e.target.value as TicketStatus;
                        await updateSupportTicketStatus(activeTicket.id, next);
                        setActiveTicket({ ...activeTicket, status: next });
                      }}
                      className="h-9 rounded-lg border border-slate-300 px-2.5 text-xs font-semibold"
                    >
                      {TICKET_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        void deleteAdminTicket(activeTicket.id);
                        setActiveTicket(null);
                      }}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="my-4 max-h-72 flex-1 space-y-2.5 overflow-y-auto">
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3 text-xs ${
                        m.senderRole === 'admin'
                          ? 'ml-8 bg-sky-50 border border-sky-200 text-slate-900'
                          : 'mr-8 bg-slate-50 border border-slate-200 text-slate-800'
                      }`}
                    >
                      <p className="font-bold text-slate-700">{m.senderName}</p>
                      <p className="mt-1 whitespace-pre-wrap">{m.message}</p>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleReply} className="flex gap-2 border-t border-slate-100 pt-3">
                  <input
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    placeholder="Type an official RIVO Support reply..."
                    className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white hover:bg-sky-700"
                  >
                    <Send className="h-3.5 w-3.5" /> Reply
                  </button>
                </form>
              </div>
            ) : (
              <p className="py-12 text-center text-xs text-slate-500">
                Select a ticket on the left to read its thread and reply.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Contact Inquiries */}
      <div className="space-y-3">
        <h3 className="font-display text-lg font-bold text-slate-950">
          Contact &amp; Newsletter Messages ({inquiries.length})
        </h3>
        <div className="space-y-2.5">
          {inquiries.map((inq) => (
            <div
              key={inq.id}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs"
            >
              <div className="max-w-2xl">
                <p className="font-bold text-slate-950">
                  {inq.customerName}{' '}
                  <span className="font-normal text-slate-500">({inq.contactInfo})</span>
                </p>
                <p className="text-[11px] font-semibold text-sky-700">{inq.category}</p>
                <p className="mt-1 text-slate-600">{inq.message}</p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={inq.status}
                  onChange={(e) =>
                    void updateInquiryStatus(inq.id, e.target.value as InquiryStatus)
                  }
                  className="h-8 rounded border border-slate-300 px-2 text-xs"
                >
                  {INQUIRY_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void deleteAdminInquiry(inq.id)}
                  className="rounded border border-rose-200 p-1.5 text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. HOMEPAGE BANNERS & STORE SETTINGS
// ============================================================================
export const AdminContentAndSettings: React.FC<{
  settings: StoreSettings;
  banners: PromoBanner[];
  onSettingsUpdated: (next: StoreSettings) => void;
}> = ({ settings, banners, onSettingsUpdated }) => {
  const [draft, setDraft] = useState<StoreSettings>(settings);
  const [saved, setSaved] = useState(false);

  const [bTitle, setBTitle] = useState('');
  const [bKicker, setBKicker] = useState('LIMITED TIME OFFER');
  const [bSub, setBSub] = useState('');
  const [bCta, setBCta] = useState('Shop Now');
  const [bPath, setBPath] = useState('/products');
  const [bPlacement, setBPlacement] = useState<'promo-left' | 'promo-right'>('promo-left');
  const [bImage, setBImage] = useState('/src/assets/images/rivo_promo_controller_dark_1797165503752.jpg');

  const [urlError, setUrlError] = useState('');

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError('');
    const rawIgUrl = (draft.instagramUrl || '').trim();
    if (rawIgUrl && !/^https?:\/\/[^\s]+/i.test(rawIgUrl)) {
      setUrlError('Please enter a valid Instagram URL starting with https://');
      return;
    }
    const normalizedDraft: StoreSettings = {
      ...draft,
      instagramUrl: getSafeInstagramUrl(rawIgUrl || DEFAULT_INSTAGRAM_URL),
      instagramUsername: normalizeInstagramUsername(
        draft.instagramUsername || DEFAULT_INSTAGRAM_USERNAME
      ),
      instagramDisplayName:
        draft.instagramDisplayName?.trim() || DEFAULT_INSTAGRAM_DISPLAY_NAME,
      showInstagram: draft.showInstagram !== false,
    };
    await saveStoreSettings(normalizedDraft);
    setDraft(normalizedDraft);
    onSettingsUpdated(normalizedDraft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleAddBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveAdminBanner(
      {
        placement: bPlacement,
        kicker: bKicker,
        title: bTitle,
        subtitle: bSub,
        ctaLabel: bCta,
        ctaPath: bPath,
        imageUrl: bImage,
        accent: bPlacement === 'promo-left' ? 'violet' : 'sky',
        active: true,
      },
      false
    );
    setBTitle('');
    setBSub('');
  };

  return (
    <div className="space-y-8">
      {/* Website & Contact Settings */}
      <form
        onSubmit={handleSaveSettings}
        className="space-y-4 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-950">
              Website Content, Hero &amp; WhatsApp Settings
            </h2>
            <p className="text-xs text-slate-500">
              Changes reflect immediately on the live customer storefront.
            </p>
          </div>
          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
              <Check className="h-4 w-4" /> Saved live
            </span>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Brand Name</label>
            <input
              value={draft.storeName}
              onChange={(e) => setDraft({ ...draft, storeName: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              WhatsApp Number
            </label>
            <input
              value={draft.whatsappNumber}
              onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Support Email</label>
            <input
              value={draft.supportEmail}
              onChange={(e) => setDraft({ ...draft, supportEmail: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">Hero Headline</label>
            <input
              value={draft.heroHeadline}
              onChange={(e) => setDraft({ ...draft, heroHeadline: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm font-bold"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              Announcement Bar Text
            </label>
            <input
              value={draft.announcementText}
              onChange={(e) => setDraft({ ...draft, announcementText: e.target.value })}
              className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">Hero Subtitle</label>
          <textarea
            rows={2}
            value={draft.heroSubtitle}
            onChange={(e) => setDraft({ ...draft, heroSubtitle: e.target.value })}
            className="w-full rounded-lg border border-slate-300 p-2.5 text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <img
            src={draft.heroBannerUrl}
            alt="Hero Banner"
            referrerPolicy="no-referrer"
            className="h-14 w-24 rounded-lg border border-slate-200 object-cover"
          />
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700">
            <Upload className="h-3.5 w-3.5" /> Change Hero Banner from Album
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                const r = await compressGalleryImage(f, 1200);
                setDraft({ ...draft, heroBannerUrl: r.dataUrl });
              }}
            />
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={draft.showAnnouncement}
              onChange={(e) => setDraft({ ...draft, showAnnouncement: e.target.checked })}
            />
            Show Top Bar
          </label>
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={draft.showPromo}
              onChange={(e) => setDraft({ ...draft, showPromo: e.target.checked })}
            />
            Show Promo Banners
          </label>
        </div>

        {/* Official Instagram Profile Settings */}
        <div className="rounded-xl border border-pink-200 bg-gradient-to-br from-pink-50/50 via-white to-purple-50/40 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 text-white">
                <Instagram className="h-4 w-4" />
              </span>
              <div>
                <h3 className="font-display text-sm font-bold text-slate-950">
                  Official Instagram Profile Settings
                </h3>
                <p className="text-[11px] text-slate-500">
                  Admin-only control for the Instagram profile shown on the homepage, header, footer, and contact page.
                </p>
              </div>
            </div>

            <a
              href={getSafeInstagramUrl(draft.instagramUrl)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-pink-200 bg-white px-3 py-1.5 text-xs font-bold text-pink-700 transition-colors hover:border-pink-400 hover:bg-pink-50"
            >
              <span>Test Link</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {urlError && (
            <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {urlError}
            </p>
          )}

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Instagram Display Name
              </label>
              <input
                value={draft.instagramDisplayName ?? DEFAULT_INSTAGRAM_DISPLAY_NAME}
                onChange={(e) => setDraft({ ...draft, instagramDisplayName: e.target.value })}
                placeholder="RIVO Studio"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Instagram Username
              </label>
              <input
                value={draft.instagramUsername ?? DEFAULT_INSTAGRAM_USERNAME}
                onChange={(e) => setDraft({ ...draft, instagramUsername: e.target.value })}
                placeholder="@rivo.studioo"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Instagram Profile URL
              </label>
              <input
                type="url"
                value={draft.instagramUrl ?? DEFAULT_INSTAGRAM_URL}
                onChange={(e) => setDraft({ ...draft, instagramUrl: e.target.value })}
                placeholder="https://www.instagram.com/rivo.studioo/"
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs"
              />
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={draft.showInstagram !== false}
                onChange={(e) => setDraft({ ...draft, showInstagram: e.target.checked })}
              />
              Show Official Instagram Profile Across Storefront
            </label>
            <span className="text-[11px] font-medium text-slate-500">
              Live handle preview:{' '}
              <strong className="text-slate-900">
                {draft.instagramDisplayName?.trim() || DEFAULT_INSTAGRAM_DISPLAY_NAME}
              </strong>{' '}
              ({normalizeInstagramUsername(draft.instagramUsername)})
            </span>
          </div>
        </div>

        <button
          type="submit"
          className="rounded-lg bg-sky-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-sky-700"
        >
          Save Website &amp; Instagram Settings
        </button>
      </form>

      {/* Dual Promotional Banners */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-bold text-slate-950">
            Promotional Offer Banners
          </h3>
          <button
            type="button"
            onClick={() => void seedStarterBanners()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700"
          >
            <Database className="h-3.5 w-3.5 text-sky-600" /> Restore Default Banners
          </button>
        </div>

        <form onSubmit={handleAddBanner} className="grid gap-3 md:grid-cols-3">
          <input
            required
            value={bTitle}
            onChange={(e) => setBTitle(e.target.value)}
            placeholder="Banner Title (e.g. UP TO 30% OFF)"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          />
          <input
            value={bSub}
            onChange={(e) => setBSub(e.target.value)}
            placeholder="Subtitle"
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          />
          <select
            value={bPlacement}
            onChange={(e) => setBPlacement(e.target.value as 'promo-left' | 'promo-right')}
            className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
          >
            <option value="promo-left">Left Promo Slot</option>
            <option value="promo-right">Right Promo Slot</option>
          </select>
          <input
            value={bKicker}
            onChange={(e) => setBKicker(e.target.value)}
            placeholder="Kicker label"
            className="h-10 rounded-lg border border-slate-300 px-3 text-xs"
          />
          <div className="flex gap-2">
            <input
              value={bCta}
              onChange={(e) => setBCta(e.target.value)}
              placeholder="CTA Button"
              className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-xs"
            />
            <input
              value={bPath}
              onChange={(e) => setBPath(e.target.value)}
              placeholder="/demo-websites"
              className="h-10 flex-1 rounded-lg border border-slate-300 px-3 font-mono text-xs"
            />
          </div>
          <div className="flex gap-2">
            <label className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-1 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-700">
              <Upload className="h-3.5 w-3.5" /> Image
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  const r = await compressGalleryImage(f, 1000);
                  setBImage(r.dataUrl);
                }}
              />
            </label>
            <button
              type="submit"
              className="h-10 rounded-lg bg-sky-600 px-4 text-xs font-bold text-white"
            >
              Add Banner
            </button>
          </div>
        </form>

        <div className="grid gap-3 md:grid-cols-2">
          {banners.map((b) => (
            <div
              key={b.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 text-xs"
            >
              <div className="flex items-center gap-3">
                <img
                  src={b.imageUrl}
                  alt={b.title}
                  referrerPolicy="no-referrer"
                  className="h-12 w-18 rounded object-cover"
                />
                <div>
                  <p className="font-bold text-slate-900">{b.title}</p>
                  <p className="text-slate-500">
                    {b.placement} → {b.ctaPath}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void deleteAdminBanner(b.id)}
                className="text-rose-600 hover:underline"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. ADMIN SECURITY, ROLES & IMMUTABLE ACTIVITY LOGS
// ============================================================================
export const AdminSecurityAndLogs: React.FC<{
  currentEmail: string;
  admins: AdminRecord[];
  logs: AdminLogEntry[];
}> = ({ currentEmail, admins, logs }) => {
  const [newUid, setNewUid] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState<'admin' | 'superadmin'>('admin');
  const isOwner = currentEmail.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUid.trim() || !newEmail.trim()) return;
    await saveAdminRecord(newUid.trim(), newEmail.trim(), newRole);
    setNewUid('');
    setNewEmail('');
  };

  return (
    <div className="space-y-8">
      {/* Role Access */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-sky-600" />
          <h2 className="font-display text-lg font-bold text-slate-950">
            Admin Account &amp; Role Management
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Public admin registration is permanently disabled. Only the primary owner ({ADMIN_EMAIL}) can add or revoke delegated admin UIDs.
        </p>

        {isOwner && (
          <form onSubmit={handleAddAdmin} className="mt-4 grid gap-3 md:grid-cols-4">
            <input
              required
              value={newUid}
              onChange={(e) => setNewUid(e.target.value)}
              placeholder="Firebase User UID *"
              className="h-10 rounded-lg border border-slate-300 px-3 font-mono text-xs"
            />
            <input
              required
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Verified Admin Email *"
              className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
            />
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as 'admin' | 'superadmin')}
              className="h-10 rounded-lg border border-slate-300 px-3 text-sm"
            >
              <option value="admin">Admin</option>
              <option value="superadmin">Super Admin</option>
            </select>
            <button
              type="submit"
              className="h-10 rounded-lg bg-slate-900 text-xs font-bold text-white hover:bg-sky-700"
            >
              Grant Admin Role
            </button>
          </form>
        )}

        <div className="mt-4 space-y-2 text-xs">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
            <div>
              <p className="font-bold text-slate-900">{ADMIN_EMAIL}</p>
              <p className="text-slate-500">Primary Store Owner (Protected)</p>
            </div>
            <span className="font-mono font-bold text-sky-700">OWNER</span>
          </div>
          {admins.map((a) => (
            <div
              key={a.uid}
              className="flex items-center justify-between rounded-lg border border-slate-200 p-3"
            >
              <div>
                <p className="font-bold text-slate-900">{a.email}</p>
                <p className="font-mono text-[11px] text-slate-500">UID: {a.uid}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[11px] uppercase text-slate-700">{a.role}</span>
                {isOwner && (
                  <button
                    type="button"
                    onClick={() => void removeAdminRecord(a.uid)}
                    className="text-rose-600 hover:underline"
                  >
                    Revoke
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Immutable Audit Trail */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="font-display text-lg font-bold text-slate-950">
          Admin Activity Logs ({logs.length})
        </h3>
        <p className="text-xs text-slate-500">
          Immutable security log recording catalog, payment verification, order, and settings actions.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2.5">Time</th>
                <th className="px-3 py-2.5">Action</th>
                <th className="px-3 py-2.5">Target</th>
                <th className="px-3 py-2.5">Details</th>
                <th className="px-3 py-2.5">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-slate-500">
                    Admin actions will appear here automatically.
                  </td>
                </tr>
              ) : (
                logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-slate-500">
                      {new Date(l.createdAtMs).toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2.5 font-bold text-slate-900">{l.action}</td>
                    <td className="px-3 py-2.5 font-mono text-sky-700">{l.entityType}</td>
                    <td className="px-3 py-2.5 text-slate-600">{l.details}</td>
                    <td className="px-3 py-2.5 text-slate-500">{l.actorEmail}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
