import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Headphones,
  Mail,
  MessageCircle,
  Package,
  Search,
  Send,
  Wrench,
} from 'lucide-react';
import {
  createSupportTicket,
  lookupSupportTicketByNumber,
  postSupportMessage,
  subscribeTicketMessages,
} from '../../lib/firebase';
import {
  buildWhatsAppLink,
  StoreSettings,
  SupportMessage,
  SupportTicket,
  UserProfile,
} from '../../types/rivo';

interface SupportCenterPageProps {
  settings: StoreSettings;
  userProfile: UserProfile | null;
  initialTicketCode?: string;
}

export const SupportCenterPage: React.FC<SupportCenterPageProps> = ({
  settings,
  userProfile,
  initialTicketCode = '',
}) => {
  const [name, setName] = useState(userProfile?.displayName || '');
  const [email, setEmail] = useState(userProfile?.email || '');
  const [category, setCategory] = useState('Order Help');
  const [orderCode, setOrderCode] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<SupportTicket | null>(null);
  const [formError, setFormError] = useState('');

  // Ticket Lookup & Thread
  const [lookupCode, setLookupCode] = useState(initialTicketCode);
  const [trackedTicket, setTrackedTicket] = useState<SupportTicket | null>(null);
  const [lookupError, setLookupError] = useState('');
  const [threadMessages, setThreadMessages] = useState<SupportMessage[]>([]);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  useEffect(() => {
    if (userProfile) {
      setName((prev) => prev || userProfile.displayName);
      setEmail((prev) => prev || userProfile.email);
    }
  }, [userProfile]);

  useEffect(() => {
    if (initialTicketCode) {
      void handleLookup(initialTicketCode);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTicketCode]);

  useEffect(() => {
    if (!trackedTicket) {
      setThreadMessages([]);
      return;
    }
    const unsub = subscribeTicketMessages(trackedTicket.id, setThreadMessages);
    return () => unsub();
  }, [trackedTicket]);

  const handleLookup = async (codeToFind: string) => {
    setLookupError('');
    const clean = codeToFind.trim().toUpperCase();
    if (!clean) return;
    try {
      const found = await lookupSupportTicketByNumber(clean);
      if (!found) {
        setTrackedTicket(null);
        setLookupError(`No ticket found for "${clean}". Double-check your RIVO-TKT code.`);
      } else {
        setTrackedTicket(found);
      }
    } catch {
      setLookupError('Could not look up that ticket right now.');
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (name.trim().length < 2 || !email.includes('@') || subject.trim().length < 3 || message.trim().length < 5) {
      setFormError('Please fill in your name, valid email, subject, and issue description.');
      return;
    }
    setSubmitting(true);
    try {
      const ticket = await createSupportTicket({
        customerName: name,
        customerEmail: email,
        category,
        orderCode,
        subject,
        message,
      });
      setCreatedTicket(ticket);
      setTrackedTicket(ticket);
      setLookupCode(ticket.ticketNumber);
      setSubject('');
      setMessage('');
      setOrderCode('');
    } catch {
      setFormError('Could not create your ticket. Please try WhatsApp support.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCustomerReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackedTicket || !replyText.trim()) return;
    setSendingReply(true);
    try {
      await postSupportMessage(
        trackedTicket.id,
        'customer',
        trackedTicket.customerName || 'Customer',
        replyText.trim()
      );
      setReplyText('');
    } finally {
      setSendingReply(false);
    }
  };

  const waHref = buildWhatsAppLink(settings.whatsappNumber, settings.whatsappPrefill);

  const helpCards = [
    {
      title: 'Order Help',
      desc: 'Status updates, shipping tracking, and customization timelines.',
      icon: Package,
    },
    {
      title: 'Payment Help',
      desc: 'UPI UTR verification, Bank Transfer receipts, or invoice queries.',
      icon: CreditCard,
    },
    {
      title: 'Product Help',
      desc: 'Digital downloads, demo website setup, and hardware warranty.',
      icon: Headphones,
    },
    {
      title: 'Technical Help',
      desc: 'Plugin installation, account access, or tournament lobby support.',
      icon: Wrench,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-slate-800 pb-8 lg:flex-row lg:items-end">
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-sky-400 uppercase">
            RIVO Help Desk
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
            Customer Support Center
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-400">
            Chat directly on WhatsApp, submit a tracked support ticket, or check live replies on an existing RIVO ticket.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-xs font-bold text-slate-950 hover:bg-emerald-400 whitespace-nowrap"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp Support ({settings.whatsappNumber})
          </a>
          <a
            href={`mailto:${settings.supportEmail}`}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-[#0E172A] px-5 py-3 text-xs font-bold text-white hover:border-sky-400 whitespace-nowrap"
          >
            <Mail className="h-4 w-4 text-sky-400" />
            Email Support
          </a>
        </div>
      </div>

      {/* 4 Help Topic Cards */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {helpCards.map((card) => {
          const Icon = card.icon;
          const active = category === card.title;
          return (
            <button
              key={card.title}
              type="button"
              onClick={() => setCategory(card.title)}
              className={`rounded-xl border p-5 text-left transition-colors ${
                active
                  ? 'border-sky-400 bg-sky-500/10'
                  : 'border-slate-800 bg-[#0E172A] hover:border-slate-600'
              }`}
            >
              <Icon className="h-5 w-5 text-sky-400" />
              <h2 className="mt-3 font-display text-sm font-bold text-white">{card.title}</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{card.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Two-Column Workspace: Submit Ticket + Live Tracker */}
      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        {/* Left: Submit Support Ticket */}
        <div className="rounded-2xl border border-slate-800 bg-[#0E172A] p-6 lg:col-span-6">
          <h2 className="font-display text-xl font-bold text-white">Submit a Support Ticket</h2>
          <p className="mt-1 text-xs text-slate-400">
            Receive an instant ticket ID (RIVO-TKT-XXXXXX) with real-time replies from RIVO Admin.
          </p>

          {createdTicket && (
            <div className="mt-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs text-emerald-200">
              <p className="flex items-center gap-2 font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                Ticket Created: <span className="font-mono">{createdTicket.ticketNumber}</span>
              </p>
              <p className="mt-1">
                Save this ID to check status anytime. Your ticket is already loaded in the tracker on the right.
              </p>
            </div>
          )}

          {formError && (
            <div className="mt-4 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {formError}
            </div>
          )}

          <form onSubmit={handleCreateTicket} className="mt-5 space-y-3.5">
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Full Name *"
                className="h-10 rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your Email *"
                className="h-10 rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="h-10 rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
              >
                <option>Order Help</option>
                <option>Payment Help</option>
                <option>Product Help</option>
                <option>Technical Help</option>
              </select>
              <input
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                placeholder="Order Code (e.g. RIVO-AB12CD)"
                className="h-10 rounded-lg border border-slate-700 bg-[#070D19] px-3 font-mono text-xs uppercase text-white"
              />
            </div>

            <input
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Ticket Subject *"
              className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] px-3 text-sm text-white"
            />

            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your question, UTR reference, or issue in detail *"
              className="w-full rounded-lg border border-slate-700 bg-[#070D19] p-3 text-sm text-white"
            />

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-sky-500 text-xs font-bold text-slate-950 hover:bg-sky-400 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? 'Creating Ticket...' : 'Submit Support Ticket'}
            </button>
          </form>
        </div>

        {/* Right: Ticket Status Tracker & Live Thread */}
        <div className="rounded-2xl border border-slate-800 bg-[#0E172A] p-6 lg:col-span-6">
          <h2 className="font-display text-xl font-bold text-white">Track Ticket Status</h2>
          <p className="mt-1 text-xs text-slate-400">
            Enter your Ticket ID (e.g. RIVO-TKT-XXXXXX) to view status and chat with RIVO Support.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleLookup(lookupCode);
            }}
            className="mt-4 flex gap-2"
          >
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={lookupCode}
                onChange={(e) => setLookupCode(e.target.value)}
                placeholder="RIVO-TKT-XXXXXX"
                className="h-10 w-full rounded-lg border border-slate-700 bg-[#070D19] pl-9 pr-3 font-mono text-xs uppercase text-white"
              />
            </div>
            <button
              type="submit"
              className="h-10 rounded-lg bg-sky-500 px-5 text-xs font-bold text-slate-950 hover:bg-sky-400"
            >
              Track
            </button>
          </form>

          {lookupError && (
            <p className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300">
              {lookupError}
            </p>
          )}

          {trackedTicket ? (
            <div className="mt-5 flex flex-col rounded-xl border border-slate-800 bg-[#070D19] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div>
                  <p className="font-mono text-xs font-bold text-sky-400">
                    {trackedTicket.ticketNumber}
                  </p>
                  <h3 className="font-display text-sm font-bold text-white">
                    {trackedTicket.subject}
                  </h3>
                </div>
                <span className="rounded-md bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-300">
                  {trackedTicket.status}
                </span>
              </div>

              {/* Conversation Thread */}
              <div className="my-4 max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {threadMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl p-3 text-xs ${
                      m.senderRole === 'admin'
                        ? 'ml-6 border border-sky-500/30 bg-sky-500/10 text-sky-100'
                        : 'mr-6 border border-slate-800 bg-[#0E172A] text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="font-bold text-slate-200">
                        {m.senderRole === 'admin' ? 'RIVO Support Team' : m.senderName}
                      </span>
                      <span>
                        {new Date(m.createdAtMs).toLocaleTimeString('en-IN', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="mt-1 whitespace-pre-wrap leading-relaxed">{m.message}</p>
                  </div>
                ))}
              </div>

              {trackedTicket.status !== 'Closed' && (
                <form onSubmit={handleCustomerReply} className="flex gap-2 border-t border-slate-800 pt-3">
                  <input
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Write a follow-up message..."
                    className="h-9 flex-1 rounded-lg border border-slate-700 bg-[#0E172A] px-3 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={sendingReply}
                    className="h-9 rounded-lg bg-sky-500 px-4 text-xs font-bold text-slate-950 hover:bg-sky-400"
                  >
                    Reply
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="mt-6 rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
              Submitted or searched tickets appear here with real-time admin responses.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
