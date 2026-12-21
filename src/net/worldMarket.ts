import { collectAllCursorPages } from './cursorPages';
import { BASE_BUY_PRICES, TRADED_RESOURCES } from '../game/constants';
import type { FoodResourceKey, TradedResourceKey } from '../game/types';
import {
  MARKET_INGRESS_CLOSED_AR,
  MAX_MARKET_WALLET_SILVER,
  SHARED_MARKET_INGRESS_CLOSED,
} from './auditSecurity';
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
import {
  applyReceiptToEscrow,
  applyReceiptToLedger,
  escrowDocId,
  isValidIdempotencyKey,
  listingDocId,
  newIdempotencyKey,
  normalizeMarketEscrow,
  normalizeMarketLedger,
  receiptDocId,
  validateMarketReceipt,
  type MarketEscrow,
  type MarketLedger,
  type MarketReceipt,
  type MarketReceiptKind,
} from './marketReceipts';
import {
  MARKET_DEPOSIT_MIN_GROSS,
  MARKET_DEPOSIT_SILVER_PER_DAY,
  MARKET_DEPOSIT_STOCK_PER_DAY,
  applyDepositToLedger,
  depositFee,
  depositGrossForNet,
  depositNet,
  normalizeDepositLedger,
  type DepositLedgerDoc,
} from './marketDepositCap';
import { getWorldEpochDay } from './worldBourse';
import { formatSilverAr } from '../game/silver';
import {
  offersCountAr, unitsCountAr, unitsObjectCountAr,
} from '../game/countNounAr';
import type { QueryConstraint, QueryDocumentSnapshot } from 'firebase/firestore';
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

// ── V3.1477 listing buy limit honesty ────────────────────────────
// The listing buy row is شراء 1 / شراء 10 / الكل. When the
// treasury is the limiter the disabled buttons said nothing:
// covering only 1-9 units disables شراء 10 silently (mirror of
// the bourse +10 defect V3.1474), and covering not even one unit
// disables شراء 1 and الكل (0) with no shortfall line on the
// card. Name the real affordable count / shortfall then; stay
// silent when ten is reachable, when there is no ten button and
// one unit is affordable, and when the embassy lock limits (its
// «للحلفاء فقط» badge already speaks). Allied rounding can make
// ten cost more than ten singles, so the ten shortfall is named
// from the real ten price, never from the single-unit count.
export function marketListingBuyLimitLineAr(
  treasurySilver: number,
  onePaysSilver: number,
  tenPaysSilver: number | null,
  lockedByEmbassy: boolean
): string | null {
  if (lockedByEmbassy) return null;
  // V3.1547: treasury silver settles in half-silver steps — keep
  // the half so the shortfall names 0.5, not a whole silver.
  const treasury = Math.max(0, Math.round((treasurySilver || 0) * 2) / 2);
  const one = Math.max(0, Math.floor(onePaysSilver) || 0);
  if (one <= 0) return null;
  // V3.1582: name the shortfall in gold and silver — a jewelry
  // unit can miss by 2200 silver, and the raw count hid the gold.
  const shortfall = (need: number) =>
    formatSilverAr(Math.round((need - treasury) * 2) / 2);
  if (treasury < one) {
    return `ناقصك ${shortfall(one)} عشان تشتري وحدة واحدة`;
  }
  if (tenPaysSilver === null) return null;
  const ten = Math.max(0, Math.floor(tenPaysSilver) || 0);
  if (treasury >= ten) return null;
  const affordable = Math.floor(treasury / one);
  if (affordable < 10) {
    return `خزينتك تكفي ${unitsObjectCountAr(affordable)} بس دلوقتي`;
  }
  return `ناقصك ${shortfall(ten)} عشان تشتري العشرة`;
}

export interface CitizenListingCandidate {
  id: string;
  sellerUid: string;
  sellerNameAr: string;
  resource: TradedResourceKey;
  /** GROSS units leaving the local warehouse (5% gate fee included);
   *  the listing is published at NET qty (gross - fee). */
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
 * and otherwise the deposit minimum clamped to stock and the
 * 240/day stock cap (V3.362: the old 1..10 default was below the
 * 20-unit deposit minimum, so the form opened unsubmittable, and
 * quantities above 240 passed the form only to be refused after
 * publish — Instinct typed 300 against a 240 cap and the field
 * silently landed on 30); price is the base price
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
    // 20 = deposit minimum when stock covers it; smaller stock
    // opens at the whole stock with the minimum named by validation.
    qty: Math.min(MARKET_DEPOSIT_MIN_GROSS, safeStock),
    unitPriceSilver,
    unitPrice: unitPriceSilver,
  };
}


/** V3.365: typing a quantity NEVER silently transforms it
 *  (Instinct: 300 typed became «0», 241/250 became «2», no max
 *  message — the controlled number input clamped on every
 *  keystroke and the browser fought the re-render). The field
 *  keeps the player's exact digits; above the ceiling the form
 *  names the maximum and publish stays blocked by
 *  validateListingForm until the player fixes it. */
export function parseListingQtyInput(
  text: string,
  maxQty: number
): { qty: number; overMax: boolean; messageAr: string | null } {
  const digits = text.replace(/[^0-9]/g, '').slice(0, 6);
  const qty = digits === '' ? 0 : Number(digits);
  const overMax = qty > maxQty;
  return {
    qty,
    overMax,
    messageAr: overMax
      ? `الحد الأقصى ${unitsCountAr(maxQty)} — كتبت ${unitsObjectCountAr(qty)}.\nانشر ${unitsObjectCountAr(maxQty)} النهاردة والباقي على أيام،\nأو قلّل الكمية.`
      : null,
  };
}

export interface ListingFormInput {
  isOnline: boolean;
  busy: boolean;
  developerMarketBlocked: boolean;
  activeListings: number;
  resource: TradedResourceKey;
  /** GROSS units leaving the local warehouse (5% gate fee included);
   *  the listing is published at NET qty (gross - fee). */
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
  if (SHARED_MARKET_INGRESS_CLOSED) {
    // AUD-01/02: new listings need a stock deposit whose origin no
    // client can prove; the form must say so before publish, in
    // plain words, instead of failing after submission.
    reasons.push(MARKET_INGRESS_CLOSED_AR);
  }
  if (input.developerMarketBlocked) {
    reasons.push(
      'حساب المطوّر — الإدارة فقط:\nلا بيع ولا شراء في السوق من هذا الحساب،\nفي أي وضع.'
    );
  }
  if (!input.isOnline) {
    reasons.push('سجّل الدخول أولًا للنشر في السوق العالمي.');
  }
  if (input.busy) reasons.push('جارٍ تنفيذ عملية سابقة — انتظر لحظة.');
  if (input.activeListings >= MAX_LISTINGS_PER_KINGDOM) {
    reasons.push(
      `بلغت الحد الأقصى ${offersCountAr(MAX_LISTINGS_PER_KINGDOM)} نشطًا — ألغِ عرضًا أولًا.`
    );
  }
  const stock = Number.isFinite(input.stock)
    ? Math.max(0, Math.floor(input.stock))
    : 0;
  if (stock === 0) {
    reasons.push('لا مخزون من هذا المورد في مخزنك — لا\nشيء لعرضه للبيع.');
  } else if (!Number.isInteger(input.qty) || input.qty < MARKET_DEPOSIT_MIN_GROSS) {
    // V3.362: the 20..240 deposit law is named BEFORE publish —
    // it used to pass this form and refuse only inside listResource.
    reasons.push(
      `الكمية أقل من الحد إيداع ${unitsCountAr(MARKET_DEPOSIT_MIN_GROSS)} —\nكبّر الكمية أو استنى لما مخزونك يكبر.`
    );
  } else if (input.qty > MARKET_DEPOSIT_STOCK_PER_DAY) {
    reasons.push(
      `الكمية فوق حد إيداع البضاعة اليومي ${unitsCountAr(MARKET_DEPOSIT_STOCK_PER_DAY)} —\nانشر ${unitsObjectCountAr(MARKET_DEPOSIT_STOCK_PER_DAY)} النهاردة والباقي على أيام.`
    );
  } else if (input.qty > stock) {
    reasons.push(
      `الكمية بين ${unitsCountAr(MARKET_DEPOSIT_MIN_GROSS)} و${unitsObjectCountAr(Math.min(stock, MARKET_DEPOSIT_STOCK_PER_DAY))}.\n` +
      `مخزونك الحالي ${unitsCountAr(stock)}.\n` +
      `حد الإيداع اليومي ${unitsCountAr(MARKET_DEPOSIT_STOCK_PER_DAY)}.`
    );
  }
  const bounds = getListingPriceBoundsSilver(input.resource);
  if (
    !Number.isInteger(input.unitPriceSilver) ||
    input.unitPriceSilver < bounds.min ||
    input.unitPriceSilver > bounds.max
  ) {
    reasons.push(
      `سعر الوحدة يجب أن يكون بين ${formatSilverAr(bounds.min)} و${formatSilverAr(bounds.max)}.`
    );
  }
  return reasons;
}

/**
 * The reservation, explained before publishing (playtest: players
 * read «يُخصم من المخزن» as the goods being gone). One text, used by
 * the overlay verbatim so the promise can never drift from the TTL.
 */
// V3.1467: separate short lines, each under 12 words
// (Ahmed's law) — was one 28-word paragraph on the face.
export const MARKET_RESERVATION_EXPLANATION_AR =
  `تُحجز الكمية وتخرج من المتاح فورًا.\n` +
  `تنتظر مشتريًا حقيقيًا حتى ${MARKET_LISTING_TTL_DAYS} يومًا.\n` +
  `لا بيع تلقائي؛ ثمن البيع لمستحقاتك.\n` +
  `الإلغاء أو انتهاء المدة يعيد الباقي لمخزنك.`;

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
    lastReceiptId:
      typeof raw.lastReceiptId === 'string' ? raw.lastReceiptId : undefined,
    sellerReputation:
      typeof raw.sellerReputation === 'number' &&
      Number.isFinite(raw.sellerReputation)
        ? Math.max(0, Math.min(100, Math.round(raw.sellerReputation)))
        : undefined,
  };
}

export const MARKET_LISTINGS_FETCH_LIMIT = 200;
export const MY_MARKET_FETCH_LIMIT = 100;
export const MY_RECEIPTS_FETCH_LIMIT = 1000;

// V3.441: pagination helper extracted to cursorPages.ts so embassy
// reads page the same proven way; re-exported here so existing
// market imports/tests keep working. The page-size constants above
// are page sizes, not total read caps.
export { collectAllCursorPages, type CursorPage } from './cursorPages';

export async function fetchActiveMarketListings(
  currentWorldDay = getWorldEpochDay(),
  resourceFilter?: TradedResourceKey
): Promise<MarketListing[]> {
  if (!isOnlineWorldEnabled()) return [];
  try {
    const services = await getFirebaseServices();
    if (!services) return [];
    const { collection, documentId, getDocs, limit, orderBy, query, startAfter, where } =
      await import('firebase/firestore');
    const colRef = collection(services.db, 'marketListings');
    const docs = await collectAllCursorPages(
      MARKET_LISTINGS_FETCH_LIMIT,
      async (cursor: QueryDocumentSnapshot | null) => {
        const constraints: QueryConstraint[] = [
          ...(resourceFilter ? [where('resource', '==', resourceFilter)] : []),
          orderBy('unitPriceSilver', 'asc'),
          orderBy(documentId(), 'asc'),
          ...(cursor ? [startAfter(cursor)] : []),
          limit(MARKET_LISTINGS_FETCH_LIMIT),
        ];
        const snap = await getDocs(query(colRef, ...constraints));
        return {
          items: snap.docs,
          cursor: snap.docs.at(-1) ?? null,
          docCount: snap.size,
        };
      }
    );
    const out: MarketListing[] = [];
    for (const docSnap of docs) {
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
    }
    // Source order is already price/id; keep the explicit sort as a
    // guard after local expiry/qty filtering.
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

async function fetchMyMarketListingDocs(
  uid: string
): Promise<QueryDocumentSnapshot[]> {
  const services = await getFirebaseServices();
  if (!services) return [];
  const { collection, documentId, getDocs, limit, orderBy, query, startAfter, where } =
    await import('firebase/firestore');
  const colRef = collection(services.db, 'marketListings');
  return collectAllCursorPages(
    MY_MARKET_FETCH_LIMIT,
    async (cursor: QueryDocumentSnapshot | null) => {
      const constraints: QueryConstraint[] = [
        where('sellerUid', '==', uid),
        orderBy('createdDay', 'desc'),
        orderBy(documentId(), 'desc'),
        ...(cursor ? [startAfter(cursor)] : []),
        limit(MY_MARKET_FETCH_LIMIT),
      ];
      const snap = await getDocs(query(colRef, ...constraints));
      return {
        items: snap.docs,
        cursor: snap.docs.at(-1) ?? null,
        docCount: snap.size,
      };
    }
  );
}

export async function fetchMyMarketListings(uid: string): Promise<MarketListing[]> {
  if (!isOnlineWorldEnabled() || !uid) return [];
  try {
    const docs = await fetchMyMarketListingDocs(uid);
    const out: MarketListing[] = [];
    for (const docSnap of docs) {
      const normalized = normalizeMarketListing(
        docSnap.id,
        docSnap.data() as Partial<MarketListing>
      );
      if (normalized && normalized.qty > 0) {
        out.push(normalized);
      }
    }
    out.sort((a, b) =>
      b.createdDay !== a.createdDay
        ? b.createdDay - a.createdDay
        : b.id.localeCompare(a.id)
    );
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

// ── V3.91: permanent idempotent receipts + proven wallet/escrow ─────
// Every mutation below mints ONE create-only marketReceipts doc in
// the SAME transaction as the money/stock movement, keyed by a
// caller-persisted idempotency key. A retry after a lost response
// (or a reload mid-operation) re-reads that receipt and returns it
// instead of executing twice. Buyer silver is debited from the
// proven marketLedger wallet; seller stock is debited from
// marketEscrow listed qty. Rules §17 enforces the same equalities
// server-side; until those rules are published these collections
// are default-denied and market mutations fail closed (no local
// deduction happens, because local apply runs only after success).
//
// AUD-01/02 capped ingress (V3.284 rules staged, V3.285 client
// wired): depositSilver/depositStock still refuse here while
// SHARED_MARKET_INGRESS_CLOSED, but the transaction bodies below
// now write the full capped-ingress shape the staged rules
// demand — marketDepositLedger delta (server-day caps, gross
// counted), exact 5% gate fee (silver fee to worldPalace, stock
// fee units burned), NET 95% credited to wallet/escrow — proven
// against the Firestore emulator through this client path
// (tests/emulator/market-client-deposit-test.mjs). A local
// treasury/warehouse origin stays client-asserted; the cap bounds
// forgery to one day of founding-scale value per server day.
// Withdraw/collect/cancel and escrow-backed buys from an already
// proven wallet remain open (conserved value only).

type FirestoreDb = Awaited<ReturnType<typeof getFirebaseServices>> extends
  | { db: infer D }
  | null
  ? D
  : never;

interface ReceiptBuild<T> {
  fields: Omit<
    MarketReceipt,
    'id' | 'kind' | 'actorUid' | 'idempotencyKey' | 'createdAtMs'
  >;
  extra: T;
  /** Writes only — every read must already have happened in build. */
  apply: (tx: TxLike) => void;
}

// Structural subset of the Firestore Transaction API we use; the SDK
// types are loaded dynamically to keep the offline bundle lean.
interface TxLike {
  get: (ref: unknown) => Promise<{
    exists: () => boolean;
    id: string;
    data: () => Record<string, unknown>;
  }>;
  set: (ref: unknown, data: unknown) => void;
  update: (ref: unknown, data: unknown) => void;
  delete: (ref: unknown) => void;
}

async function docRef(db: FirestoreDb, col: string, id: string) {
  const { doc } = await import('firebase/firestore');
  return doc(db as never, col, id);
}

/**
 * Execute one receipted mutation exactly once. If the receipt doc
 * already exists (retry / lost response / reload), it is validated
 * and returned with alreadyApplied=true and NOTHING re-executes.
 * If the transaction promise rejects (network), the receipt is read
 * back once: a committed-but-unacknowledged transaction is thus
 * recovered, never repeated.
 */
async function executeReceiptTx<T>(args: {
  kind: MarketReceiptKind;
  actorUid: string;
  idempotencyKey: string;
  build: (tx: TxLike, db: FirestoreDb, nowMs: number) => Promise<ReceiptBuild<T>>;
}): Promise<{ receipt: MarketReceipt; alreadyApplied: boolean; extra: T | null }> {
  const services = await getFirebaseServices();
  if (!services) throw new Error('OFFLINE');
  const db = services.db as FirestoreDb;
  const { doc, getDoc, runTransaction } = await import('firebase/firestore');
  const receiptId = receiptDocId(args.kind, args.actorUid, args.idempotencyKey);
  const receiptRef = doc(db as never, 'marketReceipts', receiptId);
  const readExisting = async (): Promise<MarketReceipt | null> => {
    const snap = await getDoc(receiptRef);
    if (!snap.exists()) return null;
    const valid = validateMarketReceipt({ id: snap.id, ...snap.data() });
    if (!valid) throw new Error('CORRUPT_RECEIPT');
    return valid;
  };
  try {
    return await runTransaction(db as never, async (txRaw) => {
      const tx = txRaw as unknown as TxLike;
      const existingSnap = await tx.get(receiptRef);
      if (existingSnap.exists()) {
        const valid = validateMarketReceipt({
          id: existingSnap.id,
          ...existingSnap.data(),
        });
        if (!valid) throw new Error('CORRUPT_RECEIPT');
        return { receipt: valid, alreadyApplied: true, extra: null };
      }
      const nowMs = Math.trunc(Date.now());
      const built = await args.build(tx, db, nowMs);
      const receipt: MarketReceipt = {
        id: receiptId,
        kind: args.kind,
        actorUid: args.actorUid,
        idempotencyKey: args.idempotencyKey,
        createdAtMs: nowMs,
        ...built.fields,
      };
      if (!validateMarketReceipt({ ...receipt })) {
        throw new Error('CORRUPT_RECEIPT');
      }
      built.apply(tx);
      tx.set(receiptRef, receipt);
      return { receipt, alreadyApplied: false, extra: built.extra };
    });
  } catch (err) {
    // Lost-response recovery: the commit may have landed even though
    // the promise rejected. A present receipt proves it — return it
    // instead of letting the caller retry into a duplicate.
    const code = err instanceof Error ? err.message : '';
    const known = [
      'OFFLINE', 'CORRUPT_RECEIPT', 'CORRUPT_MONEY_DOC', 'LISTING_GONE',
      'LISTING_EXPIRED', 'LISTING_UNBACKED', 'EMBASSY_ONLY',
      'INSUFFICIENT_SILVER', 'INSUFFICIENT_WALLET', 'INSUFFICIENT_STOCK',
      'MAX_LISTINGS_REACHED', 'NOT_FOUND', 'FORBIDDEN', 'SELF_BUY',
      'NOTHING_TO_COLLECT', 'DEPOSIT_CAP_REACHED',
    ];
    if (!known.includes(code)) {
      const recovered = await readExisting().catch(() => null);
      if (recovered) {
        return { receipt: recovered, alreadyApplied: true, extra: null };
      }
    }
    throw err;
  }
}

function receiptFields(
  partial: Partial<MarketReceipt>
): ReceiptBuild<never>['fields'] {
  return {
    resource: null,
    qty: 0,
    amountSilver: 0,
    listingId: null,
    sellerUid: null,
    unitPriceSilver: 0,
    totalSilver: 0,
    sellerGetsSilver: 0,
    palaceGetsSilver: 0,
    allied: false,
    worldDay: getWorldEpochDay(),
    ...partial,
  };
}

async function readLedger(
  tx: TxLike,
  db: FirestoreDb,
  uid: string
): Promise<{ ref: unknown; ledger: MarketLedger }> {
  const ref = await docRef(db, 'marketLedger', uid);
  const snap = await tx.get(ref);
  const ledger = normalizeMarketLedger(
    uid,
    snap.exists() ? snap.data() : null
  );
  if (!ledger) throw new Error('CORRUPT_MONEY_DOC');
  return { ref, ledger };
}

async function readEscrow(
  tx: TxLike,
  db: FirestoreDb,
  uid: string,
  resource: TradedResourceKey
): Promise<{ ref: unknown; escrow: MarketEscrow; exists: boolean }> {
  const ref = await docRef(db, 'marketEscrow', escrowDocId(uid, resource));
  const snap = await tx.get(ref);
  const escrow = normalizeMarketEscrow(
    uid,
    resource,
    snap.exists() ? snap.data() : null
  );
  if (!escrow) throw new Error('CORRUPT_MONEY_DOC');
  return { ref, escrow, exists: snap.exists() };
}

async function readDepositLedger(
  tx: TxLike,
  db: FirestoreDb,
  uid: string
): Promise<{ ref: unknown; before: DepositLedgerDoc | null }> {
  const ref = await docRef(db, 'marketDepositLedger', uid);
  const snap = await tx.get(ref);
  if (!snap.exists()) return { ref, before: null };
  const before = normalizeDepositLedger(uid, snap.data());
  if (!before) throw new Error('CORRUPT_MONEY_DOC');
  return { ref, before };
}

async function readPalace(
  tx: TxLike,
  db: FirestoreDb
): Promise<{ ref: unknown; silver: number }> {
  const ref = await docRef(db, 'worldPalace', 'current');
  const snap = await tx.get(ref);
  if (!snap.exists()) return { ref, silver: 0 };
  const silver = palaceSilver(snap.data());
  if (silver === null) throw new Error('CORRUPT_MONEY_DOC');
  return { ref, silver };
}

export interface WalletResult {
  ok: boolean;
  receiptId?: string;
  /** Gross silver debited locally (fee included). */
  amountSilver?: number;
  /** Net silver credited to the proven wallet (gross - 5% fee). */
  netSilver?: number;
  feeSilver?: number;
  alreadyApplied?: boolean;
  errorAr?: string;
}

function keyOrNew(key?: string): string {
  return isValidIdempotencyKey(key) ? key : newIdempotencyKey();
}

/**
 * Treasury -> proven market wallet, capped ingress: amountSilver
 * is GROSS (local debit, fee included, 20..7500/day server cap);
 * the wallet is credited NET 95% and the exact 5% fee lands in
 * worldPalace, with the marketDepositLedger delta — all in the
 * same receipted transaction the staged rules enforce. Local
 * debit applies once, by receipt id.
 */
export async function depositMarketSilver(params: {
  uid: string;
  amountSilver: number;
  idempotencyKey?: string;
}): Promise<WalletResult> {
  if (SHARED_MARKET_INGRESS_CLOSED) {
    // Refuse BEFORE any transaction or local debit: the caller
    // applies the local deduction only on ok, so nothing is lost.
    return { ok: false, errorAr: MARKET_INGRESS_CLOSED_AR };
  }
  const amountSilver = Math.floor(params.amountSilver);
  if (!isOnlineWorldEnabled() || !params.uid || amountSilver < MARKET_DEPOSIT_MIN_GROSS) {
    return { ok: false, errorAr: 'مبلغ الإيداع مش مظبوط — أقل حاجة 20 فضة' };
  }
  if (amountSilver > MARKET_DEPOSIT_SILVER_PER_DAY) {
    return {
      ok: false,
      errorAr: `حد إيداع السوق اليومي ${formatSilverAr(MARKET_DEPOSIT_SILVER_PER_DAY)} — أودع على أيام`,
    };
  }
  const key = keyOrNew(params.idempotencyKey);
  const feeSilver = depositFee(amountSilver);
  const netSilver = depositNet(amountSilver);
  try {
    const out = await executeReceiptTx({
      kind: 'depositSilver',
      actorUid: params.uid,
      idempotencyKey: key,
      build: async (tx, db, nowMs) => {
        const worldDay = getWorldEpochDay(nowMs);
        const { ref, ledger } = await readLedger(tx, db, params.uid);
        const depLedger = await readDepositLedger(tx, db, params.uid);
        const palace = await readPalace(tx, db);
        const receipt: MarketReceipt = {
          id: receiptDocId('depositSilver', params.uid, key),
          kind: 'depositSilver', actorUid: params.uid,
          idempotencyKey: key, resource: null, qty: 0, amountSilver,
          listingId: null, sellerUid: null, unitPriceSilver: 0,
          totalSilver: amountSilver, sellerGetsSilver: 0,
          palaceGetsSilver: feeSilver,
          allied: false, worldDay, createdAtMs: nowMs,
        };
        const next = applyReceiptToLedger(ledger, receipt, nowMs);
        if (!next) throw new Error('CORRUPT_MONEY_DOC');
        const nextDep = applyDepositToLedger(
          depLedger.before, params.uid, 'silver', amountSilver, worldDay, receipt.id
        );
        if (!nextDep) throw new Error('DEPOSIT_CAP_REACHED');
        const nextPalace = {
          ...encodePalaceMoney(palace.silver + feeSilver),
          lastReceiptId: receipt.id,
        };
        return {
          fields: receiptFields({
            amountSilver, totalSilver: amountSilver,
            palaceGetsSilver: feeSilver, worldDay,
          }),
          extra: null,
          apply: (t) => {
            t.set(ref, next);
            t.set(depLedger.ref, nextDep);
            t.set(palace.ref, nextPalace);
          },
        };
      },
    });
    return {
      ok: true,
      receiptId: out.receipt.id,
      amountSilver: out.receipt.amountSilver,
      netSilver: out.receipt.amountSilver - out.receipt.palaceGetsSilver,
      feeSilver: out.receipt.palaceGetsSilver,
      alreadyApplied: out.alreadyApplied,
    };
  } catch (err) {
    return {
      ok: false,
      errorAr:
        err instanceof Error && err.message === 'DEPOSIT_CAP_REACHED'
          ? 'بلغت حد الإيداع اليومي للسوق — حاول في يوم جديد'
          : 'تعذر إيداع الفضة في محفظة السوق — لم يُخصم شيء',
    };
  }
}

/** Proven market wallet -> treasury. Local credit applies once, by receipt id. */
export async function withdrawMarketSilver(params: {
  uid: string;
  amountSilver: number;
  idempotencyKey?: string;
}): Promise<WalletResult> {
  const amountSilver = Math.floor(params.amountSilver);
  if (!isOnlineWorldEnabled() || !params.uid || amountSilver < 1) {
    return { ok: false, errorAr: 'مبلغ السحب مش مظبوط' };
  }
  if (amountSilver > MAX_MARKET_WALLET_SILVER) {
    return {
      ok: false,
      errorAr: 'المبلغ أكبر من حد السحب في العملية الواحدة —\nاسحب على دفعات',
    };
  }
  const key = keyOrNew(params.idempotencyKey);
  try {
    const out = await executeReceiptTx({
      kind: 'withdrawSilver',
      actorUid: params.uid,
      idempotencyKey: key,
      build: async (tx, db, nowMs) => {
        const { ref, ledger } = await readLedger(tx, db, params.uid);
        const receipt: MarketReceipt = {
          id: receiptDocId('withdrawSilver', params.uid, key),
          kind: 'withdrawSilver', actorUid: params.uid, idempotencyKey: key,
          resource: null, qty: 0, amountSilver, listingId: null,
          sellerUid: null, unitPriceSilver: 0, totalSilver: 0,
          sellerGetsSilver: 0, palaceGetsSilver: 0, allied: false,
          worldDay: getWorldEpochDay(), createdAtMs: nowMs,
        };
        const next = applyReceiptToLedger(ledger, receipt, nowMs);
        if (!next) throw new Error('INSUFFICIENT_WALLET');
        return {
          fields: receiptFields({ amountSilver }),
          extra: null,
          apply: (t) => t.set(ref, next),
        };
      },
    });
    return {
      ok: true,
      receiptId: out.receipt.id,
      amountSilver: out.receipt.amountSilver,
      alreadyApplied: out.alreadyApplied,
    };
  } catch (err) {
    return {
      ok: false,
      errorAr:
        err instanceof Error && err.message === 'INSUFFICIENT_WALLET'
          ? 'رصيد محفظة السوق لا يكفي لهذا السحب'
          : 'تعذر سحب الفضة من محفظة السوق',
    };
  }
}

/** Current proven wallet balance (0 when no ledger yet / unreadable). */
export async function fetchMarketWalletSilver(uid: string): Promise<number> {
  if (!isOnlineWorldEnabled() || !uid) return 0;
  try {
    const services = await getFirebaseServices();
    if (!services) return 0;
    const { doc, getDoc } = await import('firebase/firestore');
    const snap = await getDoc(doc(services.db, 'marketLedger', uid));
    if (!snap.exists()) return 0;
    return normalizeMarketLedger(uid, snap.data())?.walletSilver ?? 0;
  } catch {
    return 0;
  }
}

/**
 * All permanent receipts this kingdom executed — the recovery source
 * after an interruption. Caller filters out ids already applied
 * locally (appliedMarketReceiptIds) and applies the rest once.
 */
export async function fetchMyMarketReceipts(
  uid: string
): Promise<MarketReceipt[]> {
  if (!isOnlineWorldEnabled() || !uid) return [];
  try {
    const services = await getFirebaseServices();
    if (!services) return [];
    const { collection, documentId, getDocs, limit, orderBy, query, startAfter, where } =
      await import('firebase/firestore');
    const colRef = collection(services.db, 'marketReceipts');
    const docs = await collectAllCursorPages(
      MY_RECEIPTS_FETCH_LIMIT,
      async (cursor: QueryDocumentSnapshot | null) => {
        const constraints: QueryConstraint[] = [
          where('actorUid', '==', uid),
          orderBy('createdAtMs', 'asc'),
          orderBy(documentId(), 'asc'),
          ...(cursor ? [startAfter(cursor)] : []),
          limit(MY_RECEIPTS_FETCH_LIMIT),
        ];
        const snap = await getDocs(query(colRef, ...constraints));
        return {
          items: snap.docs,
          cursor: snap.docs.at(-1) ?? null,
          docCount: snap.size,
        };
      }
    );
    const out: MarketReceipt[] = [];
    for (const d of docs) {
      const valid = validateMarketReceipt({ id: d.id, ...d.data() });
      if (valid) out.push(valid);
    }
    out.sort((a, b) =>
      a.createdAtMs !== b.createdAtMs
        ? a.createdAtMs - b.createdAtMs
        : a.id.localeCompare(b.id)
    );
    return out;
  } catch {
    return [];
  }
}

export interface ListResourceParams {
  uid: string;
  sellerNameAr: string;
  sellerReputation: number;
  resource: TradedResourceKey;
  /** GROSS units leaving the local warehouse (5% gate fee included);
   *  the listing is published at NET qty (gross - fee). */
  qty: number;
  unitPriceSilver: number;
  localWarehouseStock: number;
  embassyOnly?: boolean;
  currentWorldDay?: number;
  /** Persisted by caller before first attempt; retry reuses it. */
  idempotencyKey?: string;
}

export interface ListResourceResult {
  ok: boolean;
  listing?: MarketListing;
  /** Stock-deposit receipt: local reserve applies once under this id. */
  depositReceiptId?: string;
  /** Gross units debited locally / net units listed / fee units burned. */
  grossQty?: number;
  netQty?: number;
  feeQty?: number;
  listReceiptId?: string;
  alreadyApplied?: boolean;
  errorAr?: string;
}

/**
 * Publish a listing backed by PROVEN stock, capped ingress:
 * params.qty is GROSS (20..240/day server cap, local warehouse
 * debit). Step 1 deposits gross into marketEscrow with the
 * marketDepositLedger delta in the same receipted tx; escrow
 * available rises by NET 95% (fee units burned). Step 2 lists
 * the NET qty. A retry with the same key finds the same deposit,
 * the same listing and the same receipts — never a second
 * unbacked listing. Local warehouse deduction (gross) applies
 * once, keyed by depositReceiptId.
 */
export async function listResource(
  params: ListResourceParams
): Promise<ListResourceResult> {
  if (SHARED_MARKET_INGRESS_CLOSED) {
    // A new listing is backed by a fresh stock deposit (step 1
    // below), whose warehouse origin is client-asserted (AUD-02).
    return { ok: false, errorAr: MARKET_INGRESS_CLOSED_AR };
  }
  if (!isOnlineWorldEnabled() || !params.uid) {
    return { ok: false, errorAr: 'سجّل الدخول أولًا للنشر في السوق العالمي' };
  }
  const qty = Math.floor(params.qty);
  const unitPriceSilver = Math.floor(params.unitPriceSilver);
  const stock = Math.max(0, Math.floor(params.localWarehouseStock));
  if (!isTradedResource(params.resource)) {
    return { ok: false, errorAr: 'السلعة دي مش للتداول' };
  }
  if (!Number.isInteger(qty) || qty < MARKET_DEPOSIT_MIN_GROSS || qty > stock) {
    return {
      ok: false,
      errorAr: `الكمية مش مظبوطة أو أكبر من المخزون — أقل\nإيداع ${unitsCountAr(MARKET_DEPOSIT_MIN_GROSS)}`,
    };
  }
  if (qty > MARKET_DEPOSIT_STOCK_PER_DAY) {
    return {
      ok: false,
      errorAr: `حد إيداع البضاعة اليومي ${unitsCountAr(MARKET_DEPOSIT_STOCK_PER_DAY)} — انشر على أيام`,
    };
  }
  const netQty = depositNet(qty);
  const feeQty = depositFee(qty);
  if (!isValidListingUnitPriceSilver(params.resource, unitPriceSilver)) {
    const bounds = getListingPriceBoundsSilver(params.resource);
    return {
      ok: false,
      errorAr: `السعر يجب أن يكون بين ${formatSilverAr(bounds.min)} و${formatSilverAr(bounds.max)}`,
    };
  }
  const key = keyOrNew(params.idempotencyKey);
  const worldDay = params.currentWorldDay ?? getWorldEpochDay();
  try {
    // 1) Deposit stock into escrow (idempotent under key+'_d' shape:
    //    derived key stays within the key alphabet).
    const depositKey = `${key.slice(0, 60)}_d`;
    const deposit = await executeReceiptTx({
      kind: 'depositStock',
      actorUid: params.uid,
      idempotencyKey: depositKey,
      build: async (tx, db, nowMs) => {
        const { ref, escrow } = await readEscrow(tx, db, params.uid, params.resource);
        const depLedger = await readDepositLedger(tx, db, params.uid);
        const receipt: MarketReceipt = {
          id: receiptDocId('depositStock', params.uid, depositKey),
          kind: 'depositStock', actorUid: params.uid,
          idempotencyKey: depositKey, resource: params.resource, qty,
          amountSilver: 0, listingId: null, sellerUid: null,
          unitPriceSilver: 0, totalSilver: 0, sellerGetsSilver: 0,
          palaceGetsSilver: feeQty, allied: false,
          worldDay: getWorldEpochDay(nowMs), createdAtMs: nowMs,
        };
        const next = applyReceiptToEscrow(escrow, receipt, nowMs);
        if (!next) throw new Error('CORRUPT_MONEY_DOC');
        const nextDep = applyDepositToLedger(
          depLedger.before, params.uid, 'stock', qty,
          getWorldEpochDay(nowMs), receipt.id
        );
        if (!nextDep) throw new Error('DEPOSIT_CAP_REACHED');
        return {
          fields: receiptFields({
            resource: params.resource, qty, palaceGetsSilver: feeQty,
            worldDay: receipt.worldDay,
          }),
          extra: null,
          apply: (t) => {
            t.set(ref, next);
            t.set(depLedger.ref, nextDep);
          },
        };
      },
    });
    if (deposit.receipt.qty !== qty || deposit.receipt.resource !== params.resource) {
      return { ok: false, errorAr: 'مفتاح عملية مستخدم لعرض مختلف — حدّث وحاول مجددًا' };
    }

    // 2) List from escrow. Pre-fetch candidate ids for the cap check.
    const services = await getFirebaseServices();
    if (!services) return { ok: false, errorAr: 'تعذر الاتصال بالسوق العالمي' };
    const existingDocs = await fetchMyMarketListingDocs(params.uid);
    const candidateIds: string[] = existingDocs.map((d) => d.id);
    const listingId = listingDocId(params.uid, key);
    const safeName = sanitizeDisplayText(
      params.sellerNameAr, 'مملكة نور الشعب', MAX_KINGDOM_NAME_LENGTH
    );
    const safeRep = Math.max(0, Math.min(100, Math.round(params.sellerReputation)));

    const out = await executeReceiptTx({
      kind: 'list',
      actorUid: params.uid,
      idempotencyKey: key,
      build: async (tx, db, nowMs) => {
        let activeCount = 0;
        for (const existingId of candidateIds) {
          if (existingId === listingId) continue;
          const snap = await tx.get(await docRef(db, 'marketListings', existingId));
          if (!snap.exists()) continue;
          const d = snap.data() as Partial<MarketListing>;
          if ((d.qty ?? 0) > 0 && (d.expiresDay ?? 0) > worldDay) activeCount += 1;
        }
        if (activeCount >= MAX_LISTINGS_PER_KINGDOM) {
          throw new Error('MAX_LISTINGS_REACHED');
        }
        const { ref: escrowRef, escrow } = await readEscrow(
          tx, db, params.uid, params.resource
        );
        const receipt: MarketReceipt = {
          id: receiptDocId('list', params.uid, key),
          kind: 'list', actorUid: params.uid, idempotencyKey: key,
          resource: params.resource, qty: netQty, amountSilver: 0,
          listingId, sellerUid: params.uid, unitPriceSilver,
          totalSilver: netQty * unitPriceSilver, sellerGetsSilver: 0,
          palaceGetsSilver: 0, allied: false, worldDay, createdAtMs: nowMs,
        };
        const nextEscrow = applyReceiptToEscrow(escrow, receipt, nowMs);
        if (!nextEscrow) throw new Error('INSUFFICIENT_STOCK');
        const payload: Omit<MarketListing, 'id'> = {
          sellerUid: params.uid,
          sellerNameAr: safeName,
          resource: params.resource,
          qty: netQty,
          ...encodeListingMoney(unitPriceSilver),
          createdDay: worldDay,
          expiresDay: worldDay + MARKET_LISTING_TTL_DAYS,
          embassyOnly: Boolean(params.embassyOnly),
          sellerReputation: safeRep,
          lastReceiptId: receiptDocId('list', params.uid, key),
        };
        const listingRef = await docRef(db, 'marketListings', listingId);
        return {
          fields: receiptFields({
            resource: params.resource, qty: netQty, listingId,
            sellerUid: params.uid, unitPriceSilver,
            totalSilver: netQty * unitPriceSilver, worldDay,
          }),
          extra: { id: listingId, ...payload } as MarketListing,
          apply: (t) => {
            t.set(escrowRef, nextEscrow);
            t.set(listingRef, payload);
          },
        };
      },
    });
    const listing: MarketListing =
      out.extra ??
      ({
        id: listingId,
        sellerUid: params.uid,
        sellerNameAr: safeName,
        resource: params.resource,
        qty: out.receipt.qty,
        ...encodeListingMoney(out.receipt.unitPriceSilver),
        createdDay: worldDay,
        expiresDay: worldDay + MARKET_LISTING_TTL_DAYS,
        embassyOnly: Boolean(params.embassyOnly),
        sellerReputation: safeRep,
      } as MarketListing);
    return {
      ok: true,
      listing,
      depositReceiptId: deposit.receipt.id,
      listReceiptId: out.receipt.id,
      grossQty: qty,
      netQty,
      feeQty,
      alreadyApplied: out.alreadyApplied && deposit.alreadyApplied,
    };
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'MAX_LISTINGS_REACHED') {
      return { ok: false, errorAr: `الحد الأقصى ${offersCountAr(MAX_LISTINGS_PER_KINGDOM)} نشطًا لكل مملكة` };
    }
    if (code === 'INSUFFICIENT_STOCK') {
      return { ok: false, errorAr: 'المخزون المضمون في السوق لا يكفي لهذا العرض' };
    }
    if (code === 'DEPOSIT_CAP_REACHED') {
      return { ok: false, errorAr: 'بلغت حد إيداع البضاعة اليومي للسوق — حاول في يوم جديد' };
    }
    return { ok: false, errorAr: 'تعذر إنشاء العرض في السوق العالمي — لم يُخصم\nمن مخزنك شيء' };
  }
}

export interface CancelListingResult {
  ok: boolean;
  resource?: TradedResourceKey;
  returnedQty?: number;
  /** Cancel receipt id; withdraw receipt id when escrow-backed. */
  receiptId?: string;
  withdrawReceiptId?: string;
  alreadyApplied?: boolean;
  errorAr?: string;
}

/**
 * Cancel/expire own listing exactly once: one tx deletes the
 * listing, moves escrow listed->available and mints the cancel
 * receipt; then the available qty is withdrawn to the warehouse
 * under its own receipt. A lost response retries into the same
 * receipts — stock returns once, never twice, never stranded.
 * Legacy (pre-escrow) listings cancel by receipt only and return
 * through the local reserved escrow bound.
 */
export async function cancelListing(
  uid: string,
  listingId: string,
  idempotencyKey?: string
): Promise<CancelListingResult> {
  if (!isOnlineWorldEnabled() || !uid || !listingId) {
    return { ok: false, errorAr: 'العملية غير متاحة حالياً' };
  }
  const key = keyOrNew(idempotencyKey);
  try {
    const out = await executeReceiptTx({
      kind: 'cancelList',
      actorUid: uid,
      idempotencyKey: key,
      build: async (tx, db, nowMs) => {
        const listingRef = await docRef(db, 'marketListings', listingId);
        const snap = await tx.get(listingRef);
        if (!snap.exists()) throw new Error('NOT_FOUND');
        const live = normalizeMarketListing(
          snap.id, snap.data() as Partial<MarketListing>
        );
        if (!live || live.sellerUid !== uid) throw new Error('FORBIDDEN');
        const { ref: escrowRef, escrow, exists: escrowExists } =
          await readEscrow(tx, db, uid, live.resource);
        const receipt: MarketReceipt = {
          id: receiptDocId('cancelList', uid, key),
          kind: 'cancelList', actorUid: uid, idempotencyKey: key,
          resource: live.resource, qty: live.qty, amountSilver: 0,
          listingId, sellerUid: uid, unitPriceSilver: live.unitPriceSilver,
          totalSilver: live.qty * live.unitPriceSilver,
          sellerGetsSilver: 0, palaceGetsSilver: 0, allied: false,
          worldDay: getWorldEpochDay(), createdAtMs: nowMs,
        };
        // AUD-02: escrow-backed listings return through escrow; a
        // short or missing escrow means the listing was never
        // backed — refuse rather than mint warehouse stock. The
        // old legacy receipt-only return is closed in rules too.
        if (!escrowExists) throw new Error('LISTING_UNBACKED');
        const nextEscrow = applyReceiptToEscrow(escrow, receipt, nowMs);
        if (!nextEscrow) throw new Error('LISTING_UNBACKED');
        return {
          fields: receiptFields({
            resource: live.resource, qty: live.qty, listingId,
            sellerUid: uid, unitPriceSilver: live.unitPriceSilver,
            totalSilver: live.qty * live.unitPriceSilver,
          }),
          extra: { resource: live.resource, escrowBacked: escrowExists },
          apply: (t) => {
            // qty 0 + receipt id, never delete: rules cannot link a
            // deletion to its receipt, but they can link this update.
            t.update(listingRef, { qty: 0, lastReceiptId: receipt.id });
            if (nextEscrow) t.set(escrowRef, nextEscrow);
          },
        };
      },
    });
    const resource = out.receipt.resource as TradedResourceKey;
    const returnedQty = out.receipt.qty;
    // Withdraw the freed escrow qty to the warehouse (own receipt).
    // On an already-applied cancel the withdraw may or may not have
    // happened; its derived key makes the retry safe either way.
    let withdrawReceiptId: string | undefined;
    if (returnedQty > 0) {
      const wKey = `${key.slice(0, 60)}_w`;
      try {
        const w = await executeReceiptTx({
          kind: 'withdrawStock',
          actorUid: uid,
          idempotencyKey: wKey,
          build: async (tx, db, nowMs) => {
            const { ref, escrow, exists } = await readEscrow(tx, db, uid, resource);
            if (!exists) throw new Error('NOT_FOUND');
            const receipt: MarketReceipt = {
              id: receiptDocId('withdrawStock', uid, wKey),
              kind: 'withdrawStock', actorUid: uid, idempotencyKey: wKey,
              resource, qty: returnedQty, amountSilver: 0,
              listingId, sellerUid: uid, unitPriceSilver: 0,
              totalSilver: 0, sellerGetsSilver: 0, palaceGetsSilver: 0,
              allied: false, worldDay: getWorldEpochDay(), createdAtMs: nowMs,
            };
            const next = applyReceiptToEscrow(escrow, receipt, nowMs);
            if (!next) throw new Error('INSUFFICIENT_STOCK');
            return {
              fields: receiptFields({ resource, qty: returnedQty, listingId, sellerUid: uid }),
              extra: null,
              apply: (t) => t.set(ref, next),
            };
          },
        });
        withdrawReceiptId = w.receipt.id;
      } catch (err) {
        // Legacy listing (no escrow): local reserved-escrow return.
        if (!(err instanceof Error && err.message === 'NOT_FOUND')) throw err;
      }
    }
    return {
      ok: true,
      resource,
      returnedQty,
      receiptId: out.receipt.id,
      withdrawReceiptId,
      alreadyApplied: out.alreadyApplied,
    };
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'NOT_FOUND') {
      return { ok: false, errorAr: 'العرض لم يعد موجوداً (ربما تم شراؤه بالكامل)' };
    }
    if (code === 'LISTING_UNBACKED') {
      return { ok: false, errorAr: 'تعذر الإلغاء: مخزون هذا العرض غير مضمون في السوق' };
    }
    return { ok: false, errorAr: 'تعذر إلغاء العرض' };
  }
}

/**
 * Returns-due check for expired listings. Each reclaim goes through
 * the same receipted cancel path with a deterministic per-listing
 * key, so a repeated check (or a lost response) returns stock once.
 */
export async function checkMarketReturnsDue(
  uid: string,
  currentWorldDay = getWorldEpochDay()
): Promise<{
  returned: Partial<Record<TradedResourceKey, number>>;
  expiredCount: number;
  receiptIds: string[];
  items: Array<{ resource: TradedResourceKey; qty: number; receiptId?: string }>;
}> {
  if (!isOnlineWorldEnabled() || !uid) {
    return { returned: {}, expiredCount: 0, receiptIds: [], items: [] };
  }
  try {
    const services = await getFirebaseServices();
    if (!services) return { returned: {}, expiredCount: 0, receiptIds: [], items: [] };
    const myDocs = await fetchMyMarketListingDocs(uid);
    const expiredIds: string[] = [];
    for (const d of myDocs) {
      const data = d.data() as Partial<MarketListing>;
      if ((data.expiresDay ?? Infinity) <= currentWorldDay && (data.qty ?? 0) > 0) {
        expiredIds.push(d.id);
      }
    }
    const returned: Partial<Record<TradedResourceKey, number>> = {};
    const receiptIds: string[] = [];
    const items: Array<{ resource: TradedResourceKey; qty: number; receiptId?: string }> = [];
    let expiredCount = 0;
    for (const id of expiredIds) {
      // Deterministic key per listing: reclaiming the same expired
      // listing twice is the same operation, by construction.
      const key = `expire_${id.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 48)}`;
      const res = await cancelListing(uid, id, key);
      if (res.ok && res.resource && (res.returnedQty ?? 0) > 0) {
        returned[res.resource] = (returned[res.resource] ?? 0) + (res.returnedQty ?? 0);
        expiredCount += 1;
        const rid = res.withdrawReceiptId ?? res.receiptId;
        if (rid) receiptIds.push(rid);
        items.push({ resource: res.resource, qty: res.returnedQty ?? 0, receiptId: rid });
      }
    }
    return { returned, expiredCount, receiptIds, items };
  } catch {
    return { returned: {}, expiredCount: 0, receiptIds: [], items: [] };
  }
}

export interface BuyListingParams {
  buyerUid: string;
  listingId: string;
  qty: number;
  /** Buyer's treasury value in integer SILVER (gold x100 + silver);
   *  advisory only — settlement debits the proven market wallet. */
  availableSilver: number;
  currentWorldDay?: number;
  /** Persisted by caller before first attempt; retry reuses it. */
  idempotencyKey?: string;
}

export interface BuyListingResult {
  ok: boolean;
  resource?: TradedResourceKey;
  boughtQty?: number;
  unitPriceSilver?: number;
  buyerPaysSilver?: number;
  sellerGetsSilver?: number;
  palaceGetsSilver?: number;
  unitPrice?: number;
  buyerPays?: number;
  sellerGets?: number;
  palaceGets?: number;
  allied?: boolean;
  sellerNameAr?: string;
  /** V3.348: stable seller account id from the buy receipt — the
   *  trade goal counts accounts, never display names. */
  sellerUid?: string;
  receiptId?: string;
  alreadyApplied?: boolean;
  errorAr?: string;
}

/**
 * Purchase in ONE receipted transaction: re-reads live listing,
 * debits buyer wallet (proven money — insufficient wallet refuses
 * whole), consumes seller escrow listed qty (proven stock only;
 * unbacked listings are refused), credits seller claim + palace +
 * stats, updates
 * both aggregated ledgers and mints the permanent buy receipt.
 * Monopoly/cornering is allowed in full; only forgery is refused.
 * Local goods credit applies once, keyed by receiptId.
 */
export async function buyListing(
  params: BuyListingParams
): Promise<BuyListingResult> {
  if (!isOnlineWorldEnabled() || !params.buyerUid || !params.listingId) {
    return { ok: false, errorAr: 'سجّل الدخول أولًا للشراء من السوق العالمي' };
  }
  const requestedQty = Math.floor(params.qty);
  if (!Number.isInteger(requestedQty) || requestedQty < 1) {
    return { ok: false, errorAr: 'الكمية مش مظبوطة' };
  }
  const key = keyOrNew(params.idempotencyKey);
  const worldDay = params.currentWorldDay ?? getWorldEpochDay();
  try {
    const out = await executeReceiptTx({
      kind: 'buy',
      actorUid: params.buyerUid,
      idempotencyKey: key,
      build: async (tx, db, nowMs) => {
        const listingRef = await docRef(db, 'marketListings', params.listingId);
        const listingSnap = await tx.get(listingRef);
        if (!listingSnap.exists()) throw new Error('LISTING_GONE');
        const live = normalizeMarketListing(
          listingSnap.id, listingSnap.data() as Partial<MarketListing>
        );
        if (!live || live.qty <= 0 || live.expiresDay <= worldDay) {
          throw new Error('LISTING_EXPIRED');
        }
        if (live.sellerUid === params.buyerUid) throw new Error('SELF_BUY');

        let allied = false;
        const embRefA = await docRef(
          db, 'embassyAgreements',
          makeEmbassyAgreementId(params.buyerUid, live.sellerUid)
        );
        const embRefB = await docRef(
          db, 'embassyAgreements',
          makeEmbassyAgreementId(live.sellerUid, params.buyerUid)
        );
        const [embA, embB] = await Promise.all([tx.get(embRefA), tx.get(embRefB)]);
        allied =
          (embA.exists() &&
            (embA.data() as Partial<EmbassyAgreement>).status === 'active') ||
          (embB.exists() &&
            (embB.data() as Partial<EmbassyAgreement>).status === 'active');
        if (live.embassyOnly && !allied) throw new Error('EMBASSY_ONLY');

        const boughtQty = Math.min(requestedQty, live.qty);
        const totalSilver = boughtQty * live.unitPriceSilver;
        const split = computeSaleSplit(totalSilver, allied);

        const claimRef = await docRef(db, 'marketClaims', live.sellerUid);
        const palaceRef = await docRef(db, 'worldPalace', 'current');
        const statsRef = await docRef(db, 'marketStats', String(worldDay));
        const [claimSnap, palaceSnap, statsSnap] = await Promise.all([
          tx.get(claimRef), tx.get(palaceRef), tx.get(statsRef),
        ]);
        const buyerLedger = await readLedger(tx, db, params.buyerUid);
        const sellerLedger = await readLedger(tx, db, live.sellerUid);
        const sellerEscrow = await readEscrow(tx, db, live.sellerUid, live.resource);

        const receipt: MarketReceipt = {
          id: receiptDocId('buy', params.buyerUid, key),
          kind: 'buy', actorUid: params.buyerUid, idempotencyKey: key,
          resource: live.resource, qty: boughtQty,
          amountSilver: split.buyerPaysSilver, listingId: params.listingId,
          sellerUid: live.sellerUid, unitPriceSilver: live.unitPriceSilver,
          totalSilver, sellerGetsSilver: split.sellerGetsSilver,
          palaceGetsSilver: split.palaceGetsSilver, allied,
          worldDay, createdAtMs: nowMs,
        };
        const nextBuyerLedger = applyReceiptToLedger(buyerLedger.ledger, receipt, nowMs);
        if (!nextBuyerLedger) throw new Error('INSUFFICIENT_WALLET');
        const nextSellerLedger = applyReceiptToLedger(sellerLedger.ledger, receipt, nowMs);
        if (!nextSellerLedger) throw new Error('CORRUPT_MONEY_DOC');
        // AUD-02: no escrow doc = unbacked listing; it cannot
        // settle receipt-only into buyer warehouse stock.
        if (!sellerEscrow.exists) throw new Error('LISTING_UNBACKED');
        const nextEscrow = applyReceiptToEscrow(
          sellerEscrow.escrow, receipt, nowMs
        );
        if (!nextEscrow) throw new Error('LISTING_UNBACKED');

        const prevClaimSilver = claimSnap.exists()
          ? claimPendingSilver(claimSnap.data())
          : 0;
        if (prevClaimSilver === null) throw new Error('CORRUPT_MONEY_DOC');
        const nextClaim: MarketClaimDoc = {
          uid: live.sellerUid,
          ...encodeClaimMoney(prevClaimSilver + split.sellerGetsSilver),
          updatedAt: nowMs,
          lastReceiptId: receipt.id,
        };
        let nextPalace: (ReturnType<typeof encodePalaceMoney> & { lastReceiptId: string }) | null = null;
        if (split.palaceGetsSilver > 0) {
          const prevPalaceSilver = palaceSnap.exists()
            ? palaceSilver(palaceSnap.data())
            : 0;
          if (prevPalaceSilver === null) throw new Error('CORRUPT_MONEY_DOC');
          nextPalace = {
            ...encodePalaceMoney(prevPalaceSilver + split.palaceGetsSilver),
            lastReceiptId: receipt.id,
          };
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
          ...encodeStatsMoney(isNewLargest ? split.buyerPaysSilver : prevLargestSilver),
          largestSaleSellerNameAr: isNewLargest
            ? live.sellerNameAr
            : sanitizeDisplayText(
                prevStats?.largestSaleSellerNameAr, live.sellerNameAr,
                MAX_KINGDOM_NAME_LENGTH
              ),
          updatedAt: nowMs,
          lastReceiptId: receipt.id,
        };
        const remainingQty = live.qty - boughtQty;
        return {
          fields: receiptFields({
            resource: live.resource, qty: boughtQty,
            amountSilver: split.buyerPaysSilver, listingId: params.listingId,
            sellerUid: live.sellerUid, unitPriceSilver: live.unitPriceSilver,
            totalSilver, sellerGetsSilver: split.sellerGetsSilver,
            palaceGetsSilver: split.palaceGetsSilver, allied, worldDay,
          }),
          extra: { sellerNameAr: live.sellerNameAr },
          apply: (t) => {
            t.update(listingRef, {
              qty: Math.max(0, remainingQty),
              lastReceiptId: receipt.id,
            });
            t.set(claimRef, nextClaim);
            if (nextPalace) t.set(palaceRef, nextPalace);
            t.set(statsRef, nextStats);
            t.set(buyerLedger.ref, nextBuyerLedger);
            t.set(sellerLedger.ref, nextSellerLedger);
            if (nextEscrow) t.set(sellerEscrow.ref, nextEscrow);
          },
        };
      },
    });
    const r = out.receipt;
    return {
      ok: true,
      resource: r.resource as TradedResourceKey,
      boughtQty: r.qty,
      unitPriceSilver: r.unitPriceSilver,
      buyerPaysSilver: r.amountSilver,
      sellerGetsSilver: r.sellerGetsSilver,
      palaceGetsSilver: r.palaceGetsSilver,
      unitPrice: r.unitPriceSilver,
      buyerPays: r.amountSilver,
      sellerGets: r.sellerGetsSilver,
      palaceGets: r.palaceGetsSilver,
      allied: r.allied,
      sellerNameAr: out.extra?.sellerNameAr ?? 'مملكة مجاورة',
      sellerUid: r.sellerUid ?? undefined,
      receiptId: r.id,
      alreadyApplied: out.alreadyApplied,
    };
  } catch (err) {
    const code = err instanceof Error ? err.message : '';
    if (code === 'LISTING_GONE' || code === 'LISTING_EXPIRED') {
      return { ok: false, errorAr: 'العرض لم يعد متاحاً' };
    }
    if (code === 'EMBASSY_ONLY') {
      return { ok: false, errorAr: 'هذا العرض مخصص لحلفاء السفارات فقط' };
    }
    if (code === 'SELF_BUY') {
      return { ok: false, errorAr: 'لا يمكنك شراء عرضك أنت' };
    }
    if (code === 'INSUFFICIENT_WALLET') {
      return {
        ok: false,
        errorAr:
          'رصيد محفظة السوق الحالي لا يكفي — أودع فضة\nمن خزنتك ضمن حد اليوم 75 ذهب (عمولة إيداع\n5%) ثم اشترِ',
      };
    }
    if (code === 'LISTING_UNBACKED') {
      return { ok: false, errorAr: 'تعذر الشراء: مخزون هذا العرض غير مضمون في السوق' };
    }
    if (code === 'CORRUPT_MONEY_DOC' || code === 'CORRUPT_RECEIPT') {
      return { ok: false, errorAr: 'تعذر الشراء: سجل مالي في السوق غير مقروء —\nلم يُخصم شيء' };
    }
    return { ok: false, errorAr: 'تعذر إتمام عملية الشراء' };
  }
}

export interface CollectClaimsResult {
  ok: boolean;
  collectedSilver: number;
  claimUpdatedAt: number;
  receiptId?: string;
  collectReceiptId?: string;
  alreadyApplied?: boolean;
  errorAr?: string;
}

/**
 * Collect sale proceeds exactly once, in two receipted steps:
 * claim -> proven wallet (collect receipt; claim zeroed in the same
 * tx), then wallet -> treasury (withdraw receipt; local credit
 * applies once under its id). An interruption between the steps
 * leaves the silver in the wallet — visible and recoverable, never
 * vanished. A retry with the same key returns the same receipts.
 */
export async function collectClaims(
  uid: string,
  idempotencyKey?: string
): Promise<CollectClaimsResult> {
  if (!isOnlineWorldEnabled() || !uid) {
    return { ok: false, collectedSilver: 0, claimUpdatedAt: 0 };
  }
  const key = keyOrNew(idempotencyKey);
  try {
    let collectReceipt: MarketReceipt | null = null;
    try {
      const out = await executeReceiptTx({
        kind: 'collect',
        actorUid: uid,
        idempotencyKey: key,
        build: async (tx, db, nowMs) => {
          const claimRef = await docRef(db, 'marketClaims', uid);
          const claimSnap = await tx.get(claimRef);
          const pendingSilver = claimSnap.exists()
            ? claimPendingSilver(claimSnap.data())
            : 0;
          if (pendingSilver === null) throw new Error('CORRUPT_MONEY_DOC');
          if (pendingSilver <= 0) throw new Error('NOTHING_TO_COLLECT');
          const { ref: ledgerRef, ledger } = await readLedger(tx, db, uid);
          const receipt: MarketReceipt = {
            id: receiptDocId('collect', uid, key),
            kind: 'collect', actorUid: uid, idempotencyKey: key,
            resource: null, qty: 0, amountSilver: pendingSilver,
            listingId: null, sellerUid: null, unitPriceSilver: 0,
            totalSilver: 0, sellerGetsSilver: 0, palaceGetsSilver: 0,
            allied: false, worldDay: getWorldEpochDay(), createdAtMs: nowMs,
          };
          const nextLedger = applyReceiptToLedger(ledger, receipt, nowMs);
          if (!nextLedger) throw new Error('CORRUPT_MONEY_DOC');
          return {
            fields: receiptFields({ amountSilver: pendingSilver }),
            extra: null,
            apply: (t) => {
              t.set(claimRef, {
                uid, ...encodeClaimMoney(0), updatedAt: nowMs,
                lastReceiptId: receipt.id,
              } satisfies MarketClaimDoc);
              t.set(ledgerRef, nextLedger);
            },
          };
        },
      });
      collectReceipt = out.receipt;
    } catch (err) {
      if (!(err instanceof Error && err.message === 'NOTHING_TO_COLLECT')) {
        throw err;
      }
    }
    // Withdraw exactly what was collected; if the claim was already
    // collected in an interrupted earlier attempt, withdraw the
    // wallet balance that attempt left behind.
    const amount =
      collectReceipt?.amountSilver ?? (await fetchMarketWalletSilver(uid));
    if (amount <= 0) {
      return { ok: true, collectedSilver: 0, claimUpdatedAt: 0 };
    }
    const w = await withdrawMarketSilver({
      uid,
      amountSilver: amount,
      idempotencyKey: `${key.slice(0, 60)}_w`,
    });
    if (!w.ok || !w.receiptId) {
      return {
        ok: false,
        collectedSilver: 0,
        claimUpdatedAt: 0,
        collectReceiptId: collectReceipt?.id,
        errorAr:
          'وصلت مستحقاتك إلى محفظة السوق لكن تعذر سحبها للخزينة\n— حاول التحصيل مجددًا ولن تضيع',
      };
    }
    return {
      ok: true,
      collectedSilver: w.amountSilver ?? amount,
      claimUpdatedAt: Date.now(),
      receiptId: w.receiptId,
      collectReceiptId: collectReceipt?.id,
      alreadyApplied: w.alreadyApplied,
    };
  } catch (err) {
    return {
      ok: false,
      collectedSilver: 0,
      claimUpdatedAt: 0,
      errorAr:
        err instanceof Error && err.message === 'CORRUPT_MONEY_DOC'
          ? 'ما قدرناش نحصّل: السجل مش مقروء — ما اتغيرش حاجة'
          : 'تعذر تحصيل المستحقات',
    };
  }
}

const FOOD_RESOURCES: readonly FoodResourceKey[] = [
  'fish', 'crops', 'wheat', 'fruit', 'lamb', 'beef', 'bread',
];

/**
 * Online citizen living-demand import: buy through the receipted
 * transaction from the already-proven wallet. While market ingress
 * is closed (AUD-01) no citizen budget is deposited, so an import
 * that would need a fresh deposit simply does not happen. The
 * caller persists the idempotency key
 * across retries; derived deposit/buy keys keep the pair atomic in
 * effect — a retry never imports or pays twice.
 */
export async function executeOnlineCitizenFoodImport(params: {
  buyerUid: string;
  myReputation: number;
  neededUnits: number;
  availableCitizenImportSilver: number;
  currentWorldDay?: number;
  idempotencyKey?: string;
}): Promise<{
  boughtQty: number;
  buyerPaysSilver: number;
  sellerNameAr?: string;
  receiptId?: string;
  depositReceiptId?: string;
  alreadyApplied?: boolean;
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

  const key = keyOrNew(params.idempotencyKey);
  const budget = buyQty * chosen.unitPriceSilver;
  const wallet = await fetchMarketWalletSilver(params.buyerUid);
  let depositReceiptId: string | undefined;
  if (wallet < budget) {
    // Gross-up: the wallet is credited net 95%, so deposit enough
    // gross for the net to cover the shortfall (cap still applies).
    const dep = await depositMarketSilver({
      uid: params.buyerUid,
      amountSilver: depositGrossForNet(budget - wallet),
      idempotencyKey: `${key.slice(0, 60)}_d`,
    });
    if (!dep.ok) return { boughtQty: 0, buyerPaysSilver: 0 };
    depositReceiptId = dep.receiptId;
  }
  const res = await buyListing({
    buyerUid: params.buyerUid,
    listingId: chosen.id,
    qty: buyQty,
    availableSilver: params.availableCitizenImportSilver,
    currentWorldDay: worldDay,
    idempotencyKey: key,
  });
  if (!res.ok || !res.boughtQty || !res.buyerPaysSilver) {
    return { boughtQty: 0, buyerPaysSilver: 0, depositReceiptId };
  }
  return {
    boughtQty: res.boughtQty,
    buyerPaysSilver: res.buyerPaysSilver,
    sellerNameAr: res.sellerNameAr,
    receiptId: res.receiptId,
    depositReceiptId,
    alreadyApplied: res.alreadyApplied,
  };
}
