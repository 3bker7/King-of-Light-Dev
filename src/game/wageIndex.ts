/**
 * Wage-floor indexation — ربط الحد الأدنى للأجور بسلة المعيشة
 * (احمد, 2026-12-08): «مع زيادة الأسعار الحد الأدنى تلقائي بيزيد
 * عشان يواكب سرعة العالم زي العالم الحقيقي» — with his balance
 * clarification the same evening: the rise must not be exaggerated
 * day to day or month to month, and people must not become rich
 * merely because the floor rose (his target: the rich stay ≤30% of
 * a kingdom — an outcome of wages/prices/production/taxes/opportunity,
 * never a statistic governor in this module).
 *
 * Law implemented here:
 * - The living basket is a weighted index (100 = genesis anchors) of
 *   the goods a character actually uses: food, water, clothes, shoes.
 * - Target floor = GENESIS floor × smoothed basket / 100. Smoothing
 *   is a 3-month mean, so one hot month cannot jerk wages.
 * - Adjustment happens ONCE per quarter (months 3, 6, 9, …), never
 *   daily and never monthly, and one step is at most +0.5 gold at
 *   genesis scale (max(0.5, 4% of floor), rounded down to the half
 *   gold) — a balanced pace the treasury and private owners can plan
 *   around, while a sustained price rise is still caught up.
 * - Ratchet: the floor never falls (the decree law is raise-only);
 *   a royal decree above the indexed target is preserved untouched.
 * - Anti-spiral: prices in this engine form from supply/demand
 *   volumes, not cost-plus wages, and the step cap + smoothing +
 *   quarterly cadence bound the feedback. The increase is
 *   prospective only — arrears already owed are never revalued.
 * - Every reading carries its Arabic reason for player and citizen.
 */
import { BASE_BUY_PRICES, GENESIS_MINIMUM_WAGE_GOLD } from './constants';
import { pointsCountAr } from './countNounAr';
import type { PriceMap, TradedResourceKey, WageIndexState } from './types';

/** Living-basket weights: what a character eats, drinks and wears. */
export const LIVING_BASKET_WEIGHTS: Readonly<
  Partial<Record<TradedResourceKey, number>>
> = {
  crops: 3,
  fish: 3,
  wheat: 2,
  bread: 2,
  fruit: 1,
  lamb: 1,
  beef: 1,
  water: 1,
  clothes: 1,
  shoes: 1,
};

/** Adjustment cadence: once per quarter of game months. */
export const WAGE_INDEX_QUARTER_MONTHS = 3;
/** One quarterly step never exceeds this share of the floor… */
export const WAGE_INDEX_MAX_STEP_SHARE = 0.02;
/** …and never less than this half-gold step when a rise is due. */
export const WAGE_INDEX_MIN_STEP_GOLD = 0.25;

export function computeLivingBasketIndex(prices: PriceMap): number {
  let weighted = 0;
  let totalWeight = 0;
  for (const [key, weight] of Object.entries(LIVING_BASKET_WEIGHTS) as Array<
    [TradedResourceKey, number]
  >) {
    const base = BASE_BUY_PRICES[key];
    const current = prices?.[key] ?? base;
    if (base > 0 && weight > 0 && Number.isFinite(current) && current > 0) {
      weighted += weight * (current / base);
      totalWeight += weight;
    }
  }
  if (totalWeight <= 0) return 100;
  return Math.round((100 * weighted) / totalWeight);
}

export function createWageIndexState(): WageIndexState {
  return {
    basketHistory: [],
    lastBasket: 100,
    targetFloorGold: GENESIS_MINIMUM_WAGE_GOLD,
    lastAdjustmentMonth: 0,
    // V3.836: short lines only (احمد law 2026-12-17, under 12 words).
    reasonAr: 'سلة المعيشة عند 100 نقطة\nالحد الأدنى ثابت بسعر التأسيس',
  };
}

export function sanitizeWageIndexState(raw: unknown): WageIndexState {
  const base = createWageIndexState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<WageIndexState>;
  const history = Array.isArray(r.basketHistory)
    ? r.basketHistory
        .filter((v) => typeof v === 'number' && Number.isFinite(v))
        .map((v) => Math.max(1, Math.min(100000, Math.round(v))))
        .slice(-3)
    : [];
  const clean = (v: unknown, fallback: number, hi: number): number =>
    typeof v === 'number' && Number.isFinite(v)
      ? Math.max(0, Math.min(hi, v))
      : fallback;
  const lastBasket = clean(r.lastBasket, 100, 100000);
  const targetFloorGold = clean(
    r.targetFloorGold, GENESIS_MINIMUM_WAGE_GOLD, 1000000
  );
  // V3.836: an old save's long joined reason is rebuilt short from
  // its own stored facts (basket + target), never shown as one line.
  // V3.1678: an old save's bare basket number gains its unit on load.
  const savedReason = (
    typeof r.reasonAr === 'string' ? r.reasonAr.slice(0, 300) : base.reasonAr
  ).replace(/سلة المعيشة (عند )?(\d+)(?: نقطة| نقاط| نقطتان)?(?=\n|$)/gm,
    (_m, at, n) => `سلة المعيشة ${at ?? ''}${pointsCountAr(Number(n))}`);
  const reasonAr = savedReason
    .split('\n')
    .every((l) => l.split(/\s+/).filter(Boolean).length < 12)
    ? savedReason
    : `سلة المعيشة ${pointsCountAr(Math.round(lastBasket))}\nالهدف الكامل ${fmtGold(targetFloorGold)} ذهب`;
  return {
    basketHistory: history,
    lastBasket,
    targetFloorGold,
    lastAdjustmentMonth: Math.floor(clean(r.lastAdjustmentMonth, 0, 100000)),
    reasonAr,
  };
}

function fmtGold(v: number): string {
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
}

/**
 * One monthly reading. Returns the (possibly raised) floor for the
 * month that is about to begin; the caller applies it prospectively.
 */
export function evolveWageIndex(
  prev: WageIndexState | undefined,
  currentFloorGold: number,
  prices: PriceMap,
  month: number
): { state: WageIndexState; minimumWageGold: number; raised: boolean } {
  const state0 = sanitizeWageIndexState(prev);
  const floor = Math.max(0, currentFloorGold || 0);
  const basket = computeLivingBasketIndex(prices);
  const history = [...state0.basketHistory, basket].slice(-3);
  const smoothed = history.reduce((a, b) => a + b, 0) / history.length;
  const target =
    Math.round(((GENESIS_MINIMUM_WAGE_GOLD * smoothed) / 100) * 2) / 2;
  const m = Math.max(0, Math.trunc(month));
  const quarterDue =
    m > 0 &&
    m % WAGE_INDEX_QUARTER_MONTHS === 0 &&
    state0.lastAdjustmentMonth !== m;

  let nextFloor = floor;
  let raised = false;
  let reasonAr: string;
  if (quarterDue && target > floor) {
    const cap = Math.max(
      WAGE_INDEX_MIN_STEP_GOLD,
      Math.floor(floor * WAGE_INDEX_MAX_STEP_SHARE * 2) / 2
    );
    const step = Math.min(target - floor, cap);
    nextFloor = Math.round((floor + step) * 4) / 4;
    raised = nextFloor > floor;
    // V3.836: each fact its own short line (احمد law 2026-12-17).
    reasonAr = [
      `سلة المعيشة ${pointsCountAr(basket)}`,
      `متوسط 3 شهور ${pointsCountAr(Math.round(smoothed))}`,
      `الحد الأدنى يرتفع بهدوء`,
      `من ${fmtGold(floor)} إلى ${fmtGold(nextFloor)} ذهب`,
      'حتى لا تفقد الأجور قوتها',
      `الهدف الكامل ${fmtGold(target)} ذهب`,
    ].join('\n');
  } else if (target > floor) {
    reasonAr = [
      `سلة المعيشة ${pointsCountAr(basket)}`,
      `متوسط 3 شهور ${pointsCountAr(Math.round(smoothed))}`,
      `الحد الأدنى ${fmtGold(floor)} ذهب`,
      `الهدف الكامل ${fmtGold(target)} ذهب`,
      'الرفع التالي في موعده الربعي',
      'بخطوة متوازنة لا قفزة شهرية',
    ].join('\n');
  } else {
    reasonAr = [
      `سلة المعيشة ${pointsCountAr(basket)}`,
      `الحد الأدنى ${fmtGold(floor)} ذهب`,
      'يواكب الأسعار، لا رفع الآن',
    ].join('\n');
  }

  return {
    state: {
      basketHistory: history,
      lastBasket: basket,
      targetFloorGold: Math.max(target, nextFloor),
      lastAdjustmentMonth: quarterDue ? m : state0.lastAdjustmentMonth,
      reasonAr,
    },
    minimumWageGold: nextFloor,
    raised,
  };
}
