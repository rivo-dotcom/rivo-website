import { useState } from 'react';
import { RivoCategory } from '../types/rivo';

interface ProductVisualProps {
  imageUrl: string;
  visualKey: string;
  title: string;
  category: RivoCategory;
  className?: string;
}

export function ProductVisual({
  imageUrl,
  visualKey,
  title,
  category,
  className = '',
}: ProductVisualProps) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imageUrl && !imgFailed) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-slate-100 ${className}`}>
        <img
          src={imageUrl}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  // Bespoke crisp studio architectural visuals for secondary catalog items or fallback
  if (visualKey === 'blueprint-web') {
    return (
      <div
        className={`relative w-full h-full bg-slate-50 flex items-center justify-center p-6 overflow-hidden ${className}`}
      >
        <svg
          viewBox="0 0 320 240"
          className="w-full h-full max-w-[280px]"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="16"
            y="20"
            width="288"
            height="200"
            rx="12"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <line x1="16" y1="48" x2="304" y2="48" stroke="#E2E8F0" strokeWidth="1.5" />
          <rect x="30" y="31" width="38" height="6" rx="3" fill="#0F172A" />
          <rect x="228" y="29" width="60" height="10" rx="5" fill="#0284C7" />
          <rect x="34" y="72" width="118" height="12" rx="4" fill="#0F172A" />
          <rect x="34" y="92" width="96" height="8" rx="3" fill="#94A3B8" />
          <rect x="34" y="106" width="84" height="8" rx="3" fill="#CBD5E1" />
          <rect x="34" y="128" width="76" height="22" rx="6" fill="#0284C7" />
          <rect
            x="174"
            y="68"
            width="112"
            height="84"
            rx="8"
            fill="#F1F5F9"
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
          <path
            d="M192 132L218 104L240 122L268 92"
            stroke="#0284C7"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="34" y="172" width="74" height="28" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
          <rect x="122" y="172" width="74" height="28" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
          <rect x="210" y="172" width="76" height="28" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
        </svg>
      </div>
    );
  }

  if (visualKey === 'blueprint-mouse') {
    return (
      <div
        className={`relative w-full h-full bg-slate-50 flex items-center justify-center p-6 overflow-hidden ${className}`}
      >
        <svg
          viewBox="0 0 320 240"
          className="w-full h-full max-w-[280px]"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M24 120H296M160 20V220"
            stroke="#E2E8F0"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
          <rect
            x="110"
            y="32"
            width="100"
            height="176"
            rx="50"
            fill="#FFFFFF"
            stroke="#0F172A"
            strokeWidth="2"
          />
          <path d="M160 32V98" stroke="#CBD5E1" strokeWidth="1.5" />
          <path d="M112 98H208" stroke="#CBD5E1" strokeWidth="1.5" />
          <rect x="153" y="54" width="14" height="28" rx="7" fill="#0284C7" />
          <circle cx="144" cy="136" r="5" fill="#E2E8F0" />
          <circle cx="160" cy="136" r="5" fill="#E2E8F0" />
          <circle cx="176" cy="136" r="5" fill="#E2E8F0" />
          <circle cx="152" cy="152" r="5" fill="#E2E8F0" />
          <circle cx="168" cy="152" r="5" fill="#E2E8F0" />
          <circle cx="160" cy="168" r="5" fill="#0284C7" fillOpacity="0.25" />
          <text
            x="232"
            y="64"
            fill="#64748B"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            54g
          </text>
          <text
            x="232"
            y="82"
            fill="#0284C7"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            26K DPI
          </text>
          <text
            x="32"
            y="186"
            fill="#64748B"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
          >
            ZERO-G
          </text>
        </svg>
      </div>
    );
  }

  if (visualKey === 'blueprint-bundle') {
    return (
      <div
        className={`relative w-full h-full bg-slate-50 flex items-center justify-center p-6 overflow-hidden ${className}`}
      >
        <svg
          viewBox="0 0 320 240"
          className="w-full h-full max-w-[280px]"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="24"
            y="26"
            width="132"
            height="188"
            rx="10"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <rect x="42" y="46" width="44" height="44" rx="8" fill="#0284C7" />
          <path
            d="M54 78V58H67C71 58 74 60.5 74 64.5C74 68.5 71 71 67 71H54M65 71L74 78"
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="42" y="108" width="88" height="10" rx="4" fill="#0F172A" />
          <rect x="42" y="126" width="70" height="7" rx="3" fill="#94A3B8" />
          <rect x="42" y="150" width="96" height="42" rx="6" fill="#F8FAFC" stroke="#E2E8F0" />
          <rect
            x="172"
            y="26"
            width="124"
            height="86"
            rx="10"
            fill="#FFFFFF"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <rect x="188" y="44" width="64" height="8" rx="3" fill="#0284C7" />
          <rect x="188" y="60" width="92" height="7" rx="3" fill="#CBD5E1" />
          <rect x="188" y="74" width="76" height="7" rx="3" fill="#CBD5E1" />
          <rect x="188" y="88" width="54" height="7" rx="3" fill="#E2E8F0" />
          <rect
            x="172"
            y="126"
            width="124"
            height="88"
            rx="10"
            fill="#0F172A"
          />
          <rect x="188" y="144" width="52" height="7" rx="3" fill="#38BDF8" />
          <rect x="188" y="160" width="88" height="8" rx="3" fill="#FFFFFF" />
          <rect x="188" y="176" width="68" height="6" rx="3" fill="#64748B" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full bg-slate-50 flex flex-col items-center justify-center p-6 text-center border-b border-slate-100 ${className}`}
    >
      <span className="font-mono text-xs tracking-wider uppercase text-sky-700">{category}</span>
      <span className="mt-2 font-display text-base font-semibold text-slate-900 line-clamp-2 max-w-[220px]">
        {title}
      </span>
    </div>
  );
}
