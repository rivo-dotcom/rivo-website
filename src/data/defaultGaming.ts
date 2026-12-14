import { GamingCategory } from '../types/gaming';

export const DEFAULT_GAMING_CATEGORIES: GamingCategory[] = [
  {
    id: 'gcat-free-fire-ids',
    name: 'Free Fire IDs',
    slug: 'free-fire-ids',
    tagline: 'Verified Free Fire Accounts, Bundles & Compliant Transfers',
    description:
      'Browse seller-owned, legally transferable Free Fire listings with full photo galleries, item breakdowns, and encrypted delivery after verified payment.',
    imageUrl: '/src/assets/images/rivo_gaming_ids_card_1797165503399.jpg',
    accentColor: 'amber',
    active: true,
    sortOrder: 1,
  },
  {
    id: 'gcat-bgmi-ids',
    name: 'BGMI IDs',
    slug: 'bgmi-ids',
    tagline: 'Verified BGMI Listings, Skins & Squad Accounts',
    description:
      'Explore BGMI listings with verified screenshots, complete inventory details, duplicate-purchase lock, and secure digital delivery after payment confirmation.',
    imageUrl: '/src/assets/images/rivo_dark_hero_esports_1797165503183.jpg',
    accentColor: 'sky',
    active: true,
    sortOrder: 2,
  },
  {
    id: 'gcat-mobile-gaming-ids',
    name: 'Mobile Gaming IDs',
    slug: 'mobile-gaming-ids',
    tagline: 'COD Mobile, Clash, Valorant Mobile & Multi-Title Deals',
    description:
      'Discover legally transferable mobile gaming accounts, clan passes, and curated digital gaming deals backed by Razorpay verification and invoice receipts.',
    imageUrl: '/src/assets/images/rivo_promo_controller_dark_1797165503752.jpg',
    accentColor: 'violet',
    active: true,
    sortOrder: 3,
  },
];
