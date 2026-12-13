import React from 'react';
import { MessageCircle } from 'lucide-react';
import { buildWhatsAppLink, StoreSettings } from '../../types/rivo';

interface FloatingWhatsAppProps {
  settings: StoreSettings;
}

export const FloatingWhatsApp: React.FC<FloatingWhatsAppProps> = ({ settings }) => {
  const href = buildWhatsAppLink(settings.whatsappNumber, settings.whatsappPrefill);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with RIVO Support on WhatsApp"
      className="fixed bottom-5 right-5 z-40 flex items-center gap-2.5 rounded-full border border-emerald-400/40 bg-emerald-500 px-4 py-3 text-sm font-bold text-slate-950 shadow-xl shadow-emerald-950/50 transition-transform hover:scale-105 hover:bg-emerald-400 focus-visible:outline-emerald-400"
    >
      <MessageCircle className="h-5 w-5 shrink-0 fill-slate-950/15" />
      <span className="hidden sm:inline whitespace-nowrap">WhatsApp Support</span>
    </a>
  );
};
