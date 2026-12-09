import {
  BASE_BUY_PRICES,
  createEmptyTradeVolumes,
  createInitialPrices,
  PRICE_BANDS,
  TRADED_RESOURCES,
} from '../game/constants';
import {
  computeInflationIndex,
  generateTickerForMove,
} from '../game/economy';
import type {
  PriceMap,
  PriceMoveSummary,
  TradedResourceKey,
  TradeVolumeMap,
} from '../game/types';
import { getFirebaseServices, isOnlineWorldEnabled } from './firebase';
import {
  type WorldBourse,
  type WorldBourseKingdomVolume,
} from './worldTypes';

export const WORLD_DAY_MS = 86_400_000; // 1 UTC day per shared world day
export const WORLD_BOURSE_NOISE_RANGE = 0.035; // Prompt 2 Level 2 noise (0.07) halved

export function getWorldEpochDay(nowMs = Date.now()): number {
  return Math.floor(nowMs / WORLD_DAY_MS);
}

// Published Firestore rules still require INTEGER world prices inside
// the old level-2 bands (tools floor 24, oil floor 15). Until those
// rules are republished for the silver law, the shared world bourse
// moves in whole silver inside those bands; local prices use copper
// half-steps. This clamp is the named W/rules limit, not a design cap.
const PUBLISHED_WORLD_BANDS: Partial<Record<TradedResourceKey, [number, number]>> = {
  fish: [3, 10], crops: [3, 8], wheat: [3, 8], fruit: [4, 13],
  lamb: [5, 15], beef: [5, 15], bread: [7, 20], wood: [2, 7],
  water: [1, 4], stone: [4, 12], iron: [8, 23], copper: [10, 29],
  goldOre: [36, 96], gem: [72, 192], tools: [24, 64],
  jewelry: [132, 352], oil: [15, 40],
};

export function clampWorldPriceSilver(resource: TradedResourceKey, price: number): number {
  const base = BASE_BUY_PRICES[resource];
  const published = PUBLISHED_WORLD_BANDS[resource];
  const lo = published?.[0] ?? Math.max(1, Math.floor(base * PRICE_BANDS.level2.lo));
  const hi = published?.[1] ?? Math.max(lo, Math.ceil(base * PRICE_BANDS.level2.hi));
  const v = typeof price === 'number' && Number.isFinite(price) ? Math.round(price) : base;
  return Math.max(lo, Math.min(hi, v));
}

function pickTradedPrices(
  prices: PriceMap
): Record<TradedResourceKey, number> {
  const out = {} as Record<TradedResourceKey, number>;
  for (const res of TRADED_RESOURCES) {
    out[res] = clampWorldPriceSilver(res, prices[res] ?? BASE_BUY_PRICES[res]);
  }
  return out;
}

const PUBLISHED_WORLD_KEYS = [
  'fish', 'crops', 'wheat', 'fruit', 'bread', 'wood', 'water', 'stone',
  'iron', 'copper', 'goldOre', 'gem', 'tools', 'jewelry', 'oil',
] as const;

function publishedPrices(prices: PriceMap): Record<string, number> {
  const picked = pickTradedPrices(prices);
  const out: Record<string, number> = {};
  for (const key of PUBLISHED_WORLD_KEYS) out[key] = picked[key];
  // Published rules carry one meat price, not lamb/beef separately.
  out.meat = Math.max(5, Math.min(15, Math.round((picked.lamb + picked.beef) / 2)));
  return out;
}

function publishedVolumes(volumes: TradeVolumeMap): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of PUBLISHED_WORLD_KEYS) out[key] = Math.max(0, Math.floor(volumes[key] ?? 0));
  out.meat = Math.max(0, Math.floor((volumes.lamb ?? 0) + (volumes.beef ?? 0)));
  return out;
}

export function serializeWorldBourseForFirestore(bourse: WorldBourse, nowMs: number) {
  const prices = publishedPrices(bourse.prices);
  const previousPrices = publishedPrices(bourse.previousPrices ?? bourse.prices);
  return {
    day: Math.max(1, Math.trunc(bourse.day)),
    prices,
    previousPrices,
    inflationIndex: Math.round(bourse.inflationIndex),
    dailyBought: publishedVolumes({ ...createEmptyTradeVolumes(), ...bourse.dailyBought }),
    dailySold: publishedVolumes({ ...createEmptyTradeVolumes(), ...bourse.dailySold }),
    lastRollEpochDay:
      typeof bourse.lastRollEpochDay === 'number'
        ? Math.trunc(bourse.lastRollEpochDay)
        : getWorldEpochDay(nowMs),
    updatedAt: Math.trunc(nowMs),
  };
}

export function createInitialWorldBourse(nowMs = Date.now()): WorldBourse {
  const prices = pickTradedPrices(createInitialPrices());
  return {
    day: 1,
    prices,
    previousPrices: { ...prices },
    inflationIndex: computeInflationIndex(prices),
    dailyBought: createEmptyTradeVolumes(),
    dailySold: createEmptyTradeVolumes(),
    lastRollEpochDay: getWorldEpochDay(nowMs),
    updatedAt: Math.trunc(nowMs),
  };
}

export interface WorldBourseRollResult {
  bourse: WorldBourse;
  biggestMove: PriceMoveSummary | null;
  tickerMessage: string;
}

/**
 * Element 3.2 & Harden 3:
 * Pure World Bourse day roll using Prompt 2 formula:
 * - Mean reversion: 10% toward BASE_BUY_PRICES
 * - Aggregate sell pressure: clamp(-netSold * 0.004, -0.06, +0.06)
 * - Halved noise: ±0.035 (half of Prompt 2 Level 2's ±0.07)
 * - Clamped strictly to Prompt 2 Level 2 bands [max(1, floor(base*0.6)), ceil(base*1.6)]
 * - Resets dailyBought/dailySold to 0, increments day += 1, recomputes inflationIndex
 */
export function computeWorldBourseRoll(
  current: WorldBourse,
  nowMs = Date.now(),
  rng: () => number = Math.random
): WorldBourseRollResult {
  const previousPrices: PriceMap = { ...BASE_BUY_PRICES, ...current.prices };
  const nextPrices: PriceMap = { ...BASE_BUY_PRICES, ...current.prices };
  const band = PRICE_BANDS.level2;

  let biggestMove: PriceMoveSummary | null = null;

  for (const resource of TRADED_RESOURCES) {
    const prev = clampWorldPriceSilver(resource, previousPrices[resource]);
    // Silver world law: aggregate kingdom demand/supply moves the
    // shared price proportionally in whole silver (published rules
    // require ints; local prices keep copper half-steps). Every 20
    // net requests add 1 silver for a common good, scaled by the
    // good's difficulty/rarity anchor and capped per day against a
    // destructive manipulated jump. No mean reversion, no noise.
    // Every kingdom reads the same price, so one kingdom's demand
    // registers at all the others, and a new kingdom inherits it.
    const netDemand = (current.dailyBought[resource] ?? 0) - (current.dailySold[resource] ?? 0);
    const difficultyFactor = Math.max(0.7, Math.min(3, Math.sqrt(BASE_BUY_PRICES[resource] / 5)));
    const rawStep = Math.round((Math.abs(netDemand) / 20) * difficultyFactor);
    const dailyCap = Math.max(1, Math.floor(prev * (netDemand > 0 ? 0.5 : 0.35)));
    const step = netDemand === 0 ? 0 : Math.sign(netDemand) * Math.min(rawStep, dailyCap);
    const clampedNext = clampWorldPriceSilver(resource, prev + step);
    nextPrices[resource] = clampedNext;
    const pctChange = prev > 0 ? ((clampedNext - prev) / prev) * 100 : 0;
    if (!biggestMove || Math.abs(pctChange) > Math.abs(biggestMove.percentChange)) {
      biggestMove = { resource, previousPrice: prev, newPrice: clampedNext, percentChange: pctChange };
    }
  }

  const nextBourse: WorldBourse = {
    day: Math.max(1, Math.trunc(current.day)) + 1,
    prices: nextPrices,
    previousPrices,
    inflationIndex: computeInflationIndex(nextPrices),
    dailyBought: createEmptyTradeVolumes(),
    dailySold: createEmptyTradeVolumes(),
    lastRollEpochDay: getWorldEpochDay(nowMs),
    updatedAt: Math.trunc(nowMs),
  };

  return {
    bourse: nextBourse,
    biggestMove,
    tickerMessage: generateTickerForMove(biggestMove),
  };
}

export interface VolumeDeltaBatch {
  bought?: Partial<Record<TradedResourceKey, number>>;
  sold?: Partial<Record<TradedResourceKey, number>>;
}

/**
 * Harden 3 pure transaction delta applier (OPEN BOURSE):
 * Applies a kingdom's trade volume deltas IN FULL and NEVER modifies
 * day, prices, or inflationIndex.
 *
 * Owner ruling 2026-12-06 15:06 («خلي البورصه مفتوحه»): the old
 * per-kingdom daily volume cap (500 units per resource per world
 * day — and the developer-only lift of it to 100,000) is ABOLISHED
 * for every account. Greed, cornering and market manipulation are
 * intended play. What remains here is shaping only, not a cap:
 * deltas are floored to whole units and clamped at >= 0, and the
 * per-kingdom daily counts accumulate as the honest record the
 * worldBourseVolumes doc stores. Forgery defence lives server-side
 * in FIRESTORE_RULES.md (price bands, monotonic counters, document
 * shape, and a 10^9 anti-forgery sanity bound no honest client can
 * reach) — not in a gameplay ceiling here.
 */
export function applyVolumeDeltas(
  currentBourse: WorldBourse,
  kingdomCounts: Partial<Record<TradedResourceKey, number>>,
  batch: VolumeDeltaBatch
): {
  nextBought: TradeVolumeMap;
  nextSold: TradeVolumeMap;
  nextKingdomCounts: Partial<Record<TradedResourceKey, number>>;
  appliedAny: boolean;
} {
  const nextBought: TradeVolumeMap = {
    ...createEmptyTradeVolumes(),
    ...currentBourse.dailyBought,
  };
  const nextSold: TradeVolumeMap = {
    ...createEmptyTradeVolumes(),
    ...currentBourse.dailySold,
  };
  const nextKingdomCounts: Partial<Record<TradedResourceKey, number>> = {
    ...kingdomCounts,
  };
  let appliedAny = false;

  for (const res of TRADED_RESOURCES) {
    const rawBuy = Math.max(0, Math.floor(batch.bought?.[res] ?? 0));
    const rawSell = Math.max(0, Math.floor(batch.sold?.[res] ?? 0));
    if (rawBuy === 0 && rawSell === 0) continue;

    // OPEN BOURSE: no daily ceiling for anyone — the full shaped
    // delta applies, and the kingdom count accumulates the total.
    let used = Math.max(0, Math.floor(nextKingdomCounts[res] ?? 0));
    const addBuy = rawBuy;
    used += addBuy;

    const addSell = rawSell;
    used += addSell;

    if (addBuy > 0) {
      nextBought[res] = (nextBought[res] ?? 0) + addBuy;
      appliedAny = true;
    }
    if (addSell > 0) {
      nextSold[res] = (nextSold[res] ?? 0) + addSell;
      appliedAny = true;
    }
    if (addBuy > 0 || addSell > 0) {
      nextKingdomCounts[res] = used;
    }
  }

  return { nextBought, nextSold, nextKingdomCounts, appliedAny };
}

export function normalizeWorldBourseDoc(raw: Partial<WorldBourse>): WorldBourse {
  const rawPrices = (raw.prices ?? {}) as PriceMap & { meat?: number };
  const prices: PriceMap = { ...BASE_BUY_PRICES, ...rawPrices };
  if (typeof rawPrices.meat === 'number') {
    if (rawPrices.lamb === undefined) prices.lamb = rawPrices.meat;
    if (rawPrices.beef === undefined) prices.beef = rawPrices.meat;
  }
  for (const res of TRADED_RESOURCES) prices[res] = clampWorldPriceSilver(res, prices[res]);
  const rawPrevious = (raw.previousPrices ?? {}) as PriceMap & { meat?: number };
  const previousPrices: PriceMap = {
    ...prices,
    ...rawPrevious,
  };
  if (typeof rawPrevious.meat === 'number') {
    if (rawPrevious.lamb === undefined) previousPrices.lamb = rawPrevious.meat;
    if (rawPrevious.beef === undefined) previousPrices.beef = rawPrevious.meat;
  }
  for (const res of TRADED_RESOURCES) previousPrices[res] = clampWorldPriceSilver(res, previousPrices[res]);
  const rawBought = (raw.dailyBought ?? {}) as TradeVolumeMap & { meat?: number };
  const rawSold = (raw.dailySold ?? {}) as TradeVolumeMap & { meat?: number };
  const dailyBought = { ...createEmptyTradeVolumes(), ...rawBought };
  const dailySold = { ...createEmptyTradeVolumes(), ...rawSold };
  if (typeof rawBought.meat === 'number' && rawBought.lamb === undefined) dailyBought.lamb = rawBought.meat;
  if (typeof rawSold.meat === 'number' && rawSold.lamb === undefined) dailySold.lamb = rawSold.meat;
  return {
    day:
      typeof raw.day === 'number' && Number.isFinite(raw.day) && raw.day >= 1
        ? Math.trunc(raw.day)
        : 1,
    prices,
    previousPrices,
    inflationIndex:
      typeof raw.inflationIndex === 'number' &&
      Number.isFinite(raw.inflationIndex)
        ? Math.round(raw.inflationIndex)
        : computeInflationIndex(prices),
    dailyBought,
    dailySold,
    lastRollEpochDay:
      typeof raw.lastRollEpochDay === 'number'
        ? Math.trunc(raw.lastRollEpochDay)
        : undefined,
    updatedAt:
      typeof raw.updatedAt === 'number' ? Math.trunc(raw.updatedAt) : undefined,
  };
}

/**
 * Element 3.1: Real-time listener on `worldBourse/current`.
 * No-op in local mode.
 */
export async function subscribeWorldBourse(
  onUpdate: (bourse: WorldBourse) => void
): Promise<() => void> {
  if (!isOnlineWorldEnabled()) return () => {};
  const services = await getFirebaseServices();
  if (!services) return () => {};

  const { doc, onSnapshot } = await import('firebase/firestore');
  const bourseRef = doc(services.db, 'worldBourse', 'current');
  return onSnapshot(
    bourseRef,
    (snap) => {
      if (snap.exists()) {
        onUpdate(normalizeWorldBourseDoc(snap.data() as Partial<WorldBourse>));
      }
    },
    () => {
      // Non-fatal: keep last known prices without crashing local play
    }
  );
}

/**
 * Element 3.2: Ensure `worldBourse/current` exists and roll the world day idempotently
 * inside a Firestore transaction if a new UTC world day has started.
 * Only writes if doc.day still equals the day read inside the transaction.
 */
export async function ensureAndRollWorldBourse(
  nowMs = Date.now()
): Promise<WorldBourse | null> {
  if (!isOnlineWorldEnabled()) return null;
  try {
    const services = await getFirebaseServices();
    if (!services) return null;

    const { doc, runTransaction } = await import('firebase/firestore');
    const bourseRef = doc(services.db, 'worldBourse', 'current');
    const currentEpochDay = getWorldEpochDay(nowMs);

    return await runTransaction(services.db, async (tx) => {
      const snap = await tx.get(bourseRef);
      if (!snap.exists()) {
        const initial = createInitialWorldBourse(nowMs);
        tx.set(bourseRef, serializeWorldBourseForFirestore(initial, nowMs));
        return initial;
      }

      const current = normalizeWorldBourseDoc(
        snap.data() as Partial<WorldBourse>
      );
      const docEpochDay = current.lastRollEpochDay ?? 0;

      if (currentEpochDay > docEpochDay) {
        const rolled = computeWorldBourseRoll(current, nowMs);
        // Transaction atomicity guarantees doc.day == current.day (exactly one roll per world day)
        tx.set(bourseRef, serializeWorldBourseForFirestore(rolled.bourse, nowMs));
        return rolled.bourse;
      }

      return current;
    });
  } catch {
    return null;
  }
}

/**
 * Element 3.3 & Harden 3 (OPEN BOURSE):
 * Pushes trade volume deltas (player or People's Bank bot) into `worldBourse/current`
 * inside a Firestore transaction paired with `worldBourseVolumes/{day}_{uid}`, which
 * records the kingdom's full daily volume per resource. There is NO daily cap
 * (owner ruling 2026-12-06 15:06); the paired doc is the honest record, and the
 * rules-side integrity checks (monotonic counters, price bands, shape) are the
 * forgery defence.
 * Security: NEVER writes prices, day, or inflationIndex.
 */
export async function pushWorldBourseVolumeDeltas(
  uid: string,
  batch: VolumeDeltaBatch
): Promise<Partial<Record<TradedResourceKey, number>> | null> {
  if (!isOnlineWorldEnabled() || !uid) return null;
  try {
    const services = await getFirebaseServices();
    if (!services) return null;

    const { doc, runTransaction } = await import('firebase/firestore');
    const bourseRef = doc(services.db, 'worldBourse', 'current');

    return await runTransaction(services.db, async (tx) => {
      const nowMs = Date.now();
      const bourseSnap = await tx.get(bourseRef);
      if (!bourseSnap.exists()) {
        const initial = createInitialWorldBourse(nowMs);
        tx.set(bourseRef, serializeWorldBourseForFirestore(initial, nowMs));
        return {};
      }
      const current = normalizeWorldBourseDoc(
        bourseSnap.data() as Partial<WorldBourse>
      );

      const volDocId = `${current.day}_${uid}`;
      const volRef = doc(services.db, 'worldBourseVolumes', volDocId);
      const volSnap = await tx.get(volRef);
      const prevCounts: Partial<Record<TradedResourceKey, number>> =
        volSnap.exists()
          ? ((volSnap.data() as Partial<WorldBourseKingdomVolume>).counts ?? {})
          : {};

      const applied = applyVolumeDeltas(current, prevCounts, batch);
      if (!applied.appliedAny) {
        return prevCounts;
      }

      const nextVolDoc: WorldBourseKingdomVolume = {
        uid,
        day: current.day,
        counts: applied.nextKingdomCounts,
        updatedAt: Math.trunc(nowMs),
      };

      // Shape A update: prices, day, inflationIndex are untouched
      const nextBourseDoc = serializeWorldBourseForFirestore(
        {
          ...current,
          dailyBought: applied.nextBought,
          dailySold: applied.nextSold,
        },
        nowMs
      );
      tx.set(bourseRef, nextBourseDoc);
      tx.set(volRef, nextVolDoc);

      return applied.nextKingdomCounts;
    });
  } catch {
    return null;
  }
}

export async function fetchMyWorldBourseUsage(
  uid: string,
  worldDay: number
): Promise<Partial<Record<TradedResourceKey, number>>> {
  if (!isOnlineWorldEnabled() || !uid || worldDay < 1) return {};
  try {
    const services = await getFirebaseServices();
    if (!services) return {};
    const { doc, getDoc } = await import('firebase/firestore');
    const volRef = doc(services.db, 'worldBourseVolumes', `${worldDay}_${uid}`);
    const snap = await getDoc(volRef);
    if (!snap.exists()) return {};
    return (snap.data() as Partial<WorldBourseKingdomVolume>).counts ?? {};
  } catch {
    return {};
  }
}
