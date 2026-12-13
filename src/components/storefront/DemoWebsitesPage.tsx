import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Monitor,
  ShoppingCart,
  Smartphone,
  X,
} from 'lucide-react';
import { DemoWebsiteItem, formatInr } from '../../types/rivo';

interface DemoWebsitesPageProps {
  demos: DemoWebsiteItem[];
  onBuyDemo: (demo: DemoWebsiteItem) => void;
  onNavigate: (path: string) => void;
}

export const DemoWebsitesPage: React.FC<DemoWebsitesPageProps> = ({
  demos,
  onBuyDemo,
  onNavigate,
}) => {
  const [previewDemo, setPreviewDemo] = useState<DemoWebsiteItem | null>(null);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="border-b border-slate-800 pb-8">
        <p className="text-xs font-bold tracking-[0.2em] text-sky-400 uppercase">
          RIVO Ready-To-Launch Templates
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-white sm:text-4xl">
          Demo Websites — Live Previews &amp; Instant Ordering
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-400 sm:text-base">
          Choose a proven storefront or portfolio template, test its live preview, and order with your own brand name, logo, INR catalog, and WhatsApp integration. Standard demo websites start at{' '}
          <span className="font-mono font-bold text-sky-400">₹2,000</span> and our flagship full-stack gaming &amp; commerce demo is{' '}
          <span className="font-mono font-bold text-sky-400">₹3,000</span>.
        </p>
      </div>

      {/* Demo Grid */}
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {demos.map((demo, idx) => {
          const isFlagship = idx === demos.length - 1 || demo.startingPriceInr >= 3000;
          return (
            <article
              key={demo.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-[#0E172A] transition-colors ${
                isFlagship
                  ? 'border-sky-500/60 shadow-lg shadow-sky-950/40'
                  : 'border-slate-800 hover:border-sky-500/40'
              }`}
            >
              {/* Preview Image */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-950">
                <img
                  src={demo.imageUrl}
                  alt={demo.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
                {isFlagship && (
                  <span className="absolute left-3 top-3 rounded-md bg-sky-500 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-slate-950 uppercase">
                    Flagship Edition
                  </span>
                )}
              </div>

              {/* Details */}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold tracking-wider text-sky-400 uppercase">
                      {demo.niche}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold text-white">{demo.title}</h2>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display text-2xl font-black text-white tabular-nums">
                      {formatInr(demo.startingPriceInr)}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock className="h-3 w-3 text-sky-400" />
                      {demo.deliveryDays}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-300">{demo.summary}</p>

                <ul className="mt-4 space-y-2 border-t border-slate-800/80 pt-4 text-xs text-slate-300">
                  {demo.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>

                {/* Live Preview + Buy Now Buttons */}
                <div className="mt-6 flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewViewport('desktop');
                      setPreviewDemo(demo);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700 bg-[#070D19] px-4 py-3 text-xs font-bold text-slate-100 transition-colors hover:border-sky-400 hover:text-sky-300 whitespace-nowrap"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Live Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuyDemo(demo)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-sky-500 px-4 py-3 text-xs font-bold text-slate-950 transition-colors hover:bg-sky-400 whitespace-nowrap"
                  >
                    <ShoppingCart className="h-4 w-4" />
                    Buy Now · {formatInr(demo.startingPriceInr)}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Custom Website CTA */}
      <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl border border-slate-800 bg-[#0E172A] p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <h3 className="font-display text-xl font-bold text-white">
            Want a completely custom website built from scratch?
          </h3>
          <p className="mt-1 text-sm text-slate-400">
            Explore our bespoke Website Development service with custom database, customer accounts, and admin dashboard.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('/website-development')}
          className="rounded-lg bg-sky-500 px-5 py-3 text-xs font-bold text-slate-950 hover:bg-sky-400 whitespace-nowrap shrink-0"
        >
          Custom Website Development →
        </button>
      </div>

      {/* Interactive Live Preview Modal */}
      {previewDemo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Live Preview: ${previewDemo.title}`}
        >
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700 bg-[#0B1426] shadow-2xl">
            {/* Modal Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 bg-[#070D19] px-5 py-3.5">
              <div>
                <p className="font-display text-base font-bold text-white">{previewDemo.title}</p>
                <p className="text-xs text-slate-400">
                  {previewDemo.niche} · {formatInr(previewDemo.startingPriceInr)} · Delivery:{' '}
                  {previewDemo.deliveryDays}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewViewport('desktop')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    previewViewport === 'desktop'
                      ? 'bg-sky-500/20 text-sky-400'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    previewViewport === 'mobile'
                      ? 'bg-sky-500/20 text-sky-400'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" /> Mobile
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const selected = previewDemo;
                    setPreviewDemo(null);
                    onBuyDemo(selected);
                  }}
                  className="ml-2 rounded-lg bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 whitespace-nowrap"
                >
                  Buy Now · {formatInr(previewDemo.startingPriceInr)}
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewDemo(null)}
                  aria-label="Close preview"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Simulated Browser Frame */}
            <div className="flex-1 overflow-y-auto bg-[#070D19] p-4 sm:p-6">
              <div
                className={`mx-auto overflow-hidden rounded-xl border border-slate-700 bg-[#0E172A] shadow-xl transition-all ${
                  previewViewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
                }`}
              >
                <div className="flex items-center gap-2 border-b border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-slate-400">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                  <span className="ml-2 truncate font-mono text-[11px] text-slate-400">
                    https://{previewDemo.id}.rivo.store
                  </span>
                </div>

                <img
                  src={previewDemo.imageUrl}
                  alt={previewDemo.title}
                  referrerPolicy="no-referrer"
                  className="w-full object-cover"
                />

                <div className="p-6">
                  <p className="text-xs font-bold tracking-widest text-sky-400 uppercase">
                    Included In This Live Template
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-white">
                    {previewDemo.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-300">{previewDemo.summary}</p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {previewDemo.highlights.map((h, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 rounded-lg border border-slate-800 bg-[#070D19] p-3 text-xs text-slate-300"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" />
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
