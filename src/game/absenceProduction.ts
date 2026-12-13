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
  TransportJob,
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

// V3.173 perf: unchanged detection by direct equality with early
// exit, replacing the dual-hash snapshot of warehouse/stores/
// totals/jobs/gold on every quiet absence tick (hashPair/cnWalk
// were ~8% of the seed11 welfare profile). Exactness: before-state
// objects are never mutated by a tick — production and chain ticks
// clone the warehouse, chain stores are copy-on-write through the
// storeOf door, totals are cloned, and jobs are cloned per tick.
// The one shared nested object, a job's frozen order, can have its
// priceSilver rewritten in place, so the snapshot clones orders.
// A false "changed" (e.g. NaN) only runs the next tick normally;
// a false "unchanged" cannot occur, so jumps stay proven.
function numericMapEqual(
  a: Record<string, number | undefined>,
  b: Record<string, number | undefined>
): boolean {
  if (a === b) return true;
  // V3.178 cert speed, exact-preserving: one keys array for the
  // common all-defined equal-length case (warehouse/stores/totals
  // every quiet tick). Equal length + every a value defined and
  // matched in b proves b has no extra defined key (an extra key
  // would displace a matched one). Any undefined in a falls back
  // to the exact defined-count comparison.
  const keys = Object.keys(a);
  let count = 0;
  let sawUndefined = false;
  for (const k of keys) {
    const v = a[k];
    if (v === undefined) { sawUndefined = true; continue; }
    if (b[k] !== v) return false;
    count++;
  }
  if (!sawUndefined) return keys.length === Object.keys(b).length;
  let other = 0;
  for (const k of Object.keys(b)) if (b[k] !== undefined) other++;
  return count === other;
}
function storesEqual(
  a: ChainState['stores'], b: ChainState['stores']
): boolean {
  if (a === b) return true;
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const k of keys) {
    const sb = b[k];
    if (!sb || !numericMapEqual(
      a[k] as unknown as Record<string, number>,
      sb as unknown as Record<string, number>
    )) return false;
  }
  return true;
}
// V3.186 cert speed, exact-preserving: jobs are cloned per tick
// by the chain tick, so before-state job objects are never mutated
// in place — the snapshot can hold the references and capture only
// the one shared nested value that can be rewritten, the frozen
// order's priceSilver (payer/payee are never rewritten). This
// drops a spread clone of every job on every quiet absence tick;
// jobsEqual compares exactly the same fields and values.
interface JobSnapshot {
  jobs: ChainState['jobs'];
  orderPrices: Array<number | undefined>;
}
function snapshotJobs(jobs: ChainState['jobs']): JobSnapshot {
  const orderPrices = new Array<number | undefined>(jobs.length);
  for (let i = 0; i < jobs.length; i++) orderPrices[i] = jobs[i].order?.priceSilver;
  return { jobs, orderPrices };
}
// V3.179 cert speed, exact-preserving: direct field comparison
// instead of allocating Object.keys arrays for every job on every
// quiet absence tick. Every TransportJob field is named; a forged
// extra field is never read by the engine, so it cannot change a
// tick outcome. Order fields compared exactly as before.
function jobsEqual(before: JobSnapshot, jobs: ChainState['jobs']): boolean {
  if (before.jobs.length !== jobs.length) return false;
  for (let i = 0; i < jobs.length; i++) {
    const a = before.jobs[i]; const b = jobs[i];
    if (a.id !== b.id || a.resource !== b.resource || a.amount !== b.amount
      || a.fromKey !== b.fromKey || a.toKey !== b.toKey
      || a.fromCubeId !== b.fromCubeId || a.toCubeId !== b.toCubeId
      || a.departTick !== b.departTick || a.arriveTick !== b.arriveTick
      || a.carrierCitizenId !== b.carrierCitizenId
      || a.carrierWaitReasonAr !== b.carrierWaitReasonAr
      || a.routeWaitReasonAr !== b.routeWaitReasonAr
      || a.routeSignature !== b.routeSignature
      || a.pathCells !== b.pathCells || a.phase !== b.phase
      || a.requestId !== b.requestId || a.weightGrams !== b.weightGrams
      || a.volumeMl !== b.volumeMl
      || a.incomingReservedKg !== b.incomingReservedKg
      || a.incomingReservedVolumeMl !== b.incomingReservedVolumeMl
      || a.transportCostSilver !== b.transportCostSilver
      || a.carrierFatigue !== b.carrierFatigue
      || a.queueDelayTicks !== b.queueDelayTicks) return false;
    const ao = a.order; const bo = b.order;
    if (!ao || !bo) { if (ao !== bo) return false; continue; }
    if (ao.payer !== bo.payer || ao.payee !== bo.payee
      || before.orderPrices[i] !== bo.priceSilver) return false;
  }
  return true;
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

function goldSnapEqual(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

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
  let snapWarehouse: Warehouse | null = null;
  let snapStores: ChainState['stores'] | null = null;
  let snapTotals: ChainState['totals'] | null = null;
  let snapJobs: JobSnapshot | null = null;
  let snapGold: number[] | null = null;
  // V3.113 perf: a tick with trade events can never be skipped, so
  // snapshotting around it is pure waste (the dominant cost once a
  // kingdom trades most ticks). Snapshots are taken only when the
  // previous tick was trade-free; skipping a jump is always exact,
  // it only runs the next tick normally. First quiet tick after
  // trading runs unsnapshotted, the second resumes jumping.
  let prevTradeFree = true;
  const goldSnap = (): number[] => [
    gold.gold,
    gold.treasurySilver ?? 0,
    gold.citizenWealth,
    gold.palaceOfPeople.gold,
    gold.palaceOfPeople.silver ?? 0,
    gold.peoplesBank.gold,
    gold.ledger.length,
  ];

  // V3.114 perf: layout-static hints, computed once per segment.
  const routeSignatureHint = transportRouteSignature(cubes, input.bridges);
  const validSlotKeysHint = chainSlotKeys(cubes);
  while (elapsed < totalSeconds) {
    const doSnap = prevTradeFree;
    const beforeWarehouse = doSnap ? (snapWarehouse ?? warehouse) : null;
    const beforeStores = doSnap ? (snapStores ?? chains.stores) : null;
    const beforeTotals = doSnap ? (snapTotals ?? chains.totals) : null;
    const beforeJobs = doSnap ? (snapJobs ?? snapshotJobs(chains.jobs)) : null;
    const beforeGold = doSnap ? (snapGold ?? goldSnap()) : null;
    // V3.114 perf: progress mirrors are only read by the jump
    // calculation, which requires a snapshot tick — allocate only then.
    // V3.176 cert speed, exact-preserving: one pass fills the
    // three progress mirrors (was three map callbacks per tick).
    let beforeCubeIds: number[] | null = null;
    let beforeProgress: number[] | null = null;
    let beforeSecondProgress: number[] | null = null;
    if (doSnap) {
      beforeCubeIds = new Array(cubes.length);
      beforeProgress = new Array(cubes.length);
      beforeSecondProgress = new Array(cubes.length);
      for (let ci = 0; ci < cubes.length; ci++) {
        beforeCubeIds[ci] = cubes[ci].id;
        beforeProgress[ci] = cubes[ci].progress;
        beforeSecondProgress[ci] = cubes[ci].secondProgress;
      }
    }
    const beforeChainProgress = doSnap ? { ...chains.progress } : null;
    // V3.182 cert speed, exact-preserving: only the 13 produced
    // totals are read back below, so capture those values in an
    // aligned array instead of spreading the whole totals object
    // on every absence tick. Same values, same deltas.
    const beforeProducedTotals = new Array<number>(CHAIN_TOTAL_PRODUCED.length);
    for (let ti = 0; ti < CHAIN_TOTAL_PRODUCED.length; ti++) {
      beforeProducedTotals[ti] = chains.totals[CHAIN_TOTAL_PRODUCED[ti][0]] ?? 0;
    }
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
    for (let ti = 0; ti < CHAIN_TOTAL_PRODUCED.length; ti++) {
      const [totalKey, resource] = CHAIN_TOTAL_PRODUCED[ti];
      const delta =
        (chains.totals[totalKey] ?? 0) - beforeProducedTotals[ti];
      if (delta > 0) {
        producedByResource[resource] =
          (producedByResource[resource] ?? 0) + delta;
      }
    }

    if (chain.tradeEvents.length > 0) {
      for (const t of chain.tradeEvents) {
        chainTradeQty += Math.max(0, Math.floor(t.qty));
      }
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
    snapWarehouse = warehouse;
    snapStores = chains.stores;
    snapTotals = chains.totals;
    snapJobs = snapshotJobs(chains.jobs);
    snapGold = goldSnap();
    const unchanged =
      numericMapEqual(beforeWarehouse!, warehouse) &&
      storesEqual(beforeStores!, chains.stores) &&
      numericMapEqual(
        beforeTotals as unknown as Record<string, number>,
        chains.totals as unknown as Record<string, number>
      ) &&
      jobsEqual(beforeJobs!, chains.jobs) &&
      goldSnapEqual(snapGold, beforeGold!);
    if (!unchanged) continue;

    let jump = remaining;
    const productionDeltas = new Map<string, number>();
    const chainDeltas = new Map<string, number>();
    // V3.176 cert speed, exact-preserving: remember which cube
    // indices actually gained progress, so the jump copy below
    // touches only those instead of mapping every cube.
    const changedCubeIdx: number[] = [];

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
        if (changedCubeIdx[changedCubeIdx.length - 1] !== ci) {
          changedCubeIdx.push(ci);
        }
        jump = Math.min(jump, Math.ceil((cycle - current) / delta) - 1);
      }
    }
    for (const [key, current] of Object.entries(chains.progress)) {
      const before = beforeChainProgress![key] ?? 0;
      const delta = current - before;
      if (delta < 0) jump = 0;
      else if (delta > 0 && !chainDeltas.has(key)) {
        chainDeltas.set(key, delta);
        // Exactness vs the old full map: a progress-only delta
        // (cube slot theme-less or id-mismatched above) still
        // moved that cube's progress in the jump copy.
        const cubeId = Number(key.slice(0, key.indexOf(':')));
        const ci = cubes.findIndex((c) => c.id === cubeId);
        if (ci >= 0 && !changedCubeIdx.includes(ci)) changedCubeIdx.push(ci);
      }
    }
    for (const job of chains.jobs) {
      if (job.arriveTick <= chains.tick) jump = 0;
      else jump = Math.min(jump, job.arriveTick - chains.tick - 1);
    }
    jump = Math.max(0, Math.min(remaining, Math.floor(jump)));
    if (jump <= 0) continue;

    if (changedCubeIdx.length > 0) {
      // Same result as the old full map: unchanged cubes keep
      // their object identity, changed cubes spread identically.
      const nextCubes = cubes.slice();
      for (const ci of changedCubeIdx) {
        const cube = cubes[ci];
        const d0 =
          productionDeltas.get(`${cube.id}:0`) ??
          chainDeltas.get(`${cube.id}:0`) ??
          0;
        const d1 =
          productionDeltas.get(`${cube.id}:1`) ??
          chainDeltas.get(`${cube.id}:1`) ??
          0;
        if (d0 === 0 && d1 === 0) continue;
        nextCubes[ci] = {
          ...cube,
          progress: cube.progress + d0 * jump,
          secondProgress: cube.secondProgress + d1 * jump,
        };
      }
      cubes = nextCubes;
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
