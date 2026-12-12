import type {
  CitizenAttrs,
  PriceMap,
  TradedResourceKey,
  TradeVolumeMap,
} from '../game/types';
import type { KingdomShape } from '../game/kingdomShape';

// Prompt 8 Shared World Hard Caps
export const MAX_LISTINGS_PER_KINGDOM = 20;
export const MAX_VISA_APPLICATIONS_PER_MONTH = 3;
export const MAX_EMBASSY_AGREEMENTS_PER_KINGDOM = 4;
export const MAX_WORLD_MAP_KINGDOMS = 200;
// OPEN BOURSE (owner ruling 2026-12-06 15:06): there is NO daily
// per-kingdom bourse volume cap for anyone — the old
// ONLINE_BOURSE_DAILY_KINGDOM_CAP = 500 constant is abolished, not
// renamed. Greed, cornering and market manipulation are the game.
// The only bound left anywhere is the server-side anti-forgery
// sanity bound in FIRESTORE_RULES.md (10^9), which no honest
// client can reach.
export const MAX_RULER_NAME_LENGTH = 32;
export const MAX_KINGDOM_NAME_LENGTH = 40;

export type GoldBand = 'poor' | 'mid' | 'rich';

export interface WorldPos {
  wx: number;
  wy: number;
}

/**
 * Privacy by design (Element 0.2 & Harden 0):
 * Exposes ONLY `goldBand` ('poor' | 'mid' | 'rich') — NEVER another kingdom's exact treasury gold.
 */
export interface WorldKingdom {
  uid: string;
  nameAr: string;
  rulerName: string;
  wx: number;
  wy: number;
  reputation: number;
  population: number;
  provincesCount: number;
  goldBand: GoldBand;
  updatedAt: number;
  /** V3.20: real buildings/layout for visits (kingdomShapes merge). */
  shape?: KingdomShape | null;
}

export interface WorldCellLock {
  uid: string;
  wx: number;
  wy: number;
  createdAt: number;
}

export interface CloudKingdomSave {
  saveJson: string;
  updatedAt: number;
  totalMonths: number;
  progressSeconds?: number;
}

export type CloudSyncStatus = 'local-only' | 'pending' | 'synced';

export interface WorldBourse {
  day: number;
  prices: PriceMap;
  previousPrices?: PriceMap;
  inflationIndex: number;
  dailyBought: TradeVolumeMap;
  dailySold: TradeVolumeMap;
  lastRollEpochDay?: number;
  updatedAt?: number;
}

export interface WorldBourseKingdomVolume {
  uid: string;
  day: number;
  counts: Partial<Record<TradedResourceKey, number>>;
  updatedAt: number;
}

export interface MarketListing {
  id: string;
  sellerUid: string;
  sellerNameAr: string;
  resource: TradedResourceKey;
  qty: number;
  /** Canonical unit price in integer SILVER (currency v2; legacy v1
   *  gold listings are converted x100 on read — see marketCurrency.ts).
   *  `unitPrice` is kept as an equal-number mirror for display/sort;
   *  settlement always uses unitPriceSilver. */
  unitPriceSilver: number;
  unitPrice: number;
  /** Stored doc version this listing was read from (1 legacy gold,
   *  2 silver). New listings are always written as 2. */
  currencyVersion: 1 | 2;
  createdDay: number;
  expiresDay: number;
  embassyOnly: boolean;
  sellerReputation?: number;
  /** V3.91: last receipt that moved this listing (rules linkage). */
  lastReceiptId?: string;
}

export interface MarketClaimDoc {
  uid: string;
  /** v2 dual-shape: pendingSilver is authoritative; pendingGold is
   *  the floor(silver/100) mirror for old clients. Legacy v1 docs
   *  carry only pendingGold (gold) and convert x100 on read. */
  currencyVersion: 2;
  pendingSilver: number;
  pendingGold: number;
  updatedAt: number;
  /** V3.91: buy/collect receipt that last moved this claim. */
  lastReceiptId?: string;
}

export interface MarketStatsDoc {
  day: number;
  totalVolume: number;
  /** v2 dual-shape, same law as MarketClaimDoc. */
  currencyVersion: 2;
  largestSaleAmountSilver: number;
  largestSaleAmount: number;
  largestSaleSellerNameAr: string;
  updatedAt: number;
  /** V3.91: buy receipt that last moved these stats. */
  lastReceiptId?: string;
}

export type EmbassyStatus = 'pending' | 'active' | 'suspended' | 'dissolved';

export interface EmbassyAgreement {
  id: string;
  hostUid: string;
  guestUid: string;
  status: EmbassyStatus;
  priceAgreed: number;
  feeArrearsMonths: number;
  createdMonth: number;
  lastFeeMonth?: number;
  priceSettled?: boolean;
  dissolveEffectiveMonth?: number | null;
  rejectedMonth?: number | null;
  guestColor?: string;
  hostNameAr?: string;
  guestNameAr?: string;
  updatedAt?: number;
}

export interface EmbassyPaymentDoc {
  uid: string;
  pendingGold: number;
  updatedAt: number;
}

export interface CitizenSnapshot {
  name: string;
  gender: 'm' | 'f';
  ageMonths: number;
  attributes: CitizenAttrs;
  wealth: number;
}

export type VisaStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'expired'
  | 'granted'
  | 'received';

export interface VisaApplication {
  id: string;
  fromUid: string;
  toUid?: string;
  citizenSnapshot: CitizenSnapshot;
  status: VisaStatus;
  month: number;
  fromKingdomNameAr?: string;
  updatedAt?: number;
}

export interface WorldPalace {
  gold: number;
}

export interface WorldNewsletter {
  day: number;
  lines: string[];
}

export interface OnlineWorldUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export function makeEmbassyAgreementId(hostUid: string, guestUid: string): string {
  return `${hostUid}__${guestUid}`;
}

/**
 * Element 1.3 & Harden 0:
 * Maps local treasury gold to a coarse privacy-preserving band.
 * <500 => 'poor', <2000 => 'mid', else 'rich'.
 */
export function computeGoldBand(gold: number): GoldBand {
  const safeGold = Number.isFinite(gold) ? gold : 0;
  if (safeGold < 500) return 'poor';
  if (safeGold < 2000) return 'mid';
  return 'rich';
}

/**
 * Harden 1 Security:
 * Sanitizes ruler/kingdom display names before storage or text rendering:
 * trims, removes control characters & angle brackets, collapses spaces, caps length.
 */
export function sanitizeDisplayText(
  raw: string | null | undefined,
  fallback: string,
  maxLength: number
): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function formatWorldCellKey(wx: number, wy: number): string {
  return `${Math.trunc(wx)}_${Math.trunc(wy)}`;
}
