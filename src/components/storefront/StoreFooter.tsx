import React from 'react';
import { Mail, MessageCircle, ShieldCheck } from 'lucide-react';
import { RIVO_LOGO_IMAGE } from '../../data/defaultCatalog';
import { buildWhatsAppLink, StoreSettings } from '../../types/rivo';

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

  return (
    <footer className="border-t border-slate-800 bg-[#050A14] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-9 sm:px-6 lg:px-8">
        <div className="grid gap-7 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <a
              href="/"
              onClick={(e) => go(e, '/')}
              className="inline-flex items-center gap-2.5"
            >
              <img
                src={RIVO_LOGO_IMAGE}
                alt="RIVO Logo"
                referrerPolicy="no-referrer"
                className="h-8 w-8 rounded-md border border-slate-700/80 object-cover"
              />
              <div>
                <p className="font-display text-lg font-black tracking-[0.14em] text-white">
                  {settings.storeName || 'RIVO'}
                </p>
                <p className="text-[9px] font-semibold tracking-[0.18em] text-sky-400 uppercase">
                  PLAY BOLDER · BUILD LOUDER
                </p>
              </div>
            </a>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-400">
              Digital products store, creative services studio, and competitive gaming equipment marketplace serving creators, founders, and gamers across India.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={waLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp: {settings.whatsappNumber}
              </a>
              <a
                href={`mailto:${settings.supportEmail}`}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-[11px] font-semibold text-slate-200 transition-colors hover:border-sky-500/60"
              >
                <Mail className="h-3.5 w-3.5 text-sky-400" />
                {settings.supportEmail}
              </a>
            </div>
          </div>

          {/* Shop Column */}
          <div>
            <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
              Shop &amp; Gaming
            </h3>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-400">
              <li>
                <a href="/products" onClick={(e) => go(e, '/products')} className="hover:text-sky-400">
                  All Products
                </a>
              </li>
              <li>
                <a href="/gaming-equipment" onClick={(e) => go(e, '/gaming-equipment')} className="hover:text-sky-400">
                  Gaming Equipment
                </a>
              </li>
              <li>
                <a href="/gaming-accessories" onClick={(e) => go(e, '/gaming-accessories')} className="hover:text-sky-400">
                  Gaming Accessories
                </a>
              </li>
              <li>
                <a href="/gaming-ids" onClick={(e) => go(e, '/gaming-ids')} className="hover:text-sky-400">
                  Gaming IDs
                </a>
              </li>
              <li>
                <a href="/plugins-tools" onClick={(e) => go(e, '/plugins-tools')} className="hover:text-sky-400">
                  Plugins &amp; Digital Tools
                </a>
              </li>
              <li>
                <a href="/gaming-tournaments" onClick={(e) => go(e, '/gaming-tournaments')} className="hover:text-sky-400">
                  Gaming Tournaments
                </a>
              </li>
            </ul>
          </div>

          {/* Services Column */}
          <div>
            <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
              Creative Studio
            </h3>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-400">
              <li>
                <a href="/services" onClick={(e) => go(e, '/services')} className="hover:text-sky-400">
                  All Services
                </a>
              </li>
              <li>
                <a href="/demo-websites" onClick={(e) => go(e, '/demo-websites')} className="hover:text-sky-400">
                  Demo Websites (₹2,000+)
                </a>
              </li>
              <li>
                <a href="/website-development" onClick={(e) => go(e, '/website-development')} className="hover:text-sky-400">
                  Website Development
                </a>
              </li>
              <li>
                <a href="/faceless-videos" onClick={(e) => go(e, '/faceless-videos')} className="hover:text-sky-400">
                  Faceless Videos
                </a>
              </li>
              <li>
                <a href="/ugc-ads" onClick={(e) => go(e, '/ugc-ads')} className="hover:text-sky-400">
                  UGC Ads
                </a>
              </li>
              <li>
                <a href="/logo-branding" onClick={(e) => go(e, '/logo-branding')} className="hover:text-sky-400">
                  Logo &amp; Branding
                </a>
              </li>
              <li>
                <a href="/graphics-design" onClick={(e) => go(e, '/graphics-design')} className="hover:text-sky-400">
                  Graphics &amp; Design
                </a>
              </li>
            </ul>
          </div>

          {/* Support & Policies Column */}
          <div>
            <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
              Support &amp; Legal
            </h3>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-400">
              <li>
                <a href="/support" onClick={(e) => go(e, '/support')} className="hover:text-sky-400">
                  Customer Support Center
                </a>
              </li>
              <li>
                <a href="/account" onClick={(e) => go(e, '/account')} className="hover:text-sky-400">
                  Track Order &amp; Account
                </a>
              </li>
              <li>
                <a href="/about" onClick={(e) => go(e, '/about')} className="hover:text-sky-400">
                  About RIVO
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => go(e, '/contact')} className="hover:text-sky-400">
                  Contact Us
                </a>
              </li>
              <li>
                <a href="/faq" onClick={(e) => go(e, '/faq')} className="hover:text-sky-400">
                  FAQ
                </a>
              </li>
              <li>
                <a href="/privacy-policy" onClick={(e) => go(e, '/privacy-policy')} className="hover:text-sky-400">
                  Privacy Policy
                </a>
              </li>
              <li>
                <a href="/terms" onClick={(e) => go(e, '/terms')} className="hover:text-sky-400">
                  Terms &amp; Conditions
                </a>
              </li>
              <li>
                <a href="/refund-policy" onClick={(e) => go(e, '/refund-policy')} className="hover:text-sky-400">
                  Refund Policy
                </a>
              </li>
              <li>
                <a href="/shipping-policy" onClick={(e) => go(e, '/shipping-policy')} className="hover:text-sky-400">
                  Shipping &amp; Delivery
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-7 flex flex-col items-start justify-between gap-3 border-t border-slate-800/80 pt-5 text-[11px] text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} RIVO. All rights reserved. Prices listed in Indian Rupees (INR).</p>
          <div className="flex items-center gap-1.5 text-slate-400">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
            <span>Verified UPI, Bank Transfer &amp; Insured India Fulfillment</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
