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

interface DemoWebsitesSectionProps {
  demos: DemoWebsiteItem[];
  onBuyDemo: (demo: DemoWebsiteItem) => void;
  embedded?: boolean;
}

export const DemoWebsitesSection: React.FC<DemoWebsitesSectionProps> = ({
  demos,
  onBuyDemo,
  embedded = true,
}) => {
  const [previewDemo, setPreviewDemo] = useState<DemoWebsiteItem | null>(null);
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');

  if (demos.length === 0) return null;

  return (
    <section
      id="demo-websites-section"
      className={embedded ? 'mt-12 border-t border-slate-200 pt-10' : ''}
    >
      {/* Section Header */}
      <div className={embedded ? 'pb-2' : 'border-b border-slate-200 pb-8'}>
        <p className="text-xs font-bold tracking-[0.2em] text-sky-600 uppercase">
          RIVO Ready-To-Launch Templates
        </p>
        {embedded ? (
          <h2 className="mt-1.5 font-display text-2xl font-extrabold text-slate-950 sm:text-3xl">
            Demo Websites — Live Previews &amp; Instant Ordering
          </h2>
        ) : (
          <h1 className="mt-2 font-display text-3xl font-extrabold text-slate-950 sm:text-4xl">
            Demo Websites — Live Previews &amp; Instant Ordering
          </h1>
        )}
        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Choose a proven storefront or portfolio template, test its live preview, and order with your own brand name, logo, INR catalog, and WhatsApp integration. Standard demo websites start at{' '}
          <span className="font-mono font-bold text-sky-700">₹2,000</span> and our flagship full-stack gaming &amp; commerce demo is{' '}
          <span className="font-mono font-bold text-sky-700">₹3,000</span>.
        </p>
      </div>

      {/* Demo Grid */}
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {demos.map((demo, idx) => {
          const isFlagship = idx === demos.length - 1 || demo.startingPriceInr >= 3000;
          return (
            <article
              key={demo.id}
              className={`flex flex-col overflow-hidden rounded-2xl border bg-white transition-all ${
                isFlagship
                  ? 'border-sky-400 shadow-md'
                  : 'border-slate-200 hover:border-sky-400 hover:shadow-sm'
              }`}
            >
              {/* Preview Image */}
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                <img
                  src={demo.imageUrl}
                  alt={demo.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
                {isFlagship && (
                  <span className="absolute left-3 top-3 rounded-md bg-sky-600 px-2.5 py-1 text-[11px] font-extrabold tracking-wide text-white uppercase">
                    Flagship Edition
                  </span>
                )}
              </div>

              {/* Details */}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold tracking-wider text-sky-600 uppercase">
                      {demo.niche}
                    </p>
                    <h3 className="mt-1 font-display text-xl font-bold text-slate-950">{demo.title}</h3>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display text-2xl font-black text-slate-950 tabular-nums">
                      {formatInr(demo.startingPriceInr)}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Clock className="h-3 w-3 text-sky-600" />
                      {demo.deliveryDays}
                    </p>
                  </div>
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-600">{demo.summary}</p>

                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  {demo.highlights.map((h, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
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
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-xs font-bold text-slate-800 transition-colors hover:border-sky-600 hover:text-sky-700 whitespace-nowrap"
                  >
                    <ExternalLink className="h-4 w-4" />
                    Live Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => onBuyDemo(demo)}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-3 text-xs font-bold text-white transition-colors hover:bg-sky-600 whitespace-nowrap"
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

      {/* Interactive Live Preview Modal */}
      {previewDemo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Live Preview: ${previewDemo.title}`}
        >
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            {/* Modal Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div>
                <p className="font-display text-base font-bold text-slate-950">{previewDemo.title}</p>
                <p className="text-xs text-slate-500">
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
                      ? 'bg-sky-100 text-sky-800'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" /> Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    previewViewport === 'mobile'
                      ? 'bg-sky-100 text-sky-800'
                      : 'text-slate-600 hover:text-slate-950'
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
                  className="ml-2 rounded-lg bg-slate-950 px-4 py-2 text-xs font-bold text-white hover:bg-sky-600 whitespace-nowrap"
                >
                  Buy Now · {formatInr(previewDemo.startingPriceInr)}
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewDemo(null)}
                  aria-label="Close preview"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 hover:text-slate-950"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Simulated Browser Frame */}
            <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6">
              <div
                className={`mx-auto overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg transition-all ${
                  previewViewport === 'mobile' ? 'max-w-[390px]' : 'w-full'
                }`}
              >
                <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="ml-2 truncate font-mono text-[11px] text-slate-500">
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
                  <p className="text-xs font-bold tracking-widest text-sky-600 uppercase">
                    Included In This Live Template
                  </p>
                  <h3 className="mt-1 font-display text-xl font-bold text-slate-950">
                    {previewDemo.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600">{previewDemo.summary}</p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2">
                    {previewDemo.highlights.map((h, i) => (
                      <div
                        key={i}
                        className="flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700"
                      >
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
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
    </section>
  );
};
