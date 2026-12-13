import { ArrowRight, Check, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DEMO_WEBSITES, DemoWebsiteConcept } from '../data/defaultCatalog';
import { formatInr } from '../types/rivo';

interface DemoWebsitesSectionProps {
  onOrderSimilarWebsite: (demoTitle: string) => void;
}

export function DemoWebsitesSection({ onOrderSimilarWebsite }: DemoWebsitesSectionProps) {
  const [activeDemo, setActiveDemo] = useState<DemoWebsiteConcept | null>(null);

  useEffect(() => {
    if (!activeDemo) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveDemo(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeDemo]);

  return (
    <section id="demos" className="bg-slate-50/70 border-t border-slate-200/80 py-14 lg:py-20">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-slate-200/80">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              Concept Showcase
            </p>
            <h2
              className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-950"
              style={{ textWrap: 'balance' }}
            >
              Demo websites &amp; concept designs
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600 max-w-2xl">
              Explore sample mobile-first storefronts and business websites built in Rivo&apos;s
              clean style. Tap any concept to preview full details.
            </p>
          </div>
          <span className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            Tap any card to preview
          </span>
        </div>

        <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {DEMO_WEBSITES.map((demo) => (
            <article
              key={demo.id}
              onClick={() => setActiveDemo(demo)}
              className="group cursor-pointer flex flex-col bg-white rounded-xl border border-slate-200/90 hover:border-slate-300 hover:shadow-sm transition-all duration-200 overflow-hidden"
            >
              <div className="aspect-[3/4] w-full overflow-hidden bg-slate-100 border-b border-slate-100">
                <img
                  src={demo.imageUrl}
                  alt={`${demo.title} — ${demo.niche} website concept design`}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                />
              </div>

              <div className="p-4 flex flex-col flex-1">
                <div className="text-[11px] font-medium text-slate-500 truncate">
                  {demo.niche}
                </div>
                <h3 className="mt-1 font-display text-sm sm:text-base font-semibold text-slate-950 leading-snug group-hover:text-sky-700 transition-colors">
                  {demo.title}
                </h3>
                <div className="mt-auto pt-3 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-900 tabular-nums">
                    From {formatInr(demo.startingPriceInr)}
                  </span>
                  <span className="font-semibold text-sky-700 inline-flex items-center gap-1 whitespace-nowrap shrink-0">
                    <span>Preview</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Interactive Demo Preview Modal */}
      {activeDemo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/50 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${activeDemo.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveDemo(null);
          }}
        >
          <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 shadow-2xl">
            <button
              type="button"
              onClick={() => setActiveDemo(null)}
              aria-label="Close demo preview"
              className="absolute top-4 right-4 z-10 inline-flex items-center justify-center w-9 h-9 rounded-lg bg-white/95 border border-slate-200 text-slate-600 hover:text-slate-950 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-12">
              <div className="md:col-span-6 bg-slate-100 p-4 sm:p-6 flex items-center justify-center border-b md:border-b-0 md:border-r border-slate-200">
                <div className="w-full max-w-[340px] aspect-[3/4] rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm">
                  <img
                    src={activeDemo.imageUrl}
                    alt={`${activeDemo.title} full concept preview`}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>

              <div className="md:col-span-6 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <span>Concept Design</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeDemo.niche}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeDemo.deliveryDays}</span>
                  </div>

                  <h3 className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-950">
                    {activeDemo.title}
                  </h3>

                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="font-display text-2xl font-bold text-slate-950 tabular-nums">
                      {formatInr(activeDemo.startingPriceInr)}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      starting package (INR)
                    </span>
                  </div>

                  <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                    {activeDemo.summary}
                  </p>

                  <div className="mt-6 pt-5 border-t border-slate-100">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Included in Similar Build
                    </h4>
                    <ul className="mt-3 space-y-2.5">
                      {activeDemo.highlights.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <Check className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-8 pt-5 border-t border-slate-200 flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const title = activeDemo.title;
                      setActiveDemo(null);
                      onOrderSimilarWebsite(title);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors min-h-[44px]"
                  >
                    <span>Build Similar Website</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveDemo(null)}
                    className="px-4 py-3 text-sm font-semibold text-slate-700 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors min-h-[44px]"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
