/**
 * Economy Runtime — Shadow (v1).
 *
 * Once per game year (each 12-month boundary crossed through the
 * offline bridge, simulateOfflineProgress), the yearly economy
 * layer advances one year BESIDE the game. Shadow is a hard rule:
 * the snapshot and its GoldLedger movements are recorded in
 * `economyShadow` only — game gold, citizen wealth and population
 * are never read as inputs to change, and never written.
 *
 * The save carries schema/seed/lastAdvancedMonth (+ the plain
 * snapshot and settlement totals). No economy state blob: the
 * shadow is rebuilt deterministically from the seed by replaying
 * lastAdvancedMonth/12 years, so resume is exact and the save
 * stays small. Before the record is handed back for saving, every
 * GoldLedger movement the year produced is settled into the
 * shadow sink (counted, summed, ledger emptied) — settlement
 * happens before save, never after, and never into game balances.
 */
import { Economy } from '../ai/noor-brain/economy/Economy';
import { hashSeedString } from './rng';
import type { EconomyShadowSnapshot, EconomyShadowState } from './types';

export const ECONOMY_SHADOW_SCHEMA = 1 as const;
/** Replay bound: beyond 120 shadow years the bridge refuses rather
 *  than stall a restore on a forged/ancient month count. */
export const ECONOMY_SHADOW_MAX_YEARS = 120;
/** Catch-up bound per offline restore; remaining years advance on
 *  later restores, lastAdvancedMonth moving only by years run. */
export const ECONOMY_SHADOW_MAX_YEARS_PER_BRIDGE = 10;

const finite = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);

function sanitizeSnapshot(raw: unknown): EconomyShadowSnapshot | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, any>;
  const classes = r.classes ?? {};
  const prices = r.prices ?? {};
  const fields = [
    r.year, r.population, r.households,
    classes.poor, classes.ordinary, classes.middle, classes.rich,
    r.medianIncomeRatio, r.meanIncomeRatio, r.giniIncome, r.giniWealth,
    prices.food, prices.land, prices.wageTown, prices.wageFarm, prices.basket,
    r.firms, r.unemployment, r.urbanShare, r.treasury,
  ];
  if (!fields.every(finite)) return null;
  return {
    year: r.year, population: r.population, households: r.households,
    classes: {
      poor: classes.poor, ordinary: classes.ordinary,
      middle: classes.middle, rich: classes.rich,
    },
    medianIncomeRatio: r.medianIncomeRatio, meanIncomeRatio: r.meanIncomeRatio,
    giniIncome: r.giniIncome, giniWealth: r.giniWealth,
    prices: {
      food: prices.food, land: prices.land, wageTown: prices.wageTown,
      wageFarm: prices.wageFarm, basket: prices.basket,
    },
    firms: r.firms, unemployment: r.unemployment,
    urbanShare: r.urbanShare, treasury: r.treasury,
  };
}

/** Forged or foreign shadow records are dropped, never trusted. */
export function sanitizeEconomyShadow(
  raw: unknown
): EconomyShadowState | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, any>;
  if (r.schema !== ECONOMY_SHADOW_SCHEMA) return undefined;
  if (!finite(r.seed)) return undefined;
  if (
    !finite(r.lastAdvancedMonth) ||
    r.lastAdvancedMonth < 0 ||
    r.lastAdvancedMonth % 12 !== 0 ||
    r.lastAdvancedMonth > ECONOMY_SHADOW_MAX_YEARS * 12
  ) return undefined;
  if (!finite(r.settledMovements) || r.settledMovements < 0) return undefined;
  if (!finite(r.settledDelta)) return undefined;
  return {
    schema: ECONOMY_SHADOW_SCHEMA,
    seed: Math.trunc(r.seed),
    lastAdvancedMonth: Math.trunc(r.lastAdvancedMonth),
    snapshot: sanitizeSnapshot(r.snapshot),
    settledMovements: Math.trunc(r.settledMovements),
    settledDelta: r.settledDelta,
  };
}

export function deriveEconomyShadowSeed(identity: string): number {
  return hashSeedString(`economy-shadow-v1|${identity}`);
}

/**
 * Advance the shadow to the latest 12-month boundary at or before
 * `totalMonths`. Returns the record to save, or undefined when no
 * boundary has been crossed yet (younger saves stay byte-identical)
 * or the month count is beyond the replay bound. Idempotent at the
 * same month: no re-advance, no double settlement.
 */
export function advanceEconomyShadow(
  current: EconomyShadowState | undefined,
  totalMonths: number,
  seedIdentity: string
): EconomyShadowState | undefined {
  const months = finite(totalMonths) ? Math.max(0, Math.trunc(totalMonths)) : 0;
  const targetMonth = Math.floor(months / 12) * 12;
  if (targetMonth < 12) return current;
  if (targetMonth > ECONOMY_SHADOW_MAX_YEARS * 12) return current;

  const seed = current?.seed ?? deriveEconomyShadowSeed(seedIdentity);
  const alreadyAdvanced = current?.lastAdvancedMonth ?? 0;
  if (targetMonth <= alreadyAdvanced) return current;

  const yearsToRun = Math.min(
    targetMonth / 12,
    alreadyAdvanced / 12 + ECONOMY_SHADOW_MAX_YEARS_PER_BRIDGE
  );

  // Deterministic replay from the seed; each year's GoldLedger is
  // settled into the shadow sink before the record is saved.
  const eco = new Economy({ seed }, undefined, undefined, { mode: 'live' });
  let snapshot: EconomyShadowSnapshot | null = null;
  let settledMovements = 0;
  let settledDelta = 0;
  for (let year = 1; year <= yearsToRun; year++) {
    const s = eco.advance(1);
    settledMovements += eco.settleMovements((m) => {
      settledDelta += finite(m.delta) ? m.delta : 0;
    });
    snapshot = {
      year: s.year, population: s.population, households: s.households,
      classes: {
        poor: s.classes.poor, ordinary: s.classes.ordinary,
        middle: s.classes.middle, rich: s.classes.rich,
      },
      medianIncomeRatio: s.median_income_ratio,
      meanIncomeRatio: s.mean_income_ratio,
      giniIncome: s.gini_income, giniWealth: s.gini_wealth,
      prices: {
        food: s.prices.food, land: s.prices.land,
        wageTown: s.prices.wage_town, wageFarm: s.prices.wage_farm,
        basket: s.prices.basket,
      },
      firms: s.firms, unemployment: s.unemployment,
      urbanShare: s.urban_share, treasury: s.treasury,
    };
  }

  return {
    schema: ECONOMY_SHADOW_SCHEMA,
    seed,
    lastAdvancedMonth: yearsToRun * 12,
    snapshot,
    settledMovements,
    settledDelta,
  };
}
