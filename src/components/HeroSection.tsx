import { ArrowRight, FileDown } from 'lucide-react';
import React, { useState } from 'react';
import { RIVO_HERO_IMAGE } from '../data/defaultCatalog';
import { RIVO_CATEGORIES, RivoCategory, StoreSettings } from '../types/rivo';

interface HeroSectionProps {
  storeSettings: StoreSettings;
  onExploreCatalog: () => void;
  onExploreDemos: () => void;
  onSelectCategory: (category: RivoCategory) => void;
  onOpenAttachment: () => void;
}

export function HeroSection({
  storeSettings,
  onExploreCatalog,
  onExploreDemos,
  onSelectCategory,
  onOpenAttachment,
}: HeroSectionProps) {
  const [heroError, setHeroError] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: Number((-py * 8).toFixed(2)),
      rotateY: Number((px * 10).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  return (
    <section className="bg-white border-b border-slate-200/80">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left column: crisp editorial copy & primary CTA */}
          <div className="lg:col-span-5 flex flex-col justify-center">
            <p className="text-xs font-semibold tracking-wider uppercase text-sky-700">
              Digital Studio &amp; Gaming Hardware
            </p>
            <h1
              className="mt-3 font-display font-bold tracking-tight text-slate-950 leading-[1.08]"
              style={{
                fontSize: 'clamp(2.1rem, 3.6vw, 3.35rem)',
                textWrap: 'balance',
              }}
            >
              {storeSettings.heroHeadline}
            </h1>
            <p className="mt-4 text-[15px] sm:text-base text-slate-600 leading-relaxed max-w-[46ch]">
              {storeSettings.heroSubtitle}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onExploreCatalog}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <span>Explore Catalog</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onExploreDemos}
                className="inline-flex items-center justify-center px-4 py-3 text-sm font-semibold text-slate-800 hover:text-sky-700 border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                Demo Websites
              </button>
              <button
                type="button"
                onClick={onOpenAttachment}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-3 text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <FileDown className="w-4 h-4 shrink-0 text-sky-700" aria-hidden="true" />
                <span>Catalog Card</span>
              </button>
            </div>

            {/* Clean unboxed trust metadata (zero pills) */}
            <div className="mt-7 pt-5 border-t border-slate-200/80 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
              <span>Fixed INR pricing</span>
              <span aria-hidden="true">·</span>
              <span>UPI, Bank &amp; COD</span>
              <span aria-hidden="true">·</span>
              <span>Pan-India delivery</span>
            </div>
          </div>

          {/* Right column: Crisp White 3D RIVO Banner with subtle interactive 3D tilt */}
          <div
            className="lg:col-span-7 flex flex-col justify-center"
            style={{ perspective: '1200px' }}
            onMouseMove={handlePointerMove}
            onMouseLeave={handlePointerLeave}
          >
            <div
              className="relative w-full h-full min-h-[230px] sm:min-h-[320px] lg:min-h-[400px] rounded-2xl overflow-hidden border border-slate-200/90 bg-slate-50 shadow-sm transition-transform duration-200 ease-out will-change-transform"
              style={{
                transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
              }}
            >
              {!heroError ? (
                <img
                  src={RIVO_HERO_IMAGE}
                  alt="3D architectural RIVO studio banner in crisp white and cobalt blue"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroError(true)}
                  className="w-full h-full object-cover object-center"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-10 text-center bg-gradient-to-br from-white via-slate-50 to-sky-50">
                  <span className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-slate-950">
                    {storeSettings.storeName}
                  </span>
                  <span className="mt-2 text-sm font-medium text-sky-700">
                    Websites · Logos · UGC Ads · Gaming Gear
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full-width category index strip below the split hero */}
        <div className="mt-9 pt-5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-4">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Browse by specialty
          </span>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {RIVO_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => onSelectCategory(category)}
                className="text-sm font-medium text-slate-700 hover:text-sky-700 transition-colors whitespace-nowrap shrink-0"
              >
                {category}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
