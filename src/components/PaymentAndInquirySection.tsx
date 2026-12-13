import { Check, Copy, CreditCard, ExternalLink, Landmark, QrCode, Send, Truck } from 'lucide-react';
import React, { useState } from 'react';
import { PaymentMethod, RIVO_CATEGORIES, StoreSettings } from '../types/rivo';

interface PaymentAndInquirySectionProps {
  paymentMethods: PaymentMethod[];
  storeSettings: StoreSettings;
  prefilledSubject?: string;
  onOpenCart: () => void;
}

const DEFAULT_PUBLIC_PAYMENTS = [
  {
    id: 'default-upi',
    name: 'UPI / QR Code',
    type: 'upi' as const,
    subtitle: 'Google Pay, PhonePe, Paytm, BHIM',
    instructions: 'Instant zero-fee UPI transfer or QR scan directly at checkout.',
  },
  {
    id: 'default-bank',
    name: 'Bank Transfer (IMPS / NEFT)',
    type: 'bank' as const,
    subtitle: 'Direct Indian bank settlement',
    instructions: 'Ideal for custom websites, monthly ad retainers, and bulk orders.',
  },
  {
    id: 'default-link',
    name: 'Online Payment Link',
    type: 'link' as const,
    subtitle: 'Cards, NetBanking & Wallets',
    instructions: 'Verified payment link shared right inside checkout or on WhatsApp.',
  },
  {
    id: 'default-cod',
    name: 'Cash on Delivery (COD)',
    type: 'cod' as const,
    subtitle: 'Available on Gaming Equipment',
    instructions: 'Pay at your doorstep on pan-India gaming hardware deliveries.',
  },
];

const WHY_RIVO = [
  {
    num: '01',
    title: 'Built for your customers’ phones',
    body: 'Every website, UGC ad, and visual asset loads fast on mobile so buyers from Instagram, YouTube, or WhatsApp can order effortlessly.',
  },
  {
    num: '02',
    title: 'Clear fixed INR pricing',
    body: 'Transparent pricing in Indian Rupees with deliverables agreed upfront — no hidden fees or surprise add-ons.',
  },
  {
    num: '03',
    title: 'Simple, direct workflow',
    body: 'Pick a service or gaming gear item, share your brief or address at checkout, pay via UPI/Bank/COD, and track progress directly.',
  },
  {
    num: '04',
    title: 'Full ownership & direct support',
    body: 'Once delivered, you own your websites, logos, plugins, and creative files completely with responsive post-delivery support.',
  },
];

function getMethodIcon(type: string) {
  switch (type) {
    case 'upi':
      return <QrCode className="w-5 h-5 text-sky-700" aria-hidden="true" />;
    case 'bank':
      return <Landmark className="w-5 h-5 text-sky-700" aria-hidden="true" />;
    case 'cod':
      return <Truck className="w-5 h-5 text-sky-700" aria-hidden="true" />;
    default:
      return <CreditCard className="w-5 h-5 text-sky-700" aria-hidden="true" />;
  }
}

export function PaymentAndInquirySection({
  paymentMethods,
  storeSettings,
  prefilledSubject,
  onOpenCart,
}: PaymentAndInquirySectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [business, setBusiness] = useState('');
  const [contact, setContact] = useState('');
  const [serviceChoice, setServiceChoice] = useState<string>('Websites');
  const [message, setMessage] = useState('');
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  React.useEffect(() => {
    if (prefilledSubject) {
      setServiceChoice('Websites');
      setMessage(`I would like a website similar to "${prefilledSubject}".`);
    }
  }, [prefilledSubject]);

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const summaryText = `Hi ${storeSettings.storeName}, I'm ${name.trim()}${
      business.trim() ? ` (${business.trim()})` : ''
    }. Interested in: ${serviceChoice}. Contact: ${contact.trim()}. Details: ${message.trim()}`;

    setSubmittedNote(summaryText);
  };

  const rawWhatsappPhone = (storeSettings.whatsappNumber || '').replace(/[^0-9]/g, '');
  const whatsappHref =
    submittedNote && rawWhatsappPhone.length >= 10
      ? `https://wa.me/${rawWhatsappPhone}?text=${encodeURIComponent(submittedNote)}`
      : null;
  const emailHref =
    submittedNote && storeSettings.supportEmail
      ? `mailto:${encodeURIComponent(
          storeSettings.supportEmail
        )}?subject=${encodeURIComponent(
          `New Rivo Inquiry — ${serviceChoice}`
        )}&body=${encodeURIComponent(submittedNote)}`
      : null;

  const hasCustomPayments = paymentMethods.length > 0;

  return (
    <section id="payments" className="bg-white border-t border-slate-200/80 py-14 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 space-y-16">
        {/* Part 1: Accepted Payment Methods (Synced Live with Admin Portal) */}
        <div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200/80">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                Trusted Payments in INR
              </p>
              <h2
                className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
                style={{ textWrap: 'balance' }}
              >
                Flexible payment methods
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
                Pay securely at checkout with verified Indian payment methods managed directly by{' '}
                {storeSettings.storeName}.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <CreditCard className="w-4 h-4 text-sky-700" aria-hidden="true" />
              <span>View Checkout</span>
            </button>
          </div>

          {hasCustomPayments ? (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {paymentMethods.map((method) => (
                <div
                  key={method.id}
                  className="p-5 rounded-xl border border-slate-200/90 bg-slate-50/50 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {getMethodIcon(method.type)}
                        <h3 className="font-display text-base font-bold text-slate-950 truncate">
                          {method.name}
                        </h3>
                      </div>

                      {method.upiId && (
                        <div className="mt-3 flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs">
                          <span className="font-mono font-semibold text-slate-900 truncate">
                            {method.upiId}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(method.upiId, method.id)}
                            className="inline-flex items-center gap-1 text-sky-700 font-semibold hover:text-sky-800 shrink-0"
                          >
                            {copiedId === method.id ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {method.bankName && (
                        <div className="mt-2.5 space-y-0.5 text-xs text-slate-600">
                          <div>
                            Bank:{' '}
                            <span className="font-semibold text-slate-900">{method.bankName}</span>
                          </div>
                          {method.accountName && (
                            <div>
                              Name:{' '}
                              <span className="font-medium text-slate-900">
                                {method.accountName}
                              </span>
                            </div>
                          )}
                          {method.ifscCode && (
                            <div>
                              IFSC:{' '}
                              <span className="font-mono text-slate-900">{method.ifscCode}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {method.paymentLink && (
                        <a
                          href={method.paymentLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-800"
                        >
                          <span>Open Payment Link</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}

                      {method.instructions && (
                        <p className="mt-2.5 text-xs text-slate-600 leading-relaxed">
                          {method.instructions}
                        </p>
                      )}
                    </div>

                    {method.qrImageUrl && (
                      <div className="w-20 h-20 rounded-lg border border-slate-200 bg-white p-1 shrink-0 overflow-hidden">
                        <img
                          src={method.qrImageUrl}
                          alt={`${method.name} QR code`}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain"
                        />
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {DEFAULT_PUBLIC_PAYMENTS.map((item) => (
                <div
                  key={item.id}
                  className="p-5 rounded-xl border border-slate-200/90 bg-slate-50/50 flex flex-col"
                >
                  <div className="flex items-center gap-2.5">
                    {getMethodIcon(item.type)}
                    <h3 className="font-display text-base font-bold text-slate-950">
                      {item.name}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-sky-700">{item.subtitle}</p>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">{item.instructions}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Part 2: Why Work With Rivo + Direct Project Inquiry Form */}
        <div
          id="inquiry"
          className="pt-12 border-t border-slate-200/80 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start"
        >
          {/* Left: Why Work With Rivo (01–04) */}
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              Why Work With {storeSettings.storeName}
            </p>
            <h2
              className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
              style={{ textWrap: 'balance' }}
            >
              Built to look sharp, load fast, and convert
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed">
              Whether you need a custom website, verified IDs, logos, UGC ads, faceless videos, or
              esports hardware — everything is structured and clear from day one.
            </p>

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {WHY_RIVO.map((item) => (
                <div
                  key={item.num}
                  className="p-5 rounded-xl border border-slate-200/90 bg-slate-50/50"
                >
                  <span className="font-mono text-xs font-semibold text-sky-700">{item.num}</span>
                  <h3 className="mt-2 font-display text-base font-semibold text-slate-950">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {item.body}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Tell Us About Your Project Inquiry Form */}
          <div className="lg:col-span-6">
            <form
              onSubmit={handleInquirySubmit}
              className="p-6 sm:p-8 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-4"
            >
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                  Start Your Project
                </p>
                <h3 className="mt-1 font-display text-xl sm:text-2xl font-bold text-slate-950">
                  Tell us about your project
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Share what you need and we&apos;ll reply with a clear timeline and INR quote.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inq-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Your Name
                  </label>
                  <input
                    id="inq-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rohan Verma"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inq-brand"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Business / Channel Name
                  </label>
                  <input
                    id="inq-brand"
                    type="text"
                    value={business}
                    onChange={(e) => setBusiness(e.target.value)}
                    placeholder="Optional"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="inq-contact"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    WhatsApp or Email
                  </label>
                  <input
                    id="inq-contact"
                    type="text"
                    required
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="inq-service"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Category
                  </label>
                  <select
                    id="inq-service"
                    value={serviceChoice}
                    onChange={(e) => setServiceChoice(e.target.value)}
                    className="mt-1.5 w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none"
                  >
                    {RIVO_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="inq-message"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Short Message (What do you need?)
                </label>
                <textarea
                  id="inq-message"
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe your website, logo, UGC ad, or gaming setup requirement..."
                  className="mt-1.5 w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-lg focus:border-sky-600 focus:outline-none resize-none"
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 text-sm font-semibold text-white bg-slate-950 hover:bg-sky-700 rounded-lg transition-colors min-h-[46px]"
              >
                <Send className="w-4 h-4" aria-hidden="true" />
                <span>Send Project Inquiry</span>
              </button>

              {submittedNote && (
                <div className="p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-900 space-y-2.5">
                  <div className="font-semibold">
                    Inquiry prepared! Send directly or copy your message below:
                  </div>
                  <p className="text-sky-800 break-words">{submittedNote}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md transition-colors"
                      >
                        <span>Send on WhatsApp</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {emailHref && (
                      <a
                        href={emailHref}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 font-semibold text-slate-800 bg-white border border-slate-200 hover:border-slate-300 rounded-md transition-colors"
                      >
                        <span>Send via Email</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => handleCopy(submittedNote, 'inquiry-copy')}
                      className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:underline"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedId === 'inquiry-copy' ? 'Copied!' : 'Copy Message'}</span>
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
