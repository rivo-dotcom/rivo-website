import React from 'react';
import { ExternalLink, Instagram, Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { RIVO_LOGO_IMAGE } from '../../data/defaultCatalog';
import {
  buildWhatsAppLink,
  DEFAULT_INSTAGRAM_DISPLAY_NAME,
  getSafeInstagramUrl,
  normalizeInstagramUsername,
  StoreSettings,
} from '../../types/rivo';

interface StoreFooterProps {
  settings: StoreSettings;
  onNavigate: (path: string) => void;
}

export const StoreFooter: React.FC<StoreFooterProps> = ({ settings, onNavigate }) => {
  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const waLink = buildWhatsAppLink(settings.whatsappNumber, settings.whatsappPrefill);
  const instagramUrl = getSafeInstagramUrl(settings.instagramUrl);
  const instagramUsername = normalizeInstagramUsername(settings.instagramUsername);
  const instagramDisplayName =
    settings.instagramDisplayName?.trim() || DEFAULT_INSTAGRAM_DISPLAY_NAME;

  return (
    <footer className="border-t border-slate-200 bg-slate-50 text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <a
              href="/"
              onClick={(e) => go(e, '/')}
              className="inline-flex items-center gap-3"
            >
              <img
                src={RIVO_LOGO_IMAGE}
                alt="RIVO Logo"
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-lg border border-slate-200 bg-slate-900 object-cover"
              />
              <div>
                <p className="font-display text-xl font-black tracking-[0.14em] text-slate-950">
                  {settings.storeName || 'RIVO'}
                </p>
                <p className="text-[10px] font-semibold tracking-[0.2em] text-sky-600 uppercase">
                  PLAY BOLDER · BUILD LOUDER
                </p>
              </div>
            </a>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-600">
              Digital products store, creative services studio, jerseys shop, and competitive gaming equipment marketplace serving creators, founders, and gamers across India.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
              >
                <MessageCircle className="h-4 w-4 text-emerald-600" />
                WhatsApp: {settings.whatsappNumber}
              </a>
              <a
                href={`mailto:${settings.supportEmail}`}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-sky-500 hover:text-slate-950"
              >
                <Mail className="h-4 w-4 text-sky-600" />
                {settings.supportEmail}
              </a>
              {settings.showInstagram !== false && (
                <a
                  href={instagramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Follow ${instagramDisplayName} (${instagramUsername}) on Instagram`}
                  className="inline-flex items-center gap-2 rounded-lg border border-pink-200 bg-gradient-to-r from-pink-50 to-purple-50 px-3.5 py-2 text-xs font-bold text-slate-900 transition-all hover:border-pink-400 hover:from-pink-600 hover:to-purple-600 hover:text-white"
                >
                  <Instagram className="h-4 w-4 shrink-0" />
                  <span>Follow Us on Instagram</span>
                  <span className="font-mono text-[11px] opacity-85">({instagramUsername})</span>
                  <ExternalLink className="h-3 w-3 opacity-75" />
                </a>
              )}
            </div>
          </div>

          {/* Shop Column */}
          <div>
            <h3 className="font-display text-sm font-bold tracking-wider text-slate-950 uppercase">
              Shop &amp; Gaming
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <a href="/products" onClick={(e) => go(e, '/products')} className="hover:text-sky-700">
                  All Products
                </a>
              </li>
              <li>
                <a href="/jerseys" onClick={(e) => go(e, '/jerseys')} className="hover:text-sky-700">
                  Jerseys Shop
                </a>
              </li>
              <li>
                <a href="/gaming-equipment" onClick={(e) => go(e, '/gaming-equipment')} className="hover:text-sky-700">
                  Gaming Equipment
                </a>
              </li>
              <li>
                <a href="/gaming-accessories" onClick={(e) => go(e, '/gaming-accessories')} className="hover:text-sky-700">
                  Gaming Accessories
                </a>
              </li>
              <li>
                <a
                  href="/gaming-marketplace"
                  onClick={(e) => go(e, '/gaming-marketplace')}
                  className="hover:text-sky-700"
                >
                  Gaming IDs &amp; Gaming Deals
                </a>
              </li>
              <li>
                <a href="/plugins-tools" onClick={(e) => go(e, '/plugins-tools')} className="hover:text-sky-700">
                  Plugins &amp; Digital Tools
                </a>
              </li>
              <li>
                <a href="/gaming-tournaments" onClick={(e) => go(e, '/gaming-tournaments')} className="hover:text-sky-700">
                  Gaming Tournaments
                </a>
              </li>
            </ul>
          </div>

          {/* Services Column */}
          <div>
            <h3 className="font-display text-sm font-bold tracking-wider text-slate-950 uppercase">
              Creative Studio
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <a href="/services" onClick={(e) => go(e, '/services')} className="hover:text-sky-700">
                  All Services
                </a>
              </li>
              <li>
                <a href="/website-development" onClick={(e) => go(e, '/website-development')} className="hover:text-sky-700">
                  Website Development &amp; Demos
                </a>
              </li>
              <li>
                <a href="/faceless-videos" onClick={(e) => go(e, '/faceless-videos')} className="hover:text-sky-700">
                  Faceless Videos
                </a>
              </li>
              <li>
                <a href="/ugc-ads" onClick={(e) => go(e, '/ugc-ads')} className="hover:text-sky-700">
                  UGC Ads
                </a>
              </li>
              <li>
                <a href="/logo-branding" onClick={(e) => go(e, '/logo-branding')} className="hover:text-sky-700">
                  Logo &amp; Branding
                </a>
              </li>
              <li>
                <a href="/graphics-design" onClick={(e) => go(e, '/graphics-design')} className="hover:text-sky-700">
                  Graphics &amp; Design
                </a>
              </li>
            </ul>
          </div>

          {/* Support & Policies Column */}
          <div>
            <h3 className="font-display text-sm font-bold tracking-wider text-slate-950 uppercase">
              Support &amp; Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              <li>
                <a href="/support" onClick={(e) => go(e, '/support')} className="hover:text-sky-700">
                  Customer Support Center
                </a>
              </li>
              <li>
                <a href="/account" onClick={(e) => go(e, '/account')} className="hover:text-sky-700">
                  Track Order &amp; Account
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => go(e, '/about')} className="hover:text-sky-700">
                  About RIVO
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-sky-700">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="/faq" onClick={(e) => go(e, '/faq')} className="hover:text-sky-700">
                  FAQ
                </a>
              </li>
              <li>
                <a href="/privacy-policy" onClick={(e) => go(e, '/privacy-policy')} className="hover:text-sky-700">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-sky-700">
                  Terms &amp; Conditions
                </a>
              </li>
              <li>
                <a href="/refund-policy" onClick={(e) => go(e, '/refund-policy')} className="hover:text-sky-700">
                  Refund Policy
                </a>
              </li>
              <li>
                <a href="/shipping-policy" onClick={(e) => go(e, '/shipping-policy')} className="hover:text-sky-700">
                  Shipping &amp; Delivery
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-7 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} RIVO. All rights reserved. Prices listed in Indian Rupees (INR).</p>
          <div className="flex flex-wrap items-center gap-4 text-slate-600">
            {settings.showInstagram !== false && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${instagramDisplayName} on Instagram (${instagramUsername})`}
                className="group inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-800 transition-colors hover:border-pink-400 hover:text-pink-600"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-gradient-to-tr from-amber-500 via-pink-600 to-purple-600 text-white">
                  <Instagram className="h-3.5 w-3.5" />
                </span>
                <span>{instagramDisplayName}</span>
                <span className="font-mono text-[11px] text-slate-500 group-hover:text-pink-600">
                  {instagramUsername}
                </span>
              </a>
            )}
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-sky-600" />
              <span>Verified UPI, Bank Transfer &amp; Insured India Fulfillment</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
