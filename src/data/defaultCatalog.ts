import {
  DemoWebsiteItem,
  PromoBanner,
  ReviewItem,
  RivoCategoryItem,
  RivoProduct,
  RivoService,
} from '../types/rivo';

export const RIVO_LOGO_IMAGE =
  '/assets/aistudio/Gemini_Generated_Image_k6nbjak6nbjak6nb_2650720e.png';

export const RIVO_HERO_IMAGE =
  '/src/assets/images/rivo_dark_hero_esports_1797165503183.jpg';

export const RIVO_PROMO_CONTROLLER_IMAGE =
  '/src/assets/images/rivo_promo_controller_dark_1797165503752.jpg';

export const RIVO_PROMO_BUNDLE_IMAGE =
  '/src/assets/images/rivo_promo_bundle_gear_1797165504212.jpg';

export const RIVO_TOURNAMENT_IMAGE =
  '/src/assets/images/rivo_tournament_arena_1797165504867.jpg';

export const RIVO_JERSEYS_HERO_IMAGE =
  '/src/assets/images/jerseys_shop_hero_1797175065975.jpg';

export const RIVO_JERSEYS_FABRIC_IMAGE =
  '/src/assets/images/jerseys_fabric_detail_1797175067374.jpg';

export const RIVO_STUDIO_IMAGES = {
  websites: '/assets/aistudio/1797164232137_13eaa65b.jpg',
  websitesAlt: '/src/assets/images/rivo_websites_studio_1797144593846.jpg',
  gamingSetup: '/assets/aistudio/1797164230531_338011de.jpg',
  gamingEquipment: '/src/assets/images/rivo_gaming_equipment_1797144596495.jpg',
  gamingIds: '/assets/aistudio/1797164222449_13e1aead.jpg',
  idsCards: '/src/assets/images/rivo_ids_cards_studio_1797147189624.jpg',
  logos: '/assets/aistudio/1797164226463_f0b2681d.jpg',
  logosAlt: '/src/assets/images/rivo_logos_identity_1797144594159.jpg',
  plugins: '/assets/aistudio/1797164224662_5a26e169.jpg',
  pluginsAlt: '/src/assets/images/rivo_plugins_studio_1797147190171.jpg',
  videoDesk: '/assets/aistudio/1797164219379_9ff5aec2.jpg',
  ugcAds: '/src/assets/images/rivo_ugc_ads_studio_1797144598049.jpg',
  facelessVideos: '/src/assets/images/rivo_faceless_video_desk_1797144595745.jpg',
  prompts: '/src/assets/images/rivo_prompts_playbook_1797144596289.jpg',
  controller: RIVO_PROMO_CONTROLLER_IMAGE,
  bundleGear: RIVO_PROMO_BUNDLE_IMAGE,
  tournaments: RIVO_TOURNAMENT_IMAGE,
} as const;

export const STUDIO_IMAGE_PRESETS = [
  { label: 'Dark Esports Hero', url: RIVO_HERO_IMAGE, visualKey: '' },
  { label: 'Gaming RGB Desk Setup', url: RIVO_STUDIO_IMAGES.gamingSetup, visualKey: '' },
  { label: 'Pro Controller Promo', url: RIVO_PROMO_CONTROLLER_IMAGE, visualKey: '' },
  { label: 'Gaming Bundle Gear', url: RIVO_PROMO_BUNDLE_IMAGE, visualKey: '' },
  { label: 'Gaming Keyboard & Mouse Kit', url: RIVO_STUDIO_IMAGES.gamingEquipment, visualKey: '' },
  { label: 'Esports Tournament Arena', url: RIVO_TOURNAMENT_IMAGE, visualKey: '' },
  { label: 'Website Agency Mockup', url: RIVO_STUDIO_IMAGES.websites, visualKey: '' },
  { label: 'Plugins Marketplace', url: RIVO_STUDIO_IMAGES.plugins, visualKey: '' },
  { label: 'Gaming Profile & IDs', url: RIVO_STUDIO_IMAGES.gamingIds, visualKey: '' },
  { label: 'Brand Identity & Logo Kit', url: RIVO_STUDIO_IMAGES.logos, visualKey: '' },
  { label: 'Video Editing Studio', url: RIVO_STUDIO_IMAGES.videoDesk, visualKey: '' },
  { label: 'UGC Ads Creator Rig', url: RIVO_STUDIO_IMAGES.ugcAds, visualKey: '' },
  { label: 'Prompts Playbook', url: RIVO_STUDIO_IMAGES.prompts, visualKey: '' },
  { label: 'Jerseys Shop Banner', url: RIVO_JERSEYS_HERO_IMAGE, visualKey: '' },
  { label: 'Jersey Fabric Detail', url: RIVO_JERSEYS_FABRIC_IMAGE, visualKey: '' },
];

// ============================================================================
// ALL 11 DEDICATED CATEGORY PAGES (Dynamically Manageable in Admin)
// ============================================================================
export const DEFAULT_CATEGORIES: RivoCategoryItem[] = [
  {
    id: 'cat-website-development',
    name: 'Website Development',
    slug: 'website-development',
    group: 'service',
    tagline: 'High-conversion storefronts & web apps',
    description:
      'Custom responsive websites, D2C e-commerce storefronts, and SaaS dashboards engineered for speed, SEO, and mobile buyers.',
    imageUrl: RIVO_STUDIO_IMAGES.websites,
    highlights: [
      'Mobile-first React & TypeScript architecture',
      'Ready-to-launch Demo Websites inside (₹2,000–₹3,000)',
      'Integrated UPI, Razorpay, and COD checkout flows',
      'Full source code ownership & deployment support',
    ],
    active: true,
    sortOrder: 1,
  },
  {
    id: 'cat-faceless-videos',
    name: 'Faceless Videos',
    slug: 'faceless-videos',
    group: 'service',
    tagline: 'Retention-engineered YouTube & Reels',
    description:
      'Scripted, voiced, and motion-edited faceless videos built to grow YouTube automation channels, Reels, and Shorts.',
    imageUrl: RIVO_STUDIO_IMAGES.videoDesk,
    highlights: [
      'Viral hook scriptwriting & studio AI/human voiceover',
      'Kinetic captions, sound design & B-roll pacing',
      'High-CTR thumbnail included for long-form videos',
    ],
    active: true,
    sortOrder: 3,
  },
  {
    id: 'cat-ugc-ads',
    name: 'UGC Ads',
    slug: 'ugc-ads',
    group: 'service',
    tagline: 'Scroll-stopping vertical performance ads',
    description:
      'Creator-led UGC ad creatives scripted around thumb-stopping hooks, authentic product demos, and direct conversion CTAs.',
    imageUrl: RIVO_STUDIO_IMAGES.ugcAds,
    highlights: [
      '3-second hook variations for Meta & YouTube Ads',
      '9:16 crisp 4K vertical edits with native captions',
      'Full paid-media usage rights included',
    ],
    active: true,
    sortOrder: 4,
  },
  {
    id: 'cat-gaming-equipment',
    name: 'Gaming Equipment',
    slug: 'gaming-equipment',
    group: 'gaming',
    tagline: 'Pro keyboards, mice & tournament rigs',
    description:
      'Tournament-calibrated mechanical keyboards, ultralight 54g wireless esports mice, studio headsets, and pro creator desks.',
    imageUrl: RIVO_STUDIO_IMAGES.gamingSetup,
    highlights: [
      'Insured pan-India express shipping',
      '1-year RIVO India replacement warranty',
      'Cash on Delivery & zero-fee UPI supported',
    ],
    active: true,
    sortOrder: 5,
  },
  {
    id: 'cat-gaming-ids',
    name: 'Gaming IDs',
    slug: 'gaming-ids',
    group: 'gaming',
    tagline: 'Verified esports passes & gamer profiles',
    description:
      'Verified gaming IDs, custom esports squad passes, and high-resolution digital gamer identity cards with QR badges.',
    imageUrl: RIVO_STUDIO_IMAGES.gamingIds,
    highlights: [
      'Custom front & back gamer ID designs',
      'Discord, BGMI, Valorant & org roster ready',
      'Delivered within 24 hours in print & digital PNG',
    ],
    active: true,
    sortOrder: 6,
  },
  {
    id: 'cat-logo-branding',
    name: 'Logo & Branding',
    slug: 'logo-branding',
    group: 'service',
    tagline: 'Memorable marks & full identity suites',
    description:
      'Scalable vector logos, esports mascots, typography systems, and complete brand books built for startups and creators.',
    imageUrl: RIVO_STUDIO_IMAGES.logos,
    highlights: [
      'Original vector source files (SVG, AI, PDF, PNG)',
      'Color palette, typography & brand usage guide',
      'Social media avatar & banner kit included',
    ],
    active: true,
    sortOrder: 7,
  },
  {
    id: 'cat-graphics-design',
    name: 'Graphics & Design',
    slug: 'graphics-design',
    group: 'service',
    tagline: 'Thumbnails, stream overlays & social packs',
    description:
      'High-CTR YouTube thumbnails, animated stream overlays, social media carousels, and ad banners tailored to your brand.',
    imageUrl: RIVO_STUDIO_IMAGES.prompts,
    highlights: [
      'Click-tested thumbnail & banner compositions',
      'Editable Figma / PSD source files optional',
      'Fast 24–48 hour delivery turnaround',
    ],
    active: true,
    sortOrder: 8,
  },
  {
    id: 'cat-plugins-tools',
    name: 'Plugins & Digital Tools',
    slug: 'plugins-tools',
    group: 'digital',
    tagline: 'Creator plugins, presets & automation kits',
    description:
      'Lightweight plugins, OBS stream decks, Premiere/After Effects preset packs, WordPress modules, and creator prompt libraries.',
    imageUrl: RIVO_STUDIO_IMAGES.plugins,
    highlights: [
      'Instant digital download link after verification',
      'Step-by-step installation guide included',
      'Zero bloat & lifetime commercial usage license',
    ],
    active: true,
    sortOrder: 9,
  },
  {
    id: 'cat-gaming-accessories',
    name: 'Gaming Accessories',
    slug: 'gaming-accessories',
    group: 'gaming',
    tagline: 'Controllers, desk mats, audio & mounts',
    description:
      'Low-latency wireless controllers, XL stitched speed desk mats, coiled aviator cables, RGB light bars, and boom arms.',
    imageUrl: RIVO_PROMO_CONTROLLER_IMAGE,
    highlights: [
      'Compatible with PC, PS5, Xbox & mobile',
      'Tested for competitive low-latency play',
      'Easy 10-day replacement guarantee',
    ],
    active: true,
    sortOrder: 10,
  },
  {
    id: 'cat-gaming-tournaments',
    name: 'Gaming Tournaments',
    slug: 'gaming-tournaments',
    group: 'gaming',
    tagline: 'Squad passes, scrims & prize pool cups',
    description:
      'Register your squad for RIVO weekly scrims, BGMI & Valorant community cups, and custom tournament bracket hosting.',
    imageUrl: RIVO_TOURNAMENT_IMAGE,
    highlights: [
      'Verified fair-play lobby moderation',
      'Instant UPI prize pool payouts for winners',
      'Live bracket updates & caster stream slots',
    ],
    active: true,
    sortOrder: 11,
  },
  {
    id: 'cat-jerseys',
    name: 'Jerseys',
    slug: 'jerseys',
    group: 'gaming',
    tagline: 'Matchday, retro & custom squad jerseys',
    description:
      'Dedicated RIVO Jerseys boutique featuring breathable matchday kits, retro editions, and custom team jerseys shipped across India.',
    imageUrl: RIVO_JERSEYS_HERO_IMAGE,
    highlights: [
      'Breathable 220 GSM athletic mesh & Dri-Fit fabrics',
      'Regular Match Fit & Oversized Street Fit sizing (S–XXL)',
      'Pan-India express shipping, COD & 7-day size exchange',
    ],
    active: true,
    sortOrder: 12,
  },
];

// ============================================================================
// DEMO WEBSITES — Pricing Requirement: ₹2,000 standard, ₹3,000 last flagship!
// ============================================================================
export const DEFAULT_DEMO_WEBSITES: DemoWebsiteItem[] = [
  {
    id: 'demo-aurianne-jewellery',
    title: 'Aurianne Fine Storefront',
    niche: 'Fashion & D2C E-Commerce',
    startingPriceInr: 2000,
    deliveryDays: '2–3 days',
    imageUrl: '/src/assets/images/demo_web_fashion_store_1797149872959.jpg',
    livePreviewUrl: '#preview-aurianne',
    summary:
      'Editorial D2C storefront crafted for clothing, jewellery, and boutique brands with INR catalog cards and mobile-first checkout.',
    highlights: [
      'Responsive catalog grid with INR pricing & variant selector',
      'Clean mobile navigation and search experience',
      'Cart drawer with UPI QR & WhatsApp order support',
    ],
    active: true,
    sortOrder: 1,
  },
  {
    id: 'demo-forge-agency',
    title: 'Forge Creative Agency',
    niche: 'Agency & Portfolio Website',
    startingPriceInr: 2000,
    deliveryDays: '2–3 days',
    imageUrl: '/src/assets/images/demo_web_creative_agency_1797149874056.jpg',
    livePreviewUrl: '#preview-forge',
    summary:
      'High-conversion portfolio website designed for creative agencies, video editors, and freelancers featuring case studies and lead capture.',
    highlights: [
      'Bold typographic hero with structured service packages',
      'Interactive portfolio gallery with project specs',
      'Built-in inquiry form and direct WhatsApp CTA',
    ],
    active: true,
    sortOrder: 2,
  },
  {
    id: 'demo-harvest-kitchen',
    title: 'Harvest & Bowl Kitchen',
    niche: 'Cafe & Direct Food Ordering',
    startingPriceInr: 2000,
    deliveryDays: '2–3 days',
    imageUrl: '/src/assets/images/demo_web_restaurant_order_1797149874730.jpg',
    livePreviewUrl: '#preview-harvest',
    summary:
      'Commission-free direct ordering website for cafes, bakeries, and cloud kitchens with menu tabs and instant cart checkout.',
    highlights: [
      'Category menu filters with crisp food photography',
      'Instant add-to-cart & UPI/COD checkout flow',
      'Zero aggregator commissions — keep 100% of sales',
    ],
    active: true,
    sortOrder: 3,
  },
  {
    id: 'demo-glitchgear-flagship',
    title: 'Glitch Gear Pro Commerce',
    niche: 'Flagship Gaming & Digital Store',
    startingPriceInr: 3000,
    deliveryDays: '3–4 days',
    imageUrl: '/src/assets/images/demo_web_gaming_store_1797149874155.jpg',
    livePreviewUrl: '#preview-glitchgear',
    summary:
      'Flagship full-stack e-commerce storefront for gaming gear, digital downloads, and electronics with admin catalog control and customer accounts.',
    highlights: [
      'Complete dark midnight-navy gaming storefront design',
      'Multi-category pages, wishlist, coupons & cart checkout',
      'Connected admin dashboard to edit products, prices & orders',
    ],
    active: true,
    sortOrder: 4,
  },
];

// ============================================================================
// STARTER CATALOG (Importable into Firestore via Admin; dynamic at runtime)
// ============================================================================
export const DEFAULT_CATALOG: RivoProduct[] = [
  {
    id: 'rivo-apex-keyboard-kit',
    title: 'RIVO Apex 75 RGB Mechanical Keyboard & Mouse Kit',
    category: 'Gaming Equipment',
    categorySlug: 'gaming-equipment',
    itemType: 'physical',
    regularPriceInr: 9999,
    priceInr: 7499,
    deliveryEstimate: '2–4 days shipping',
    summary:
      'Gasket-mounted 75% aluminum mechanical keyboard paired with an ultralight 54g wireless esports mouse and braided USB-C cable.',
    deliverables: [
      'Hot-swappable 75% mechanical frame with PBT keycaps',
      '26,000 DPI wireless optical mouse (1000Hz polling)',
      'Tri-mode 2.4GHz, Bluetooth 5.3 & USB-C connectivity',
      '1-year RIVO India warranty & insured shipping',
    ],
    specifications: [
      { label: 'Switches', value: 'Hot-swappable Linear Red / Tactile Ice' },
      { label: 'Mouse Weight', value: '54g Ultralight' },
      { label: 'Battery Life', value: 'Up to 80 Hours' },
      { label: 'Warranty', value: '1 Year India Replacement' },
    ],
    variants: [
      { label: 'Linear Red Switches', priceDeltaInr: 0 },
      { label: 'Tactile Ice Switches', priceDeltaInr: 500 },
      { label: 'Pro Kit + XL Desk Mat', priceDeltaInr: 1200 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.gamingSetup,
    galleryImages: [RIVO_STUDIO_IMAGES.gamingSetup, RIVO_STUDIO_IMAGES.gamingEquipment],
    visualKey: '',
    stockCount: 24,
    digitalDeliveryNote: '',
    rating: 4.9,
    reviewCount: 142,
    featured: true,
    bestSeller: true,
    active: true,
  },
  {
    id: 'rivo-pro-wireless-controller',
    title: 'RIVO Nova Pro Wireless Esports Controller',
    category: 'Gaming Accessories',
    categorySlug: 'gaming-accessories',
    itemType: 'physical',
    regularPriceInr: 4999,
    priceInr: 3499,
    deliveryEstimate: '2–4 days shipping',
    summary:
      'Hall-effect zero-drift thumbsticks, hair-trigger locks, programmable back paddles, and dual-mode 2.4GHz + Bluetooth connectivity.',
    deliverables: [
      'Hall-effect magnetic sticks with zero stick drift',
      '2.4GHz ultra-low latency USB dongle included',
      '4 remappable rear paddles & subtle RGB edge accent',
      'Works on PC, Android, iOS & Steam Deck',
    ],
    specifications: [
      { label: 'Polling Rate', value: '1000Hz Wired / 500Hz Wireless' },
      { label: 'Sticks', value: 'Hall-Effect Anti-Drift' },
      { label: 'Battery', value: '1000mAh (24h Playtime)' },
    ],
    variants: [
      { label: 'Obsidian Matte Black', priceDeltaInr: 0 },
      { label: 'Pro Bundle + Hard Case', priceDeltaInr: 699 },
    ],
    imageUrl: RIVO_PROMO_CONTROLLER_IMAGE,
    galleryImages: [RIVO_PROMO_CONTROLLER_IMAGE, RIVO_PROMO_BUNDLE_IMAGE],
    visualKey: '',
    stockCount: 38,
    digitalDeliveryNote: '',
    rating: 4.8,
    reviewCount: 96,
    featured: true,
    bestSeller: true,
    active: true,
  },
  {
    id: 'rivo-streamer-bundle',
    title: 'RIVO Pro Streamer & Gaming Peripheral Bundle',
    category: 'Gaming Equipment',
    categorySlug: 'gaming-equipment',
    itemType: 'physical',
    regularPriceInr: 14999,
    priceInr: 11499,
    deliveryEstimate: '3–5 days shipping',
    summary:
      'All-in-one competitive hardware combo: wireless 7.1 surround headset, 65% backlit mechanical keyboard, and 54g honeycomb gaming mouse.',
    deliverables: [
      'Low-latency wireless gaming headset with noise-cancelling mic',
      '65% blue-backlit mechanical keyboard',
      'Ultralight perforated esports mouse',
      'Priority insured pan-India courier',
    ],
    specifications: [
      { label: 'Audio', value: '50mm Drivers · Spatial 7.1' },
      { label: 'Connectivity', value: '2.4GHz Wireless + USB-C' },
      { label: 'Included', value: 'Headset + Keyboard + Mouse' },
    ],
    variants: [
      { label: 'Starter Gamer Bundle', priceDeltaInr: 0 },
      { label: 'Pro Streamer + Boom Mic', priceDeltaInr: 3500 },
    ],
    imageUrl: RIVO_PROMO_BUNDLE_IMAGE,
    galleryImages: [RIVO_PROMO_BUNDLE_IMAGE, RIVO_STUDIO_IMAGES.gamingEquipment],
    visualKey: '',
    stockCount: 15,
    digitalDeliveryNote: '',
    rating: 4.9,
    reviewCount: 78,
    featured: true,
    bestSeller: true,
    active: true,
  },
  {
    id: 'rivo-custom-website-build',
    title: 'Custom Business & E-Commerce Website Build',
    category: 'Website Development',
    categorySlug: 'website-development',
    itemType: 'service',
    regularPriceInr: 16999,
    priceInr: 12999,
    deliveryEstimate: '5–7 days',
    summary:
      'Bespoke full-stack website crafted from scratch with modern typography, mobile-first layout, SEO metadata, and admin management.',
    deliverables: [
      'Custom responsive design for desktop, tablet & mobile',
      'On-page SEO, Open Graph cards & speed optimization',
      'Contact forms, WhatsApp button & payment checkout',
      'Two structured revision rounds + launch handover',
    ],
    specifications: [
      { label: 'Stack', value: 'React, TypeScript, Tailwind, Firebase' },
      { label: 'Turnaround', value: '5–7 Working Days' },
      { label: 'Revisions', value: '2 Included Rounds' },
    ],
    variants: [
      { label: '5-Page Business Website', priceDeltaInr: 0 },
      { label: 'Full E-Commerce Storefront', priceDeltaInr: 7000 },
      { label: 'Custom Marketplace + Admin', priceDeltaInr: 15000 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.websites,
    galleryImages: [RIVO_STUDIO_IMAGES.websites, RIVO_STUDIO_IMAGES.websitesAlt],
    visualKey: '',
    stockCount: -1,
    digitalDeliveryNote: 'Repository + live deployment link delivered after completion.',
    rating: 5.0,
    reviewCount: 64,
    featured: true,
    bestSeller: true,
    active: true,
  },
  {
    id: 'rivo-verified-gaming-id',
    title: 'Verified Esports & Creator Gaming ID Pack',
    category: 'Gaming IDs',
    categorySlug: 'gaming-ids',
    itemType: 'digital',
    regularPriceInr: 1999,
    priceInr: 1299,
    deliveryEstimate: '24 hours',
    summary:
      'Custom digital gamer profile ID, esports tournament roster pass, and high-res QR verified badge ready for Discord, BGMI & Valorant.',
    deliverables: [
      'Custom front & back esports ID card artwork',
      'Matching avatar frame & QR verification badge',
      'High-resolution PNG + print-ready PDF exports',
    ],
    specifications: [
      { label: 'Format', value: 'PNG (4K) + Print-Ready PDF' },
      { label: 'Delivery', value: 'Within 24 Hours' },
    ],
    variants: [
      { label: 'Single Pro Gamer ID', priceDeltaInr: 0 },
      { label: 'Squad Roster Pack (5 IDs)', priceDeltaInr: 2200 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.gamingIds,
    galleryImages: [RIVO_STUDIO_IMAGES.gamingIds, RIVO_STUDIO_IMAGES.idsCards],
    visualKey: '',
    stockCount: -1,
    digitalDeliveryNote: 'High-res PNG & PDF download link shared in your Account orders.',
    rating: 4.8,
    reviewCount: 118,
    featured: true,
    bestSeller: false,
    active: true,
  },
  {
    id: 'rivo-plugins-creator-suite',
    title: 'Creator Marketplace Plugins & OBS Preset Suite',
    category: 'Plugins & Digital Tools',
    categorySlug: 'plugins-tools',
    itemType: 'digital',
    regularPriceInr: 3499,
    priceInr: 2199,
    deliveryEstimate: 'Instant delivery',
    summary:
      'Curated toolkit of Premiere Pro, After Effects, Photoshop, and OBS stream plugins & macro profiles to speed up editing and live streams.',
    deliverables: [
      '60+ workflow presets, transition packs & icon libraries',
      'Windows & macOS compatible installation wizard',
      'Lifetime updates & commercial creator license',
    ],
    specifications: [
      { label: 'Compatibility', value: 'Windows 10/11 & macOS' },
      { label: 'Apps', value: 'Premiere, After Effects, OBS, Photoshop' },
    ],
    variants: [
      { label: 'Core Creator Plugin Pack', priceDeltaInr: 0 },
      { label: 'Agency Unlimited License', priceDeltaInr: 2300 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.plugins,
    galleryImages: [RIVO_STUDIO_IMAGES.plugins, RIVO_STUDIO_IMAGES.pluginsAlt],
    visualKey: '',
    stockCount: -1,
    digitalDeliveryNote: 'Instant ZIP download & license key unlocked once payment is verified.',
    rating: 4.9,
    reviewCount: 89,
    featured: true,
    bestSeller: true,
    active: true,
  },
  {
    id: 'rivo-faceless-video-pack',
    title: 'Faceless Channel Video Production Pack',
    category: 'Faceless Videos',
    categorySlug: 'faceless-videos',
    itemType: 'service',
    regularPriceInr: 4999,
    priceInr: 3499,
    deliveryEstimate: '3 days',
    summary:
      'Retention-focused faceless YouTube Shorts, Instagram Reels, and long-form videos with tight scripting, motion captions, and sound design.',
    deliverables: [
      'Topic research & hook-engineered narration scripts',
      'Clean voiceover mixed with licensed SFX & music',
      'Dynamic motion graphics, captions & high-CTR thumbnail',
    ],
    specifications: [
      { label: 'Resolution', value: '4K / 1080p 60fps' },
      { label: 'Aspect Ratio', value: '9:16 Vertical or 16:9 YouTube' },
    ],
    variants: [
      { label: '4 Reels / Shorts (60s)', priceDeltaInr: 0 },
      { label: '2 YouTube Videos (8 min)', priceDeltaInr: 3000 },
      { label: 'Monthly 12-Short Growth Pack', priceDeltaInr: 7500 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.videoDesk,
    galleryImages: [RIVO_STUDIO_IMAGES.videoDesk, RIVO_STUDIO_IMAGES.facelessVideos],
    visualKey: '',
    stockCount: -1,
    digitalDeliveryNote: 'Google Drive / Frame.io final 4K masters delivered on completion.',
    rating: 4.9,
    reviewCount: 54,
    featured: false,
    bestSeller: true,
    active: true,
  },
  {
    id: 'rivo-ugc-ads-pack',
    title: 'Performance UGC Ad Video Bundle',
    category: 'UGC Ads',
    categorySlug: 'ugc-ads',
    itemType: 'service',
    regularPriceInr: 7999,
    priceInr: 5999,
    deliveryEstimate: '4 days',
    summary:
      'High-converting creator-led vertical ad creatives tailored for D2C brands running Instagram Reels, Meta Ads, and YouTube Shorts.',
    deliverables: [
      'Multiple opening hook variations for A/B testing',
      'Authentic creator filming with crisp studio audio',
      'Native captions, B-roll pacing & conversion CTA',
    ],
    specifications: [
      { label: 'Deliverables', value: '3–10 Vertical Ad Creatives' },
      { label: 'Usage Rights', value: 'Paid Media Commercial Rights' },
    ],
    variants: [
      { label: '3 Ad Creatives', priceDeltaInr: 0 },
      { label: '6-Video Scale Pack', priceDeltaInr: 4500 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.ugcAds,
    galleryImages: [RIVO_STUDIO_IMAGES.ugcAds],
    visualKey: '',
    stockCount: -1,
    digitalDeliveryNote: 'Raw + edited 9:16 ad files delivered via secure cloud link.',
    rating: 4.8,
    reviewCount: 41,
    featured: false,
    bestSeller: false,
    active: true,
  },
  {
    id: 'rivo-brand-identity-kit',
    title: 'Complete Logo & Brand Identity System',
    category: 'Logo & Branding',
    categorySlug: 'logo-branding',
    itemType: 'service',
    regularPriceInr: 5999,
    priceInr: 4499,
    deliveryEstimate: '3–4 days',
    summary:
      'Minimalist vector logo mark, stationery mockups, color & typography guidelines, and social media brand kit built to scale everywhere.',
    deliverables: [
      '3 original logo concepts + 2 revision rounds',
      'Full vector pack (SVG, PDF, EPS, transparent PNG)',
      'Brand style guide + social profile lockups',
    ],
    specifications: [
      { label: 'Files', value: 'SVG, PDF, EPS, 4K PNG' },
      { label: 'License', value: '100% Commercial Ownership' },
    ],
    variants: [
      { label: 'Primary Logo Suite', priceDeltaInr: 0 },
      { label: 'Complete Brand Book + Stationery', priceDeltaInr: 3500 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.logos,
    galleryImages: [RIVO_STUDIO_IMAGES.logos, RIVO_STUDIO_IMAGES.logosAlt],
    visualKey: '',
    stockCount: -1,
    digitalDeliveryNote: 'Complete vector brand zip package uploaded to your order portal.',
    rating: 4.9,
    reviewCount: 73,
    featured: false,
    bestSeller: false,
    active: true,
  },
  {
    id: 'rivo-graphics-thumbnail-pack',
    title: 'YouTube Thumbnail & Stream Graphics Pack',
    category: 'Graphics & Design',
    categorySlug: 'graphics-design',
    itemType: 'service',
    regularPriceInr: 2499,
    priceInr: 1799,
    deliveryEstimate: '48 hours',
    summary:
      'High-CTR custom thumbnails, channel banner artwork, and matching Twitch/YouTube Live overlays designed to boost click-through rates.',
    deliverables: [
      '5 custom high-CTR YouTube thumbnails',
      'Matching channel banner & stream starting screen',
      '24–48 hour rapid delivery turnaround',
    ],
    specifications: [
      { label: 'Dimensions', value: '1920x1080 / 2560x1440 HD' },
      { label: 'Source Files', value: 'Optional PSD / Figma Add-on' },
    ],
    variants: [
      { label: '5 Thumbnail Pack', priceDeltaInr: 0 },
      { label: 'Full Stream Overlay + 5 Thumbnails', priceDeltaInr: 2200 },
    ],
    imageUrl: RIVO_STUDIO_IMAGES.prompts,
    galleryImages: [RIVO_STUDIO_IMAGES.prompts],
    visualKey: '',
    stockCount: -1,
    digitalDeliveryNote: 'High-res PNG & optional editable source files delivered in 48h.',
    rating: 4.8,
    reviewCount: 62,
    featured: false,
    bestSeller: false,
    active: true,
  },
  {
    id: 'rivo-esports-tournament-pass',
    title: 'RIVO Weekend Esports Cup — Squad Entry Pass',
    category: 'Gaming Tournaments',
    categorySlug: 'gaming-tournaments',
    itemType: 'digital',
    regularPriceInr: 799,
    priceInr: 499,
    deliveryEstimate: 'Instant slot confirmation',
    summary:
      'Official 4-player squad registration for RIVO weekly BGMI & Valorant prize-pool tournaments with verified anti-cheat lobbies and live brackets.',
    deliverables: [
      'Confirmed 4-player + 1 substitute squad slot',
      'Room ID & password delivered via WhatsApp & Account portal',
      'Instant UPI prize pool settlement for top 3 squads',
    ],
    specifications: [
      { label: 'Games', value: 'BGMI / Valorant / Free Fire' },
      { label: 'Prize Pool', value: '₹25,000 Weekly Cup' },
    ],
    variants: [
      { label: 'BGMI Squad Slot (4 Players)', priceDeltaInr: 0 },
      { label: 'Valorant 5v5 Team Slot', priceDeltaInr: 200 },
    ],
    imageUrl: RIVO_TOURNAMENT_IMAGE,
    galleryImages: [RIVO_TOURNAMENT_IMAGE],
    visualKey: '',
    stockCount: 32,
    digitalDeliveryNote: 'Lobby Room ID & Discord invite sent immediately upon payment approval.',
    rating: 4.9,
    reviewCount: 105,
    featured: false,
    bestSeller: false,
    active: true,
  },
];

export const DEFAULT_SERVICES: RivoService[] = [
  {
    id: 'srv-web-dev',
    title: 'Custom Website & Storefront Engineering',
    categorySlug: 'website-development',
    priceInr: 12999,
    turnaround: '5–7 days',
    summary: 'Complete responsive business websites and full-stack e-commerce platforms with admin panels.',
    deliverables: ['Custom UI/UX design', 'Mobile optimization & SEO', 'Payment & WhatsApp setup'],
    imageUrl: RIVO_STUDIO_IMAGES.websites,
    featured: true,
    active: true,
  },
  {
    id: 'srv-faceless-video',
    title: 'Faceless YouTube & Reels Production',
    categorySlug: 'faceless-videos',
    priceInr: 3499,
    turnaround: '3 days',
    summary: 'End-to-end scripting, voiceover, motion graphics, and retention editing for faceless creators.',
    deliverables: ['Retention script', 'Pro voiceover & SFX', 'Dynamic captions & thumbnail'],
    imageUrl: RIVO_STUDIO_IMAGES.videoDesk,
    featured: true,
    active: true,
  },
  {
    id: 'srv-ugc-ads',
    title: 'Performance UGC Ad Creative Production',
    categorySlug: 'ugc-ads',
    priceInr: 5999,
    turnaround: '4 days',
    summary: 'Direct-response creator videos engineered to lower CPA across Instagram Reels and Meta Ads.',
    deliverables: ['3–6 hook variations', '4K 9:16 vertical cuts', 'Paid media rights'],
    imageUrl: RIVO_STUDIO_IMAGES.ugcAds,
    featured: true,
    active: true,
  },
  {
    id: 'srv-logo-branding',
    title: 'Brand Identity & Logo Design System',
    categorySlug: 'logo-branding',
    priceInr: 4499,
    turnaround: '3–4 days',
    summary: 'Distinctive vector logos, typography systems, and brand guidelines for modern Indian startups.',
    deliverables: ['3 original concepts', 'SVG/PDF/PNG source kit', 'Social & stationery mockups'],
    imageUrl: RIVO_STUDIO_IMAGES.logos,
    featured: true,
    active: true,
  },
];

export const DEFAULT_BANNERS: PromoBanner[] = [
  {
    id: 'banner-promo-left',
    placement: 'promo-left',
    kicker: 'LIMITED TIME OFFER',
    title: 'UP TO 30% OFF',
    subtitle: 'Top Gaming Gear, Controllers & Creator Hardware',
    ctaLabel: 'Grab the Deal',
    ctaPath: '/gaming-equipment',
    imageUrl: RIVO_PROMO_CONTROLLER_IMAGE,
    accent: 'violet',
    active: true,
  },
  {
    id: 'banner-promo-right',
    placement: 'promo-right',
    kicker: 'WEBSITES & LIVE DEMOS',
    title: 'LAUNCH YOUR WEBSITE',
    subtitle: 'Custom builds & ready-to-launch demo templates from ₹2,000',
    ctaLabel: 'Explore Websites',
    ctaPath: '/website-development',
    imageUrl: RIVO_PROMO_BUNDLE_IMAGE,
    accent: 'sky',
    active: true,
  },
];

export const DEFAULT_REVIEWS: ReviewItem[] = [
  {
    id: 'rev-1',
    productId: 'rivo-apex-keyboard-kit',
    customerName: 'Aarav Mehta',
    customerRole: 'Valorant Streamer, Mumbai',
    rating: 5,
    comment:
      'Amazing build quality and super fast pan-India shipping. The Apex 75 keyboard and wireless mouse completely upgraded my stream setup.',
    approved: true,
    createdAtMs: Date.now() - 86400000 * 6,
  },
  {
    id: 'rev-2',
    productId: 'rivo-custom-website-build',
    customerName: 'Priya Nair',
    customerRole: 'Founder, Studio Kora',
    rating: 5,
    comment:
      'Ordered a ₹2,000 demo storefront customized for our brand — delivered in 3 days with working UPI checkout and clean mobile layout.',
    approved: true,
    createdAtMs: Date.now() - 86400000 * 4,
  },
  {
    id: 'rev-3',
    productId: 'rivo-ugc-ads-pack',
    customerName: 'Rohan Verma',
    customerRole: 'D2C Growth Marketer, Bengaluru',
    rating: 5,
    comment:
      'The UGC ad bundle and plugin pack saved our creative team weeks of work. Responsive WhatsApp support whenever we had questions.',
    approved: true,
    createdAtMs: Date.now() - 86400000 * 2,
  },
];

export const DEFAULT_FAQS = [
  {
    category: 'Order',
    q: 'How do I track my RIVO order or digital delivery?',
    a: 'Sign in to your /account page to view real-time order statuses (Pending, Confirmed, Processing, Shipped, Delivered) along with tracking codes and digital delivery links.',
  },
  {
    category: 'Payment',
    q: 'How does manual UPI / Bank Transfer payment verification work?',
    a: 'Pay using our UPI ID, QR code, or Bank Transfer details at checkout and enter your 12-digit UTR / Transaction ID. Your payment starts as Verification Pending and is approved by our team once confirmed in our bank statement.',
  },
  {
    category: 'Product',
    q: 'What is included with the ₹2,000 and ₹3,000 Demo Websites?',
    a: 'Every demo website includes responsive mobile & desktop design, your logo, brand colors, product/service listings, and direct WhatsApp or cart ordering. The ₹3,000 flagship edition includes full multi-category storefront architecture and admin panel setup.',
  },
  {
    category: 'Shipping',
    q: 'How long does physical Gaming Equipment delivery take across India?',
    a: 'Physical gaming gear ships within 24 hours of confirmation via insured courier and typically arrives in 2–5 business days across India. Orders over ₹2,499 qualify for free shipping.',
  },
  {
    category: 'Support',
    q: 'How fast can I get help if I have a payment or technical issue?',
    a: 'Message us directly on WhatsApp (+91 7462883981) or submit a Support Ticket on /support. Every ticket receives a unique tracking number (RIVO-TKT-XXXXXX) so you can track replies live.',
  },
];
