/**
 * V3.76 — Live bourse + broker (سمسار/محل وسيط) microstructure.
 *
 * Owner ruling (2026-12-12): the bourse moves in the SAME SECOND a real
 * trade happens — it never waits for tomorrow or the month. People and
 * shops buy wheat from farmers and sell it to the mill; the mill sells
 * to shops; shops to bakeries; bakeries sell bread to shops; shops sell
 * to people. Everything goes to the nearest shop/broker, who buys and
 * sells everything.
 *
 * Design laws kept from the existing economy (no break):
 *  - Silver prices, copper half-steps (roundToCopperStep), starting
 *    anchors in BASE_BUY_PRICES. No price cap by band: supply/demand may
 *    carry a price beyond its anchor (owner silver law 2026-12-08);
 *    only an anti-forgery sanity ceiling (anchor x20, min 400) and a
 *    0.5-silver floor remain, exactly as the daily rollover already had.
 *  - NO trading-volume cap and NO anti-monopoly ban (open bourse ruling
 *    2026-12-06): cornering executes in full; the price absorbs it via
 *    impact/slippage and the broker spread widens — that IS the risk.
 *  - Impact scale reuses the daily law's own calibration (30 net
 *    requests = 1 silver x difficulty x cover) but settles INSTANTLY:
 *    fractional pressure accumulates per good and the mid price ticks
 *    by copper steps in the same call the moment pressure crosses a
 *    step. A 1-unit trade records pressure and moves the broker quote
 *    at once; it does not ratchet a fake full copper step (the exact
 *    rounding-inflation the daily law was written to avoid).
 *  - Every trade can mint a hash-chained receipt (tamper-evident,
 *    replay-detectable). V3.91: the chain hash is SHA-256 and the
 *    receipt book carries AGGREGATED totals — a client hash alone
 *    (the old FNV-1a) is never the trust anchor; for the shared
 *    market that anchor is the permanent Firestore receipt +
 *    aggregated marketLedger (net/marketReceipts.ts, rules §17).
 *    Sync is BATCHED (one Firestore doc per flush, never a write
 *    per second) for Firebase Spark + phone battery; the local
 *    price/quote feel is instant, the cloud copy lags by design.
 */
import { BASE_BUY_PRICES } from './constants';
import { sha256Hex } from './saveIntegrity';
import { roundToCopperStep } from './silver';
import type { PriceMap, TradedResourceKey } from './types';

// ── Instant price impact ─────────────────────────────────────────────

export interface InstantTrade {
  resource: TradedResourceKey;
  /** Whole units actually traded (never clipped by a cap). */
  qty: number;
  /** demand = a buyer took stock out of the market; supply = a seller added it. */
  side: 'demand' | 'supply';
  /** Real stock available to the market at trade time (cover input). */
  stock: number;
  /** Optional daily demand rate for cover; absent = stock-only cover. */
  dailyDemand?: number;
  /** Explicit cover factor override (matched chain legs net at 1). */
  coverFactorOverride?: number;
}

export type LivePressure = Partial<Record<TradedResourceKey, number>>;

export interface InstantResult {
  prices: PriceMap;
  /** Fractional silver pressure carried to the next trade, per good. */
  pressure: LivePressure;
  /** Total units applied (proof nothing was capped away). */
  appliedQty: number;
  /** Goods whose mid price actually ticked in this call. */
  moved: TradedResourceKey[];
}

function difficultyFactor(resource: TradedResourceKey): number {
  return Math.max(0.7, Math.min(3, Math.sqrt(BASE_BUY_PRICES[resource] / 5)));
}

function coverFactor(trade: InstantTrade): number {
  if (typeof trade.coverFactorOverride === 'number') return trade.coverFactorOverride;
  const demand = trade.dailyDemand && trade.dailyDemand > 0 ? trade.dailyDemand : 30;
  const cover = Math.max(0, trade.stock) / demand;
  if (trade.side === 'demand') {
    if (cover < 0.5) return 1.5;
    if (cover < 1) return 1.3;
    if (cover < 2) return 1.15;
    if (cover > 7) return 0.7;
    return 1;
  }
  if (cover > 7) return 1.25;
  if (cover > 4) return 1.1;
  if (cover < 2) return 0.7;
  return 1;
}

/**
 * Apply real trades to the mid prices NOW. Pure; O(trades). The same
 * net-demand arithmetic as rolloverBoursePrices, settled per second
 * instead of per day — callers must not ALSO feed these units into the
 * daily bought/sold volumes, or the move would count twice.
 */
export function applyInstantTrades(
  prices: PriceMap,
  pressureIn: LivePressure,
  trades: readonly InstantTrade[]
): InstantResult {
  const next: PriceMap = { ...prices };
  const pressure: LivePressure = { ...pressureIn };
  const moved: TradedResourceKey[] = [];
  let appliedQty = 0;
  for (const trade of trades) {
    const qty = Math.max(0, Math.floor(trade.qty));
    if (qty <= 0) continue;
    appliedQty += qty;
    const sign = trade.side === 'demand' ? 1 : -1;
    // V3.109 measured seed11: once carrier routes opened, chain legs
    // trade thousands of units a month and the undamped additive step
    // (calibrated for 30 citizen requests/day) drove seeds 6->400 and
    // flax 12->400 silver — the treasury was drained 5211->339 gold
    // buying flax at the ceiling, then flax crashed to 1. Two real
    // market forces bound it without a price cap: (1) impact damping —
    // the further price already sits from its anchor in the trade's
    // direction, the less each further unit moves it (substitution /
    // refusal); (2) cover equilibrium pull — price is drawn toward
    // anchor x scarcity(stock cover), so persistent surplus eases it
    // back and genuine scarcity holds it up. A cornering trade still
    // moves price hard in the same second; volume is never clipped.
    const anchor0 = BASE_BUY_PRICES[trade.resource];
    const before0 = next[trade.resource] ?? anchor0;
    const deviation = Math.max(0, sign * (before0 / anchor0 - 1));
    const impact =
      sign * (qty / 30) * difficultyFactor(trade.resource) * coverFactor(trade)
      / ((1 + deviation) * (1 + deviation));
    const demandRate = trade.dailyDemand && trade.dailyDemand > 0 ? trade.dailyDemand : 30;
    const cover = Math.max(0, trade.stock) / demandRate;
    const equilibrium = anchor0 * Math.max(0.2, Math.min(2.67, 1.6 / (0.6 + cover)));
    const pull = (equilibrium - before0) * Math.min(1, qty / 600);
    const raw = impact + pull;
    const acc = (pressure[trade.resource] ?? 0) + raw;
    // Emit whole copper steps only; keep the remainder as pressure.
    const steps = Math.trunc(acc * 2) / 2;
    pressure[trade.resource] = acc - steps;
    if (steps !== 0) {
      const anchor = BASE_BUY_PRICES[trade.resource];
      const ceiling = Math.max(anchor * 20, 400); // anti-forgery sanity, not a market cap
      const before = next[trade.resource] ?? anchor;
      const after = Math.max(0.5, Math.min(ceiling, roundToCopperStep(before + steps)));
      if (after !== before) {
        next[trade.resource] = after;
        if (!moved.includes(trade.resource)) moved.push(trade.resource);
      }
    }
  }
  return { prices: next, pressure, appliedQty, moved };
}

// ── Broker (shop/سمسار) quote ────────────────────────────────────────

export interface BrokerQuoteInput {
  resource: TradedResourceKey;
  /** Live mid price (silver). */
  midSilver: number;
  /** Broker's real stock of this good. */
  stock: number;
  /** Broker's storage capacity for this good. */
  capacity: number;
  /** Broker's liquid cash (silver) available to buy with. */
  cashSilver: number;
  /** 0..100 — a trusted broker earns a narrower spread. */
  reputation: number;
  /** Other brokers within reach; 0 = monopoly (allowed, wider spread). */
  competitors: number;
}

export interface BrokerQuote {
  /** What the broker pays a seller, per unit (silver). */
  bidSilver: number;
  /** What a buyer pays the broker, per unit (silver). */
  askSilver: number;
  /** Units the broker can actually buy now (cash + room bound). */
  maxBuyQty: number;
  /** Units the broker can actually sell now (its real stock). */
  maxSellQty: number;
  /** Half-spread fraction actually charged (margin + risk). */
  halfSpread: number;
}

/** Shelf life in game days (1 day = 3600 ticks) — spoilage risk input. */
export const SHELF_LIFE_DAYS: Partial<Record<TradedResourceKey, number>> = {
  bread: 3, fish: 2, lamb: 3, beef: 3, fruit: 7, dates: 180, honey: 730, tea: 365, wool: 730, brick: 3650, glass: 3650, coal: 3650, steel: 3650, rubber: 730, gears: 3650, crops: 14,
  flour: 30, wheat: 90, cotton: 120, flax: 120, cloth: 365,
  clothes: 730, hide: 14, leather: 365, shoes: 730, wood: 730,
  stone: 3650, iron: 3650, copper: 3650, goldOre: 3650, gem: 3650,
  tools: 730, jewelry: 3650, oil: 180, water: 7, seeds: 180,
};

export function brokerQuote(input: BrokerQuoteInput): BrokerQuote {
  const mid = Math.max(0.5, input.midSilver);
  const capacity = Math.max(1, input.capacity);
  const fill = Math.max(0, Math.min(1, input.stock / capacity));
  // Margin: base 6% half-spread, narrowed by competition + reputation,
  // widened by spoilage risk (short shelf life) and by monopoly.
  const shelf = SHELF_LIFE_DAYS[input.resource] ?? 90;
  const risk = shelf <= 3 ? 0.05 : shelf <= 14 ? 0.03 : shelf <= 30 ? 0.015 : 0.005;
  const competition = Math.min(0.04, Math.max(0, input.competitors) * 0.01);
  const trust = Math.max(0, Math.min(100, input.reputation)) / 100;
  const halfSpread = Math.max(
    0.01,
    0.06 + risk - competition - trust * 0.02 + (input.competitors === 0 ? 0.02 : 0)
  );
  // Inventory skew: scarce stock -> bid up (attract sellers) and ask up
  // (ration what is left); a glut -> bid down, ask down (clear it).
  const skew = (0.5 - fill) * 0.3; // +15% empty .. -15% full
  const centre = mid * (1 + skew);
  const bid = Math.max(0.5, roundToCopperStep(centre * (1 - halfSpread)));
  let ask = Math.max(0.5, roundToCopperStep(centre * (1 + halfSpread)));
  if (ask <= bid) ask = bid + 0.5; // a real margin, always
  const room = Math.max(0, capacity - Math.max(0, Math.floor(input.stock)));
  const affordable = bid > 0 ? Math.floor(Math.max(0, input.cashSilver) / bid) : 0;
  return {
    bidSilver: bid,
    askSilver: ask,
    maxBuyQty: Math.min(room, affordable),
    maxSellQty: Math.max(0, Math.floor(input.stock)),
    halfSpread,
  };
}

export interface BrokerCandidate {
  id: string;
  distanceCells: number;
  quote: BrokerQuote;
}

/** Transport cost per unit per cell (silver) — the carrier's wage share. */
export const TRANSPORT_SILVER_PER_CELL = 0.25;

/**
 * Nearest-broker choice by EFFECTIVE price (quote + transport), so
 * "everything goes to the nearest shop" is economic, not just geometric:
 * a far shop must beat the near one by more than the road costs.
 */
export function chooseBroker(
  candidates: readonly BrokerCandidate[],
  side: 'buy' | 'sell'
): BrokerCandidate | null {
  let best: BrokerCandidate | null = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const transport = Math.max(0, c.distanceCells) * TRANSPORT_SILVER_PER_CELL;
    // buy: lowest ask+road; sell: highest bid-road (negated for min).
    const score =
      side === 'buy' ? c.quote.askSilver + transport : -(c.quote.bidSilver - transport);
    if (score < bestScore || (score === bestScore && best && c.distanceCells < best.distanceCells)) {
      best = c;
      bestScore = score;
    }
  }
  return best;
}

// ── Receipts: SHA-256-chained, tamper-evident, replay-detectable ───

export interface TradeReceipt {
  id: string;
  seq: number;
  tick: number;
  resource: TradedResourceKey;
  qty: number;
  /** Total silver paid. */
  priceSilver: number;
  buyer: string;
  seller: string;
  prevHash: string;
  hash: string;
}

/** SHA-256 over the canonical receipt string (sync, phone-cheap).
 *  V3.91 replaces FNV-1a: a 64-bit non-cryptographic hash was
 *  forgeable by construction and must never stand alone as proof. */
export function receiptHash(r: Omit<TradeReceipt, 'hash'>): string {
  const s = [r.prevHash, r.id, r.seq, r.tick, r.resource, r.qty, r.priceSilver, r.buyer, r.seller].join('|');
  return sha256Hex(s);
}

/** Legacy FNV-1a, kept ONLY to verify pre-V3.91 receipt chains. */
export function legacyReceiptHash(r: Omit<TradeReceipt, 'hash'>): string {
  const s = [r.prevHash, r.id, r.seq, r.tick, r.resource, r.qty, r.priceSilver, r.buyer, r.seller].join('|');
  let h = 0xcbf29ce484222325n;
  for (let i = 0; i < s.length; i++) {
    h ^= BigInt(s.charCodeAt(i));
    h = (h * 0x100000001b3n) & 0xffffffffffffffffn;
  }
  return h.toString(16).padStart(16, '0');
}

export function createReceipt(
  prev: TradeReceipt | null,
  fields: Omit<TradeReceipt, 'prevHash' | 'hash'>
): TradeReceipt {
  const base = { ...fields, prevHash: prev ? prev.hash : 'GENESIS' };
  return { ...base, hash: receiptHash(base) };
}

export function verifyReceiptChain(
  receipts: readonly TradeReceipt[]
): { ok: boolean; reasonAr: string } {
  const seenIds = new Set<string>();
  let prev: TradeReceipt | null = null;
  for (const r of receipts) {
    if (seenIds.has(r.id)) return { ok: false, reasonAr: `إيصال مكرر (إعادة تشغيل): ${r.id}` };
    seenIds.add(r.id);
    if (prev && r.seq !== prev.seq + 1) return { ok: false, reasonAr: `تسلسل مكسور عند ${r.id}` };
    if (r.prevHash !== (prev ? prev.hash : 'GENESIS'))
      return { ok: false, reasonAr: `رابط هاش مكسور عند ${r.id}` };
    if (receiptHash(r) !== r.hash && legacyReceiptHash(r) !== r.hash)
      return { ok: false, reasonAr: `إيصال مزوّر: ${r.id}` };
    prev = r;
  }
  return { ok: true, reasonAr: '' };
}

// ── Batched sync (Firebase Spark: never a write per second) ─────────

export const SYNC_FLUSH_MS = 60_000;
export const SYNC_FLUSH_RECEIPTS = 50;

export function shouldFlushSync(args: {
  pending: number;
  lastFlushMs: number;
  nowMs: number;
}): boolean {
  if (args.pending <= 0) return false;
  return args.pending >= SYNC_FLUSH_RECEIPTS || args.nowMs - args.lastFlushMs >= SYNC_FLUSH_MS;
}

export interface SyncBatch {
  docId: string;
  uid: string;
  fromSeq: number;
  toSeq: number;
  count: number;
  headHash: string;
  receipts: TradeReceipt[];
  updatedAt: number;
}

/** One Firestore document per flush; rules must enforce seq monotonicity. */
export function buildSyncBatch(
  uid: string,
  receipts: readonly TradeReceipt[],
  nowMs: number
): SyncBatch {
  const first = receipts[0];
  const last = receipts[receipts.length - 1];
  return {
    docId: `${uid}_${first?.seq ?? 0}_${last?.seq ?? 0}`,
    uid,
    fromSeq: first?.seq ?? 0,
    toSeq: last?.seq ?? 0,
    count: receipts.length,
    headHash: last?.hash ?? 'GENESIS',
    receipts: [...receipts],
    updatedAt: Math.trunc(nowMs),
  };
}

// ── Lots: shelf life, spoilage, quality ─────────────────────────────

export interface StockLot {
  qty: number;
  bornTick: number;
  /** 0..100 at birth; decays with age. */
  quality: number;
}

export const TICKS_PER_GAME_DAY = 3600;

export function ageLots(
  lots: readonly StockLot[],
  resource: TradedResourceKey,
  nowTick: number
): { lots: StockLot[]; spoiled: number } {
  const lifeTicks = (SHELF_LIFE_DAYS[resource] ?? 90) * TICKS_PER_GAME_DAY;
  const out: StockLot[] = [];
  let spoiled = 0;
  for (const lot of lots) {
    const age = Math.max(0, nowTick - lot.bornTick);
    if (age >= lifeTicks) {
      spoiled += Math.max(0, Math.floor(lot.qty));
      continue;
    }
    const quality = Math.max(1, Math.round(lot.quality * (1 - 0.5 * (age / lifeTicks))));
    out.push({ qty: lot.qty, bornTick: lot.bornTick, quality });
  }
  return { lots: out, spoiled };
}

/** Quality price factor: fresh 100 -> 1.0, tired 50 -> 0.85, poor -> 0.7. */
export function qualityPriceFactor(quality: number): number {
  const q = Math.max(0, Math.min(100, quality));
  return 0.7 + 0.3 * (q / 100);
}

// ── Future goods catalog (staged depth, not yet warehouse goods) ────
// Each entry is a designed chain link with a real producer and buyer;
// promoting one to a ResourceKey is its own version (warehouse, bourse
// anchor, save sanitize, UI) — never a silent half-good.

export interface FutureGood {
  id: string;
  nameAr: string;
  stage: 'raw' | 'intermediate' | 'final' | 'byproduct';
  producerAr: string;
  buyerAr: string;
  inputsAr: string;
  shelfLifeDays: number;
}

export const FUTURE_GOODS_CATALOG: readonly FutureGood[] = [
  { id: 'bran', nameAr: 'نخالة', stage: 'byproduct', producerAr: 'الطاحونة (جانبي طحن القمح)', buyerAr: 'المرعى/المحل', inputsAr: 'قمح', shelfLifeDays: 30 },
  { id: 'semolina', nameAr: 'سميد', stage: 'intermediate', producerAr: 'الطاحونة', buyerAr: 'المحل ثم صانع الحلويات', inputsAr: 'قمح صلب', shelfLifeDays: 60 },
  { id: 'dough', nameAr: 'عجين', stage: 'intermediate', producerAr: 'المخبز/المحل', buyerAr: 'المخبز/المطعم', inputsAr: 'دقيق+ماء+خميرة', shelfLifeDays: 1 },
  { id: 'yeast', nameAr: 'خميرة', stage: 'intermediate', producerAr: 'المخبز (تخمير)', buyerAr: 'المخابز/المحل', inputsAr: 'دقيق+سكر', shelfLifeDays: 7 },
  { id: 'pasta', nameAr: 'مكرونة', stage: 'final', producerAr: 'ورشة مكرونة', buyerAr: 'المحل ثم الناس', inputsAr: 'سميد+ماء', shelfLifeDays: 180 },
  { id: 'milk', nameAr: 'حليب', stage: 'raw', producerAr: 'المرعى (بقر)', buyerAr: 'المحل ثم الجبّان', inputsAr: 'علف/نخالة', shelfLifeDays: 2 },
  { id: 'cheese', nameAr: 'جبن', stage: 'final', producerAr: 'الجبّان', buyerAr: 'المحل ثم الناس', inputsAr: 'حليب+ملح', shelfLifeDays: 30 },
  { id: 'eggs', nameAr: 'بيض', stage: 'raw', producerAr: 'حظيرة دواجن', buyerAr: 'المحل/المخبز', inputsAr: 'حبوب', shelfLifeDays: 14 },
  { id: 'honey', nameAr: 'عسل', stage: 'final', producerAr: 'المنحل', buyerAr: 'المحل ثم الناس/العيادة', inputsAr: 'أزهار/حديقة', shelfLifeDays: 730 },
  { id: 'salt', nameAr: 'ملح', stage: 'raw', producerAr: 'ملّاحة بحرية', buyerAr: 'المحل/الجبّان/المخبز', inputsAr: 'ماء بحر+شمس', shelfLifeDays: 3650 },
  { id: 'sugar', nameAr: 'سكر', stage: 'intermediate', producerAr: 'معصرة قصب', buyerAr: 'المحل/الحلواني', inputsAr: 'قصب', shelfLifeDays: 365 },
  { id: 'olive_oil', nameAr: 'زيت زيتون', stage: 'final', producerAr: 'المعصرة', buyerAr: 'المحل ثم الناس', inputsAr: 'زيتون', shelfLifeDays: 365 },
  { id: 'charcoal', nameAr: 'فحم نباتي', stage: 'intermediate', producerAr: 'المفحمة', buyerAr: 'الحداد/المحل', inputsAr: 'خشب', shelfLifeDays: 730 },
  { id: 'glass', nameAr: 'زجاج', stage: 'intermediate', producerAr: 'مصنع زجاج', buyerAr: 'البنّاء/المحل', inputsAr: 'رمل+فحم', shelfLifeDays: 3650 },
  { id: 'coal', nameAr: 'فحم', stage: 'raw', producerAr: 'منجم فحم', buyerAr: 'فرن الصلب/المحل', inputsAr: 'أرض صخرية', shelfLifeDays: 3650 },
  { id: 'steel', nameAr: 'صلب', stage: 'intermediate', producerAr: 'فرن صلب', buyerAr: 'الحداد/المحل', inputsAr: 'حديد+فحم', shelfLifeDays: 3650 },
  { id: 'rubber', nameAr: 'مطاط', stage: 'raw', producerAr: 'بستان مطاط', buyerAr: 'ورشة أحذية/المحل', inputsAr: 'أشجار+ماء مضاعف', shelfLifeDays: 730 },
  { id: 'gears', nameAr: 'تروس', stage: 'intermediate', producerAr: 'ورشة تروس', buyerAr: 'منجرة/المحل', inputsAr: 'صلب+نحاس', shelfLifeDays: 3650 },
  { id: 'paper', nameAr: 'ورق', stage: 'intermediate', producerAr: 'الورّاق', buyerAr: 'المدرسة/المحل', inputsAr: 'كتان/خشب', shelfLifeDays: 730 },
  { id: 'soap', nameAr: 'صابون', stage: 'final', producerAr: 'المصبنة', buyerAr: 'المحل ثم الناس/العيادة', inputsAr: 'زيت+رماد', shelfLifeDays: 365 },
  { id: 'manure', nameAr: 'سماد عضوي', stage: 'byproduct', producerAr: 'المرعى (جانبي)', buyerAr: 'المزارع/المحل', inputsAr: 'روث الحيوان', shelfLifeDays: 60 },
  { id: 'cotton_seeds', nameAr: 'بذور قطن/كتان', stage: 'intermediate', producerAr: 'المحل ينتقيها من المحصول', buyerAr: 'مزارع القطن/الكتان', inputsAr: 'قطن/كتان مختار', shelfLifeDays: 180 },
];

// ── Chain registry: every chain traced to its origin, as DATA ───────
// Adding a good/stage/profession/building is a new registry entry, not
// an economy rewrite: the broker, instant bourse, lots and receipts
// above are good-agnostic. `originAr` traces each chain BEFORE its
// start (seed stock, fertilizer, water/irrigation, tools, land,
// labour, transport, storage, loss, quality, season).

export interface ChainNode {
  id: string;
  nameAr: string;
  stage: 'origin' | 'raw' | 'intermediate' | 'final' | 'byproduct' | 'service';
  producerAr: string;
  buildingAr: string;
  professionAr: string;
  inputs: Array<{ good: string; qty: number; alternatives?: string[] }>;
  byproducts: string[];
  /** Recycling loop this node feeds (e.g. wheat -> seed selection). */
  recyclesTo?: string;
  originAr: string;
  seasonAr: string;
  shelfLifeDays: number;
  /** Implemented in the live engine today, or designed/staged. */
  live: boolean;
  /** Fraction lost to spoilage/handling per cycle (0..1), declared. */
  lossRate?: number;
  labourAr?: string;
  energyAr?: string;
  transportAr?: string;
  storageAr?: string;
}

export const CHAIN_REGISTRY: readonly ChainNode[] = [
  { id: 'seeds', nameAr: 'بذور قمح', stage: 'origin', producerAr: 'المحل الوسيط ينتقيها من قمح حقيقي (1 قمح\n← 2 بذرة) أو مخزون تأسيسي', buildingAr: 'محل/سوق كبير', professionAr: 'سمسار/تاجر بذور', inputs: [{ good: 'wheat', qty: 0.5 }], byproducts: [], recyclesTo: 'wheat', originAr: 'بذور محفوظة من محصول سابق؛ قبلها قمح الموسم\nالماضي، وقبله بذور أقدم حتى مخزون التأسيس', seasonAr: 'تُشترى قبل موسم الزرع؛ طلبها يسبق الحصاد', shelfLifeDays: 180, live: true },
  { id: 'wheat', nameAr: 'قمح', stage: 'raw', producerAr: 'مزرعة قمح', buildingAr: 'مزرعة قمح', professionAr: 'فلاح', inputs: [{ good: 'seeds', qty: 1 }, { good: 'water', qty: 1, alternatives: ['rain'] }, { good: 'fertilizer', qty: 0, alternatives: ['manure', 'fallow'] }, { good: 'tools', qty: 0 }], byproducts: ['straw', 'bran'], recyclesTo: 'seeds', originAr: 'بذور من المحل + ماء/ري + أرض +\nعمالة + أدوات (معول/منجل) + موسم', seasonAr: 'زرع ثم نمو ثم حصاد؛ فاقد تخزين ونقل', shelfLifeDays: 90, live: true },
  { id: 'flour', nameAr: 'دقيق', stage: 'intermediate', producerAr: 'طاحونة', buildingAr: 'طاحونة', professionAr: 'طحّان', inputs: [{ good: 'wheat', qty: 1 }], byproducts: ['bran'], originAr: 'قمح من المحل الوسيط؛ حجر رحى وأدوات طحن', seasonAr: 'طوال العام ما دام القمح مخزنًا', shelfLifeDays: 30, live: true },
  { id: 'bread', nameAr: 'عيش/خبز', stage: 'final', producerAr: 'مخبز', buildingAr: 'مخبز', professionAr: 'خبّاز', inputs: [{ good: 'flour', qty: 0.5 }, { good: 'water', qty: 0.5 }, { good: 'yeast', qty: 0, alternatives: ['sourdough'] }, { good: 'salt', qty: 0 }, { good: 'fuel', qty: 0, alternatives: ['straw', 'charcoal'] }], byproducts: [], originAr: 'دقيق من المحل + ماء + خميرة/عجين مخمر + وقود فرن', seasonAr: 'يومي؛ صلاحية قصيرة وهالك سريع', shelfLifeDays: 3, live: true },
  { id: 'fertilizer', nameAr: 'سماد', stage: 'intermediate', producerAr: 'مرعى (روث) أو تسميد طبيعي', buildingAr: 'مرعى/مخزن سماد', professionAr: 'عامل مرعى', inputs: [{ good: 'manure', qty: 1, alternatives: ['fallow', 'legume_rotation'] }], byproducts: [], recyclesTo: 'wheat', originAr: 'روث حيوان يأكل علفًا/نخالة؛ حلقة إعادة تدوير كاملة', seasonAr: 'قبل الزرع', shelfLifeDays: 60, live: false },
  { id: 'water', nameAr: 'ماء/ري', stage: 'origin', producerAr: 'بئر/بحر/مطر', buildingAr: 'بئر', professionAr: 'سقّاء', inputs: [], byproducts: [], originAr: 'ماء جوفي أو سطحي؛ أصل لا يُصنع، يُنقل ويُخزن ويفقد بالتبخر', seasonAr: 'ندرة صيفية ترفع سعره', shelfLifeDays: 7, live: true },
  { id: 'cotton', nameAr: 'قطن', stage: 'raw', producerAr: 'مزرعة قطن', buildingAr: 'مزرعة قطن', professionAr: 'فلاح', inputs: [{ good: 'cotton_seeds', qty: 1 }, { good: 'water', qty: 1 }], byproducts: ['cottonseed_oil'], originAr: 'بذور قطن محفوظة + ري + أرض', seasonAr: 'موسمي', shelfLifeDays: 120, live: true },
  { id: 'cloth', nameAr: 'قماش', stage: 'intermediate', producerAr: 'نسّاج', buildingAr: 'ورشة نسيج', professionAr: 'نسّاج', inputs: [{ good: 'cotton', qty: 1, alternatives: ['flax'] }], byproducts: [], originAr: 'قطن أو كتان بديل عند الندرة', seasonAr: 'طوال العام', shelfLifeDays: 365, live: true },
  { id: 'clothes', nameAr: 'ملابس', stage: 'final', producerAr: 'مصنع ملابس', buildingAr: 'مصنع ملابس', professionAr: 'خياط', inputs: [{ good: 'cloth', qty: 1 }], byproducts: ['rags'], originAr: 'قماش من المحل + مقص/إبرة/أدوات', seasonAr: 'طلب موسمي (شتاء/صيف)', shelfLifeDays: 730, live: true },
  { id: 'hide', nameAr: 'جلد خام', stage: 'byproduct', producerAr: 'مرعى (ذبح)', buildingAr: 'مرعى', professionAr: 'راعٍ/جزّار', inputs: [{ good: 'crops', qty: 1, alternatives: ['bran', 'fodder'] }], byproducts: ['lamb', 'beef', 'manure'], originAr: 'حيوان يأكل علفًا؛ الجلد جانبي اللحم لا منتج مستقل', seasonAr: 'دورة تربية', shelfLifeDays: 14, live: true },
  { id: 'leather', nameAr: 'جلد مدبوغ', stage: 'intermediate', producerAr: 'مدبغة', buildingAr: 'مدبغة', professionAr: 'دبّاغ', inputs: [{ good: 'hide', qty: 1 }, { good: 'water', qty: 1 }], byproducts: [], originAr: 'جلد خام + ماء + مواد دباغة', seasonAr: 'طوال العام', shelfLifeDays: 365, live: true },
  { id: 'shoes', nameAr: 'أحذية', stage: 'final', producerAr: 'ورشة أحذية', buildingAr: 'ورشة أحذية', professionAr: 'إسكافي', inputs: [{ good: 'leather', qty: 1 }], byproducts: [], originAr: 'جلد من المحل + أدوات إسكافي', seasonAr: 'طوال العام', shelfLifeDays: 730, live: true },
  { id: 'iron', nameAr: 'حديد', stage: 'raw', producerAr: 'منجم حديد', buildingAr: 'منجم', professionAr: 'عامل منجم', inputs: [{ good: 'tools', qty: 0 }, { good: 'charcoal', qty: 0, alternatives: ['wood'] }], byproducts: ['slag'], originAr: 'خام في الأرض + عمالة + أدوات حفر + وقود صهر', seasonAr: 'طوال العام؛ ندرة ترفع سعر الأدوات', shelfLifeDays: 3650, live: true },
  { id: 'tools', nameAr: 'أدوات', stage: 'final', producerAr: 'حداد/نجار', buildingAr: 'حدادة/نجارة', professionAr: 'حداد/نجار', inputs: [{ good: 'iron', qty: 0.5, alternatives: ['wood'] }], byproducts: [], recyclesTo: 'iron', originAr: 'حديد أو خشب بديل؛ الأداة تخدم كل سلسلة ثم تُصلح وتُعاد', seasonAr: 'طلب يتبع الزرع والبناء', shelfLifeDays: 730, live: true },
  { id: 'seed_propagation', nameAr: 'إكثار البذور', stage: 'origin', producerAr: 'حقل إكثار عند فلاح/محل', buildingAr: 'حقل بذور', professionAr: 'منتج بذور', inputs: [{ good: 'seeds', qty: 1 }, { good: 'water', qty: 1 }, { good: 'fertilizer', qty: 0 }], byproducts: ['straw'], recyclesTo: 'seeds', originAr: 'قبل البذور: اختيار أفضل سنابل المحصول وإكثارها موسمًا كاملًا', seasonAr: 'موسم كامل قبل البيع للفلاحين', shelfLifeDays: 180, live: false, lossRate: 0.1, labourAr: 'فلاح + عمال حصاد', energyAr: 'شمس/ري', transportAr: 'لأقرب محل', storageAr: 'مخزن جاف' },
  { id: 'seed_sorting', nameAr: 'فرز البذور', stage: 'service', producerAr: 'المحل يفرز الحب السليم من التالف', buildingAr: 'محل/غربال', professionAr: 'سمسار/فرّاز', inputs: [{ good: 'wheat', qty: 0.5 }], byproducts: ['bran', 'broken_grain'], recyclesTo: 'seeds', originAr: 'قمح حقيقي؛ الفرز يرفع جودة الإنبات ويخفض الفاقد', seasonAr: 'بعد الحصاد وقبل الزرع', shelfLifeDays: 180, live: true, lossRate: 0.05, labourAr: 'عامل فرز', storageAr: 'أكياس معلّمة بالجودة' },
  { id: 'seed_drying', nameAr: 'تجفيف البذور', stage: 'service', producerAr: 'تجفيف شمسي/هوائي قبل التخزين', buildingAr: 'سطح تجفيف', professionAr: 'عامل تجفيف', inputs: [{ good: 'seeds', qty: 1 }], byproducts: [], originAr: 'بذور رطبة تتعفن؛ التجفيف شرط صلاحية', seasonAr: 'بعد الحصاد مباشرة', shelfLifeDays: 180, live: false, lossRate: 0.02, energyAr: 'شمس بديل عن وقود' },
  { id: 'seed_storage', nameAr: 'تخزين البذور', stage: 'service', producerAr: 'مخزن جاف مهوّى عند المحل', buildingAr: 'مخزن/صومعة', professionAr: 'أمين مخزن', inputs: [{ good: 'seeds', qty: 1 }, { good: 'sacks', qty: 0 }], byproducts: [], originAr: 'جودة البذرة تنخفض مع الرطوبة والزمن؛ الهالك معلن', seasonAr: 'بين الحصاد والزرع', shelfLifeDays: 180, live: false, lossRate: 0.03, storageAr: 'أكياس/صومعة، جودة تنخفض بالعمر' },
  { id: 'straw', nameAr: 'قش', stage: 'byproduct', producerAr: 'جانبي حصاد القمح', buildingAr: 'مزرعة قمح', professionAr: 'فلاح', inputs: [{ good: 'wheat', qty: 0 }], byproducts: [], recyclesTo: 'fertilizer', originAr: 'ساق القمح بعد الدراس؛ علف/فرشة/سماد/وقود', seasonAr: 'مع الحصاد', shelfLifeDays: 365, live: false, lossRate: 0.05 },
  { id: 'hay', nameAr: 'تبن/علف', stage: 'intermediate', producerAr: 'تجفيف قش/برسيم', buildingAr: 'مخزن علف', professionAr: 'علّاف', inputs: [{ good: 'straw', qty: 1, alternatives: ['bran', 'crops'] }], byproducts: [], recyclesTo: 'hide', originAr: 'علف المرعى؛ بدائل عند ندرة المحاصيل', seasonAr: 'يُخزن لندرة الشتاء', shelfLifeDays: 365, live: false },
  { id: 'bran', nameAr: 'نخالة', stage: 'byproduct', producerAr: 'جانبي طحن القمح', buildingAr: 'طاحونة', professionAr: 'طحّان', inputs: [{ good: 'wheat', qty: 0 }], byproducts: [], recyclesTo: 'hay', originAr: 'قشرة الحبة؛ علف غني يعيد للمرعى', seasonAr: 'مع كل طحن', shelfLifeDays: 30, live: false, lossRate: 0.02 },
  { id: 'manure', nameAr: 'روث', stage: 'byproduct', producerAr: 'جانبي المرعى', buildingAr: 'مرعى', professionAr: 'عامل مرعى', inputs: [{ good: 'hay', qty: 0 }], byproducts: [], recyclesTo: 'fertilizer', originAr: 'حيوان أكل علفًا/نخالة؛ حلقة مغلقة للمزرعة', seasonAr: 'طوال العام، يُجمع قبل الزرع', shelfLifeDays: 60, live: false },
  { id: 'salt', nameAr: 'ملح', stage: 'raw', producerAr: 'ملّاحة بحرية', buildingAr: 'ملّاحة', professionAr: 'ملّاح', inputs: [{ good: 'water', qty: 0 }], byproducts: [], originAr: 'ماء بحر وتبخير شمسي؛ للخبز والجبن والحفظ', seasonAr: 'صيف التبخير', shelfLifeDays: 3650, live: false, energyAr: 'شمس' },
  { id: 'yeast', nameAr: 'خميرة/عجين مخمر', stage: 'intermediate', producerAr: 'تخمير عند الخبّاز', buildingAr: 'مخبز', professionAr: 'خبّاز', inputs: [{ good: 'flour', qty: 0 }, { good: 'water', qty: 0 }], byproducts: [], recyclesTo: 'bread', originAr: 'خميرة حية تُغذى بالدقيق؛ بديلها عجين مخمر محفوظ', seasonAr: 'يومية؛ تموت بالإهمال', shelfLifeDays: 7, live: false, lossRate: 0.1 },
  { id: 'fuel', nameAr: 'وقود فرن', stage: 'intermediate', producerAr: 'حطب/فحم/قش مضغوط', buildingAr: 'مفحمة/غابة', professionAr: 'فحّام', inputs: [{ good: 'wood', qty: 1, alternatives: ['straw', 'charcoal'] }], byproducts: ['ash'], originAr: 'طاقة الخبز والطحن والصهر؛ بدائل عند ندرة الخشب', seasonAr: 'طلب شتوي أعلى', shelfLifeDays: 730, live: false, energyAr: 'احتراق' },
  { id: 'ash', nameAr: 'رماد', stage: 'byproduct', producerAr: 'جانبي حرق الوقود', buildingAr: 'فرن/مفحمة', professionAr: 'خبّاز/فحّام', inputs: [{ good: 'fuel', qty: 0 }], byproducts: [], recyclesTo: 'fertilizer', originAr: 'رماد غني بالبوتاس؛ سماد وصابون', seasonAr: 'مع كل حرق', shelfLifeDays: 730, live: false },
  { id: 'sacks', nameAr: 'أكياس', stage: 'intermediate', producerAr: 'نسّاج/خياط أكياس', buildingAr: 'ورشة نسيج', professionAr: 'نسّاج', inputs: [{ good: 'cloth', qty: 0, alternatives: ['flax'] }], byproducts: [], recyclesTo: 'seed_storage', originAr: 'تغليف النقل والتخزين؛ يُعاد استخدامها وتُصلح', seasonAr: 'طلب مع الحصاد', shelfLifeDays: 730, live: false, lossRate: 0.05 },
  { id: 'residues', nameAr: 'بقايا عضوية', stage: 'byproduct', producerAr: 'بقايا مطبخ/سوق/مخبز', buildingAr: 'محل/مطعم', professionAr: 'عامل نظافة/سماد', inputs: [], byproducts: [], recyclesTo: 'fertilizer', originAr: 'خبز بائت وبقايا خضار؛ علف أو كمبوست لا هالك صامت', seasonAr: 'يومية', shelfLifeDays: 7, live: false, lossRate: 0.2 },
  { id: 'land', nameAr: 'أرض', stage: 'origin', producerAr: 'قطعة أرض مملوكة/مستأجرة', buildingAr: 'مزرعة', professionAr: 'فلاح/مالك', inputs: [], byproducts: [], originAr: 'أصل كل زرع؛ خصوبتها تنخفض بلا سماد/إراحة وتتحسن بهما', seasonAr: 'إراحة دورية وتناوب محاصيل', shelfLifeDays: 0, live: true },
  { id: 'labour', nameAr: 'عمالة', stage: 'service', producerAr: 'مواطنون بأجر ومهارة', buildingAr: 'كل مبنى', professionAr: 'كل المهن', inputs: [{ good: 'bread', qty: 0 }], byproducts: [], originAr: 'الناس يأكلون ويسكنون ويتعلمون؛ الأجر من بيع المنتج', seasonAr: 'ذروة حصاد وزرع', shelfLifeDays: 0, live: true },
  { id: 'broker', nameAr: 'محل وسيط/سمسار', stage: 'service', producerAr: 'يشتري كل شيء ويبيع كل شيء بهامش ومخاطرة', buildingAr: 'محل/سوق كبير', professionAr: 'تاجر/سمسار', inputs: [{ good: 'cash', qty: 0 }, { good: 'transport', qty: 0 }], byproducts: [], originAr: 'فلوس في الإيد + مخزن + سمعة + نقل لأقرب\nمحل؛ بلا فلوس لا شراء', seasonAr: 'يخزن عبر المواسم ويتحمل الهالك وتقلب السعر', shelfLifeDays: 0, live: true },
];

/** Registry sanity: unique ids, every live input resolves or is a declared external (water/tools/cash/transport/fertilizer...). */
export function validateChainRegistry(
  registry: readonly ChainNode[] = CHAIN_REGISTRY
): { ok: boolean; problemsAr: string[] } {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const n of registry) {
    if (ids.has(n.id)) problems.push(`معرف مكرر: ${n.id}`);
    ids.add(n.id);
    if (!n.originAr) problems.push(`بلا أصل متتبع: ${n.id}`);
    if (!n.producerAr || !n.professionAr) problems.push(`بلا منتج/مهنة: ${n.id}`);
  }
  const external = new Set(['water', 'tools', 'cash', 'transport', 'fertilizer', 'yeast', 'cotton_seeds', 'crops', 'manure', 'charcoal', 'wood', 'flax', 'broken_grain', 'sourdough', 'rain', 'fallow', 'legume_rotation', 'fodder']);
  for (const n of registry) {
    for (const inp of n.inputs) {
      if (!ids.has(inp.good) && !external.has(inp.good)) problems.push(`مدخل مجهول ${inp.good} في ${n.id}`);
    }
    if (n.recyclesTo && !ids.has(n.recyclesTo)) problems.push(`حلقة تدوير مجهولة ${n.recyclesTo} في ${n.id}`);
  }
  return { ok: problems.length === 0, problemsAr: problems };
}

/**
 * Net matched chain legs before price impact. A unit travelling
 * farm->shop->mill is ONE matched flow, not two price shocks: counting
 * both legs ratchets prices (measured V3.76: flour 14->19.5 in two
 * days with zero net scarcity). Only the per-tick NET imbalance of a
 * good (shelf filling = supply, shelf draining = demand) moves the
 * mid; the broker quote still hears every leg instantly via its
 * inventory skew. Unmatched trades (king, retail) bypass netting.
 */
export function netInstantTrades(trades: readonly InstantTrade[]): InstantTrade[] {
  const net = new Map<TradedResourceKey, number>();
  // V3.109: carry the quantity-weighted real stock of the netted legs;
  // stock 0 read as permanent famine cover and pulled every chain
  // price toward its scarcity ceiling regardless of real shelves.
  const stockWeight = new Map<TradedResourceKey, { sum: number; qty: number }>();
  for (const t of trades) {
    const q = Math.max(0, Math.floor(t.qty));
    const signed = (t.side === 'demand' ? 1 : -1) * q;
    net.set(t.resource, (net.get(t.resource) ?? 0) + signed);
    const w = stockWeight.get(t.resource) ?? { sum: 0, qty: 0 };
    w.sum += Math.max(0, t.stock) * q;
    w.qty += q;
    stockWeight.set(t.resource, w);
  }
  const out: InstantTrade[] = [];
  for (const [resource, signed] of net) {
    if (signed === 0) continue;
    const w = stockWeight.get(resource);
    out.push({
      resource,
      qty: Math.abs(signed),
      side: signed > 0 ? 'demand' : 'supply',
      stock: w && w.qty > 0 ? Math.round(w.sum / w.qty) : 0,
      // Internal matched flow is a weaker signal than an open-market
      // trade: quarter weight, so a filling shelf eases the price
      // over days, not a same-day crash before retail demand arrives.
      coverFactorOverride: 0.25,
    });
  }
  return out;
}

// ── دفعة 0: Batch ledger — ownership/location/transport/consumption ─
// No unit exists without a batch; no consumption without deduction;
// unknown is null, never a fake zero (NoorBrain observer law).

export interface StockBatch {
  id: string;
  good: string;
  qty: number;
  quality: number; // 0..100 (germination for seed, freshness for food)
  owner: string;
  location: string; // building key, 'warehouse', or 'in-transit:<jobId>'
  bornTick: number;
  recipeVersion: number;
}

export class BatchLedger {
  private batches = new Map<string, StockBatch>();
  private created = 0;
  private consumed = 0;
  private spoiled = 0;

  create(batch: StockBatch, capacityAtLocation: number): { ok: boolean; reasonAr: string } {
    if (this.batches.has(batch.id)) return { ok: false, reasonAr: `دفعة مكررة: ${batch.id}` };
    if (!(batch.qty > 0)) return { ok: false, reasonAr: 'كمية غير موجبة' };
    const atLoc = this.qtyAt(batch.location, batch.good);
    if (atLoc !== null && atLoc + batch.qty > capacityAtLocation)
      return { ok: false, reasonAr: 'سعة الموقع ممتلئة' };
    this.batches.set(batch.id, { ...batch });
    this.created += batch.qty;
    return { ok: true, reasonAr: '' };
  }

  /** null = unknown batch (never reported as zero stock). */
  get(id: string): StockBatch | null {
    const b = this.batches.get(id);
    return b ? { ...b } : null;
  }

  qtyAt(location: string, good: string): number {
    let sum = 0;
    for (const b of this.batches.values())
      if (b.location === location && b.good === good) sum += b.qty;
    return sum;
  }

  transfer(id: string, toLocation: string, toOwner?: string): boolean {
    const b = this.batches.get(id);
    if (!b) return false;
    b.location = toLocation;
    if (toOwner) b.owner = toOwner;
    return true;
  }

  /** Consumption ALWAYS deducts; over-consumption is refused whole. */
  consume(id: string, qty: number): { ok: boolean; reasonAr: string } {
    const b = this.batches.get(id);
    if (!b) return { ok: false, reasonAr: `دفعة مجهولة: ${id}` };
    if (!(qty > 0) || qty > b.qty) return { ok: false, reasonAr: 'استهلاك أكبر من الدفعة' };
    b.qty -= qty;
    this.consumed += qty;
    if (b.qty === 0) this.batches.delete(id);
    return { ok: true, reasonAr: '' };
  }

  spoil(id: string, qty: number): boolean {
    const r = this.consume(id, qty);
    if (r.ok) { this.consumed -= qty; this.spoiled += qty; }
    return r.ok;
  }

  /** Conservation: created = on-hand + consumed + spoiled, always. */
  audit(): { ok: boolean; created: number; onHand: number; consumed: number; spoiled: number } {
    let onHand = 0;
    for (const b of this.batches.values()) onHand += b.qty;
    return {
      ok: this.created === onHand + this.consumed + this.spoiled,
      created: this.created, onHand, consumed: this.consumed, spoiled: this.spoiled,
    };
  }
}

// ── Market event + depth (same-second local settlement) ─────────────

export interface MarketEvent {
  tick: number;
  good: string;
  buyer: string;
  seller: string;
  qty: number;
  priceSilver: number;
  stockAfter: number;
  cashAfterSilver: number;
  reservedQty: number;
  inTransitQty: number;
  unmetDemandQty: number;
  quality: number;
  spoiledQty: number;
  receiptId: string;
}

export interface MarketDepth {
  bestBidSilver: number | null;
  bestAskSilver: number | null;
  lastPriceSilver: number | null;
  depthQty: number;
  liquiditySilver: number;
  /** Estimated slippage (silver/unit) for taking `qty` now. */
  slippageFor: (qty: number) => number;
}

export function marketDepth(
  quotes: readonly BrokerQuote[],
  lastPriceSilver: number | null
): MarketDepth {
  const bids = quotes.filter((q) => q.maxBuyQty > 0).map((q) => q.bidSilver);
  const asks = quotes.filter((q) => q.maxSellQty > 0).map((q) => q.askSilver);
  const depthQty = quotes.reduce((a, q) => a + q.maxSellQty, 0);
  const liquiditySilver = quotes.reduce((a, q) => a + q.maxBuyQty * q.bidSilver, 0);
  return {
    bestBidSilver: bids.length ? Math.max(...bids) : null,
    bestAskSilver: asks.length ? Math.min(...asks) : null,
    lastPriceSilver,
    depthQty,
    liquiditySilver,
    slippageFor: (qty: number) =>
      depthQty <= 0 ? Infinity : (Math.max(0, qty) / (depthQty + Math.max(0, qty))) * (lastPriceSilver ?? 0),
  };
}

// ── Broker as actor: refuse / speculate / credit ────────────────────

export interface BrokerDecisionInput {
  quote: BrokerQuote;
  qty: number;
  cashSilver: number;
  reputation: number;
  /** Expected price direction -1..1 from real signals (scarcity/season). */
  expectedMove: number;
  /** Credit the broker can extend (silver), from reputation + history. */
  creditLimitSilver: number;
}

export type BrokerDecision =
  | { action: 'buy'; qty: number; onCreditSilver: number; reasonAr: string }
  | { action: 'speculate'; qty: number; onCreditSilver: number; reasonAr: string }
  | { action: 'refuse'; qty: 0; onCreditSilver: 0; reasonAr: string };

export function brokerDecide(input: BrokerDecisionInput): BrokerDecision {
  const { quote, qty } = input;
  if (qty <= 0) return { action: 'refuse', qty: 0, onCreditSilver: 0, reasonAr: 'لا كمية' };
  if (quote.maxBuyQty <= 0)
    return { action: 'refuse', qty: 0, onCreditSilver: 0, reasonAr: 'لا فلوس أو لا مكان — يرفض بصدق' };
  const take = Math.min(qty, quote.maxBuyQty);
  const cost = take * quote.bidSilver;
  const cashPart = Math.min(cost, Math.max(0, input.cashSilver));
  const creditPart = cost - cashPart;
  if (creditPart > Math.max(0, input.creditLimitSilver))
    return { action: 'refuse', qty: 0, onCreditSilver: 0, reasonAr: 'يتجاوز حد الائتمان' };
  // Speculation is allowed and risky: stocking beyond immediate demand
  // when a real scarcity signal points up; spoilage/price fall is his loss.
  if (input.expectedMove > 0.3 && take >= qty)
    return { action: 'speculate', qty: take, onCreditSilver: creditPart, reasonAr: 'يخزن مضاربة على ندرة متوقعة بمخاطرته' };
  return { action: 'buy', qty: take, onCreditSilver: creditPart, reasonAr: creditPart > 0 ? 'شراء بجزء ائتماني' : 'شراء نقدي' };
}

/** Landed-cost choice: price + transport + wait + quality + trust + credit. */
export interface LandedCandidate extends BrokerCandidate {
  waitTicks?: number;
  quality?: number; // 0..100
  trust?: number; // 0..100
  creditSilver?: number;
}

export function chooseBrokerLanded(
  candidates: readonly LandedCandidate[],
  side: 'buy' | 'sell'
): LandedCandidate | null {
  let best: LandedCandidate | null = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const transport = Math.max(0, c.distanceCells) * TRANSPORT_SILVER_PER_CELL;
    const wait = Math.max(0, c.waitTicks ?? 0) * 0.01;
    const qualityPenalty = (100 - Math.max(0, Math.min(100, c.quality ?? 100))) * 0.02;
    const trustPenalty = (100 - Math.max(0, Math.min(100, c.trust ?? 50))) * 0.01;
    const creditBonus = Math.min(1, Math.max(0, c.creditSilver ?? 0) / 1000);
    const score = side === 'buy'
      ? c.quote.askSilver + transport + wait + qualityPenalty + trustPenalty - creditBonus
      : -(c.quote.bidSilver - transport - wait - qualityPenalty - trustPenalty + creditBonus);
    if (score < bestScore) { best = c; bestScore = score; }
  }
  return best;
}

// ── Recipe registry validation (anti creation-loop) ─────────────────

export interface RecipeDef {
  id: string;
  version: number;
  output: { good: string; qty: number };
  inputs: Array<{ good: string; qty: number; optional?: boolean; alternatives?: string[] }>;
  byproducts: Array<{ good: string; qty: number }>;
  labour: number;
  toolWear: number; // tools degrade per cycle
  lossRate: number;
  seasonAr: string;
  experienceAr: string;
}

export function validateRecipes(
  recipes: readonly RecipeDef[],
  knownGoods: ReadonlySet<string>
): { ok: boolean; problemsAr: string[] } {
  const problems: string[] = [];
  for (const r of recipes) {
    if (!knownGoods.has(r.output.good)) problems.push(`مخرج مجهول ${r.output.good} في ${r.id}`);
    let inputQty = 0;
    for (const inp of r.inputs) {
      if (!knownGoods.has(inp.good)) problems.push(`مدخل مجهول ${inp.good} في ${r.id}`);
      for (const alt of inp.alternatives ?? [])
        if (!knownGoods.has(alt)) problems.push(`بديل مجهول ${alt} في ${r.id}`);
      if (!inp.optional) inputQty += inp.qty;
    }
    const outQty = r.output.qty + r.byproducts.reduce((a, b) => a + b.qty, 0);
    // Creation loop guard: a recipe may not output more mass than its
    // required inputs plus declared growth (seed sowing is the named
    // exception: 1 seed + water + soil + season -> 3 wheat + straw).
    const growth = r.id === 'sow_wheat' || r.id === 'seed_propagation' || r.id === 'seed_selection'; // splitting 1 wheat unit into 2 seed units, mass conserved by unit definition
    if (!growth && outQty > inputQty + 0.001)
      problems.push(`حلقة خلق محتملة في ${r.id}: مخرج ${outQty} > مدخل ${inputQty}`);
    if (r.lossRate < 0 || r.lossRate >= 1) problems.push(`فقد غير صالح في ${r.id}`);
    if (r.version < 1) problems.push(`إصدار وصفة غير صالح في ${r.id}`);
  }
  return { ok: problems.length === 0, problemsAr: problems };
}

export const WHEAT_RECIPES: readonly RecipeDef[] = [
  { id: 'seed_selection', version: 1, output: { good: 'seeds', qty: 2 }, inputs: [{ good: 'wheat', qty: 1 }], byproducts: [{ good: 'bran', qty: 0 }], labour: 1, toolWear: 0.01, lossRate: 0.05, seasonAr: 'بعد الحصاد', experienceAr: 'فرّاز خبير يرفع الإنبات' },
  { id: 'sow_wheat', version: 1, output: { good: 'wheat', qty: 3 }, inputs: [{ good: 'seeds', qty: 1 }, { good: 'water', qty: 1 }, { good: 'fertilizer', qty: 0, optional: true, alternatives: ['manure'] }], byproducts: [{ good: 'straw', qty: 1 }], labour: 2, toolWear: 0.05, lossRate: 0.05, seasonAr: 'زرع/نمو/حصاد', experienceAr: 'فلاح خبير يقلل الفقد' },
  { id: 'mill_wheat', version: 1, output: { good: 'flour', qty: 1.7 }, inputs: [{ good: 'wheat', qty: 2 }], byproducts: [{ good: 'bran', qty: 0.3 }], labour: 1, toolWear: 0.03, lossRate: 0.02, seasonAr: 'طوال العام', experienceAr: 'طحّان خبير' },
  { id: 'bake_bread', version: 1, output: { good: 'bread', qty: 2 }, inputs: [{ good: 'flour', qty: 1 }, { good: 'water', qty: 1 }, { good: 'salt', qty: 0, optional: true }, { good: 'yeast', qty: 0, optional: true }, { good: 'fuel', qty: 0, optional: true, alternatives: ['straw'] }], byproducts: [{ good: 'ash', qty: 0 }], labour: 1, toolWear: 0.01, lossRate: 0.03, seasonAr: 'يومي', experienceAr: 'خبّاز خبير' },
];

// ── Germination + soil ───────────────────────────────────────────────

/** Seed quality is real: germination is the quality itself — quality
 *  0 germinates 0 (no free 40% floor), quality 100 germinates fully. */
export function germinationYieldFactor(seedQuality: number, soil: SoilState): number {
  const germ = Math.max(0, Math.min(100, seedQuality)) / 100;
  const fert = 0.6 + 0.4 * (soil.fertility / 100);
  const moist = soil.moisture < 20 ? 0.6 : soil.moisture > 90 ? 0.8 : 1;
  const salt = soil.salinity > 60 ? 0.7 : 1;
  return germ * fert * moist * salt;
}

export interface SoilState {
  fertility: number; // 0..100
  moisture: number;
  salinity: number;
  degradation: number;
}

/** One season of soil change: cropping degrades, manure/fallow restore. */
export function advanceSoil(
  soil: SoilState,
  action: 'crop' | 'crop_with_manure' | 'fallow' | 'reclaim'
): SoilState {
  const clamp = (v: number) => Math.max(0, Math.min(100, Math.round(v)));
  switch (action) {
    case 'crop':
      return { fertility: clamp(soil.fertility - 6), moisture: clamp(soil.moisture - 10), salinity: clamp(soil.salinity + 2), degradation: clamp(soil.degradation + 5) };
    case 'crop_with_manure':
      return { fertility: clamp(soil.fertility - 1), moisture: clamp(soil.moisture - 8), salinity: clamp(soil.salinity + 1), degradation: clamp(soil.degradation + 1) };
    case 'fallow':
      return { fertility: clamp(soil.fertility + 5), moisture: clamp(soil.moisture + 5), salinity: clamp(soil.salinity - 2), degradation: clamp(soil.degradation - 4) };
    case 'reclaim':
      return { fertility: clamp(soil.fertility + 3), moisture: clamp(soil.moisture + 3), salinity: clamp(soil.salinity - 10), degradation: clamp(soil.degradation - 10) };
  }
}
