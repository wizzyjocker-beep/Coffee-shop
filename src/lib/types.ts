import { Timestamp } from 'firebase/firestore';

export type MemberTier = 'Classique' | 'Habitué' | 'Réserve';
export type StaffRole = 'barista' | 'admin';
export type RewardCategory = 'Boisson' | 'Pâtisserie' | 'Grains' | 'Avantage';
export type RedemptionStatus = 'pending' | 'redeemed' | 'cancelled';
export type TransactionType =
  | 'welcome_bonus'
  | 'stamp_earned'
  | 'free_drink_redeemed'
  | 'points_earned'
  | 'reward_claimed'
  | 'voucher_redeemed'
  | 'voucher_cancelled';

export interface MemberCard {
  id: string;
  userId: string;
  displayName: string;
  memberCode: string;
  stamps: number;
  points: number;
  lifetimeStamps: number;
  lifetimePoints: number;
  rewardsClaimed: number;
  tier: MemberTier;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface PrivateProfile {
  userId: string;
  email: string;
  phone?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface RoleAssignment {
  id: string;
  userId: string;
  role: StaffRole;
  displayName: string;
  assignedBy: string;
  assignedAt: Timestamp | null;
}

export interface Reward {
  id: string;
  title: string;
  description: string;
  pointsCost: number;
  category: RewardCategory;
  imageUrl?: string;
  active: boolean;
  sortOrder: number;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Redemption {
  id: string;
  userId: string;
  memberCode: string;
  displayName: string;
  rewardId: string;
  rewardTitle: string;
  pointsCost: number;
  voucherCode: string;
  status: RedemptionStatus;
  redeemedBy?: string;
  redeemedByName?: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface TransactionRecord {
  id: string;
  userId: string;
  memberCode: string;
  displayName: string;
  type: TransactionType;
  stampsDelta: number;
  pointsDelta: number;
  note: string;
  staffId?: string;
  staffName?: string;
  createdAt: Timestamp | null;
}

export interface ShopConfig {
  shopName: string;
  city: string;
  address?: string;
  stampsTarget: number;
  pointsPerStamp: number;
  welcomeBonusPoints: number;
  updatedAt?: Timestamp | null;
}

export const BOOTSTRAP_ADMIN_EMAIL = 'wizzyjocker@gmail.com';

export const ASSET_IMAGES = {
  hero: '/src/assets/images/hero_specialty_coffee_1798138324013.jpg',
  latte: '/src/assets/images/reward_latte_art_1798138324559.jpg',
  coldBrew: '/src/assets/images/reward_cold_brew_1798138325495.jpg',
  pastry: '/src/assets/images/reward_artisan_pastry_1798138323493.jpg',
  beans: '/src/assets/images/reward_coffee_beans_1798138323967.jpg',
} as const;

export const REWARD_IMAGE_PRESETS = [
  { label: 'Latte art', url: ASSET_IMAGES.latte },
  { label: 'Cold brew', url: ASSET_IMAGES.coldBrew },
  { label: 'Viennoiserie', url: ASSET_IMAGES.pastry },
  { label: 'Grains de café', url: ASSET_IMAGES.beans },
  { label: 'Comptoir café', url: ASSET_IMAGES.hero },
] as const;

export const DEFAULT_SHOP_CONFIG: ShopConfig = {
  shopName: 'Kawa Club',
  city: 'Casablanca',
  address: 'Quartier Gauthier, Rue Jean Jaurès',
  stampsTarget: 8,
  pointsPerStamp: 25,
  welcomeBonusPoints: 50,
};

export interface SeedRewardDraft {
  id: string;
  title: string;
  description: string;
  pointsCost: number;
  category: RewardCategory;
  imageUrl?: string;
  sortOrder: number;
}

export const STARTER_REWARDS: SeedRewardDraft[] = [
  {
    id: 'espresso-flat-white',
    title: 'Flat White ou Latte Art',
    description: 'Double espresso torréfaction maison, lait micro-moussé velouté ou option avoine.',
    pointsCost: 150,
    category: 'Boisson',
    imageUrl: ASSET_IMAGES.latte,
    sortOrder: 1,
  },
  {
    id: 'cold-brew-vanille',
    title: 'Cold Brew Infusé 18h',
    description: 'Infusion lente à froid sur glaçon cristallin avec filet de crème légère au choix.',
    pointsCost: 180,
    category: 'Boisson',
    imageUrl: ASSET_IMAGES.coldBrew,
    sortOrder: 2,
  },
  {
    id: 'duo-viennoiserie',
    title: 'Croissant Beurre ou Bun Cardamome',
    description: 'Feuilletage pur beurre cuit le matin même ou brioche roulée à la cardamome.',
    pointsCost: 120,
    category: 'Pâtisserie',
    imageUrl: ASSET_IMAGES.pastry,
    sortOrder: 3,
  },
  {
    id: 'paquet-grains-250g',
    title: 'Paquet de grains 250 g',
    description: 'Origine de saison torréfiée en petit lot, moulu à la demande (espresso ou filtre).',
    pointsCost: 450,
    category: 'Grains',
    imageUrl: ASSET_IMAGES.beans,
    sortOrder: 4,
  },
  {
    id: 'boisson-invite',
    title: 'Deuxième café offert',
    description: 'Valable sur toute boisson chaude ou glacée pour inviter un proche au comptoir.',
    pointsCost: 220,
    category: 'Avantage',
    sortOrder: 5,
  },
  {
    id: 'extraction-v60',
    title: 'Filtre V60 Single Origin',
    description: 'Dégustation préparée à la main en carafe verre sur nos récoltes éthiopiennes.',
    pointsCost: 200,
    category: 'Boisson',
    imageUrl: ASSET_IMAGES.hero,
    sortOrder: 6,
  },
];

export const REWARD_CATEGORIES: RewardCategory[] = ['Boisson', 'Pâtisserie', 'Grains', 'Avantage'];

export function computeTier(lifetimePoints: number): MemberTier {
  if (lifetimePoints >= 1000) return 'Réserve';
  if (lifetimePoints >= 400) return 'Habitué';
  return 'Classique';
}

export function generateMemberCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `KW${suffix}`;
}

export function formatMemberCode(code: string): string {
  if (code.length === 8 && code.startsWith('KW')) {
    return `${code.slice(0, 2)}-${code.slice(2, 5)}-${code.slice(5)}`;
  }
  return code;
}

export function generateVoucherCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `BON-${suffix}`;
}

export function sanitizeId(input: string, max = 128): string {
  return input.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, max);
}

export function sanitizeCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
}

export function clampString(value: string, max: number): string {
  return value.trim().slice(0, max);
}

export function formatDateFr(ts: Timestamp | null | undefined): string {
  if (!ts) return 'À l’instant';
  const date = ts.toDate();
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDateFr(ts: Timestamp | null | undefined): string {
  if (!ts) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(ts.toDate());
}

export const TRANSACTION_LABELS: Record<TransactionType, string> = {
  welcome_bonus: 'Bonus de bienvenue',
  stamp_earned: 'Tampon ajouté',
  free_drink_redeemed: 'Café offert (carte complète)',
  points_earned: 'Points achat',
  reward_claimed: 'Récompense réservée',
  voucher_redeemed: 'Bon validé au comptoir',
  voucher_cancelled: 'Bon annulé et remboursé',
};

export const REDEMPTION_STATUS_LABELS: Record<RedemptionStatus, string> = {
  pending: 'À présenter',
  redeemed: 'Utilisé',
  cancelled: 'Annulé',
};
