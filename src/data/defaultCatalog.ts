import { RivoProduct } from '../types/rivo';

export const RIVO_LOGO_IMAGE =
  '/assets/aistudio/Gemini_Generated_Image_k6nbjak6nbjak6nb_2650720e.png';

export const RIVO_HERO_IMAGE =
  '/src/assets/images/rivo_3d_hero_banner_1797149873151.jpg';

export interface DemoWebsiteConcept {
  id: string;
  title: string;
  niche: string;
  startingPriceInr: number;
  deliveryDays: string;
  imageUrl: string;
  summary: string;
  highlights: string[];
}

export const DEMO_WEBSITES: DemoWebsiteConcept[] = [
  {
    id: 'demo-aurianne',
    title: 'Aurianne Fine Jewellery',
    niche: 'Fashion & Jewellery Store',
    startingPriceInr: 14999,
    deliveryDays: '5–7 days',
    imageUrl: '/src/assets/images/demo_web_fashion_store_1797149872959.jpg',
    summary:
      'Editorial e-commerce storefront crafted for boutique clothing, jewellery, and D2C brands with INR catalog cards and mobile-first checkout.',
    highlights: [
      'Clean product grid with INR pricing & size/edition picker',
      'Editorial collection hero & quick search navigation',
      'Cart drawer with UPI, QR, and COD checkout ready',
    ],
  },
  {
    id: 'demo-forge',
    title: 'Forge Creative Studio',
    niche: 'Agency & Portfolio Site',
    startingPriceInr: 9999,
    deliveryDays: '4–5 days',
    imageUrl: '/src/assets/images/demo_web_creative_agency_1797149874056.jpg',
    summary:
      'High-conversion studio website designed for agencies, freelancers, and digital creators featuring case-study cards and lead capture.',
    highlights: [
      'Bold typographic hero with sharp brand hierarchy',
      'Structured portfolio showcase with case-study views',
      'Built-in inquiry form and WhatsApp consultation CTA',
    ],
  },
  {
    id: 'demo-glitchgear',
    title: 'Glitch Gear Esports',
    niche: 'Gaming Hardware Store',
    startingPriceInr: 16999,
    deliveryDays: '5–7 days',
    imageUrl: '/src/assets/images/demo_web_gaming_store_1797149874155.jpg',
    summary:
      'Performance storefront built for gaming peripherals, esports orgs, and hardware drops with crisp product specs and instant add-to-cart.',
    highlights: [
      'High-impact gaming hero paired with crisp white catalog',
      'Specification cards for mice, keyboards, and headsets',
      'Admin dashboard to update stock, prices, and photos',
    ],
  },
  {
    id: 'demo-harvestbowl',
    title: 'Harvest & Bowl Kitchen',
    niche: 'Cafe & Direct Food Orders',
    startingPriceInr: 11999,
    deliveryDays: '4–6 days',
    imageUrl: '/src/assets/images/demo_web_restaurant_order_1797149874730.jpg',
    summary:
      'Fast mobile ordering storefront for cafes, cloud kitchens, and local food brands with category filters and instant cart checkout.',
    highlights: [
      'Category menu tabs with appetizing food photography',
      'INR pricing with direct Add-to-Cart & WhatsApp ordering',
      'Zero commission fees compared to third-party food apps',
    ],
  },
];

export const RIVO_STUDIO_IMAGES = {
  websites: '/src/assets/images/rivo_websites_studio_1797144593846.jpg',
  ids: '/src/assets/images/rivo_ids_cards_studio_1797147189624.jpg',
  logos: '/src/assets/images/rivo_logos_identity_1797144594159.jpg',
  plugins: '/src/assets/images/rivo_plugins_studio_1797147190171.jpg',
  ugcAds: '/src/assets/images/rivo_ugc_ads_studio_1797144598049.jpg',
  facelessVideos: '/src/assets/images/rivo_faceless_video_desk_1797144595745.jpg',
  prompts: '/src/assets/images/rivo_prompts_playbook_1797144596289.jpg',
  gaming: '/src/assets/images/rivo_gaming_equipment_1797144596495.jpg',
} as const;

export const STUDIO_IMAGE_PRESETS = [
  { label: 'Websites Studio Photo', url: RIVO_STUDIO_IMAGES.websites, visualKey: '' },
  { label: 'IDs & Gaming Passes Photo', url: RIVO_STUDIO_IMAGES.ids, visualKey: '' },
  { label: 'Logos & Brand Kit Photo', url: RIVO_STUDIO_IMAGES.logos, visualKey: '' },
  { label: 'Plugins & Extensions Photo', url: RIVO_STUDIO_IMAGES.plugins, visualKey: '' },
  { label: 'UGC Ads Creator Rig Photo', url: RIVO_STUDIO_IMAGES.ugcAds, visualKey: '' },
  { label: 'Faceless Video Desk Photo', url: RIVO_STUDIO_IMAGES.facelessVideos, visualKey: '' },
  { label: 'Prompts Playbook Photo', url: RIVO_STUDIO_IMAGES.prompts, visualKey: '' },
  { label: 'Gaming Equipment Kit Photo', url: RIVO_STUDIO_IMAGES.gaming, visualKey: '' },
  { label: 'Architectural Web Blueprint', url: '', visualKey: 'blueprint-web' },
  { label: 'Esports Hardware Blueprint', url: '', visualKey: 'blueprint-mouse' },
  { label: 'Creator Kit Studio Graphic', url: '', visualKey: 'blueprint-bundle' },
];

export const DEFAULT_CATALOG: RivoProduct[] = [
  {
    id: 'rivo-website-build',
    title: 'Custom Business & Storefront Website',
    category: 'Websites',
    itemType: 'digital',
    priceInr: 14999,
    deliveryEstimate: '5–7 days',
    summary:
      'Responsive, fast-loading website crafted from scratch with clean typography, mobile optimization, and conversion-focused page flow.',
    deliverables: [
      'Custom responsive design for desktop and mobile',
      'On-page SEO structure and performance tuning',
      'Contact forms, WhatsApp integration, and analytics setup',
      'Two rounds of structured revisions before launch',
    ],
    variants: [
      { label: '5-Page Business Site', priceDeltaInr: 0 },
      { label: 'E-Commerce Storefront', priceDeltaInr: 10000 },
      { label: 'Custom Web Application', priceDeltaInr: 20000 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.websites,
    visualKey: '',
    featured: true,
    active: true,
  },
  {
    id: 'rivo-verified-ids',
    title: 'Custom Gaming & Creator IDs',
    category: 'IDs',
    itemType: 'digital',
    priceInr: 1499,
    deliveryEstimate: '24–48 hours',
    summary:
      'Verified digital gaming IDs, esports roster passes, and custom creator identity cards designed with clean typography, QR badges, and high-res exports.',
    deliverables: [
      'Custom digital ID card front and back layouts',
      'Matching esports/creator badge and QR verification slot',
      'Print-ready PDF + high-res PNG for Discord and socials',
      'One complimentary revision for roster or handle edits',
    ],
    variants: [
      { label: 'Single Creator / Gamer ID', priceDeltaInr: 0 },
      { label: 'Esports Squad Pack (5 IDs)', priceDeltaInr: 3500 },
      { label: 'Org Pass + Print-Ready Lanyard Kit', priceDeltaInr: 5500 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.ids,
    visualKey: '',
    featured: true,
    active: true,
  },
  {
    id: 'rivo-custom-plugins',
    title: 'Custom Web, Game & Creator Plugins',
    category: 'Plugins',
    itemType: 'digital',
    priceInr: 2999,
    deliveryEstimate: '2–4 days',
    summary:
      'Lightweight, clean-coded plugins and extensions built for websites, Discord/Minecraft servers, OBS overlays, and creator workflows.',
    deliverables: [
      'Cleanly packaged plugin build ready for instant install',
      'Configuration guide and step-by-step setup documentation',
      'Performance-tested with zero bloat or hidden scripts',
      '14-day bug fix and compatibility support',
    ],
    variants: [
      { label: 'Starter Utility Plugin', priceDeltaInr: 0 },
      { label: 'E-Commerce / WordPress Module', priceDeltaInr: 3500 },
      { label: 'Custom Server / Automation Plugin', priceDeltaInr: 6500 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.plugins,
    visualKey: '',
    featured: true,
    active: true,
  },
  {
    id: 'rivo-logo-identity',
    title: 'Brand Identity & Logo System',
    category: 'Logos',
    itemType: 'digital',
    priceInr: 4999,
    deliveryEstimate: '3–4 days',
    summary:
      'Distinctive vector mark and scalable brand guidelines built to look sharp across websites, social profiles, merchandise, and packaging.',
    deliverables: [
      '3 initial original logo concepts with rationale',
      'Print and digital vector files (SVG, PDF, PNG, EPS)',
      'Color palette codes and typography pairing sheet',
      'Social media avatar and banner lockups',
    ],
    variants: [
      { label: 'Primary Logo Suite', priceDeltaInr: 0 },
      { label: 'Complete Brand Book', priceDeltaInr: 4500 },
      { label: 'Esports & Creator Emblem', priceDeltaInr: 3000 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.logos,
    visualKey: '',
    featured: true,
    active: true,
  },
  {
    id: 'rivo-ugc-ads',
    title: 'Performance UGC Ad Video Pack',
    category: 'UGC Ads',
    itemType: 'digital',
    priceInr: 6499,
    deliveryEstimate: '4 days',
    summary:
      'Authentic creator-led vertical ad creatives scripted around thumb-stopping hooks, crisp product demos, and clear conversion calls to action.',
    deliverables: [
      'Scriptwriting with multiple opening hook variations',
      '4K vertical 9:16 creator footage with studio audio',
      'Native captions, pacing edits, and B-roll overlays',
      'Paid media usage rights for Instagram and YouTube',
    ],
    variants: [
      { label: '3 Ad Creatives', priceDeltaInr: 0 },
      { label: '6-Video Growth Pack', priceDeltaInr: 5000 },
      { label: '10-Video Scale Bundle', priceDeltaInr: 11500 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.ugcAds,
    visualKey: '',
    featured: true,
    active: true,
  },
  {
    id: 'rivo-faceless-videos',
    title: 'Faceless Channel Video Production',
    category: 'Faceless Videos',
    itemType: 'digital',
    priceInr: 3999,
    deliveryEstimate: '3 days',
    summary:
      'Retention-engineered faceless videos combining tight storytelling scripts, crisp voiceovers, motion graphics, and sound design.',
    deliverables: [
      'Topic research and retention-focused narration script',
      'Studio voiceover mixed with licensed sound effects',
      'Dynamic motion graphics, kinetic captions, and visual cuts',
      'Custom high-CTR thumbnail included per long-form video',
    ],
    variants: [
      { label: '4 Reels / Shorts (60s)', priceDeltaInr: 0 },
      { label: '2 YouTube Videos (8 min)', priceDeltaInr: 3500 },
      { label: 'Monthly 12-Short Pack', priceDeltaInr: 9500 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.facelessVideos,
    visualKey: '',
    featured: true,
    active: true,
  },
  {
    id: 'rivo-prompts-vault',
    title: 'Creator & Growth Prompt Playbook',
    category: 'Prompts',
    itemType: 'digital',
    priceInr: 999,
    deliveryEstimate: 'Instant delivery',
    summary:
      'Battle-tested structured prompt systems for ad copywriting, faceless video scripting, brand positioning, landing pages, and visual art direction.',
    deliverables: [
      '250+ modular fill-in-the-blank prompt frameworks',
      'Dedicated workflows for UGC hooks and YouTube scripts',
      'Organized Notion workspace + downloadable PDF guide',
      'Commercial use license for client and personal projects',
    ],
    variants: [
      { label: 'Core 250+ Vault', priceDeltaInr: 0 },
      { label: 'Agency & Ads Edition', priceDeltaInr: 1000 },
      { label: 'All-Access + Lifetime Updates', priceDeltaInr: 2000 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.prompts,
    visualKey: '',
    featured: true,
    active: true,
  },
  {
    id: 'rivo-apex-gaming-kit',
    title: 'Rivo Apex 75 Mechanical Keyboard & Mouse Kit',
    category: 'Gaming Equipment',
    itemType: 'physical',
    priceInr: 8999,
    deliveryEstimate: '2–4 days shipping',
    summary:
      'CNC-machined 75% gasket-mount mechanical keyboard paired with an ultralight 54g wireless esports mouse and coiled braided cable.',
    deliverables: [
      'Hot-swappable 75% aluminum frame with PBT keycaps',
      '26,000 DPI optical wireless mouse with 1000Hz polling',
      'Tri-mode connectivity (2.4GHz, Bluetooth 5.3, USB-C)',
      '1-year Rivo India replacement warranty & pan-India shipping',
    ],
    variants: [
      { label: 'Linear Red Switches', priceDeltaInr: 0 },
      { label: 'Tactile Ice Switches', priceDeltaInr: 800 },
      { label: 'Pro Kit + XL Desk Mat', priceDeltaInr: 1800 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.gaming,
    visualKey: '',
    featured: true,
    active: true,
  },
  {
    id: 'rivo-landing-sprint',
    title: '72-Hour High-Converting Landing Page',
    category: 'Websites',
    itemType: 'digital',
    priceInr: 7999,
    deliveryEstimate: '3 days',
    summary:
      'Single-page launch storefront engineered for ad traffic, product drops, or agency lead capture with clear visual hierarchy.',
    deliverables: [
      'Custom hero, offer breakdown, proof, and FAQ architecture',
      'Mobile-first speed optimization and clean deployment',
      'Lead capture or checkout integration ready on day one',
      'Source code ownership transferred on delivery',
    ],
    variants: [
      { label: 'Single Product Page', priceDeltaInr: 0 },
      { label: 'Launch + Copywriting', priceDeltaInr: 2500 },
    ],
    imageUrl: '',
    visualKey: 'blueprint-web',
    featured: false,
    active: true,
  },
  {
    id: 'rivo-zerog-mouse',
    title: 'Rivo Zero-G 54g Wireless Esports Mouse',
    category: 'Gaming Equipment',
    itemType: 'physical',
    priceInr: 4499,
    deliveryEstimate: '2–4 days shipping',
    summary:
      'Tournament-calibrated lightweight mouse with crisp optical switches, PTFE glide skates, and 80-hour low-latency battery life.',
    deliverables: [
      '54g balanced honeycomb shell with matte anti-slip finish',
      'Zero-debounce optical switches rated for 90M clicks',
      'Paracord USB-C charging cable and wireless receiver',
      '1-year Rivo India warranty included',
    ],
    variants: [
      { label: 'Frost White (1K Hz)', priceDeltaInr: 0 },
      { label: 'Carbon Black (1K Hz)', priceDeltaInr: 0 },
      { label: 'Pro 4K Dongle Edition', priceDeltaInr: 1500 },
    ],
    imageUrl: '',
    visualKey: 'blueprint-mouse',
    featured: false,
    active: true,
  },
  {
    id: 'rivo-creator-launchpad',
    title: 'Creator Launchpad Brand & Prompt Kit',
    category: 'Prompts',
    itemType: 'digital',
    priceInr: 3499,
    deliveryEstimate: '3 days',
    summary:
      'Combines custom channel graphics, a minimalist avatar emblem, and 100 niche-specific faceless script prompts to launch fast.',
    deliverables: [
      'Custom channel logo mark and YouTube/Instagram banner',
      '100 tailored script and hook prompts for your niche',
      'Reusable thumbnail typography templates',
      'Complete launch checklist and publishing cadence guide',
    ],
    variants: [
      { label: 'Starter Creator Kit', priceDeltaInr: 0 },
      { label: 'Pro Channel + 2 Shorts', priceDeltaInr: 3500 },
    ],
    imageUrl: '',
    visualKey: 'blueprint-bundle',
    featured: false,
    active: true,
  },
];
