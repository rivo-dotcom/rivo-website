import { Check, Copy, Download, Printer, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { RIVO_LOGO_IMAGE } from '../data/defaultCatalog';
import { formatInr, RivoCategory, RivoProduct } from '../types/rivo';

interface CatalogAttachmentModalProps {
  open: boolean;
  products: RivoProduct[];
  supportEmail: string;
  onClose: () => void;
  onSelectCategory: (category: RivoCategory) => void;
}

interface AttachmentOffering {
  category: RivoCategory;
  displayLabel: string;
  tagline: string;
  startingInr: number;
  turnaround: string;
}

const CORE_OFFERING_ORDER: {
  category: RivoCategory;
  displayLabel: string;
  fallbackTagline: string;
  fallbackPrice: number;
  fallbackTurnaround: string;
}[] = [
  {
    category: 'Websites',
    displayLabel: 'Websites',
    fallbackTagline: 'Business sites, storefronts & high-converting landing pages',
    fallbackPrice: 7999,
    fallbackTurnaround: '3–7 days',
  },
  {
    category: 'IDs',
    displayLabel: 'IDs',
    fallbackTagline: 'Verified gaming IDs, esports roster passes & creator cards',
    fallbackPrice: 1499,
    fallbackTurnaround: '24–48 hrs',
  },
  {
    category: 'UGC Ads',
    displayLabel: 'UGC Ads',
    fallbackTagline: 'High-ROAS vertical creator ad scripts & 4K video packs',
    fallbackPrice: 6499,
    fallbackTurnaround: '4 days',
  },
  {
    category: 'Faceless Videos',
    displayLabel: 'Faceless Videos',
    fallbackTagline: 'Retention-edited shorts, reels & long-form YouTube videos',
    fallbackPrice: 3999,
    fallbackTurnaround: '3 days',
  },
  {
    category: 'Plugins',
    displayLabel: 'Plugins',
    fallbackTagline: 'Custom web modules, server plugins & creator extensions',
    fallbackPrice: 2999,
    fallbackTurnaround: '2–4 days',
  },
  {
    category: 'Logos',
    displayLabel: 'Logos',
    fallbackTagline: 'Scalable vector brand marks, esports emblems & brand kits',
    fallbackPrice: 4999,
    fallbackTurnaround: '3–4 days',
  },
  {
    category: 'Gaming Equipment',
    displayLabel: 'Gaming Equipment',
    fallbackTagline: 'Mechanical keyboards, 54g wireless mice & tournament gear',
    fallbackPrice: 4499,
    fallbackTurnaround: '2–4 days shipping',
  },
];

function buildOfferings(products: RivoProduct[]): AttachmentOffering[] {
  return CORE_OFFERING_ORDER.map((entry) => {
    const matching = products.filter((p) => p.category === entry.category);
    const minPrice =
      matching.length > 0
        ? Math.min(...matching.map((p) => p.priceInr))
        : entry.fallbackPrice;
    const turnaround = matching[0]?.deliveryEstimate || entry.fallbackTurnaround;
    return {
      category: entry.category,
      displayLabel: entry.displayLabel,
      tagline: entry.fallbackTagline,
      startingInr: minPrice,
      turnaround,
    };
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (let n = 0; n < words.length; n++) {
    const testLine = line ? `${line} ${words[n]}` : words[n];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && n > 0) {
      ctx.fillText(line, x, currentY);
      line = words[n];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
}

async function loadImageOptional(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function exportPosterPng(offerings: AttachmentOffering[], supportEmail: string) {
  const width = 1200;
  const height = 1600;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const logoImg = await loadImageOptional(RIVO_LOGO_IMAGE);

  // Crisp white canvas background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  // Top cobalt accent stripe
  ctx.fillStyle = '#0284C7';
  ctx.fillRect(0, 0, width, 14);

  // Outer editorial hairline border
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 48, 56, width - 96, height - 112, 28);
  ctx.stroke();

  // Header band
  const padX = 96;
  let cursorY = 140;

  if (logoImg) {
    ctx.save();
    drawRoundedRect(ctx, padX, cursorY - 54, 72, 72, 16);
    ctx.clip();
    ctx.drawImage(logoImg, padX - 8, cursorY - 58, 88, 88);
    ctx.restore();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, padX, cursorY - 54, 72, 72, 16);
    ctx.stroke();

    ctx.fillStyle = '#0F172A';
    ctx.font = '800 54px Outfit, system-ui, sans-serif';
    ctx.fillText('RIVO', padX + 90, cursorY + 4);
  } else {
    ctx.fillStyle = '#0F172A';
    ctx.font = '800 54px Outfit, system-ui, sans-serif';
    ctx.fillText('RIVO', padX, cursorY + 4);
  }

  // Right header tag
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0284C7';
  ctx.font = '600 20px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('OFFICIAL CATALOG & SERVICES', width - padX, cursorY - 12);
  ctx.fillStyle = '#64748B';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText('Fixed INR Pricing · Fast Turnaround', width - padX, cursorY + 16);
  ctx.textAlign = 'left';

  // Subtitle
  cursorY += 74;
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 36px Outfit, system-ui, sans-serif';
  ctx.fillText('More Than Just a Store.', padX, cursorY);

  cursorY += 38;
  ctx.fillStyle = '#475569';
  ctx.font = '400 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    'Everything you need to build your brand, grow content, and upgrade your setup.',
    padX,
    cursorY
  );

  // Divider
  cursorY += 36;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, cursorY);
  ctx.lineTo(width - padX, cursorY);
  ctx.stroke();

  // 7 Offerings Grid (3 rows of 2 + 1 full-width featured bottom row)
  const gridTop = cursorY + 42;
  const colGap = 28;
  const rowGap = 24;
  const contentW = width - padX * 2;
  const colW = (contentW - colGap) / 2;
  const cardH = 216;

  offerings.forEach((item, index) => {
    const isLastFull = index === offerings.length - 1;
    const row = Math.floor(index / 2);
    const col = index % 2;
    const x = isLastFull ? padX : padX + col * (colW + colGap);
    const y = gridTop + row * (cardH + rowGap);
    const w = isLastFull ? contentW : colW;
    const h = isLastFull ? 196 : cardH;

    // Card surface
    ctx.fillStyle = isLastFull ? '#0F172A' : '#F8FAFC';
    drawRoundedRect(ctx, x, y, w, h, 20);
    ctx.fill();

    ctx.strokeStyle = isLastFull ? '#1E293B' : '#E2E8F0';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, x, y, w, h, 20);
    ctx.stroke();

    // Index number + turnaround
    const numStr = String(index + 1).padStart(2, '0');
    ctx.fillStyle = isLastFull ? '#38BDF8' : '#0284C7';
    ctx.font = '600 18px "JetBrains Mono", monospace';
    ctx.fillText(`${numStr}  ·  ${item.turnaround.toUpperCase()}`, x + 30, y + 46);

    // Offering title
    ctx.fillStyle = isLastFull ? '#FFFFFF' : '#0F172A';
    ctx.font = '700 32px Outfit, system-ui, sans-serif';
    ctx.fillText(item.displayLabel, x + 30, y + 92);

    // Description
    ctx.fillStyle = isLastFull ? '#CBD5E1' : '#475569';
    ctx.font = '400 19px "Plus Jakarta Sans", system-ui, sans-serif';
    wrapCanvasText(ctx, item.tagline, x + 30, y + 128, w - (isLastFull ? 320 : 60), 27);

    // Starting INR Price
    const priceLabel = `From ${formatInr(item.startingInr)}`;
    if (isLastFull) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 32px Outfit, system-ui, sans-serif';
      ctx.fillText(priceLabel, x + w - 34, y + 108);
      ctx.fillStyle = '#38BDF8';
      ctx.font = '500 16px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('Pan-India Shipping Included', x + w - 34, y + 138);
      ctx.textAlign = 'left';
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.font = '700 22px Outfit, system-ui, sans-serif';
      ctx.fillText(priceLabel, x + 30, y + h - 24);
    }
  });

  // Footer band
  const footerY = height - 116;
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, footerY - 34);
  ctx.lineTo(width - padX, footerY - 34);
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 22px Outfit, system-ui, sans-serif';
  ctx.fillText('Order online at Rivo Store', padX, footerY + 6);

  ctx.fillStyle = '#475569';
  ctx.font = '500 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillText(
    `Contact: ${supportEmail || 'aaravojha93@gmail.com'}  ·  All Prices in INR (₹)`,
    padX,
    footerY + 38
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#0284C7';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('RIVO · INDIA', width - padX, footerY + 22);
  ctx.textAlign = 'left';

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = 'rivo-catalog-attachment.png';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function CatalogAttachmentModal({
  open,
  products,
  supportEmail,
  onClose,
  onSelectCategory,
}: CatalogAttachmentModalProps) {
  const [copiedText, setCopiedText] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const offerings = buildOfferings(products);

  const handleDownloadPng = async () => {
    await exportPosterPng(offerings, supportEmail);
    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2400);
  };

  const handleCopySummary = async () => {
    const lines = [
      'RIVO — Digital Services & Gaming Equipment',
      '-----------------------------------------',
      ...offerings.map(
        (item, idx) =>
          `${idx + 1}. ${item.displayLabel} — Starting ${formatInr(item.startingInr)} (${item.turnaround})`
      ),
      '-----------------------------------------',
      `Order online or contact: ${supportEmail || 'aaravojha93@gmail.com'}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedText(true);
      window.setTimeout(() => setCopiedText(false), 2400);
    } catch {
      // Clipboard may be blocked in restricted iframe contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/55 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="attachment-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl max-h-[92vh] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
        {/* Top Action Bar */}
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-slate-50/70">
          <div>
            <h2
              id="attachment-modal-title"
              className="font-display text-base font-bold text-slate-950"
            >
              Rivo Official Catalog Attachment
            </h2>
            <p className="text-xs text-slate-500">
              Download as a high-resolution PNG graphic or share directly on WhatsApp &amp; socials
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors whitespace-nowrap"
            >
              {downloaded ? <Check className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
              <span>{downloaded ? 'Saved PNG' : 'Download PNG'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
            >
              {copiedText ? (
                <Check className="w-3.5 h-3.5 text-sky-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copiedText ? 'Copied' : 'Copy Text'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close catalog attachment"
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-950 hover:bg-slate-200/60"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Poster Preview */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-8 bg-slate-100/80">
          <div className="mx-auto max-w-[640px] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {/* Cobalt top accent bar */}
            <div className="h-2 bg-sky-600" />

            <div className="p-6 sm:p-8">
              {/* Sheet Header */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-slate-200">
                <div>
                  <div className="inline-flex items-center gap-2.5">
                    <span className="w-10 h-10 rounded-xl overflow-hidden border border-slate-200 bg-[#fafaf8] shrink-0 flex items-center justify-center">
                      <img
                        src={RIVO_LOGO_IMAGE}
                        alt="Rivo logo"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-[50%_28%] scale-[1.55]"
                      />
                    </span>
                    <span className="font-display text-2xl font-extrabold tracking-tight text-slate-950">
                      RIVO
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-bold text-slate-950">
                    More Than Just a Store.
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-slate-600">
                    Everything you need to build your brand, grow content, and upgrade your setup.
                  </p>
                </div>

                <div className="sm:text-right shrink-0">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-sky-700">
                    Official Catalog
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">Fixed INR Pricing</div>
                </div>
              </div>

              {/* 7-Offering Clean Grid */}
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {offerings.map((item, idx) => {
                  const isFeaturedFull = idx === offerings.length - 1;
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => {
                        onSelectCategory(item.category);
                        onClose();
                      }}
                      className={`text-left p-4 rounded-xl border transition-colors ${
                        isFeaturedFull
                          ? 'sm:col-span-2 bg-slate-950 border-slate-800 text-white hover:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3'
                          : 'bg-slate-50 border-slate-200 hover:border-sky-300'
                      }`}
                    >
                      <div>
                        <div
                          className={`font-mono text-[11px] font-semibold uppercase ${
                            isFeaturedFull ? 'text-sky-400' : 'text-sky-700'
                          }`}
                        >
                          {String(idx + 1).padStart(2, '0')} · {item.turnaround}
                        </div>
                        <div
                          className={`mt-1 font-display text-base font-bold ${
                            isFeaturedFull ? 'text-white' : 'text-slate-950'
                          }`}
                        >
                          {item.displayLabel}
                        </div>
                        <p
                          className={`mt-1 text-xs leading-relaxed ${
                            isFeaturedFull ? 'text-slate-300' : 'text-slate-600'
                          }`}
                        >
                          {item.tagline}
                        </p>
                      </div>

                      <div
                        className={
                          isFeaturedFull
                            ? 'sm:text-right shrink-0'
                            : 'mt-3 pt-2.5 border-t border-slate-200/70'
                        }
                      >
                        <span
                          className={`font-display text-sm font-bold tabular-nums ${
                            isFeaturedFull ? 'text-white text-base' : 'text-slate-950'
                          }`}
                        >
                          From {formatInr(item.startingInr)}
                        </span>
                        {isFeaturedFull && (
                          <span className="block text-[11px] text-sky-400">
                            Pan-India shipping included
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Sheet Footer */}
              <div className="mt-6 pt-5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Order online at Rivo · Contact: {supportEmail || 'aaravojha93@gmail.com'}
                </span>
                <span className="font-mono font-semibold text-sky-700">RIVO · INR (₹)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
