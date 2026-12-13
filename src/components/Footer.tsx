import { RIVO_LOGO_IMAGE } from '../data/defaultCatalog';
import { RIVO_CATEGORIES, RivoCategory, StoreSettings } from '../types/rivo';

interface FooterProps {
  storeSettings: StoreSettings;
  onSelectCategory: (category: RivoCategory) => void;
  onNavigateAdmin: () => void;
  onOpenAttachment: () => void;
}

export function Footer({
  storeSettings,
  onSelectCategory,
  onNavigateAdmin,
  onOpenAttachment,
}: FooterProps) {
  return (
    <footer className="bg-white border-t border-slate-200">
      <div className="max-w-[1200px] mx-auto px-5 sm:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-slate-200 bg-[#fafaf8] shrink-0">
                <img
                  src={RIVO_LOGO_IMAGE}
                  alt={`${storeSettings.storeName} logo`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="font-display text-xl font-extrabold tracking-tight text-slate-950">
                {storeSettings.storeName}
              </div>
            </div>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed max-w-sm">
              Digital creative services and performance gaming equipment built for creators, brands,
              and competitive setups across India.
            </p>
          </div>

          <div className="md:col-span-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Categories
            </h3>
            <ul className="mt-3 grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-slate-600">
              {RIVO_CATEGORIES.map((category) => (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    className="hover:text-sky-700 transition-colors"
                  >
                    {category}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Store &amp; Support
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li>All prices in Indian Rupees (INR)</li>
              {storeSettings.supportEmail && <li>Support: {storeSettings.supportEmail}</li>}
              {storeSettings.whatsappNumber && <li>WhatsApp: {storeSettings.whatsappNumber}</li>}
              <li>
                <button
                  type="button"
                  onClick={onOpenAttachment}
                  className="font-medium text-slate-700 hover:text-sky-700 transition-colors"
                >
                  Download Catalog Attachment
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onNavigateAdmin}
                  className="font-medium text-sky-700 hover:text-sky-800 transition-colors"
                >
                  Owner Admin Portal
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            © {new Date().getFullYear()} {storeSettings.storeName}. All rights reserved.
          </span>
          <span>
            Websites · IDs · UGC Ads · Faceless Videos · Plugins · Logos · Gaming Equipment
          </span>
        </div>
      </div>
    </footer>
  );
}
