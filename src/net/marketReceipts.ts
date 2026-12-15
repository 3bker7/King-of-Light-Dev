// Noor Al-Shaab — shared-market receipts + aggregated ledger (V3.91).
//
// Defects fixed (owner market audit, 2026-12-12): a buy/collect had NO
// permanent receipt, so a network retry after a lost response could
// buy twice, and a collect whose response (or the app) died after the
// claim was zeroed lost the money forever. Ownership and buyer money
// were client-asserted: a listing needed no proven stock behind it
// and a buy needed no proven silver behind it.
//
// Law implemented here (pure half; firestore.rules §17 is the server
// half and must be published for enforcement — see FIRESTORE_RULES.md):
//  - Every market mutation mints ONE permanent, create-only receipt
//    doc `marketReceipts/{receiptId}` in the SAME transaction as the
//    money/stock movement. The receipt id embeds a client-chosen
//    idempotency key generated BEFORE the first attempt and persisted
//    by the caller, so any retry (lost response, reload, double tap)
//    re-reads the same receipt instead of executing twice.
//  - `marketLedger/{uid}` is the trusted AGGREGATED ledger: wallet
//    balance + lifetime totals, updated atomically with each receipt
//    and delta-checked by rules against that receipt. Trust comes
//    from server-enforced aggregates + permanent receipts, never
//    from a client hash (the local bourse book's FNV chain alone
//    proved nothing — see liveBourse.ts).
//  - Buyer money is proven inside the market: a buy debits the
//    buyer's ledger wallet, which is funded only by receipted
//    deposits / collected sale proceeds. Seller stock is proven the
//    same way: a listing debits `marketEscrow/{uid}_{resource}`
//    available qty into listed qty; cancel/expire moves it back;
//    a buy consumes listed qty. Real monopoly/cornering stays
//    allowed (no volume cap, no anti-monopoly rule); forgery —
//    unbacked stock, unbacked money, replay, split tampering — is
//    what rules reject.
//  - Honest boundary: the ORIGIN of a deposit (local treasury silver
//    / warehouse stock) is still client-asserted, because the local
//    simulation save is client-owned and Firestore rules cannot
//    audit it. Deposits are receipted, bounded and exactly-once
//    locally, and everything AFTER deposit is conserved by rules.

import type { TradedResourceKey } from '../game/types';
import { computeSaleSplitSilver } from './marketCurrency';

export type MarketReceiptKind =
  | 'depositSilver'
  | 'withdrawSilver'
  | 'depositStock'
  | 'withdrawStock'
  | 'list'
  | 'cancelList'
  | 'buy'
  | 'collect';

export interface MarketReceipt {
  /** Doc id: `${kind}_${actorUid}_${idempotencyKey}`. */
  id: string;
  kind: MarketReceiptKind;
  /** Who executed it (buyer for buy, seller for list/cancel, owner else). */
  actorUid: string;
  idempotencyKey: string;
  resource: TradedResourceKey | null;
  qty: number;
  /** Silver amount for money kinds; buyerPays for buy; 0 for stock kinds. */
  amountSilver: number;
  listingId: string | null;
  sellerUid: string | null;
  unitPriceSilver: number;
  totalSilver: number;
  sellerGetsSilver: number;
  palaceGetsSilver: number;
  allied: boolean;
  worldDay: number;
  createdAtMs: number;
}

const KEY_RE = /^[A-Za-z0-9_-]{8,64}$/;

export function isValidIdempotencyKey(key: unknown): key is string {
  return typeof key === 'string' && KEY_RE.test(key);
}

/** Random idempotency key; callers persist it BEFORE first attempt. */
export function newIdempotencyKey(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID().replace(/-/g, '');
  }
  let out = '';
  for (let i = 0; i < 32; i++) {
    out += Math.floor(Math.random() * 16).toString(16);
  }
  return out;
}

export function receiptDocId(
  kind: MarketReceiptKind,
  actorUid: string,
  idempotencyKey: string
): string {
  return `${kind}_${actorUid}_${idempotencyKey}`;
}

/** Deterministic listing id: a retried publish finds its own listing. */
export function listingDocId(sellerUid: string, idempotencyKey: string): string {
  return `lst_${sellerUid}_${idempotencyKey}`;
}

export function escrowDocId(uid: string, resource: TradedResourceKey): string {
  return `${uid}_${resource}`;
}

function isNonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

/**
 * Validate a stored receipt's internal conservation. A receipt that
 * fails this is forged/corrupt and must never be applied locally.
 * (Rules enforce the same equalities server-side at creation.)
 */
export function validateMarketReceipt(
  raw: Record<string, unknown> | null | undefined
): MarketReceipt | null {
  if (!raw || typeof raw !== 'object') return null;
  const kinds: MarketReceiptKind[] = [
    'depositSilver', 'withdrawSilver', 'depositStock', 'withdrawStock',
    'list', 'cancelList', 'buy', 'collect',
  ];
  if (!kinds.includes(raw.kind as MarketReceiptKind)) return null;
  const kind = raw.kind as MarketReceiptKind;
  if (typeof raw.actorUid !== 'string' || raw.actorUid.length === 0) return null;
  if (!isValidIdempotencyKey(raw.idempotencyKey)) return null;
  if (raw.id !== receiptDocId(kind, raw.actorUid, raw.idempotencyKey)) return null;
  for (const f of [
    'qty', 'amountSilver', 'unitPriceSilver', 'totalSilver',
    'sellerGetsSilver', 'palaceGetsSilver', 'worldDay', 'createdAtMs',
  ] as const) {
    if (!isNonNegInt(raw[f])) return null;
  }
  const r = raw as unknown as MarketReceipt;
  if (typeof r.allied !== 'boolean') return null;
  if (kind === 'buy') {
    if (!r.resource || !r.listingId || !r.sellerUid) return null;
    if (r.sellerUid === r.actorUid) return null; // no self-dealing
    if (r.qty < 1 || r.unitPriceSilver < 1) return null;
    if (r.totalSilver !== r.qty * r.unitPriceSilver) return null;
    const split = computeSaleSplitSilver(r.totalSilver, r.allied);
    if (r.amountSilver !== split.buyerPaysSilver) return null;
    if (r.sellerGetsSilver !== split.sellerGetsSilver) return null;
    if (r.palaceGetsSilver !== split.palaceGetsSilver) return null;
    if (r.amountSilver !== r.sellerGetsSilver + r.palaceGetsSilver) return null;
  } else if (kind === 'depositSilver') {
    // Capped ingress: gross 20..7500, exact 5% gate fee to palace.
    if (r.resource !== null || r.qty !== 0) return null;
    if (r.amountSilver < 20 || r.amountSilver > 7500) return null;
    if (r.totalSilver !== r.amountSilver || r.sellerGetsSilver !== 0) return null;
    if (r.palaceGetsSilver !== r.amountSilver - Math.floor((r.amountSilver * 95) / 100)) return null;
  } else if (kind === 'depositStock') {
    // Capped ingress: gross 20..240 units, fee units burned.
    if (!r.resource || r.qty < 20 || r.qty > 240) return null;
    if (r.amountSilver !== 0 || r.totalSilver !== 0 || r.sellerGetsSilver !== 0) return null;
    if (r.palaceGetsSilver !== r.qty - Math.floor((r.qty * 95) / 100)) return null;
  } else if (kind === 'withdrawSilver' || kind === 'collect') {
    if (r.amountSilver < 1) return null;
  } else {
    // stock kinds
    if (!r.resource || r.qty < 1) return null;
    if ((kind === 'list' || kind === 'cancelList') && !r.listingId) return null;
  }
  return r;
}

// ── Aggregated ledger ────────────────────────────────────────────────

export interface MarketLedger {
  uid: string;
  /** Proven market money: deposits + collects - buys - withdrawals. */
  walletSilver: number;
  depositCount: number;
  depositedSilver: number;
  withdrawCount: number;
  withdrawnSilver: number;
  buyCount: number;
  buySilver: number;
  sellCount: number;
  sellSilver: number;
  collectCount: number;
  collectedSilver: number;
  updatedAt: number;
  lastReceiptId: string;
}

export function zeroMarketLedger(uid: string): MarketLedger {
  return {
    uid,
    walletSilver: 0,
    depositCount: 0,
    depositedSilver: 0,
    withdrawCount: 0,
    withdrawnSilver: 0,
    buyCount: 0,
    buySilver: 0,
    sellCount: 0,
    sellSilver: 0,
    collectCount: 0,
    collectedSilver: 0,
    updatedAt: 0,
    lastReceiptId: '',
  };
}

export function normalizeMarketLedger(
  uid: string,
  raw: Record<string, unknown> | null | undefined
): MarketLedger | null {
  if (!raw) return zeroMarketLedger(uid);
  if (raw.uid !== uid) return null;
  const base = zeroMarketLedger(uid);
  for (const k of Object.keys(base) as Array<keyof MarketLedger>) {
    if (k === 'uid' || k === 'lastReceiptId') continue;
    if (!isNonNegInt(raw[k])) return null;
    (base[k] as number) = raw[k] as number;
  }
  if (typeof raw.lastReceiptId !== 'string') return null;
  base.lastReceiptId = raw.lastReceiptId;
  return base;
}

/**
 * Ledger transition for one receipt, from `uid`'s perspective.
 * Returns null when the receipt does not touch this uid's ledger or
 * would drive the wallet negative (unproven money — refused whole).
 */
export function applyReceiptToLedger(
  ledger: MarketLedger,
  receipt: MarketReceipt,
  nowMs: number
): MarketLedger | null {
  const next = { ...ledger, updatedAt: Math.trunc(nowMs), lastReceiptId: receipt.id };
  const isActor = receipt.actorUid === ledger.uid;
  switch (receipt.kind) {
    case 'depositSilver': {
      if (!isActor) return null;
      // Capped ingress (V3.284 rules / V3.285 client): receipt
      // amountSilver is GROSS, palaceGetsSilver is the exact 5%
      // gate fee, the wallet is credited NET only — mirroring
      // ledgerDeltaOk. A fee outside [0, gross] is corrupt.
      const net = receipt.amountSilver - receipt.palaceGetsSilver;
      if (net < 0 || receipt.palaceGetsSilver < 0) return null;
      next.walletSilver += net;
      next.depositCount += 1;
      next.depositedSilver += net;
      break;
    }
    case 'withdrawSilver':
      if (!isActor) return null;
      if (next.walletSilver < receipt.amountSilver) return null;
      next.walletSilver -= receipt.amountSilver;
      next.withdrawCount += 1;
      next.withdrawnSilver += receipt.amountSilver;
      break;
    case 'collect':
      if (!isActor) return null;
      next.walletSilver += receipt.amountSilver;
      next.collectCount += 1;
      next.collectedSilver += receipt.amountSilver;
      break;
    case 'buy':
      if (isActor) {
        if (next.walletSilver < receipt.amountSilver) return null;
        next.walletSilver -= receipt.amountSilver;
        next.buyCount += 1;
        next.buySilver += receipt.amountSilver;
      } else if (receipt.sellerUid === ledger.uid) {
        next.sellCount += 1;
        next.sellSilver += receipt.sellerGetsSilver;
      } else {
        return null;
      }
      break;
    default:
      return null; // stock kinds move escrow, not the money ledger
  }
  return next;
}

/** Conservation audit: wallet must equal its four proven flows. */
export function auditMarketLedger(ledger: MarketLedger): boolean {
  return (
    ledger.walletSilver ===
    ledger.depositedSilver +
      ledger.collectedSilver -
      ledger.buySilver -
      ledger.withdrawnSilver
  );
}

// ── Stock escrow ─────────────────────────────────────────────────────

export interface MarketEscrow {
  uid: string;
  resource: TradedResourceKey;
  /** Deposited, not listed — withdrawable to the warehouse. */
  availableQty: number;
  /** Backing open listings — only buy/cancel/expire may move it. */
  listedQty: number;
  updatedAt: number;
  lastReceiptId: string;
}

export function zeroMarketEscrow(
  uid: string,
  resource: TradedResourceKey
): MarketEscrow {
  return {
    uid, resource, availableQty: 0, listedQty: 0,
    updatedAt: 0, lastReceiptId: '',
  };
}

export function normalizeMarketEscrow(
  uid: string,
  resource: TradedResourceKey,
  raw: Record<string, unknown> | null | undefined
): MarketEscrow | null {
  if (!raw) return zeroMarketEscrow(uid, resource);
  if (raw.uid !== uid || raw.resource !== resource) return null;
  if (!isNonNegInt(raw.availableQty) || !isNonNegInt(raw.listedQty)) return null;
  if (!isNonNegInt(raw.updatedAt) || typeof raw.lastReceiptId !== 'string') return null;
  return {
    uid, resource,
    availableQty: raw.availableQty,
    listedQty: raw.listedQty,
    updatedAt: raw.updatedAt,
    lastReceiptId: raw.lastReceiptId,
  };
}

/**
 * Escrow transition for one receipt. Refuses whole (null) any move
 * beyond proven stock: listing unowned goods, withdrawing listed
 * goods, or a buy consuming more than the seller had listed.
 */
export function applyReceiptToEscrow(
  escrow: MarketEscrow,
  receipt: MarketReceipt,
  nowMs: number
): MarketEscrow | null {
  if (receipt.resource !== escrow.resource) return null;
  const next = { ...escrow, updatedAt: Math.trunc(nowMs), lastReceiptId: receipt.id };
  switch (receipt.kind) {
    case 'depositStock': {
      if (receipt.actorUid !== escrow.uid) return null;
      // Gross qty on the receipt, 5% fee units burned at the gate
      // (palaceGetsSilver carries fee units for this kind), escrow
      // available rises by NET only — mirroring escrowDeltaOk.
      const net = receipt.qty - receipt.palaceGetsSilver;
      if (net < 0 || receipt.palaceGetsSilver < 0) return null;
      next.availableQty += net;
      break;
    }
    case 'withdrawStock':
      if (receipt.actorUid !== escrow.uid) return null;
      if (next.availableQty < receipt.qty) return null;
      next.availableQty -= receipt.qty;
      break;
    case 'list':
      if (receipt.actorUid !== escrow.uid) return null;
      if (next.availableQty < receipt.qty) return null;
      next.availableQty -= receipt.qty;
      next.listedQty += receipt.qty;
      break;
    case 'cancelList':
      if (receipt.actorUid !== escrow.uid) return null;
      if (next.listedQty < receipt.qty) return null;
      next.listedQty -= receipt.qty;
      next.availableQty += receipt.qty;
      break;
    case 'buy':
      if (receipt.sellerUid !== escrow.uid) return null;
      if (next.listedQty < receipt.qty) return null;
      next.listedQty -= receipt.qty;
      break;
    default:
      return null;
  }
  return next;
}
