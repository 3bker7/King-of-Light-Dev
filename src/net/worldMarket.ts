import { BASE_BUY_PRICES, TRADED_RESOURCES } from '../game/constants';
import type { FoodResourceKey, TradedResourceKey } from '../game/types';
import { getFirebaseServices, isOnlineWorldEnabled } from './firebase';
import {
  claimPendingSilver,
  computeSaleSplitSilver,
  encodeClaimMoney,
  encodeListingMoney,
  encodePalaceMoney,
  encodeStatsMoney,
  listingUnitPriceSilver,
  palaceSilver,
  statsLargestSaleSilver,
  type SaleSplitSilver,
} from './marketCurrency';
import { getWorldEpochDay } from './worldBourse';
import {
  makeEmbassyAgreementId,
  MAX_KINGDOM_NAME_LENGTH,
  MAX_LISTINGS_PER_KINGDOM,
  sanitizeDisplayText,
  type EmbassyAgreement,
  type MarketClaimDoc,
  type MarketListing,
  type MarketStatsDoc,
} from './worldTypes';

export const MARKET_LISTING_TTL_DAYS = 30;

export interface SaleSplit extends SaleSplitSilver {
  /** Aliases of the *Silver fields (same integer-silver values),
   *  kept for existing callers. The shared market settles in
   *  SILVER since currencyVersion 2 — never read these as gold. */
  buyerPays: number;
  sellerGets: number;
  palaceGets: number;
}

/**
 * Element M1.1 & Harden M1:
 * Pure sale split in integer SILVER with exact conservation: buyerPays === sellerGets + palaceGets.
 * - Normal: buyerPays = total, sellerGets = floor(total * 0.95), palaceGets = total - sellerGets
 * - Allied: buyerPays = round(total * 0.80), sellerGets = round(total * 0.80), palaceGets = 0
 */
export function computeSaleSplit(
  totalSilver: number,
  allied: boolean
): SaleSplit {
  const split = computeSaleSplitSilver(totalSilver, allied);
  return {
    ...split,
    buyerPays: split.buyerPaysSilver,
    sellerGets: split.sellerGetsSilver,
    palaceGets: split.palaceGetsSilver,
  };
}

export interface CitizenListingCandidate {
  id: string;
  sellerUid: string;
  sellerNameAr: string;
  resource: TradedResourceKey;
  qty: number;
  /** Integer silver. `unitPrice` is the equal mirror on normalized
   *  listings; pure-selector fixtures may set either. */
  unitPriceSilver?: number;
  unitPrice: number;
  createdDay: number;
  expiresDay: number;
  embassyOnly: boolean;
  sellerReputation?: number;
}

/**
 * Element M1.1 & Harden M1:
 * Pure selector for citizen living-demand food purchases:
 * - Picks cheapest listing by unitPrice (tie-break: higher seller reputation, earlier createdDay, id).
 * - If another listing's seller reputation >= cheapest seller's + 20 AND its unitPrice <= cheapest.unitPrice * 1.10,
 *   returns that higher-quality listing instead (if multiple qualify, cheapest among them, tie-break highest reputation, id).
 */
export function pickCitizenListing<T extends CitizenListingCandidate>(
  listings: readonly T[],
  _myReputation: number
): T | null {
  const priceOf = (l: T): number =>
    typeof l.unitPriceSilver === 'number' ? l.unitPriceSilver : l.unitPrice;
  const valid = listings.filter(
    (l) =>
      l &&
      Number.isFinite(l.qty) &&
      l.qty > 0 &&
      Number.isFinite(priceOf(l)) &&
      priceOf(l) >= 1
  );
  if (valid.length === 0) return null;

  const getRep = (l: T): number =>
    typeof l.sellerReputation === 'number' && Number.isFinite(l.sellerReputation)
      ? l.sellerReputation
      : 50;

  const byCheapest = [...valid].sort((a, b) => {
    if (priceOf(a) !== priceOf(b)) return priceOf(a) - priceOf(b);
    const repDiff = getRep(b) - getRep(a);
    if (repDiff !== 0) return repDiff;
    if (a.createdDay !== b.createdDay) return a.createdDay - b.createdDay;
    return a.id.localeCompare(b.id);
  });

  const cheapest = byCheapest[0];
  const cheapestRep = getRep(cheapest);
  const maxPremiumPrice = priceOf(cheapest) * 1.1 + 1e-9;

  const qualityCandidates = valid.filter(
    (l) =>
      l.id !== cheapest.id &&
      getRep(l) >= cheapestRep + 20 &&
      priceOf(l) <= maxPremiumPrice
  );

  if (qualityCandidates.length === 0) {
    return cheapest;
  }

  qualityCandidates.sort((a, b) => {
    if (priceOf(a) !== priceOf(b)) return priceOf(a) - priceOf(b);
    const repDiff = getRep(b) - getRep(a);
    if (repDiff !== 0) return repDiff;
    if (a.createdDay !== b.createdDay) return a.createdDay - b.createdDay;
    return a.id.localeCompare(b.id);
  });

  return qualityCandidates[0];
}

/** New-listing price law (v2): whole SILVER, 1..10x the silver base
 *  price. Legacy v1 listings above this band stay purchasable at
 *  their converted value; the band only gates NEW listings. */
export function isValidListingUnitPriceSilver(
  resource: TradedResourceKey,
  unitPriceSilver: number
): boolean {
  if (!Number.isInteger(unitPriceSilver)) return false;
  const base = BASE_BUY_PRICES[resource];
  if (!base || base <= 0) return false;
  return unitPriceSilver >= 1 && unitPriceSilver <= base * 10;
}

export function getListingPriceBoundsSilver(resource: TradedResourceKey): {
  min: number;
  max: number;
} {
  const base = BASE_BUY_PRICES[resource] ?? 5;
  return { min: 1, max: base * 10 };
}

/** @deprecated silver bounds under the old name (values are silver). */
export const getListingPriceBounds = getListingPriceBoundsSilver;

/**
 * Playtest fix (2026-12-09): the sell form must OPEN on values that
 * can actually be submitted. The old form always opened at qty 10 —
 * invalid whenever the warehouse held less (the common first-open
 * case), with the publish button silently disabled and no reason.
 * Defaults are derived here, in one place, from the real stock and
 * the same price bounds validation enforces: qty is 0 when there is
 * no stock (honest, with the reason named by validateListingForm)
 * and otherwise 1..10 clamped to stock; price is the base price
 * clamped inside the bounds.
 */
export function getDefaultListingForm(
  resource: TradedResourceKey,
  stock: number
): { qty: number; unitPriceSilver: number; unitPrice: number } {
  const safeStock = Number.isFinite(stock) ? Math.max(0, Math.floor(stock)) : 0;
  const bounds = getListingPriceBoundsSilver(resource);
  const base = BASE_BUY_PRICES[resource] ?? bounds.min;
  const unitPriceSilver = Math.min(
    bounds.max,
    Math.max(bounds.min, Math.floor(base))
  );
  return {
    qty: safeStock === 0 ? 0 : Math.min(10, safeStock),
    unitPriceSilver,
    unitPrice: unitPriceSilver,
  };
}

export interface ListingFormInput {
  isOnline: boolean;
  busy: boolean;
  developerMarketBlocked: boolean;
  activeListings: number;
  resource: TradedResourceKey;
  qty: number;
  unitPriceSilver: number;
  stock: number;
}

/**
 * Single validation truth for the sell form: every reason the form
 * cannot submit, in Arabic, BEFORE the player taps publish — most
 * importantly the developer-account block, which used to surface
 * only after the form was filled and submitted. An empty list means
 * the form is submittable. Pure; the overlay renders these verbatim.
 */
export function validateListingForm(input: ListingFormInput): string[] {
  const reasons: string[] = [];
  if (input.developerMarketBlocked) {
    reasons.push(
      'حساب المطوّر — الإدارة فقط: لا بيع ولا شراء في السوق من هذا الحساب، في أي وضع.'
    );
  }
  if (!input.isOnline) {
    reasons.push('الوضع المحلي نشط — سجّل الدخول أولًا للنشر في السوق العالمي.');
  }
  if (input.busy) reasons.push('جارٍ تنفيذ عملية سابقة — انتظر لحظة.');
  if (input.activeListings >= MAX_LISTINGS_PER_KINGDOM) {
    reasons.push(
      `بلغت الحد الأقصى ${MAX_LISTINGS_PER_KINGDOM} عرضاً نشطاً — ألغِ عرضاً أولًا.`
    );
  }
  const stock = Number.isFinite(input.stock)
    ? Math.max(0, Math.floor(input.stock))
    : 0;
  if (stock === 0) {
    reasons.push('لا مخزون من هذا المورد في مخزنك — لا شيء لعرضه للبيع.');
  } else if (
    !Number.isInteger(input.qty) ||
    input.qty < 1 ||
    input.qty > stock
  ) {
    reasons.push(`الكمية يجب أن تكون بين 1 و${stock} (مخزونك الحالي).`);
  }
  const bounds = getListingPriceBoundsSilver(input.resource);
  if (
    !Number.isInteger(input.unitPriceSilver) ||
    input.unitPriceSilver < bounds.min ||
    input.unitPriceSilver > bounds.max
  ) {
    reasons.push(
      `سعر الوحدة يجب أن يكون بين ${bounds.min} و${bounds.max} فضة.`
    );
  }
  return reasons;
}

/**
 * The reservation, explained before publishing (playtest: players
 * read «يُخصم من المخزن» as the goods being gone). One text, used by
 * the overlay verbatim so the promise can never drift from the TTL.
 */
export const MARKET_RESERVATION_EXPLANATION_AR =
  `عند النشر تُحجز الكمية من مخزنك فورًا (تخرج من المتاح للاستعمال) ` +
  `وتنتظر مشترياً حقيقياً حتى ${MARKET_LISTING_TTL_DAYS} يوماً حقيقياً — ` +
  `لا بيع تلقائي. إن بيع جزء وصل ثمنه لمستحقاتك، وإن ألغيت العرض أو ` +
  `انتهت المدة عادت الكمية غير المباعة كاملة إلى مخزنك.`;

function isTradedResource(r: unknown): r is TradedResourceKey {
  return typeof r === 'string' && (TRADED_RESOURCES as readonly string[]).includes(r);
}

function normalizeMarketListing(
  id: string,
  raw: Partial<MarketListing>
): MarketListing | null {
  if (!raw || !isTradedResource(raw.resource)) return null;
  if (typeof raw.sellerUid !== 'string' || raw.sellerUid.length === 0) return null;
  const qty =
    typeof raw.qty === 'number' && Number.isFinite(raw.qty)
      ? Math.max(0, Math.floor(raw.qty))
      : 0;
  // Money is never defaulted or clamped: a corrupt/ambiguous price
  // (unknown version, mirror mismatch, fractional) excludes the
  // listing instead of settling it at an invented number.
  const money = listingUnitPriceSilver(raw as Record<string, unknown>);
  if (!money) return null;
  const createdDay =
    typeof raw.createdDay === 'number' && Number.isFinite(raw.createdDay)
      ? Math.trunc(raw.createdDay)
      : 1;
  const expiresDay =
    typeof raw.expiresDay === 'number' && Number.isFinite(raw.expiresDay)
      ? Math.trunc(raw.expiresDay)
      : createdDay + MARKET_LISTING_TTL_DAYS;

  return {
    id,
    sellerUid: raw.sellerUid,
    sellerNameAr: sanitizeDisplayText(
      raw.sellerNameAr,
      'مملكة مجاورة',
      MAX_KINGDOM_NAME_LENGTH
    ),
    resource: raw.resource,
    qty,
    unitPriceSilver: money.unitPriceSilver,
    unitPrice: money.unitPriceSilver,
    currencyVersion: money.currencyVersion,
    createdDay,
    expiresDay,
    embassyOnly: Boolean(raw.embassyOnly),
    sellerReputation:
      typeof raw.sellerReputation === 'number' &&
      Number.isFinite(raw.sellerReputation)
        ? Math.max(0, Math.min(100, Math.round(raw.sellerReputation)))
        : undefined,
  };
}

export async function fetchActiveMarketListings(
  currentWorldDay = getWorldEpochDay(),
  resourceFilter?: TradedResourceKey
): Promise<MarketListing[]> {
  if (!isOnlineWorldEnabled()) return [];
  try {
    const services = await getFirebaseServices();
    if (!services) return [];
    const { collection, getDocs, query, where } = await import(
      'firebase/firestore'
    );
    const colRef = collection(services.db, 'marketListings');
    const q = resourceFilter
      ? query(colRef, where('resource', '==', resourceFilter))
      : colRef;
    const snap = await getDocs(q);
    const out: MarketListing[] = [];
    snap.forEach((docSnap) => {
      const normalized = normalizeMarketListing(
        docSnap.id,
        docSnap.data() as Partial<MarketListing>
      );
      if (
        normalized &&
        normalized.qty > 0 &&
        normalized.expiresDay > currentWorldDay
      ) {
        out.push(normalized);
      }
    });
    out.sort((a, b) =>
      a.unitPriceSilver !== b.unitPriceSilver
        ? a.unitPriceSilver - b.unitPriceSilver
        : a.id.localeCompare(b.id)
    );
    return out;
  } catch {
    return [];
  }
}

export async function fetchMyMarketListings(uid: string): Promise<MarketListing[]> {
  if (!isOnlineWorldEnabled() || !uid) return [];
  try {
    const services = await getFirebaseServices();
    if (!services) return [];
    const { collection, getDocs, query, where } = await import(
      'firebase/firestore'
    );
    const q = query(
      collection(services.db, 'marketListings'),
      where('sellerUid', '==', uid)
    );
    const snap = await getDocs(q);
    const out: MarketListing[] = [];
    snap.forEach((docSnap) => {
      const normalized = normalizeMarketListing(
        docSnap.id,
        docSnap.data() as Partial<MarketListing>
      );
      if (normalized && normalized.qty > 0) {
        out.push(normalized);
      }
    });
    out.sort((a, b) => b.createdDay - a.createdDay);
    return out;
  } catch {
    return [];
  }
}

/** Pending market proceeds in integer SILVER (legacy v1 gold claims
 *  convert x100). A corrupt claim reads 0 here for display; collect
 *  refuses it outright rather than zeroing an unreadable balance. */
export async function fetchMyMarketClaimSilver(uid: string): Promise<number> {
  if (!isOnlineWorldEnabled() || !uid) return 0;
  try {
    const services = await getFirebaseServices();
    if (!services) return 0;
    const { doc, getDoc } = await import('firebase/firestore');
    const snap = await getDoc(doc(services.db, 'marketClaims', uid));
    if (!snap.exists()) return 0;
    return claimPendingSilver(snap.data()) ?? 0;
  } catch {
    return 0;
  }
}

export interface ListResourceParams {
  uid: string;
  sellerNameAr: string;
  sellerReputation: number;
  resource: TradedResourceKey;
  qty: number;
  unitPriceSilver: number;
  localWarehouseStock: number;
  embassyOnly?: boolean;
  currentWorldDay?: number;
}

export interface ListResourceResult {
  ok: boolean;
  listing?: MarketListing;
  errorAr?: string;
}

/**
 * Element M1.2:
 * Create a MarketListing in ONE Firestore transaction after verifying:
 * - qty in 1..localWarehouseStock
 * - unitPriceSilver in 1..10x silver base (written as currencyVersion 2)
 * - Seller currently has < 20 active listings (re-verified inside transaction)
 * Local warehouse deduction happens ONLY after this returns { ok: true }.
 */
export async function listResource(
  params: ListResourceParams
): Promise<ListResourceResult> {
  if (!isOnlineWorldEnabled() || !params.uid) {
    return { ok: false, errorAr: 'الوضع المحلي نشط — سجّل الدخول للنشر في السوق العالمي' };
  }
  const qty = Math.floor(params.qty);
  const unitPriceSilver = Math.floor(params.unitPriceSilver);
  const stock = Math.max(0, Math.floor(params.localWarehouseStock));
  if (!isTradedResource(params.resource)) {
    return { ok: false, errorAr: 'مورد غير صالح للتداول' };
  }
  if (!Number.isInteger(qty) || qty < 1 || qty > stock) {
    return { ok: false, errorAr: 'الكمية غير صالحة أو تتجاوز المخزون المتاح' };
  }
  if (!isValidListingUnitPriceSilver(params.resource, unitPriceSilver)) {
    const bounds = getListingPriceBoundsSilver(params.resource);
    return {
      ok: false,
      errorAr: `السعر يجب أن يكون بين ${bounds.min} و${bounds.max} فضة`,
    };
  }

  try {
    const services = await getFirebaseServices();
    if (!services) {
      return { ok: false, errorAr: 'تعذر الاتصال بالسوق العالمي' };
    }
    const { collection, doc, getDocs, query, runTransaction, where } =
      await import('firebase/firestore');

    // Pre-fetch seller's existing listing IDs so the transaction can verify live count <= 20
    const existingSnap = await getDocs(
      query(
        collection(services.db, 'marketListings'),
        where('sellerUid', '==', params.uid)
      )
    );
    const candidateIds: string[] = [];
    existingSnap.forEach((d) => candidateIds.push(d.id));

    const worldDay = params.currentWorldDay ?? getWorldEpochDay();
    const newDocRef = doc(collection(services.db, 'marketListings'));
    const safeName = sanitizeDisplayText(
      params.sellerNameAr,
      'مملكة نور الشعب',
      MAX_KINGDOM_NAME_LENGTH
    );
    const safeRep = Math.max(0, Math.min(100, Math.round(params.sellerReputation)));

    const createdListing = await runTransaction(services.db, async (tx) => {
      let activeCount = 0;
      for (const existingId of candidateIds) {
        const snap = await tx.get(doc(services.db, 'marketListings', existingId));
        if (!snap.exists()) continue;
        const d = snap.data() as Partial<MarketListing>;
        if ((d.qty ?? 0) > 0 && (d.expiresDay ?? 0) > worldDay) {
          activeCount += 1;
        }
      }
      if (activeCount >= MAX_LISTINGS_PER_KINGDOM) {
        throw new Error('MAX_LISTINGS_REACHED');
      }

      const payload: Omit<MarketListing, 'id'> = {
        sellerUid: params.uid,
        sellerNameAr: safeName,
        resource: params.resource,
        qty,
        ...encodeListingMoney(unitPriceSilver),
        createdDay: worldDay,
        expiresDay: worldDay + MARKET_LISTING_TTL_DAYS,
        embassyOnly: Boolean(params.embassyOnly),
        sellerReputation: safeRep,
      };
      tx.set(newDocRef, payload);
      return { id: newDocRef.id, ...payload };
    });

    return { ok: true, listing: createdListing };
  } catch (err) {
    if (err instanceof Error && err.message === 'MAX_LISTINGS_REACHED') {
      return {
        ok: false,
        errorAr: `الحد الأقصى ${MAX_LISTINGS_PER_KINGDOM} عرضاً نشطاً لكل مملكة`,
      };
    }
    return { ok: false, errorAr: 'تعذر إنشاء العرض في السوق العالمي' };
  }
}

export interface CancelListingResult {
  ok: boolean;
  resource?: TradedResourceKey;
  returnedQty?: number;
  errorAr?: string;
}

/**
 * Element M1.2: Cancel own listing in one transaction and return exact remaining live qty to local warehouse.
 */
export async function cancelListing(
  uid: string,
  listingId: string
): Promise<CancelListingResult> {
  if (!isOnlineWorldEnabled() || !uid || !listingId) {
    return { ok: false, errorAr: 'العملية غير متاحة حالياً' };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) return { ok: false, errorAr: 'تعذر الاتصال بالسوق' };
    const { doc, runTransaction } = await import('firebase/firestore');
    const listingRef = doc(services.db, 'marketListings', listingId);

    const res = await runTransaction(services.db, async (tx) => {
      const snap = await tx.get(listingRef);
      if (!snap.exists()) {
        throw new Error('NOT_FOUND');
      }
      const data = normalizeMarketListing(
        snap.id,
        snap.data() as Partial<MarketListing>
      );
      if (!data || data.sellerUid !== uid) {
        throw new Error('FORBIDDEN');
      }
      tx.delete(listingRef);
      return { resource: data.resource, returnedQty: data.qty };
    });

    return { ok: true, resource: res.resource, returnedQty: res.returnedQty };
  } catch (err) {
    if (err instanceof Error && err.message === 'NOT_FOUND') {
      return { ok: false, errorAr: 'العرض لم يعد موجوداً (ربما تم شراؤه بالكامل)' };
    }
    return { ok: false, errorAr: 'تعذر إلغاء العرض' };
  }
}

/**
 * Element M1.2 & Harden M1:
 * Returns-due check for expired (30-world-day) listings owned by this kingdom.
 * Never auto-sells; deletes expired listings transactionally and returns exact unbought qty to local warehouse.
 */
export async function checkMarketReturnsDue(
  uid: string,
  currentWorldDay = getWorldEpochDay()
): Promise<{
  returned: Partial<Record<TradedResourceKey, number>>;
  expiredCount: number;
}> {
  if (!isOnlineWorldEnabled() || !uid) {
    return { returned: {}, expiredCount: 0 };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) return { returned: {}, expiredCount: 0 };
    const { collection, doc, getDocs, query, runTransaction, where } =
      await import('firebase/firestore');

    const mySnap = await getDocs(
      query(
        collection(services.db, 'marketListings'),
        where('sellerUid', '==', uid)
      )
    );
    const expiredIds: string[] = [];
    mySnap.forEach((d) => {
      const data = d.data() as Partial<MarketListing>;
      if ((data.expiresDay ?? Infinity) <= currentWorldDay && (data.qty ?? 0) > 0) {
        expiredIds.push(d.id);
      }
    });

    if (expiredIds.length === 0) {
      return { returned: {}, expiredCount: 0 };
    }

    const returned: Partial<Record<TradedResourceKey, number>> = {};
    let expiredCount = 0;

    for (const id of expiredIds) {
      const listingRef = doc(services.db, 'marketListings', id);
      try {
        const reclaimed = await runTransaction(services.db, async (tx) => {
          const snap = await tx.get(listingRef);
          if (!snap.exists()) return null;
          const live = normalizeMarketListing(
            snap.id,
            snap.data() as Partial<MarketListing>
          );
          if (
            !live ||
            live.sellerUid !== uid ||
            live.expiresDay > currentWorldDay ||
            live.qty <= 0
          ) {
            return null;
          }
          tx.delete(listingRef);
          return { resource: live.resource, qty: live.qty };
        });
        if (reclaimed) {
          returned[reclaimed.resource] =
            (returned[reclaimed.resource] ?? 0) + reclaimed.qty;
          expiredCount += 1;
        }
      } catch {
        // Skip contended doc; next check will reclaim safely
      }
    }

    return { returned, expiredCount };
  } catch {
    return { returned: {}, expiredCount: 0 };
  }
}

export interface BuyListingParams {
  buyerUid: string;
  listingId: string;
  qty: number;
  /** Buyer's treasury value in integer SILVER (gold x100 + silver). */
  availableSilver: number;
  currentWorldDay?: number;
}

export interface BuyListingResult {
  ok: boolean;
  resource?: TradedResourceKey;
  boughtQty?: number;
  unitPriceSilver?: number;
  buyerPaysSilver?: number;
  sellerGetsSilver?: number;
  palaceGetsSilver?: number;
  /** Aliases of the *Silver fields (same silver values). */
  unitPrice?: number;
  buyerPays?: number;
  sellerGets?: number;
  palaceGets?: number;
  allied?: boolean;
  sellerNameAr?: string;
  errorAr?: string;
}

/**
 * Element M1.3 & M1.4 & Harden M1:
 * Purchase from a global MarketListing in ONE Firestore transaction:
 * - Re-reads live listing price and qty (never trusts client price/split)
 * - Checks active EmbassyAgreement between buyer and seller inside the transaction
 * - Applies computeSaleSplit(liveTotal, allied)
 * - Decrements listing qty (deletes doc at 0)
 * - Credits marketClaims/{sellerUid} sellerGetsSilver (v2 dual-shape;
 *   a legacy v1 claim converts x100 and upgrades in the same tx)
 * - Credits worldPalace/current palaceGetsSilver (same law)
 * - Increments daily marketStats/{epochDay} for the World Newsletter (M5)
 * A corrupt claim/palace/stats doc aborts the whole transaction —
 * money is never settled against an unreadable balance.
 * Local treasury/warehouse update runs ONLY after this succeeds.
 */
export async function buyListing(
  params: BuyListingParams
): Promise<BuyListingResult> {
  if (!isOnlineWorldEnabled() || !params.buyerUid || !params.listingId) {
    return { ok: false, errorAr: 'السوق العالمي غير متاح في الوضع المحلي' };
  }
  const requestedQty = Math.floor(params.qty);
  const availableSilver = Math.max(0, Math.floor(params.availableSilver));
  if (!Number.isInteger(requestedQty) || requestedQty < 1) {
    return { ok: false, errorAr: 'الكمية غير صالحة' };
  }

  try {
    const services = await getFirebaseServices();
    if (!services) return { ok: false, errorAr: 'تعذر الاتصال بالسوق' };
    const { doc, runTransaction } = await import('firebase/firestore');

    const listingRef = doc(services.db, 'marketListings', params.listingId);
    const palaceRef = doc(services.db, 'worldPalace', 'current');
    const worldDay = params.currentWorldDay ?? getWorldEpochDay();
    const statsRef = doc(services.db, 'marketStats', String(worldDay));

    const result = await runTransaction(services.db, async (tx) => {
      const listingSnap = await tx.get(listingRef);
      if (!listingSnap.exists()) {
        throw new Error('LISTING_GONE');
      }
      const live = normalizeMarketListing(
        listingSnap.id,
        listingSnap.data() as Partial<MarketListing>
      );
      if (!live || live.qty <= 0 || live.expiresDay <= worldDay) {
        throw new Error('LISTING_EXPIRED');
      }

      // Check active EmbassyAgreement between buyer and seller (either direction)
      let allied = false;
      if (live.sellerUid !== params.buyerUid) {
        const embRefA = doc(
          services.db,
          'embassyAgreements',
          makeEmbassyAgreementId(params.buyerUid, live.sellerUid)
        );
        const embRefB = doc(
          services.db,
          'embassyAgreements',
          makeEmbassyAgreementId(live.sellerUid, params.buyerUid)
        );
        const [embA, embB] = await Promise.all([tx.get(embRefA), tx.get(embRefB)]);
        const statusA = embA.exists()
          ? (embA.data() as Partial<EmbassyAgreement>).status
          : null;
        const statusB = embB.exists()
          ? (embB.data() as Partial<EmbassyAgreement>).status
          : null;
        allied = statusA === 'active' || statusB === 'active';
      }

      if (live.embassyOnly && !allied && live.sellerUid !== params.buyerUid) {
        throw new Error('EMBASSY_ONLY');
      }

      const boughtQty = Math.min(requestedQty, live.qty);
      const liveTotalSilver = boughtQty * live.unitPriceSilver;
      const split = computeSaleSplit(liveTotalSilver, allied);

      if (split.buyerPaysSilver > availableSilver) {
        throw new Error('INSUFFICIENT_SILVER');
      }

      const claimRef = doc(services.db, 'marketClaims', live.sellerUid);
      const [claimSnap, palaceSnap, statsSnap] = await Promise.all([
        tx.get(claimRef),
        tx.get(palaceRef),
        tx.get(statsRef),
      ]);

      const nowMs = Math.trunc(Date.now());
      const remainingQty = live.qty - boughtQty;
      if (remainingQty <= 0) {
        tx.delete(listingRef);
      } else {
        tx.update(listingRef, { qty: remainingQty });
      }

      const prevClaimSilver = claimSnap.exists()
        ? claimPendingSilver(claimSnap.data())
        : 0;
      if (prevClaimSilver === null) throw new Error('CORRUPT_MONEY_DOC');
      const nextClaim: MarketClaimDoc = {
        uid: live.sellerUid,
        ...encodeClaimMoney(prevClaimSilver + split.sellerGetsSilver),
        updatedAt: nowMs,
      };
      tx.set(claimRef, nextClaim);

      if (split.palaceGetsSilver > 0) {
        const prevPalaceSilver = palaceSnap.exists()
          ? palaceSilver(palaceSnap.data())
          : 0;
        if (prevPalaceSilver === null) throw new Error('CORRUPT_MONEY_DOC');
        tx.set(
          palaceRef,
          encodePalaceMoney(prevPalaceSilver + split.palaceGetsSilver)
        );
      }

      const prevStats = statsSnap.exists()
        ? (statsSnap.data() as Partial<MarketStatsDoc>)
        : null;
      const prevVolume = Math.max(0, Math.floor(prevStats?.totalVolume ?? 0));
      const prevLargestSilver = prevStats
        ? statsLargestSaleSilver(prevStats as Record<string, unknown>)
        : 0;
      if (prevLargestSilver === null) throw new Error('CORRUPT_MONEY_DOC');
      const isNewLargest = split.buyerPaysSilver > prevLargestSilver;
      const nextStats: MarketStatsDoc = {
        day: worldDay,
        totalVolume: prevVolume + boughtQty,
        ...encodeStatsMoney(
          isNewLargest ? split.buyerPaysSilver : prevLargestSilver
        ),
        largestSaleSellerNameAr: isNewLargest
          ? live.sellerNameAr
          : sanitizeDisplayText(
              prevStats?.largestSaleSellerNameAr,
              live.sellerNameAr,
              MAX_KINGDOM_NAME_LENGTH
            ),
        updatedAt: nowMs,
      };
      tx.set(statsRef, nextStats);

      return {
        resource: live.resource,
        boughtQty,
        unitPriceSilver: live.unitPriceSilver,
        buyerPaysSilver: split.buyerPaysSilver,
        sellerGetsSilver: split.sellerGetsSilver,
        palaceGetsSilver: split.palaceGetsSilver,
        unitPrice: live.unitPriceSilver,
        buyerPays: split.buyerPaysSilver,
        sellerGets: split.sellerGetsSilver,
        palaceGets: split.palaceGetsSilver,
        allied,
        sellerNameAr: live.sellerNameAr,
      };
    });

    return { ok: true, ...result };
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'LISTING_GONE' || code === 'LISTING_EXPIRED') {
      return { ok: false, errorAr: 'العرض لم يعد متاحاً' };
    }
    if (code === 'EMBASSY_ONLY') {
      return { ok: false, errorAr: 'هذا العرض مخصص لحلفاء السفارات فقط' };
    }
    if (code === 'INSUFFICIENT_SILVER') {
      return { ok: false, errorAr: 'الفضة غير كافية لإتمام الشراء بالسعر الحالي' };
    }
    if (code === 'CORRUPT_MONEY_DOC') {
      return {
        ok: false,
        errorAr: 'تعذر الشراء: سجل مالي في السوق غير مقروء — لم يُخصم شيء',
      };
    }
    return { ok: false, errorAr: 'تعذر إتمام عملية الشراء' };
  }
}

export interface CollectClaimsResult {
  ok: boolean;
  collectedSilver: number;
  claimUpdatedAt: number;
  errorAr?: string;
}

/**
 * Element M1.5 & Harden M1:
 * Collect pending market sale proceeds in ONE transaction:
 * reads the claim silver value (legacy v1 gold converts x100), zeroes
 * it as v2 dual-shape atomically, returns exact silver + timestamp.
 * A corrupt claim is refused, never zeroed unread.
 */
export async function collectClaims(uid: string): Promise<CollectClaimsResult> {
  if (!isOnlineWorldEnabled() || !uid) {
    return { ok: false, collectedSilver: 0, claimUpdatedAt: 0 };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) {
      return {
        ok: false,
        collectedSilver: 0,
        claimUpdatedAt: 0,
        errorAr: 'تعذر الاتصال بالسوق العالمي',
      };
    }
    const { doc, runTransaction } = await import('firebase/firestore');
    const claimRef = doc(services.db, 'marketClaims', uid);

    const out = await runTransaction(services.db, async (tx) => {
      const snap = await tx.get(claimRef);
      if (!snap.exists()) {
        return { collectedSilver: 0, claimUpdatedAt: 0 };
      }
      const pendingSilver = claimPendingSilver(snap.data());
      if (pendingSilver === null) throw new Error('CORRUPT_MONEY_DOC');
      if (pendingSilver <= 0) {
        return { collectedSilver: 0, claimUpdatedAt: 0 };
      }
      const nowMs = Math.trunc(Date.now());
      tx.set(claimRef, {
        uid,
        ...encodeClaimMoney(0),
        updatedAt: nowMs,
      } satisfies MarketClaimDoc);
      return { collectedSilver: pendingSilver, claimUpdatedAt: nowMs };
    });

    return { ok: true, ...out };
  } catch (err) {
    return {
      ok: false,
      collectedSilver: 0,
      claimUpdatedAt: 0,
      errorAr:
        err instanceof Error && err.message === 'CORRUPT_MONEY_DOC'
          ? 'تعذر التحصيل: سجل المستحقات غير مقروء — لم يُصفَّر شيء'
          : 'تعذر تحصيل المستحقات',
    };
  }
}

const FOOD_RESOURCES: readonly FoodResourceKey[] = [
  'fish',
  'crops',
  'wheat',
  'fruit',
  'lamb',
  'beef',
  'bread',
];

/**
 * Element M1.4:
 * Online citizen living-demand import execution.
 * Fetches active food listings (excluding own kingdom so citizens import from the world),
 * selects via pickCitizenListing(listings, myReputation), and buys min(needed, listed, affordable)
 * using the exact M1.3 transaction. Unmet remainder stays in the local Palace x1.5 import sink.
 */
export async function executeOnlineCitizenFoodImport(params: {
  buyerUid: string;
  myReputation: number;
  neededUnits: number;
  /** Citizen import budget in integer SILVER (palace sink value). */
  availableCitizenImportSilver: number;
  currentWorldDay?: number;
}): Promise<{
  boughtQty: number;
  buyerPaysSilver: number;
  sellerNameAr?: string;
}> {
  if (
    !isOnlineWorldEnabled() ||
    !params.buyerUid ||
    params.neededUnits <= 0 ||
    params.availableCitizenImportSilver <= 0
  ) {
    return { boughtQty: 0, buyerPaysSilver: 0 };
  }

  const worldDay = params.currentWorldDay ?? getWorldEpochDay();
  const allActive = await fetchActiveMarketListings(worldDay);
  const foodListings = allActive.filter(
    (l) =>
      l.sellerUid !== params.buyerUid &&
      (FOOD_RESOURCES as readonly string[]).includes(l.resource)
  );
  const chosen = pickCitizenListing(foodListings, params.myReputation);
  if (!chosen) return { boughtQty: 0, buyerPaysSilver: 0 };

  const maxAffordable = Math.floor(
    params.availableCitizenImportSilver / Math.max(1, chosen.unitPriceSilver)
  );
  const buyQty = Math.min(params.neededUnits, chosen.qty, maxAffordable);
  if (buyQty <= 0) return { boughtQty: 0, buyerPaysSilver: 0 };

  const res = await buyListing({
    buyerUid: params.buyerUid,
    listingId: chosen.id,
    qty: buyQty,
    availableSilver: params.availableCitizenImportSilver,
    currentWorldDay: worldDay,
  });

  if (!res.ok || !res.boughtQty || !res.buyerPaysSilver) {
    return { boughtQty: 0, buyerPaysSilver: 0 };
  }
  return {
    boughtQty: res.boughtQty,
    buyerPaysSilver: res.buyerPaysSilver,
    sellerNameAr: res.sellerNameAr,
  };
}
