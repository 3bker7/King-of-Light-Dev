// Shared-market currency migration (2026-12-09) — versioned and
// backward-compatible. The shared (cross-kingdom) market used to
// settle in GOLD while every local price (BASE_BUY_PRICES, bourse,
// bank, shadow market) is SILVER: a fish listed at the silver-scale
// number 10 was charged as 10 gold = 1,000 silver. From
// currencyVersion 2 the shared market settles in integer SILVER,
// the same unit as the rest of the economy (1 gold = 100 silver,
// src/game/silver.ts).
//
// Migration law — value is preserved, never repriced, never guessed:
//  - v1 (no currencyVersion, or currencyVersion == 1): amounts are
//    GOLD. Reading converts x100 to silver exactly, so a legacy
//    listing/claim/palace/stats doc keeps its full value.
//  - v2 (currencyVersion == 2): amounts are SILVER in the explicit
//    *Silver field. The legacy field is dual-written as a mirror
//    (listing: unitPrice == unitPriceSilver, same number, display
//    only for old clients; claim/palace/stats: floor(silver/100))
//    so an old client still displays a sane number, while the
//    staged Firestore rules refuse an old client's gold-shaped
//    settlement transaction against a v2 doc (see
//    FIRESTORE_RULES.md §16) instead of letting it settle 100x off.
//  - Anything ambiguous or corrupt (unknown/future version, a
//    *Silver field without version 2, mirror mismatch, negative,
//    fractional, or unsafe amounts) reads as null. Callers must
//    refuse the operation — a money doc is never silently clamped,
//    defaulted, or reinterpreted.
//  - New writes are ALWAYS v2 dual-shape. A legacy doc is upgraded
//    in place by the first v2 transaction that touches it (buy /
//    collect), carrying its converted value forward exactly.
//
// Shared-market silver is INTEGER silver (no copper halves): listing
// prices are whole silver 1..10x base and the sale split floors, so
// Firestore int rules can bound every amount exactly. Local purses
// may hold a copper half; paying integer silver preserves it.

import { SILVER_PER_GOLD } from '../game/silver';

export const MARKET_CURRENCY_VERSION_LEGACY_GOLD = 1;
export const MARKET_CURRENCY_VERSION_SILVER = 2;

/** Highest legitimate unit price in silver: legacy jewelry at the old
 *  rules cap (2,200 gold) converts to 220,000 silver. New v2 listings
 *  are bounded far tighter (1..10x base, max 2,200 silver); this cap
 *  only preserves legacy value and rejects forged magnitudes. */
export const MAX_LISTING_UNIT_PRICE_SILVER = 220_000;

/** Largest single sale: 10,000 qty (rules cap) x 2,200 silver (v2 max
 *  unit price). Bounds one transaction's seller credit in rules. */
export const MAX_MARKET_SALE_SILVER = 22_000_000;

/** Claim ceiling: the old per-collect gold bound (1,000,000 gold)
 *  expressed in silver, so migration never shrinks a real balance. */
export const MAX_MARKET_CLAIM_SILVER = 100_000_000;

type RawDoc = Record<string, unknown> | null | undefined;

function isNonNegativeInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

function isPositiveInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v > 0;
}

/** 1 = legacy gold, 2 = silver, null = unknown/future/corrupt. */
export function marketCurrencyVersion(raw: RawDoc): 1 | 2 | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw.currencyVersion;
  if (v === undefined || v === MARKET_CURRENCY_VERSION_LEGACY_GOLD) return 1;
  if (v === MARKET_CURRENCY_VERSION_SILVER) return 2;
  return null;
}

export interface ListingMoney {
  unitPriceSilver: number;
  currencyVersion: 1 | 2;
}

/** Canonical silver unit price of a stored listing, or null to refuse. */
export function listingUnitPriceSilver(raw: RawDoc): ListingMoney | null {
  const version = marketCurrencyVersion(raw);
  if (version === null || !raw) return null;
  if (version === 2) {
    const silver = raw.unitPriceSilver;
    if (!isPositiveInt(silver) || silver > MAX_LISTING_UNIT_PRICE_SILVER) {
      return null;
    }
    // Dual-written mirror must agree exactly; a mismatch is forged
    // or half-migrated and must not be settled at either number.
    if (raw.unitPrice !== undefined && raw.unitPrice !== silver) return null;
    return { unitPriceSilver: silver, currencyVersion: 2 };
  }
  if (raw.unitPriceSilver !== undefined) return null; // ambiguous
  const gold = raw.unitPrice;
  if (!isPositiveInt(gold)) return null;
  const silver = gold * SILVER_PER_GOLD;
  if (silver > MAX_LISTING_UNIT_PRICE_SILVER) return null;
  return { unitPriceSilver: silver, currencyVersion: 1 };
}

/**
 * Canonical silver value of a dual-shape balance doc (claim, palace,
 * stats largest sale), or null to refuse. `silverField` is the v2
 * authoritative field; `legacyField` is gold in v1 and the
 * floor(silver/100) mirror in v2.
 */
export function dualShapeSilver(
  raw: RawDoc,
  silverField: string,
  legacyField: string,
  maxSilver: number
): number | null {
  const version = marketCurrencyVersion(raw);
  if (version === null || !raw) return null;
  if (version === 2) {
    const silver = raw[silverField];
    if (!isNonNegativeInt(silver) || silver > maxSilver) return null;
    const mirror = raw[legacyField];
    if (
      mirror !== undefined &&
      mirror !== Math.floor(silver / SILVER_PER_GOLD)
    ) {
      return null;
    }
    return silver;
  }
  if (raw[silverField] !== undefined) return null; // ambiguous
  const gold = raw[legacyField];
  if (!isNonNegativeInt(gold)) return null;
  const silver = gold * SILVER_PER_GOLD;
  return silver <= maxSilver ? silver : null;
}

export function claimPendingSilver(raw: RawDoc): number | null {
  return dualShapeSilver(
    raw,
    'pendingSilver',
    'pendingGold',
    MAX_MARKET_CLAIM_SILVER
  );
}

export function palaceSilver(raw: RawDoc): number | null {
  // World-palace fees accumulate without a gameplay cap; the bound is
  // an anti-forgery sanity ceiling (legacy cap 100k gold/tx, many
  // years of fees), far above any honest balance.
  return dualShapeSilver(raw, 'silver', 'gold', 10_000_000_000);
}

export function statsLargestSaleSilver(raw: RawDoc): number | null {
  return dualShapeSilver(
    raw,
    'largestSaleAmountSilver',
    'largestSaleAmount',
    MAX_MARKET_SALE_SILVER
  );
}

// --- Encoders: every new write is v2 dual-shape ---------------------------

export function encodeListingMoney(unitPriceSilver: number): {
  currencyVersion: 2;
  unitPriceSilver: number;
  unitPrice: number;
} {
  return {
    currencyVersion: MARKET_CURRENCY_VERSION_SILVER,
    unitPriceSilver,
    // Mirror for old-client display only; staged rules block an old
    // client's gold settlement against this doc (FIRESTORE_RULES §16).
    unitPrice: unitPriceSilver,
  };
}

export function encodeClaimMoney(pendingSilver: number): {
  currencyVersion: 2;
  pendingSilver: number;
  pendingGold: number;
} {
  return {
    currencyVersion: MARKET_CURRENCY_VERSION_SILVER,
    pendingSilver,
    pendingGold: Math.floor(pendingSilver / SILVER_PER_GOLD),
  };
}

export function encodePalaceMoney(silver: number): {
  currencyVersion: 2;
  silver: number;
  gold: number;
} {
  return {
    currencyVersion: MARKET_CURRENCY_VERSION_SILVER,
    silver,
    gold: Math.floor(silver / SILVER_PER_GOLD),
  };
}

export function encodeStatsMoney(largestSaleAmountSilver: number): {
  currencyVersion: 2;
  largestSaleAmountSilver: number;
  largestSaleAmount: number;
} {
  return {
    currencyVersion: MARKET_CURRENCY_VERSION_SILVER,
    largestSaleAmountSilver,
    largestSaleAmount: Math.floor(
      largestSaleAmountSilver / SILVER_PER_GOLD
    ),
  };
}

// --- Sale split (integer silver, exact conservation) ----------------------

export interface SaleSplitSilver {
  buyerPaysSilver: number;
  sellerGetsSilver: number;
  palaceGetsSilver: number;
}

/**
 * Pure sale split in integer silver, exact conservation:
 * buyerPays === sellerGets + palaceGets.
 * - Normal: buyerPays = total, sellerGets = floor(total * 0.95),
 *   palaceGets = the remainder (5% world-palace fee).
 * - Allied: buyerPays = round(total * 0.80) (20% discount),
 *   sellerGets = buyerPays, palaceGets = 0.
 */
export function computeSaleSplitSilver(
  totalSilver: number,
  allied: boolean
): SaleSplitSilver {
  const safeTotal = Number.isFinite(totalSilver)
    ? Math.max(0, Math.floor(totalSilver))
    : 0;
  if (allied) {
    const discounted = Math.round(safeTotal * 0.8);
    return {
      buyerPaysSilver: discounted,
      sellerGetsSilver: discounted,
      palaceGetsSilver: 0,
    };
  }
  const sellerGetsSilver = Math.floor(safeTotal * 0.95);
  return {
    buyerPaysSilver: safeTotal,
    sellerGetsSilver,
    palaceGetsSilver: safeTotal - sellerGetsSilver,
  };
}
