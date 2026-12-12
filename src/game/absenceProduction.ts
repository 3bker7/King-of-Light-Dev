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
import { advanceChainTick, isChainTheme } from './chains';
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

function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value) ?? 'null';
  }
  if (Array.isArray(value)) {
    return `[${value.map(canonical).join(',')}]`;
  }
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .sort()
    .filter((k) => obj[k] !== undefined)
    .map((k) => `${JSON.stringify(k)}:${canonical(obj[k])}`)
    .join(',')}}`;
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

  while (elapsed < totalSeconds) {
    const beforeWarehouse = canonical(warehouse);
    const beforeStores = canonical(chains.stores);
    const beforeTotals = canonical(chains.totals);
    const beforeJobs = canonical(chains.jobs);
    const beforeGold = canonical({
      gold: gold.gold,
      treasurySilver: gold.treasurySilver ?? 0,
      citizenWealth: gold.citizenWealth,
      palaceGold: gold.palaceOfPeople.gold,
      palaceSilver: gold.palaceOfPeople.silver ?? 0,
      bankGold: gold.peoplesBank.gold,
      ledgerLength: gold.ledger.length,
    });
    const beforeCubeProgress = new Map(
      cubes.map((c) => [c.id, [c.progress, c.secondProgress] as const])
    );
    const beforeChainProgress = { ...chains.progress };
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

    const unchanged =
      chain.tradeEvents.length === 0 &&
      canonical(warehouse) === beforeWarehouse &&
      canonical(chains.stores) === beforeStores &&
      canonical(chains.totals) === beforeTotals &&
      canonical(chains.jobs) === beforeJobs &&
      canonical({
        gold: gold.gold,
        treasurySilver: gold.treasurySilver ?? 0,
        citizenWealth: gold.citizenWealth,
        palaceGold: gold.palaceOfPeople.gold,
        palaceSilver: gold.palaceOfPeople.silver ?? 0,
        bankGold: gold.peoplesBank.gold,
        ledgerLength: gold.ledger.length,
      }) === beforeGold;
    if (!unchanged) continue;

    let jump = remaining;
    const productionDeltas = new Map<string, number>();
    const chainDeltas = new Map<string, number>();

    for (const cube of cubes) {
      const before = beforeCubeProgress.get(cube.id);
      if (!before) continue;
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
      const before = beforeChainProgress[key] ?? 0;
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
