import React, { useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { DEFAULT_FAQS } from '../../data/defaultCatalog';
import { createCustomerInquiry } from '../../lib/firebase';
import {
  buildWhatsAppLink,
  DEFAULT_INSTAGRAM_DISPLAY_NAME,
  getSafeInstagramUrl,
  normalizeInstagramUsername,
  StoreSettings,
} from '../../types/rivo';

// ============================================================================
// ABOUT RIVO PAGE (`/about`)
// ============================================================================
export const AboutPage: React.FC<{
  settings: StoreSettings;
  onNavigate: (path: string) => void;
}> = ({ settings, onNavigate }) => (
  <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
    <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">About RIVO</p>
    <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-950 sm:text-5xl">
      Built for Indian Creators, Founders &amp; Competitive Gamers.
    </h1>
    <p className="mt-5 text-base leading-relaxed text-slate-600">
      RIVO brings together three worlds under one verified storefront: performance gaming equipment &amp; verified gaming IDs, ready-to-launch ₹2,000–₹3,000 demo websites &amp; digital tools, and full-service creative production including custom web development, UGC ads, faceless videos, and brand identity systems.
    </p>

    <div className="mt-10 grid gap-5 sm:grid-cols-3">
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
        <Zap className="h-6 w-6 text-sky-600" />
        <h2 className="mt-3 font-display text-lg font-bold text-slate-950">Transparent INR Pricing</h2>
        <p className="mt-2 text-sm text-slate-600">
          Clear upfront Indian Rupee pricing across hardware, digital plugins, creative services, and demo websites — no surprise agency markups.
        </p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
        <ShieldCheck className="h-6 w-6 text-sky-600" />
        <h2 className="mt-3 font-display text-lg font-bold text-slate-950">Verified Payments</h2>
        <p className="mt-2 text-sm text-slate-600">
          Every manual UPI and bank transfer UTR is audited by our team before fulfillment, with full tracking inside your customer account.
        </p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
        <Sparkles className="h-6 w-6 text-sky-600" />
        <h2 className="mt-3 font-display text-lg font-bold text-slate-950">Direct Human Support</h2>
        <p className="mt-2 text-sm text-slate-600">
          Reach our support desk directly on WhatsApp ({settings.whatsappNumber}) or open a tracked ticket anytime at /support.
        </p>
      </div>
    </div>

    <div className="mt-10 flex flex-wrap gap-3">
      <button
        type="button"
        onClick={() => onNavigate('/products')}
        className="rounded-lg bg-slate-950 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-sky-600"
      >
        Explore Catalog
      </button>
      <button
        type="button"
        onClick={() => onNavigate('/website-development')}
        className="rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-bold text-slate-900 transition-colors hover:border-sky-600 hover:text-sky-700"
      >
        Website Development &amp; Demos
      </button>
    </div>
  </div>
);

// ============================================================================
// CONTACT US PAGE (`/contact`)
// ============================================================================
export const ContactPage: React.FC<{ settings: StoreSettings }> = ({ settings }) => {
  const [name, setName] = useState('');
  const [business, setBusiness] = useState('');
  const [contact, setContact] = useState('');
  const [category, setCategory] = useState('Website Development');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2 || contact.trim().length < 5 || message.trim().length < 5) {
      setError('Please enter your name, email/phone, and project message.');
      return;
    }
    setSubmitting(true);
    try {
      await createCustomerInquiry({
        customerName: name,
        businessName: business,
        contactInfo: contact,
        category,
        message,
      });
      setSubmitted(true);
      setName('');
      setBusiness('');
      setContact('');
      setMessage('');
    } catch {
      setError('Could not send your message right now. Please try WhatsApp support.');
    } finally {
      setSubmitting(false);
    }
  };

  const waHref = buildWhatsAppLink(settings.whatsappNumber, settings.whatsappPrefill);
  const instagramUrl = getSafeInstagramUrl(settings.instagramUrl);
  const instagramUsername = normalizeInstagramUsername(settings.instagramUsername);
  const instagramDisplayName =
    settings.instagramDisplayName?.trim() || DEFAULT_INSTAGRAM_DISPLAY_NAME;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">Contact RIVO</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-950 sm:text-4xl">
            Let&apos;s build or upgrade your setup.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-600">
            Have a custom website requirement, bulk gaming gear inquiry, or creative brief? Send us a message or chat directly on WhatsApp.
          </p>

          <div className="mt-8 space-y-4">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 transition-colors hover:bg-emerald-100/80"
            >
              <MessageCircle className="h-6 w-6 shrink-0 text-emerald-600" />
              <div>
                <p className="font-display text-sm font-bold text-emerald-950">WhatsApp Support</p>
                <p className="text-xs text-emerald-700">{settings.whatsappNumber} · Instant Chat</p>
              </div>
            </a>

            {settings.showInstagram !== false && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-4 rounded-xl border border-pink-200 bg-gradient-to-r from-pink-50 to-purple-50 p-4 transition-colors hover:border-pink-400"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 text-white">
                  <Instagram className="h-5 w-5" />
                </span>
                <div>
                  <p className="font-display text-sm font-bold text-slate-950">
                    {instagramDisplayName}{' '}
                    <span className="font-mono text-xs font-semibold text-pink-700">
                      ({instagramUsername})
                    </span>
                  </p>
                  <p className="text-xs text-slate-600">Follow Us on Instagram · Official Studio</p>
                </div>
              </a>
            )}

            <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <Mail className="h-5 w-5 shrink-0 text-sky-600" />
              <div>
                <p className="font-display text-sm font-bold text-slate-950">Email Desk</p>
                <p className="text-xs text-slate-600">{settings.supportEmail}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <Clock className="h-5 w-5 shrink-0 text-sky-600" />
              <div>
                <p className="font-display text-sm font-bold text-slate-950">Business Hours</p>
                <p className="text-xs text-slate-600">{settings.businessHours}</p>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
              <MapPin className="h-5 w-5 shrink-0 text-sky-600" />
              <div>
                <p className="font-display text-sm font-bold text-slate-950">Fulfillment</p>
                <p className="text-xs text-slate-600">{settings.businessAddress}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 sm:p-8 lg:col-span-7">
          {submitted ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
              <h2 className="mt-4 font-display text-2xl font-bold text-slate-950">Inquiry Received</h2>
              <p className="mt-2 text-sm text-slate-600">
                Thank you! Our team has received your message and will reply shortly.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-6 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white hover:bg-sky-600"
              >
                Send Another Inquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-xl font-bold text-slate-950">Send an Inquiry</h2>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Your Name *
                  </label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Brand / Channel Name
                  </label>
                  <input
                    value={business}
                    onChange={(e) => setBusiness(e.target.value)}
                    placeholder="Optional"
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Email or WhatsApp Number *
                  </label>
                  <input
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="you@domain.com or +91..."
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Topic / Service
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
                  >
                    <option>Website Development</option>
                    <option>Demo Websites (₹2,000–₹3,000)</option>
                    <option>Gaming Equipment &amp; Accessories</option>
                    <option>Gaming IDs &amp; Tournaments</option>
                    <option>Faceless Videos &amp; UGC Ads</option>
                    <option>Logo, Graphics &amp; Plugins</option>
                    <option>Order or Payment Question</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Message *
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share your requirements, budget, or order ID..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-6 text-sm font-bold text-white transition-colors hover:bg-sky-600 disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Sending...' : 'Send Message to RIVO'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// FAQ PAGE (`/faq`)
// ============================================================================
export const FaqPage: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => {
  const [search, setSearch] = useState('');
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const items = DEFAULT_FAQS.filter(
    (f) =>
      f.q.toLowerCase().includes(search.toLowerCase()) ||
      f.a.toLowerCase().includes(search.toLowerCase()) ||
      f.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">Help &amp; Answers</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-950 sm:text-4xl">
        Frequently Asked Questions
      </h1>

      <div className="relative mt-6">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search orders, UPI payments, demo websites, shipping..."
          className="h-12 w-full rounded-xl border border-slate-300 bg-white pl-11 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none"
        />
      </div>

      <div className="mt-6 space-y-3">
        {items.map((item, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div
              key={idx}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
            >
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 p-5 text-left hover:bg-slate-50"
              >
                <div>
                  <span className="text-[11px] font-bold tracking-wider text-sky-600 uppercase">
                    {item.category}
                  </span>
                  <p className="mt-0.5 font-display text-base font-bold text-slate-950">{item.q}</p>
                </div>
                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? 'rotate-180 text-sky-600' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-4 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center">
        <p className="font-display text-lg font-bold text-slate-950">Still need assistance?</p>
        <p className="mt-1 text-sm text-slate-600">
          Open a tracked support ticket or chat directly with our team on WhatsApp.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/support')}
          className="mt-4 rounded-lg bg-slate-950 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-sky-600"
        >
          Go to Customer Support Center
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// LEGAL & POLICY PAGES (`/privacy-policy`, `/terms`, `/refund-policy`, `/shipping-policy`)
// ============================================================================
export type PolicyType = 'privacy' | 'terms' | 'refund' | 'shipping';

export const PolicyPage: React.FC<{ type: PolicyType; settings: StoreSettings }> = ({
  type,
  settings,
}) => {
  const content: Record<
    PolicyType,
    { title: string; subtitle: string; sections: { heading: string; body: string }[] }
  > = {
    privacy: {
      title: 'Privacy Policy',
      subtitle: 'How RIVO collects, stores, and protects customer account, order, and support data.',
      sections: [
        {
          heading: '1. Data We Collect',
          body: 'When you register an account, place an order, or submit a support ticket on RIVO, we store your name, email address, phone number, shipping address (for physical gear), order details, and payment transaction reference (UTR).',
        },
        {
          heading: '2. How Your Data Is Used',
          body: 'Your information is used strictly to verify payments, fulfill digital and physical orders, deliver order status updates, and resolve customer support tickets. We never sell customer contact information to third parties.',
        },
        {
          heading: '3. Security & Account Protection',
          body: 'Customer accounts and admin controls are protected via Firebase Authentication and role-based Firestore security rules. Only you and authorized RIVO administrators can access your private order records.',
        },
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      subtitle: 'Terms governing purchases of RIVO digital goods, creative services, demo websites, and gaming hardware.',
      sections: [
        {
          heading: '1. Orders & Pricing',
          body: 'All prices are listed in Indian Rupees (INR). Demo websites are priced transparently starting at ₹2,000 with flagship editions at ₹3,000, subject to current storefront rates.',
        },
        {
          heading: '2. Payment Verification',
          body: 'Manual UPI and Bank Transfer orders start in Verification Pending status until our billing team confirms receipt of the submitted UTR/Transaction ID. Automated gateway payments are verified server-side.',
        },
        {
          heading: '3. Intellectual Property & Licensing',
          body: 'Upon full payment confirmation, clients receive commercial usage rights for commissioned websites, logos, UGC ads, and digital packs as stated on the product deliverables.',
        },
      ],
    },
    refund: {
      title: 'Refund & Cancellation Policy',
      subtitle: 'Clear replacement, cancellation, and refund rules for digital products, services, and physical gaming gear.',
      sections: [
        {
          heading: '1. Digital Products & Plugins',
          body: 'Because digital downloads, gaming IDs, and plugin keys are delivered electronically, refunds are issued if a file is defective or undelivered and cannot be resolved by our support team within 48 hours.',
        },
        {
          heading: '2. Custom Services & Demo Websites',
          body: 'Orders may be cancelled for a full refund prior to project kickoff. Once design or development work begins, structured revision rounds are included to ensure complete satisfaction.',
        },
        {
          heading: '3. Physical Gaming Equipment',
          body: 'Physical keyboards, mice, controllers, and accessories include a 10-day replacement guarantee for transit damage or manufacturing defects. Contact us at /support with an unboxing video.',
        },
      ],
    },
    shipping: {
      title: 'Shipping & Digital Delivery Policy',
      subtitle: 'Pan-India insured hardware shipping timelines and digital fulfillment schedules.',
      sections: [
        {
          heading: '1. Digital Goods & Services',
          body: 'Digital plugins and tournament passes are unlocked within minutes to 24 hours after payment verification. Demo website customization typically completes in 2–4 working days.',
        },
        {
          heading: '2. Pan-India Physical Shipping',
          body: 'Gaming equipment and accessories dispatch within 24–48 business hours via insured courier partners. Standard delivery across India takes 2–5 business days with tracking visible inside /account.',
        },
        {
          heading: '3. Free Shipping Threshold',
          body: `Orders containing physical gaming equipment above ₹${settings.freeShippingThresholdInr} qualify for complimentary pan-India shipping.`,
        },
      ],
    },
  };

  const page = content[type];

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">RIVO Legal</p>
      <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-950 sm:text-4xl">
        {page.title}
      </h1>
      <p className="mt-2 text-sm text-slate-600">{page.subtitle}</p>

      <div className="mt-8 space-y-5">
        {page.sections.map((sec, i) => (
          <section
            key={i}
            className="rounded-2xl border border-slate-200 bg-slate-50 p-6"
          >
            <h2 className="font-display text-lg font-bold text-slate-950">{sec.heading}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{sec.body}</p>
          </section>
        ))}
      </div>

      <p className="mt-8 text-xs text-slate-500">
        Questions? Email {settings.supportEmail} or WhatsApp {settings.whatsappNumber}.
      </p>
    </div>
  );
};
