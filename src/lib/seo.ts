import { DEFAULT_FAQS } from '../data/defaultCatalog';

export interface RouteSeoMeta {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}

const ROUTE_META_MAP: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'RIVO — Digital Products Store, Creative Services & Gaming Store',
    description:
      'Shop RIVO for pro gaming equipment, verified gaming IDs, ₹2,000 demo websites, custom web development, UGC ads, faceless videos, logos, and creator plugins in India.',
  },
  '/about': {
    title: 'About RIVO — Digital Commerce & Gaming Studio',
    description:
      'Learn about RIVO — India’s digital products store, creative studio, and competitive gaming equipment marketplace.',
  },
  '/categories': {
    title: 'All Categories — RIVO Digital & Gaming Store',
    description:
      'Browse all RIVO categories including gaming equipment, gaming IDs, demo websites, website development, UGC ads, faceless videos, logos, and plugins.',
  },
  '/products': {
    title: 'All Products — RIVO Store',
    description:
      'Browse all RIVO digital products, gaming equipment, gaming IDs, plugins, creative services, and bundles with transparent INR pricing.',
  },
  '/jerseys': {
    title: 'RIVO Jerseys Shop — Official Matchday, Retro & Squad Kits',
    description:
      'Shop the dedicated RIVO Jerseys boutique for breathable matchday kits, retro football & cricket jerseys, and custom esports squad jerseys with pan-India delivery.',
  },
  '/services': {
    title: 'Creative & Web Services — RIVO Studio',
    description:
      'Hire RIVO for website development, UGC performance ads, faceless YouTube videos, logo design, branding, and creator graphics.',
  },
  '/demo-websites': {
    title: 'Demo Websites Starting ₹2,000 — RIVO Live Storefront Previews',
    description:
      'Preview ready-to-launch RIVO demo websites priced at ₹2,000 and ₹3,000 flagship editions. Live preview and fast 48-72 hour brand customization.',
  },
  '/website-development': {
    title: 'Website Development Services — RIVO',
    description:
      'Custom business websites, D2C storefronts, and full-stack web apps built by RIVO with UPI, Razorpay, and mobile-first performance.',
  },
  '/faceless-videos': {
    title: 'Faceless Videos Production — RIVO',
    description:
      'Retention-engineered faceless YouTube videos, Shorts, and Instagram Reels with scripting, voiceover, motion captions, and thumbnails.',
  },
  '/ugc-ads': {
    title: 'Performance UGC Ads — RIVO',
    description:
      'Scroll-stopping creator UGC ad videos scripted for Meta Ads, Instagram Reels, and YouTube Shorts conversion.',
  },
  '/gaming-equipment': {
    title: 'Gaming Equipment & Pro Peripherals — RIVO Gaming Store',
    description:
      'Shop tournament-grade mechanical keyboards, ultralight wireless mice, headsets, and pro gaming setups with insured pan-India shipping.',
  },
  '/gaming-marketplace': {
    title: 'Gaming IDs & Gaming Deals — RIVO Gaming Marketplace',
    description:
      'Browse Free Fire IDs, BGMI IDs, and Mobile Gaming IDs on RIVO Gaming Marketplace with verified Indian Razorpay checkout and AES-256-GCM encrypted digital delivery.',
  },
  '/gaming-marketplace/free-fire-ids': {
    title: 'Free Fire IDs & Gaming Deals — RIVO Gaming Marketplace',
    description:
      'Explore verified Free Fire IDs and bundles on RIVO Gaming Marketplace with multi-photo galleries, duplicate-purchase protection, and secure Razorpay checkout.',
  },
  '/gaming-marketplace/bgmi-ids': {
    title: 'BGMI IDs & Gaming Deals — RIVO Gaming Marketplace',
    description:
      'Browse verified BGMI IDs and esports deals on RIVO Gaming Marketplace with instant invoice generation and encrypted digital delivery.',
  },
  '/gaming-marketplace/mobile-gaming-ids': {
    title: 'Mobile Gaming IDs & Deals — RIVO Gaming Marketplace',
    description:
      'Shop legally transferable mobile gaming IDs and deals across top Indian mobile titles with verified Razorpay UPI & card checkout.',
  },
  '/gaming-ids': {
    title: 'Gaming IDs & Gaming Deals — RIVO Gaming Marketplace',
    description:
      'Browse Free Fire IDs, BGMI IDs, and Mobile Gaming IDs on RIVO Gaming Marketplace with verified Indian Razorpay checkout and encrypted digital delivery.',
  },
  '/logo-branding': {
    title: 'Logo & Brand Identity Design — RIVO',
    description:
      'Original vector logos, color systems, typography guides, and social kits designed for startups, gamers, and creators.',
  },
  '/graphics-design': {
    title: 'Graphics, Thumbnails & Stream Overlays — RIVO',
    description:
      'High-CTR YouTube thumbnails, live stream overlays, and branded social media graphics delivered within 48 hours.',
  },
  '/plugins-tools': {
    title: 'Plugins & Digital Creator Tools — RIVO',
    description:
      'Instant-download Premiere Pro, After Effects, OBS, and Photoshop plugins, presets, and automation kits.',
  },
  '/gaming-accessories': {
    title: 'Gaming Accessories & Wireless Controllers — RIVO',
    description:
      'Hall-effect wireless controllers, stitched speed desk mats, audio gear, and pro gaming accessories shipped across India.',
  },
  '/gaming-tournaments': {
    title: 'Gaming Tournaments & Esports Cups — RIVO',
    description:
      'Register your squad for RIVO weekly BGMI & Valorant esports cups with fair-play lobbies and instant UPI prize payouts.',
  },
  '/contact': {
    title: 'Contact RIVO — Sales, Custom Quotes & WhatsApp Support',
    description:
      'Reach the RIVO team via inquiry form, email, or WhatsApp (+91 7462883981) for custom websites, orders, and partnerships.',
  },
  '/support': {
    title: 'Customer Support Center & Ticket Tracker — RIVO',
    description:
      'Submit a support ticket, track live ticket status, chat on WhatsApp (+91 7462883981), or get instant help for RIVO orders and payments.',
  },
  '/faq': {
    title: 'Frequently Asked Questions — RIVO',
    description:
      'Answers about RIVO orders, UPI payment verification, ₹2,000 demo websites, pan-India shipping, and customer support.',
  },
  '/privacy-policy': {
    title: 'Privacy Policy — RIVO',
    description: 'How RIVO protects customer account information, order records, and payment data.',
  },
  '/terms': {
    title: 'Terms & Conditions — RIVO',
    description: 'Terms of service governing RIVO digital products, creative services, and physical gaming orders.',
  },
  '/refund-policy': {
    title: 'Refund & Cancellation Policy — RIVO',
    description: 'Clear refund, replacement, and cancellation rules for RIVO digital goods, services, and gaming hardware.',
  },
  '/shipping-policy': {
    title: 'Shipping & Digital Delivery Policy — RIVO',
    description: 'Instant digital delivery timelines and pan-India insured courier shipping schedules for RIVO orders.',
  },
  '/account': {
    title: 'My Account, Orders & Wishlist — RIVO',
    description: 'Manage your RIVO profile, track orders, view payment verification status, and access saved wishlist items.',
  },
  '/admin': {
    title: 'RIVO Private Admin Console',
    description: 'Private authenticated administration workspace for RIVO.',
  },
};

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector(selector) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyRouteSeo(pathname: string, customTitle?: string, customDescription?: string) {
  const cleanPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const isAdmin = cleanPath.startsWith('/admin');
  const fallback = ROUTE_META_MAP[cleanPath] || {
    title: `${customTitle || 'Catalog'} — RIVO Digital & Gaming Store`,
    description:
      customDescription ||
      'Explore RIVO digital products, creative services, demo websites, and gaming hardware priced in INR.',
  };

  const title = customTitle ? `${customTitle} — RIVO` : fallback.title;
  const description = customDescription || fallback.description;

  document.title = title;
  upsertMeta('meta[name="description"]', 'name', 'description', description);
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', title);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', description);
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', `${window.location.origin}${cleanPath}`);
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);
  upsertMeta(
    'meta[name="robots"]',
    'name',
    'robots',
    isAdmin ? 'noindex, nofollow' : 'index, follow'
  );

  let canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', `${window.location.origin}${cleanPath}`);

  // Inject clean Organization + WebSite + FAQ structured JSON-LD on public routes
  const scriptId = 'rivo-jsonld';
  let script = document.getElementById(scriptId) as HTMLScriptElement | null;
  if (isAdmin) {
    if (script) script.remove();
    return;
  }
  if (!script) {
    script = document.createElement('script');
    script.id = scriptId;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      name: 'RIVO',
      url: window.location.origin,
      logo: `${window.location.origin}/assets/aistudio/Gemini_Generated_Image_k6nbjak6nbjak6nb_2650720e.png`,
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+91-7462883981',
        contactType: 'customer support',
        areaServed: 'IN',
      },
    },
    {
      '@type': 'WebSite',
      name: 'RIVO',
      url: window.location.origin,
    },
  ];
  if (cleanPath === '/faq' || cleanPath === '/support') {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: DEFAULT_FAQS.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    });
  }
  script.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
}
