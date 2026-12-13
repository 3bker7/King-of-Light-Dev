/**
 * V3.93 — absence production, same equation as live play.
 *
 * Live play runs, every real second: non-chain production, then the
 * chain engine, then instant bourse impact from that second's real
 * chain trades. Absence now runs exactly that sequence for the whole
 * externally-bounded window (up to the declared 90 game days) — no
 * 12-hour production stop and no warehouse-teleport batch path.
 *
 * The only optimisation is event skipping, and it is conservative:
 * after a real tick, if warehouse, building stores, chain totals,
 * transport jobs, gold slice and prices are all unchanged, the next
 * possible change is bounded by the earliest production-cycle
 * completion or transport arrival. We jump only to just before that
 * event, advancing progress mirrors and the chain tick counter by
 * the same amount the skipped ticks would have. Any state change,
 * trade, reset or waiting job disables the jump for that tick.
 * Citizens, staffing inputs and prices are frozen only inside the
 * caller's segment (one game day at most); daily/monthly settlement
 * then runs in chronological order and the next segment re-reads
 * the settled kingdom.
 */
import { THEMES, pastureSpecFor } from './constants';
import type { Bridge } from './bridges';
import { advanceChainTick, chainSlotKeys, isChainTheme, transportRouteSignature } from './chains';
import type { GoldStateSlice } from './goldLedger';
import { recordBourseReceipts } from './houses';
import {
  applyInstantTrades,
  netInstantTrades,
  type LivePressure,
} from './liveBourse';
import {
  CHAIN_MANAGED_THEMES,
  advanceProductionTick,
} from './production';
import type {
  BourseReceiptBook,
  ChainState,
  Citizen,
  Cube,
  KingdomPathState,
  PriceMap,
  PrivateAd,
  SlotIndex,
  TradedResourceKey,
  Warehouse,
} from './types';

export interface AbsenceProductionInput {
  cubes: Cube[];
  warehouse: Warehouse;
  chains: ChainState;
  population: number;
  citizens: Citizen[];
  prices: PriceMap;
  livePressure?: LivePressure;
  bourseReceipts?: BourseReceiptBook;
  prayerBonusPool?: Record<number, number>;
  gold: GoldStateSlice;
  kingdomPath?: KingdomPathState;
  bridges?: readonly Bridge[];
  privateAds?: readonly PrivateAd[];
  day: number;
  totalMonths: number;
  /** Absolute game minutes at segment start (prayer-buff expiry). */
  startTotalGameMinutes: number;
  seconds: number;
}

export interface AbsenceProductionResult {
  cubes: Cube[];
  warehouse: Warehouse;
  chains: ChainState;
  citizens: Citizen[];
  prices: PriceMap;
  livePressure: LivePressure;
  bourseReceipts?: BourseReceiptBook;
  prayerBonusPool: Record<number, number>;
  gold: GoldStateSlice;
  producedByResource: Partial<Record<string, number>>;
  chainTradeQty: number;
  /** Real ticks executed; skippedTicks were proven event-free. */
  eventTicks: number;
  skippedTicks: number;
}

// V3.113 perf: unchanged-detection snapshot. The old canonical
// JSON stringify (sorted keys, full string build) ran on stores/
// jobs/warehouse every absence tick and dominated long simulations
// once trade events made most ticks eventful. This is an
// order-independent dual 32-bit structural hash over the same
// values: same equality decision, no string building, no sorting.
// Two independent hashes make a false "unchanged" ~2^-64.
// V3.114 perf: allocation-free hash. Integer fast path (no String
// build), cached key hashes, no per-entry array. Internal equality
// check only — never persisted — so the hash values may differ from
// V3.113 while the unchanged/changed decision stays exact up to the
// same dual-32-bit collision bound.
const KEY_HASH_CACHE = new Map<string, [number, number]>();
function keyHash(k: string): [number, number] {
  let hit = KEY_HASH_CACHE.get(k);
  if (hit) return hit;
  let a = 2166136261; let b = 5381;
  for (let i = 0; i < k.length; i++) {
    const c = k.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619);
    b = Math.imul(b ^ c, 33);
  }
  hit = [a, b];
  if (KEY_HASH_CACHE.size >= 512) KEY_HASH_CACHE.clear();
  KEY_HASH_CACHE.set(k, hit);
  return hit;
}
const HASH_SLOTS: Array<[number, number]> = Array.from({ length: 256 }, () => [0, 0]);
function hashPair(value: unknown, h: [number, number], depth = 0): void {
  if (value === null || value === undefined) {
    h[0] = Math.imul(h[0] ^ 0x6e, 16777619);
    h[1] = Math.imul(h[1] ^ 0x6e, 33);
    return;
  }
  const t = typeof value;
  if (t === 'number') {
    const n = value as number;
    if (Number.isInteger(n)) {
      h[0] = Math.imul(h[0] ^ (n | 0), 16777619);
      h[1] = Math.imul(h[1] ^ (n | 0), 33);
      const hi = Math.floor(n / 4294967296);
      if (hi !== 0) {
        h[0] = Math.imul(h[0] ^ hi, 16777619);
        h[1] = Math.imul(h[1] ^ hi, 33);
      }
    } else {
      const str = String(n);
      for (let i = 0; i < str.length; i++) {
        const c = str.charCodeAt(i);
        h[0] = Math.imul(h[0] ^ c, 16777619);
        h[1] = Math.imul(h[1] ^ c, 33);
      }
    }
    h[0] = Math.imul(h[0] ^ 0x23, 16777619);
    h[1] = Math.imul(h[1] ^ 0x23, 33);
    return;
  }
  if (t === 'string' || t === 'boolean') {
    const str = String(value);
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      h[0] = Math.imul(h[0] ^ c, 16777619);
      h[1] = Math.imul(h[1] ^ c, 33);
    }
    h[0] = Math.imul(h[0] ^ 0x24, 16777619);
    h[1] = Math.imul(h[1] ^ 0x24, 33);
    return;
  }
  if (Array.isArray(value)) {
    h[0] = Math.imul(h[0] ^ (0x5b + value.length), 16777619);
    h[1] = Math.imul(h[1] ^ (0x5b + value.length), 33);
    for (const item of value) hashPair(item, h, depth + 1);
    h[0] = Math.imul(h[0] ^ 0x5d, 16777619);
    h[1] = Math.imul(h[1] ^ 0x5d, 33);
    return;
  }
  const obj = value as Record<string, unknown>;
  let sum0 = 0; let sum1 = 0; let count = 0;
  for (const k of Object.keys(obj)) {
    if (obj[k] === undefined) continue;
    const kh = keyHash(k);
    const slot = (depth % 256) * 2;
    const e = HASH_SLOTS[slot / 2];
    e[0] = kh[0]; e[1] = kh[1];
    hashPair(obj[k], e, depth + 1);
    sum0 = (sum0 + e[0]) | 0;
    sum1 = (sum1 + e[1]) | 0;
    count++;
  }
  h[0] = Math.imul(h[0] ^ (sum0 + count), 16777619);
  h[1] = Math.imul(h[1] ^ (sum1 + count), 33);
}

function canonical(value: unknown): string {
  const h: [number, number] = [2166136261, 5381];
  hashPair(value, h);
  return `${h[0] >>> 0}:${h[1] >>> 0}`;
}

// V3.129 perf: warehouse/stores/totals are numeric maps; hash them
// directly without generic object recursion. Same equality decision
// up to the same dual-32-bit bound; internal only, never persisted.
// V3.155 perf: module-level walk/mix (no per-call closures).
// Identical hash arithmetic and traversal order; single-threaded
// and never reentrant, so module state is exact.
let cnA = 0; let cnB = 0;
function cnMix(n: number): void {
  cnA = Math.imul(cnA ^ (n | 0), 16777619);
  cnB = Math.imul(cnB ^ (n | 0), 33);
  if (!Number.isInteger(n)) {
    const str = String(n);
    for (let i = 0; i < str.length; i++) {
      cnA = Math.imul(cnA ^ str.charCodeAt(i), 16777619);
      cnB = Math.imul(cnB ^ str.charCodeAt(i), 33);
    }
  }
}
function cnWalk(v: unknown): void {
  if (typeof v === 'number') { cnMix(v); return; }
  if (v && typeof v === 'object') {
    const obj = v as Record<string, unknown>;
    let sumA = 0; let sumB = 0; let count = 0;
    for (const k of Object.keys(obj)) {
      if (obj[k] === undefined) continue;
      const kh = keyHash(k);
      const savedA = cnA; const savedB = cnB;
      cnA = kh[0]; cnB = kh[1];
      cnWalk(obj[k]);
      sumA = (sumA + cnA) | 0; sumB = (sumB + cnB) | 0; count++;
      cnA = savedA; cnB = savedB;
    }
    cnMix(sumA + count); cnMix(sumB);
    return;
  }
  cnMix(v === null || v === undefined ? 0x6e : 0x24);
}
function canonicalNumeric(value: unknown): string {
  cnA = 2166136261; cnB = 5381;
  cnWalk(value);
  return `${cnA >>> 0}:${cnB >>> 0}`;
}

function cycleSecondsFor(cube: Cube, slot: SlotIndex): number {
  const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
  if (!themeId) return 0;
  if (themeId === 'pasture') return pastureSpecFor(cube).cycleSeconds;
  return THEMES[themeId].cycleSeconds ?? 0;
}

const CHAIN_TOTAL_PRODUCED: Array<
  [keyof ChainState['totals'], string]
> = [
  ['wheatHarvested', 'wheat'],
  ['flourProduced', 'flour'],
  ['breadProduced', 'bread'],
  ['cottonHarvested', 'cotton'],
  ['flaxHarvested', 'flax'],
  ['clothProduced', 'cloth'],
  ['clothesProduced', 'clothes'],
  ['leatherProduced', 'leather'],
  ['shoesProduced', 'shoes'],
  ['toolsProduced', 'tools'],
  ['mealsProduced', 'meal'],
  ['drinksProduced', 'drink'],
  ['seedsSelected', 'seeds'],
];

export function advanceAbsenceProduction(
  input: AbsenceProductionInput
): AbsenceProductionResult {
  let cubes = input.cubes;
  let warehouse = input.warehouse;
  let chains = input.chains;
  let citizens = input.citizens;
  let prices = input.prices;
  let livePressure: LivePressure = { ...(input.livePressure ?? {}) };
  let bourseReceipts = input.bourseReceipts;
  let prayerBonusPool = { ...(input.prayerBonusPool ?? {}) };
  let gold = input.gold;
  const producedByResource: Partial<Record<string, number>> = {};
  let chainTradeQty = 0;
  let eventTicks = 0;
  let skippedTicks = 0;

  const totalSeconds = Math.max(0, Math.floor(input.seconds));
  let elapsed = 0;
  // V3.113 perf: canonical snapshots are reused across ticks — the
  // after-state of tick N is the before-state of tick N+1, so each
  // state is stringified once, not twice. Exact same comparisons.
  let snapWarehouse: string | null = null;
  let snapStores: string | null = null;
  let snapTotals: string | null = null;
  let snapJobs: string | null = null;
  let snapGold: string | null = null;
  // V3.113 perf: a tick with trade events can never be skipped, so
  // snapshotting around it is pure waste (the dominant cost once a
  // kingdom trades most ticks). Snapshots are taken only when the
  // previous tick was trade-free; skipping a jump is always exact,
  // it only runs the next tick normally. First quiet tick after
  // trading runs unsnapshotted, the second resumes jumping.
  let prevTradeFree = true;
  const goldSnap = () => canonical({
    gold: gold.gold,
    treasurySilver: gold.treasurySilver ?? 0,
    citizenWealth: gold.citizenWealth,
    palaceGold: gold.palaceOfPeople.gold,
    palaceSilver: gold.palaceOfPeople.silver ?? 0,
    bankGold: gold.peoplesBank.gold,
    ledgerLength: gold.ledger.length,
  });

  // V3.114 perf: layout-static hints, computed once per segment.
  const routeSignatureHint = transportRouteSignature(cubes, input.bridges);
  const validSlotKeysHint = chainSlotKeys(cubes);
  while (elapsed < totalSeconds) {
    const doSnap = prevTradeFree;
    const beforeWarehouse = doSnap ? (snapWarehouse ?? canonicalNumeric(warehouse)) : null;
    const beforeStores = doSnap ? (snapStores ?? canonicalNumeric(chains.stores)) : null;
    const beforeTotals = doSnap ? (snapTotals ?? canonicalNumeric(chains.totals)) : null;
    const beforeJobs = doSnap ? (snapJobs ?? canonical(chains.jobs)) : null;
    const beforeGold = doSnap ? (snapGold ?? goldSnap()) : null;
    // V3.114 perf: progress mirrors are only read by the jump
    // calculation, which requires a snapshot tick — allocate only then.
    const beforeCubeIds = doSnap ? cubes.map((c) => c.id) : null;
    const beforeProgress = doSnap ? cubes.map((c) => c.progress) : null;
    const beforeSecondProgress = doSnap ? cubes.map((c) => c.secondProgress) : null;
    const beforeChainProgress = doSnap ? { ...chains.progress } : null;
    const beforeTotalsByKey = { ...chains.totals };
    const nowTotalGameMinutes =
      input.startTotalGameMinutes + elapsed * 0.4;

    const prod = advanceProductionTick(
      cubes,
      warehouse,
      gold.gold,
      input.population,
      citizens,
      prayerBonusPool,
      nowTotalGameMinutes,
      input.totalMonths,
      input.kingdomPath
    );
    cubes = prod.cubes;
    warehouse = prod.warehouse;
    prayerBonusPool = prod.prayerBonusPool;
    for (const [resource, amount] of Object.entries(
      prod.producedByResource
    ) as Array<[TradedResourceKey, number]>) {
      if (amount > 0) {
        producedByResource[resource] =
          (producedByResource[resource] ?? 0) + amount;
      }
    }
    if (prod.pastureCycles.sheep > 0 || prod.pastureCycles.cattle > 0) {
      chains = {
        ...chains,
        totals: {
          ...chains.totals,
          pastureCyclesSheep:
            chains.totals.pastureCyclesSheep + prod.pastureCycles.sheep,
          pastureCyclesCattle:
            chains.totals.pastureCyclesCattle + prod.pastureCycles.cattle,
        },
      };
    }

    const chain = advanceChainTick({
      cubes,
      warehouse,
      chains,
      population: input.population,
      citizens,
      prayerBonusPool,
      nowTotalGameMinutes,
      totalMonths: input.totalMonths,
      prices,
      kingdomPath: input.kingdomPath,
      bridges: input.bridges,
      privateAds: input.privateAds,
      gold: { ...gold, citizens },
      routeSignatureHint,
      validSlotKeysHint,
    });
    cubes = chain.cubes;
    warehouse = chain.warehouse;
    chains = chain.chains;
    prayerBonusPool = chain.prayerBonusPool;
    if (chain.gold) {
      gold = chain.gold;
      if (chain.gold.citizens) citizens = chain.gold.citizens;
    }
    for (const [totalKey, resource] of CHAIN_TOTAL_PRODUCED) {
      const delta =
        (chains.totals[totalKey] ?? 0) - (beforeTotalsByKey[totalKey] ?? 0);
      if (delta > 0) {
        producedByResource[resource] =
          (producedByResource[resource] ?? 0) + delta;
      }
    }

    if (chain.tradeEvents.length > 0) {
      chainTradeQty += chain.tradeEvents.reduce(
        (sum, t) => sum + Math.max(0, Math.floor(t.qty)),
        0
      );
      bourseReceipts = recordBourseReceipts(
        bourseReceipts,
        chain.tradeEvents.map((t) => ({
          resource: t.resource,
          qty: t.qty,
          side: t.side,
          priceSilver: prices[t.resource] ?? 0,
          day: input.day,
          sourceAr:
            t.side === 'demand'
              ? 'طلب شراء سلسلة/محل أثناء الغياب'
              : 'عرض بيع سلسلة/محل أثناء الغياب',
        }))
      );
      const instant = applyInstantTrades(
        prices,
        livePressure,
        netInstantTrades(chain.tradeEvents)
      );
      prices = instant.prices;
      livePressure = instant.pressure;
    }

    elapsed += 1;
    eventTicks += 1;
    const remaining = totalSeconds - elapsed;
    if (remaining <= 0) break;

    prevTradeFree = chain.tradeEvents.length === 0;
    if (!doSnap || !prevTradeFree) {
      snapWarehouse = snapStores = snapTotals = snapJobs = snapGold = null;
      continue;
    }
    snapWarehouse = canonicalNumeric(warehouse);
    snapStores = canonicalNumeric(chains.stores);
    snapTotals = canonicalNumeric(chains.totals);
    snapJobs = canonical(chains.jobs);
    snapGold = goldSnap();
    const unchanged =
      snapWarehouse === beforeWarehouse &&
      snapStores === beforeStores &&
      snapTotals === beforeTotals &&
      snapJobs === beforeJobs &&
      snapGold === beforeGold;
    if (!unchanged) continue;

    let jump = remaining;
    const productionDeltas = new Map<string, number>();
    const chainDeltas = new Map<string, number>();

    for (let ci = 0; ci < cubes.length; ci++) {
      const cube = cubes[ci];
      if (beforeCubeIds![ci] !== cube.id) continue;
      const before = [beforeProgress![ci], beforeSecondProgress![ci]] as const;
      for (const slot of [0, 1] as SlotIndex[]) {
        const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
        if (!themeId) continue;
        const current = slot === 0 ? cube.progress : cube.secondProgress;
        const delta = current - before[slot];
        if (delta < 0) {
          jump = 0;
          continue;
        }
        if (delta === 0) continue;
        const cycle = cycleSecondsFor(cube, slot);
        if (cycle <= 0 || current >= cycle) {
          jump = 0;
          continue;
        }
        const key = `${cube.id}:${slot}`;
        if (CHAIN_MANAGED_THEMES.has(themeId) || isChainTheme(themeId)) {
          chainDeltas.set(key, delta);
        } else {
          productionDeltas.set(key, delta);
        }
        jump = Math.min(jump, Math.ceil((cycle - current) / delta) - 1);
      }
    }
    for (const [key, current] of Object.entries(chains.progress)) {
      const before = beforeChainProgress![key] ?? 0;
      const delta = current - before;
      if (delta < 0) jump = 0;
      else if (delta > 0 && !chainDeltas.has(key)) chainDeltas.set(key, delta);
    }
    for (const job of chains.jobs) {
      if (job.arriveTick <= chains.tick) jump = 0;
      else jump = Math.min(jump, job.arriveTick - chains.tick - 1);
    }
    jump = Math.max(0, Math.min(remaining, Math.floor(jump)));
    if (jump <= 0) continue;

    if (productionDeltas.size > 0 || chainDeltas.size > 0) {
      cubes = cubes.map((cube) => {
        const d0 =
          productionDeltas.get(`${cube.id}:0`) ??
          chainDeltas.get(`${cube.id}:0`) ??
          0;
        const d1 =
          productionDeltas.get(`${cube.id}:1`) ??
          chainDeltas.get(`${cube.id}:1`) ??
          0;
        if (d0 === 0 && d1 === 0) return cube;
        return {
          ...cube,
          progress: cube.progress + d0 * jump,
          secondProgress: cube.secondProgress + d1 * jump,
        };
      });
    }
    if (chainDeltas.size > 0) {
      const progress = { ...chains.progress };
      for (const [key, delta] of chainDeltas) {
        progress[key] = (progress[key] ?? 0) + delta * jump;
      }
      chains = { ...chains, progress, tick: chains.tick + jump };
    } else {
      chains = { ...chains, tick: chains.tick + jump };
    }
    elapsed += jump;
    skippedTicks += jump;
  }

  return {
    cubes,
    warehouse,
    chains,
    citizens,
    prices,
    livePressure,
    bourseReceipts,
    prayerBonusPool,
    gold,
    producedByResource,
    chainTradeQty,
    eventTicks,
    skippedTicks,
  };
}
