import { ageYears } from './citizens';
import {
  citizensCountAr, countedVerbAr, daysCountAr, daysObjectCountAr,
  familiesAtCountAr, individualsCountAr, pointsCountAr, soulsCountAr,
  typesAfterMinCountAr, typesCountAr, typesObjectCountAr,
  theyHaveAr, unitsOrFractionCountAr, workersCountAr, yearsCountAr,
} from './countNounAr';
import { FOOD_PER_PERSON_PER_DAY, FOOD_RESOURCES, HUNGER_SATISFACTION_CAP, PEOPLE_PER_WATER_PER_DAY, THEMES, WEIGHT_ENTERTAINMENT, WEIGHT_FOOD, WEIGHT_HOUSING, WEIGHT_WATER } from './constants';
import { computeWaterDaysOfSupply, getTotalFood, hasRealWaterSource } from './people';
import { STRINGS } from './strings';
import { workingCitizenIds } from './workerCounts';
import { computeStaffing, makeSlotKey } from './production';
import { computeTaxMoodDelta } from './taxPolicy';
import type { Citizen, Cube, GameState, ThemeId, Warehouse } from './types';

/**
 * Heavy-labor workplace themes that increase a citizen's daily caloric need by ×1.3.
 * Verified verbatim against ThemeId in src/game/types.ts.
 */
export const HEAVY_JOB_THEMES: ReadonlySet<ThemeId> = new Set<ThemeId>([
  'quarry',
  'iron_mine',
  'copper_mine',
  'gold_mine',
  'gem_mine',
  'oil_well',
  'forest',
]);

/**
 * Anchor-audited base-curve ceiling at coverage >= 1.2.
 * Old fresh-state food component was 100 (producing total satisfaction 85 with water=100, housing=100, ent=0).
 * Setting FOOD_BASE_CURVE_MAX = 110 guarantees avgScore = 100 and fresh satisfaction = 85 even when
 * starting citizens randomly roll bell-curve health < 30 (-10 healthDrag), while preserving full
 * monotonicity, variety impact (+5/+10/+15), and health drag (-10) at normal non-surplus coverage.
 */
export const FOOD_BASE_CURVE_MAX = 110;
export const FOOD_COVERAGE_CAP = 1.2;
export const HUNGER_AVG_SCORE_THRESHOLD = 25;
export const NEED_HISTORY_CAP = 7;
// V3.1902: detailed food-need factors named on the player's
// face as plain percents of the adult need, never raw
// decimal multipliers («×1.3»). Same numbers as before.
export const CHILD_FOOD_NEED_FACTOR = 0.6;
export const ELDER_FOOD_NEED_FACTOR = 0.8;
export const HEAVY_FOOD_NEED_MULTIPLIER = 1.3;
export const CHILD_FOOD_NEED_PCT = Math.round(CHILD_FOOD_NEED_FACTOR * 100);
export const ELDER_FOOD_NEED_PCT = Math.round(ELDER_FOOD_NEED_FACTOR * 100);
export const HEAVY_FOOD_NEED_EXTRA_PCT =
  Math.round((HEAVY_FOOD_NEED_MULTIPLIER - 1) * 100);

export interface FoodAccess {
  foodPerCapita: number;
  varietyCount: number;
}

export interface DailyFoodAggregate {
  avgScore: number;
  scores: Map<number, number>;
  access: FoodAccess;
}

/**
 * Deterministic daily food need (units/day) for a single citizen:
 * - Age < 14: 0.6
 * - Age 14–59: 1.0
 * - Age 60+: 0.8
 * - Heavy-job multiplier ×1.3 when current jobThemeId is in HEAVY_JOB_THEMES.
 * - V3.622: when the caller supplies the actually-working set
 *   (workingCitizenIds, V3.611), the multiplier needs real heavy
 *   work — a degraded stopped / demolished / slot-mismatched heavy
 *   seat does no heavy labor and eats the plain need. Callers with
 *   no cube registry (legacy tests) keep the record-only read.
 */
export function citizenDailyFoodNeed(
  citizen: Pick<Citizen, 'birthMonth' | 'jobThemeId'> & { id?: number },
  totalMonths: number,
  workingIds?: ReadonlySet<number>
): number {
  const age = ageYears(citizen, totalMonths);
  const base = age < 14
    ? CHILD_FOOD_NEED_FACTOR
    : age >= 60
      ? ELDER_FOOD_NEED_FACTOR
      : 1.0;
  const isHeavy =
    citizen.jobThemeId !== null &&
    HEAVY_JOB_THEMES.has(citizen.jobThemeId) &&
    (workingIds === undefined ||
      (citizen.id !== undefined && workingIds.has(citizen.id)));
  return isHeavy
    ? Number((base * HEAVY_FOOD_NEED_MULTIPLIER).toFixed(4))
    : base;
}

/** V3.622: heavy labor actually being done right now. */
export function isWorkingHeavyJob(
  citizen: Pick<Citizen, 'id' | 'jobThemeId'>,
  workingIds: ReadonlySet<number>
): boolean {
  return (
    citizen.jobThemeId !== null &&
    HEAVY_JOB_THEMES.has(citizen.jobThemeId) &&
    workingIds.has(citizen.id)
  );
}

/**
 * Derives kingdom-wide FoodAccess strictly from real warehouse food stocks and population.
 * Uses existing getTotalFood (water never counts as food) and counts distinct non-zero food types (capped 0..4).
 */
export function computeFoodAccess(
  warehouse: Warehouse,
  population: number,
  _citizens?: readonly Citizen[],
  includeWarehouse = true
): FoodAccess {
  // V3.274: this is the SHARED kingdom access only — warehouse stock
  // reached through an operating source. A household pantry is that
  // household's own food: it is added per household in
  // aggregateDailyFood, never spread over every citizen (one family's
  // purchased stock must not make another family look fed).
  // Warehouse stock with no operating source is a locked storehouse
  // and counts for nobody.
  const totalFood = includeWarehouse ? getTotalFood(warehouse) : 0;
  const denom = Math.max(1, Number.isFinite(population) ? population : 0);
  const foodPerCapita = Math.max(0, totalFood / denom);

  let nonZeroTypes = 0;
  for (let i = 0; i < FOOD_RESOURCES.length; i++) {
    const key = FOOD_RESOURCES[i];
    if (includeWarehouse && (warehouse[key] ?? 0) > 0) {
      nonZeroTypes += 1;
    }
  }
  const varietyCount = Math.min(4, nonZeroTypes);

  return { foodPerCapita, varietyCount };
}

/**
 * Pure per-citizen daily food satisfaction score (0..100 integer):
 * - coverage = access.foodPerCapita / citizenDailyFoodNeed(citizen, totalMonths)
 * - base = (clamp(coverage, 0, 1.2) / 1.2) * FOOD_BASE_CURVE_MAX
 * - varietyBonus = (clamp(varietyCount, 1..4) - 1) * 5  (0 when varietyCount <= 1, +15 at 4 types)
 * - healthDrag = citizen.attrs.health < 30 ? -10 : 0
 * - score = clamp(round(base + varietyBonus + healthDrag), 0, 100)
 */
export function citizenFoodScore(
  citizen: Pick<Citizen, 'birthMonth' | 'jobThemeId' | 'attrs'> & { id?: number },
  access: FoodAccess,
  totalMonths: number,
  workingIds?: ReadonlySet<number>
): number {
  const need = citizenDailyFoodNeed(citizen, totalMonths, workingIds);
  const safePerCapita =
    Number.isFinite(access.foodPerCapita) && access.foodPerCapita > 0
      ? access.foodPerCapita
      : 0;
  const coverage = need > 0 ? safePerCapita / need : 0;
  const clampedCoverage = Math.max(0, Math.min(FOOD_COVERAGE_CAP, coverage));
  const base = (clampedCoverage / FOOD_COVERAGE_CAP) * FOOD_BASE_CURVE_MAX;

  const safeVariety = Number.isFinite(access.varietyCount)
    ? Math.max(0, Math.min(4, Math.floor(access.varietyCount)))
    : 0;
  const varietyBonus = safeVariety > 1 ? (safeVariety - 1) * 5 : 0;

  const health =
    typeof citizen.attrs?.health === 'number' && Number.isFinite(citizen.attrs.health)
      ? citizen.attrs.health
      : 50;
  const healthDrag = health < 30 ? -10 : 0;

  const raw = Math.round(base + varietyBonus + healthDrag);
  return Math.max(0, Math.min(100, raw));
}

export interface DailyFoodAggregateInput {
  warehouse: Warehouse;
  population: number;
  citizens?: readonly Citizen[];
  totalMonths?: number;
  /** V3.192 (احمد defect): when cubes are supplied, warehouse stock
   *  alone feeds nobody — without a real food source (shop / market /
   *  bakery / producer) every food score is 0, however full the
   *  storehouse. Omitted only by legacy callers with no cube access. */
  cubes?: readonly Cube[];
  /** V3.622: actually-working set when cubes are withheld (absence
   *  settlement keeps its legacy operating-source read but must not
   *  feed a stopped heavy seat as heavy labor). Derived from cubes
   *  when they are supplied. */
  workingIds?: ReadonlySet<number>;
}

/** V3.261: purchased household pantry totals across citizens. */
export function pantryTotals(
  citizens?: readonly Citizen[]
): { total: number; byGood: Partial<Record<string, number>> } {
  const byGood: Partial<Record<string, number>> = {};
  let total = 0;
  for (const c of citizens ?? []) {
    for (const [good, units] of Object.entries(c.foodPantry ?? {})) {
      const n = typeof units === 'number' && Number.isFinite(units)
        ? Math.max(0, Math.floor(units))
        : 0;
      if (n <= 0) continue;
      byGood[good] = (byGood[good] ?? 0) + n;
      total += n;
    }
  }
  return { total, byGood };
}

export interface HouseholdPantry {
  members: number;
  total: number;
  byGood: Partial<Record<string, number>>;
}

/**
 * V3.274: pantry stock grouped by household — the buyer carries food
 * home for his own family, so the stock belongs to that household
 * (householdId), shared by its members and by nobody else. Same
 * sanitizing read as pantryTotals (finite, floored, non-negative);
 * nothing is invented for a household with no purchased stock.
 */
export function pantryByHousehold(
  citizens?: readonly Citizen[]
): Map<number, HouseholdPantry> {
  const households = new Map<number, HouseholdPantry>();
  for (const c of citizens ?? []) {
    let household = households.get(c.householdId);
    if (!household) {
      household = { members: 0, total: 0, byGood: {} };
      households.set(c.householdId, household);
    }
    household.members += 1;
    for (const [good, units] of Object.entries(c.foodPantry ?? {})) {
      const n = typeof units === 'number' && Number.isFinite(units)
        ? Math.max(0, Math.floor(units))
        : 0;
      if (n <= 0) continue;
      household.byGood[good] = (household.byGood[good] ?? 0) + n;
      household.total += n;
    }
  }
  return households;
}

const FOOD_SOURCE_THEMES = new Set<ThemeId>([
  'shop', 'grand_market', 'bakery', 'farm', 'sea', 'orchard', 'pasture',
  // V3.2600: wheat/dates/honey are FOOD_RESOURCES and their
  // producers are food sources too (advisor V3.2599 law);
  // omitting them locked warehouse food and named hunger
  // beside a crewed producer. Tea/sheep stay out.
  'wheat_farm', 'palm_grove', 'apiary',
]);

/**
 * Real food source — ONE operating definition (V3.261): a standing,
 * non-degraded distribution point or producer whose full crew is
 * actually seated (jobCubeId + jobSlot + jobThemeId triple, adult),
 * the same operating truth the food channel requires of a point of
 * sale. A standing building with no crew sells and produces nothing.
 * Citizens omitted only by legacy callers with no registry access —
 * they keep the old standing-only read; every live path passes the
 * registry. Single definition; people.ts re-exports it.
 */
export function hasRealFoodSource(
  cubes: readonly Cube[],
  citizens?: readonly Citizen[],
  totalMonths = 0
): boolean {
  for (const cube of cubes) {
    if (cube.owner !== 'player' || cube.degraded) continue;
    const slots = [
      { slot: 0 as const, themeId: cube.themeId },
      { slot: 1 as const, themeId: cube.secondThemeId },
    ];
    for (const { slot, themeId } of slots) {
      if (themeId === null || !FOOD_SOURCE_THEMES.has(themeId)) continue;
      if (citizens === undefined) return true;
      const crewNeeded = THEMES[themeId]?.workers ?? 0;
      if (crewNeeded <= 0) return true;
      const seated = new Set<number>();
      for (const c of citizens) {
        if (
          c.jobCubeId === cube.id &&
          (c.jobSlot ?? 0) === slot &&
          c.jobThemeId === themeId &&
          ageYears(c, totalMonths) >= 18
        ) {
          seated.add(c.id);
        }
      }
      if (seated.size >= crewNeeded) return true;
    }
  }
  return false;
}

/**
 * Pure, deterministic kingdom food aggregation across all living citizens.
 * - 0 living citizens (or population <= 0 when citizens omitted): avgScore = 100.
 * - When citizens array is omitted (legacy callers without citizen registry) and population > 0:
 *   evaluates the exact same citizenFoodScore curve for a representative adult (need 1.0, health 50).
 */
export function aggregateDailyFood(
  state: DailyFoodAggregateInput
): DailyFoodAggregate {
  const totalMonths =
    typeof state.totalMonths === 'number' && Number.isFinite(state.totalMonths)
      ? Math.trunc(state.totalMonths)
      : 0;
  const operatingSource =
    state.cubes === undefined ||
    hasRealFoodSource(state.cubes, state.citizens, totalMonths);
  const access = computeFoodAccess(
    state.warehouse,
    state.population,
    state.citizens,
    operatingSource
  );
  const scores = new Map<number, number>();
  // V3.192 + V3.261: no operating source and no purchased pantry =>
  // nobody eats from a locked storehouse. Food already carried home
  // feeds its household even if the shop later closes.
  if (
    state.cubes !== undefined &&
    state.population > 0 &&
    pantryTotals(state.citizens).total <= 0 &&
    !operatingSource
  ) {
    for (const c of state.citizens ?? []) scores.set(c.id, 0);
    return { avgScore: 0, scores, access };
  }

  if (state.citizens !== undefined) {
    if (state.citizens.length === 0) {
      return { avgScore: 100, scores, access };
    }
    // V3.274: each citizen's access is the shared warehouse share
    // (through an operating source) PLUS his own household's pantry
    // per household member. Another family's purchased stock never
    // raises his score, and its variety is not his variety.
    const households = pantryByHousehold(state.citizens);
    const workingIds =
      state.workingIds ??
      (state.cubes !== undefined
        ? workingCitizenIds(state.cubes, state.citizens, totalMonths)
        : undefined);
    let sum = 0;
    for (let i = 0; i < state.citizens.length; i++) {
      const c = state.citizens[i];
      const household = households.get(c.householdId);
      const pantryPerMember =
        household && household.members > 0
          ? household.total / household.members
          : 0;
      let varietyCount = access.varietyCount;
      if (household && household.total > 0) {
        let types = 0;
        for (const key of FOOD_RESOURCES) {
          if (
            (operatingSource && (state.warehouse[key] ?? 0) > 0) ||
            (household.byGood[key] ?? 0) > 0
          ) {
            types += 1;
          }
        }
        varietyCount = Math.min(4, types);
      }
      const s = citizenFoodScore(
        c,
        {
          foodPerCapita: access.foodPerCapita + pantryPerMember,
          varietyCount,
        },
        totalMonths,
        workingIds
      );
      scores.set(c.id, s);
      sum += s;
    }
    return {
      avgScore: sum / state.citizens.length,
      scores,
      access,
    };
  }

  // Fallback for legacy callers that pass population without citizens[]
  if (!Number.isFinite(state.population) || state.population <= 0) {
    return { avgScore: 100, scores, access };
  }
  const representativeAdult: Pick<Citizen, 'birthMonth' | 'jobThemeId' | 'attrs'> = {
    birthMonth: totalMonths - 30,
    jobThemeId: null,
    attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  };
  return {
    avgScore: citizenFoodScore(representativeAdult, access, totalMonths),
    scores,
    access,
  };
}

/**
 * Pure helper: appends a citizen's daily food score (0..100 integer) to needHistory7 (newest last, cap 7).
 */
export function appendNeedHistory7(
  history: readonly number[] | undefined,
  score: number
): number[] {
  const safeScore = Number.isFinite(score)
    ? Math.max(0, Math.min(100, Math.round(score)))
    : 0;
  const base = Array.isArray(history) ? history : [];
  const next = [...base, safeScore];
  return next.length > NEED_HISTORY_CAP
    ? next.slice(next.length - NEED_HISTORY_CAP)
    : next;
}

/**
 * Sanitizes persisted Citizen.needHistory7 on hydrate: drops non-finite entries, clamps 0..100 integer, caps last 7.
 */
export function sanitizeNeedHistory7OnHydrate(raw: unknown): number[] {
  if (!Array.isArray(raw) || raw.length === 0) return [];
  const clean: number[] = [];
  for (let i = 0; i < raw.length; i++) {
    const v = raw[i];
    if (typeof v !== 'number' || !Number.isFinite(v)) continue;
    clean.push(Math.max(0, Math.min(100, Math.round(v))));
  }
  return clean.length > NEED_HISTORY_CAP
    ? clean.slice(clean.length - NEED_HISTORY_CAP)
    : clean;
}

/**
 * Computes rounded integer mean of a citizen's needHistory7 (or null if empty).
 */
export function meanNeedHistory7(
  history: readonly number[] | undefined
): number | null {
  if (!Array.isArray(history) || history.length === 0) return null;
  let sum = 0;
  let count = 0;
  for (let i = 0; i < history.length; i++) {
    const v = history[i];
    if (typeof v === 'number' && Number.isFinite(v)) {
      sum += v;
      count += 1;
    }
  }
  if (count === 0) return null;
  return Math.round(sum / count);
}

/**
 * V5 Prompt 9 (original plan §3: productivity ↔ living standard).
 * A worker's recent lived food history bends his work pace:
 * - No recorded history -> exactly 1 (legacy behaviour, bit-for-bit).
 * - Adequate living (mean score 60..100) -> exactly 1: a fed worker is a
 *   full worker; ordinary comfort is not a bonus faucet.
 * - Deprivation (mean < 60) -> down to 0.7 at total hunger: hunger is a
 *   real drag on production, visible in slower cycles.
 * - Abundance (mean > 100) -> at most +5%: luxury barely helps.
 */
function livingFactorFromMean(mean: number): number {
  if (mean < 60) return Math.max(0.7, Math.min(1, 0.7 + mean / 200));
  if (mean < 90) return 1;
  // Genuinely thriving (mean 90..100 — scores are capped at 100):
  // a small bonus, hard-capped at +5%.
  return Math.min(1.05, 1 + (mean - 90) / 200);
}

export function livingEfficiencyFactor(
  citizen: Pick<Citizen, 'needHistory7'>
): number {
  const mean = meanNeedHistory7(citizen.needHistory7);
  if (mean === null) return 1;
  return livingFactorFromMean(mean);
}

/**
 * Mean living factor over a building slot's workers. Workers without any
 * recorded history are neutral and excluded; if NO worker has history the
 * factor is exactly 1, so pre-Prompt-9 scenarios are unchanged.
 */
export function livingFactorForWorkers(
  workers: readonly Pick<Citizen, 'needHistory7'>[]
): number {
  let sum = 0;
  let count = 0;
  for (const w of workers) {
    // V3.165 cert speed, exact-preserving: the mean was computed
    // twice per worker per tick (existence check + factor).
    const mean = meanNeedHistory7(w.needHistory7);
    if (mean === null) continue;
    sum += livingFactorFromMean(mean);
    count += 1;
  }
  if (count === 0) return 1;
  return sum / count;
}

export type LeisureVenueTheme = 'restaurant' | 'cafe' | 'theater' | 'hotel';

export const LEISURE_VENUE_THEMES: ReadonlySet<ThemeId> = new Set<ThemeId>([
  'restaurant',
  'cafe',
  'theater',
  'hotel',
]);

function isLeisureVenueTheme(t: ThemeId | null): t is LeisureVenueTheme {
  return t !== null && LEISURE_VENUE_THEMES.has(t);
}

/**
 * Resolves a citizen's preferredVenueCubeId against the live map.
 * Returns the leisure theme only if the cube still exists, is player-owned,
 * and currently carries a leisure venue theme; otherwise returns null (never stale).
 * V3.559: a degraded venue is stopped (unpaid upkeep) and serves
 * nobody — spending already excludes it, so it is no favourite and
 * adds no leisure drive until it stands again.
 */
export function resolvePreferredLeisureTheme(
  citizen: Pick<Citizen, 'preferredVenueCubeId'>,
  cubes: readonly Cube[],
  staff?: { population: number; citizens: Citizen[] }
): LeisureVenueTheme | null {
  const cubeId = citizen.preferredVenueCubeId;
  if (typeof cubeId !== 'number' || !Number.isFinite(cubeId)) return null;
  const cube = cubes.find((c) => c.id === cubeId && c.owner === 'player' && !c.degraded);
  if (!cube) return null;
  // V3.1315: leisure spending serves only staffed venues — an
  // unstaffed venue is no favourite and adds no leisure drive.
  const staffedSlots = staff
    ? computeStaffing(cubes as Cube[], staff.population, staff.citizens)
        .staffedSlots
    : null;
  if (
    isLeisureVenueTheme(cube.themeId) &&
    (!staffedSlots || staffedSlots.has(makeSlotKey(cube.id, 0)))
  ) return cube.themeId;
  if (
    isLeisureVenueTheme(cube.secondThemeId) &&
    (!staffedSlots || staffedSlots.has(makeSlotKey(cube.id, 1)))
  ) return cube.secondThemeId;
  return null;
}

export interface CitizenCardNeedsView {
  todayFoodScore: number;
  avg7: number | null;
  needsLineAr: string;
  preferredThemeId: LeisureVenueTheme | null;
  preferredVenueNameAr: string | null;
}

/**
 * Single source of truth for the CitizenCard "احتياجاته" and "مكانه المفضل" rows.
 */
export function formatCitizenCardNeeds(
  citizen: Citizen,
  state: Pick<GameState, 'warehouse' | 'population' | 'citizens' | 'totalMonths' | 'cubes'>
): CitizenCardNeedsView {
  const agg = aggregateDailyFood({
    warehouse: state.warehouse,
    population: state.population,
    citizens: state.citizens,
    totalMonths: state.totalMonths,
    cubes: state.cubes,
  });
  const todayFoodScore =
    agg.scores.get(citizen.id) ??
    citizenFoodScore(citizen, agg.access, state.totalMonths);
  const avg7 = meanNeedHistory7(citizen.needHistory7);
  const needsLineAr =
    avg7 !== null
      ? `غذاؤه اليوم ${todayFoodScore} من 100، متوسط ٧ أيام ${avg7} من 100`
      : `الغذاء اليوم: ${todayFoodScore} من 100`;
  const preferredThemeId = resolvePreferredLeisureTheme(citizen, state.cubes,
    { population: state.population, citizens: state.citizens });
  const preferredVenueNameAr = preferredThemeId
    ? STRINGS.themes[preferredThemeId].name
    : null;

  return {
    todayFoodScore,
    avg7,
    needsLineAr,
    preferredThemeId,
    preferredVenueNameAr,
  };
}

export interface CitizenSatisfactionView {
  foodScore: number;
  /** Shared kingdom water source — honestly kingdom-level. */
  waterScore: number;
  /** HIS housing: home 100, temporary hotel 50, roofless 0. */
  housingScore: number;
  /** Kingdom venues + his own bought comfort this month. */
  entertainmentScore: number;
  /** Raw mood + opinion pull before the basic-needs cap. */
  feelingDelta: number;
  /** What mood/opinion actually moved after the cap (face value). */
  effectiveFeelingDelta: number;
  weakestBasic: number;
  /** Short Arabic reason when a basic need caps the score, else null. */
  capReasonAr: string | null;
  personalScore: number;
}

/** HIS housing: home 100, temporary hotel 50, roofless 0 (V3.702). */
export function citizenHousingScore(
  citizen: Pick<Citizen, 'homeCubeId' | 'hotelCubeId'>,
  cubes: readonly Cube[]
): number {
  const homeCube = citizen.homeCubeId != null
    ? cubes.find((c) => c.id === citizen.homeCubeId) : undefined;
  const hotelCube = citizen.hotelCubeId != null
    ? cubes.find((c) => c.id === citizen.hotelCubeId) : undefined;
  return homeCube?.owner === 'player' &&
    (homeCube.themeId === 'house' || homeCube.secondThemeId === 'house')
    ? 100
    : hotelCube?.owner === 'player' && !hotelCube.degraded &&
        (hotelCube.themeId === 'hotel' || hotelCube.secondThemeId === 'hotel')
      ? 50
      : 0;
}

/**
 * One personal-satisfaction truth (V3.1077, owner screenshot):
 * needs weighted, then mood + opinion — but feeling can never lift
 * a citizen over his weakest basic need. Water 0 + happy memory was
 * personal 21 while kingdom read 1: two faces, two truths. Now the
 * cap binds feeling too, and kingdom satisfaction averages these.
 */
/** V3.2963: a citizen's health for satisfaction — healthy 100,
 *  incubating 85, then stage drag. Same stages health.ts names. */
export function citizenHealthScore(citizen: { illness?: { stage: number; monthsSick?: number } | null }): number {
  const illness = citizen.illness ?? null;
  if (!illness) return 100;
  if ((illness.monthsSick ?? 1) === 0) return 85;
  return illness.stage >= 3 ? 15 : illness.stage === 2 ? 35 : 55;
}

export function personalSatisfactionScore(input: {
  foodScore: number; waterScore: number; housingScore: number;
  entertainmentScore: number; mood: number; opinionOfKing?: number;
  taxMoodDelta?: number; healthScore?: number;
}): { personalScore: number; feelingDelta: number; effectiveFeelingDelta: number; weakestBasic: number; capReasonAr: string | null } {
  const weighted =
    WEIGHT_FOOD * input.foodScore +
    WEIGHT_WATER * input.waterScore +
    WEIGHT_HOUSING * input.housingScore +
    WEIGHT_ENTERTAINMENT * input.entertainmentScore;
  // V3.2963 (Instinct live): illness caps personal satisfaction —
  // a stage-2 patient cannot read content while 46 of 50 are sick.
  const weakestBasic = Math.min(
    input.foodScore, input.waterScore, input.housingScore,
    input.healthScore ?? 100);
  const cap = Math.max(0, Math.round(weakestBasic)); // V3.1087: no artificial floor — absent basics mean zero
  const base = Math.min(Math.round(Math.max(0, Math.min(100, weighted))), cap);
  const feelingDelta = Math.max(-20, Math.min(20,
    Math.max(-15, Math.min(15, Math.round(Math.max(-100, Math.min(100, input.mood)) / 2))) +
    Math.max(-5, Math.min(5, Math.round(Math.max(-100, Math.min(100, input.opinionOfKing ?? 0)) / 5)))));
  const personalScore = Math.max(0, Math.min(cap, base + feelingDelta + (input.taxMoodDelta ?? 0)));
  // V3.2529 Instinct live: all basics 100 + positive feeling named
  // «مفيش ماء» at satisfaction/water 100 (tie chose water), while a
  // dry citizen with neutral feeling got no reason at all. The cap
  // binds only below 100, by weighted score or by feeling/tax.
  const capBinds = cap < 100 &&
    (Math.round(weighted) > cap ||
      base + feelingDelta + (input.taxMoodDelta ?? 0) > cap);
  const capReasonAr = capBinds
    ? input.waterScore <= input.foodScore && input.waterScore <= input.housingScore
      ? 'مفيش ماء واصل، فالرضا محبوس'
      : (input.healthScore ?? 100) <= input.foodScore &&
          (input.healthScore ?? 100) <= input.housingScore
        ? 'المرض واجع، فالرضا محبوس'
        : input.foodScore <= input.housingScore
          ? 'الأكل ناقص، فالرضا محبوس'
          : 'السكن ناقص، فالرضا محبوس'
    : null;
  return { personalScore, feelingDelta, effectiveFeelingDelta: personalScore - base, weakestBasic, capReasonAr };
}

/**
 * V3.491 (Instinct live): personal satisfaction was the kingdom's
 * 94 for everyone, even a child — only food was his. Now housing is
 * his own (home/hotel/roofless), entertainment adds his own bought
 * comfort, and his mood + opinion move the score within ±15.
 * Kingdom satisfaction and economy numbers are untouched.
 */
export function citizenSatisfactionView(
  citizen: Citizen,
  state: Pick<GameState, 'warehouse' | 'population' | 'citizens' | 'totalMonths' | 'needs' | 'cubes'> & Partial<Pick<GameState, 'taxPolicy' | 'citizenWealth'>>,
  mood = 0
): CitizenSatisfactionView {
  const agg = aggregateDailyFood({
    warehouse: state.warehouse,
    population: state.population,
    citizens: state.citizens,
    totalMonths: state.totalMonths,
    cubes: state.cubes,
  });
  const foodScore =
    agg.scores.get(citizen.id) ??
    citizenFoodScore(citizen, agg.access, state.totalMonths);
  const waterScore = state.needs.water;
  const housingScore = citizenHousingScore(citizen, state.cubes);
  const comfort =
    citizen.needComfortMonth === state.totalMonths
      ? Math.max(0, Math.min(5, citizen.needComfortPoints ?? 0))
      : 0;
  const entertainmentScore = Math.min(100, state.needs.entertainment + comfort);
  // V3.1087: same tax mood delta the kingdom mean uses — one truth.
  const taxMoodDelta = state.taxPolicy
    ? computeTaxMoodDelta(state.taxPolicy, state.citizenWealth ?? 0, state.population)
    : 0;
  const scored = personalSatisfactionScore({
    foodScore, waterScore, housingScore, entertainmentScore,
    mood, opinionOfKing: citizen.opinionOfKing, taxMoodDelta,
  });
  return { foodScore, waterScore, housingScore, entertainmentScore, ...scored };
}

export interface CitizenFoodEffectView {
  /** His real daily need (age + heavy job), units/day. */
  needPerDay: number;
  /** Distinct food types actually reaching him (shared warehouse via an
   *  operating source + his own household pantry), capped at 4. */
  varietyCount: number;
  /** Real variety bonus inside his food score: +5 per type beyond the
   *  first, +15 at four types; one type adds nothing. */
  varietyBonus: number;
  avg7: number | null;
  /** Real work-pace factor from his last-7-days food mean. */
  workFactor: number;
  linesAr: string[];
}

/**
 * V3.304: one honest food-effect view for the citizen card — variety,
 * satiety and effect with their real limits. Variety counts food types
 * present and reachable, not a per-meal menu he chose; satiety is the
 * daily score against his own need, not a stomach meter; the work
 * effect comes from the recorded 7-day mean (hunger drags pace to
 * 70%, thriving adds at most +5%, ordinary comfort adds nothing).
 * No number or logic changed — this only reads the engine.
 */
export function citizenFoodEffectView(
  citizen: Citizen,
  state: Pick<GameState, 'warehouse' | 'population' | 'citizens' | 'totalMonths' | 'cubes'>
): CitizenFoodEffectView {
  const operatingSource = hasRealFoodSource(state.cubes, state.citizens, state.totalMonths);
  const household = pantryByHousehold(state.citizens).get(citizen.householdId);
  let types = 0;
  for (const key of FOOD_RESOURCES) {
    if (
      (operatingSource && (state.warehouse[key] ?? 0) > 0) ||
      (household && (household.byGood[key] ?? 0) > 0)
    ) {
      types += 1;
    }
  }
  const varietyCount = Math.min(4, types);
  const varietyBonus = varietyCount > 1 ? (varietyCount - 1) * 5 : 0;
  const workingIds = workingCitizenIds(state.cubes, state.citizens, state.totalMonths);
  const needPerDay = citizenDailyFoodNeed(citizen, state.totalMonths, workingIds);
  const avg7 = meanNeedHistory7(citizen.needHistory7);
  const workFactor = livingEfficiencyFactor(citizen);
  const pct = Math.round(workFactor * 100);
  const linesAr: string[] = [
    `احتياجه ${unitsOrFractionCountAr(needPerDay)} أكل في اليوم${isWorkingHeavyJob(citizen, workingIds) ? ' (شغل تقيل بيزوّد احتياجه)' : ''}.`,
    varietyCount === 0
      ? 'مفيش أكل واصل له دلوقتي، فلا تنوع ولا شبع.'
      : `التنوع الواصل له ${typesCountAr(varietyCount)} من 4 أنواع${varietyBonus > 0 ? ` وبيزوّد غذاؤه +${pointsCountAr(varietyBonus)}`: '\nنوع واحد مش بيزوّد حاجة؛'}؛\nالتنوع بيتحسب من الأنواع الموجودة والواصلة،\nمش من وجبة اختارها بنفسه.`,
    avg7 === null
      ? 'لسه مفيش سجل أكل 7 أيام،\nفأكله مش مأثر على سرعة شغله دلوقتي.'
      : workFactor < 1
        ? `جوع آخر 7 أيام (متوسط ${avg7} من 100) مخلّي سرعة\nشغله ${pct} %؛ أقصى بطء 70% عند الجوع الكامل.`
        : workFactor > 1
          ? `أكل آخر 7 أيام (متوسط ${avg7} من 100) مزوّد سرعة\nشغله لـ${pct}%، وده أقصاه +5%.`
          : `أكل آخر 7 أيام (متوسط ${avg7} من 100) كافي،\nفسرعة شغله كاملة من غير زيادة؛\nالشبع العادي مش مكافأة.`,
  ];
  return { needPerDay, varietyCount, varietyBonus, avg7, workFactor, linesAr };
}

// V3.1348: one staffed-shelf food reading shared by the citizen
// food view and the food/water card (same law as
// advisorFoodDaysLeft V3.1343) — only a staffed shop/market/bakery
// shelf counts; a stopped shop sells nobody, and clothes on the
// same shelf are not food. Absent store data reads zero shelf.
export function staffedShelfFood(
  state: Pick<GameState, 'population' | 'citizens' | 'cubes'>
    & { chains?: GameState['chains'] }
): number {
  const SHELF_FOODS = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
  let shelfFood = 0;
  const stores = state.chains?.stores;
  if (!stores) return 0;
  const population = Math.max(0, Math.floor(state.population) || 0);
  const staffing = computeStaffing(
    state.cubes as Cube[], population, state.citizens as Citizen[]
  );
  for (const [key, store] of Object.entries(stores)) {
    if (!store) continue;
    const [cubeIdRaw, slotRaw] = key.split(':');
    const cube = state.cubes.find((c) => c.id === Number(cubeIdRaw));
    const slot = slotRaw === '1' ? 1 : 0;
    const themeId = cube
      ? (slot === 0 ? cube.themeId : cube.secondThemeId) : null;
    if (!cube || cube.owner !== 'player' || cube.degraded ||
        (themeId !== 'shop' && themeId !== 'grand_market' &&
         themeId !== 'bakery') ||
        !staffing.staffedSlots.has(makeSlotKey(cube.id, slot as 0 | 1))) {
      continue;
    }
    for (const good of SHELF_FOODS) {
      const qty = (store as Record<string, number>)[good];
      if (typeof qty === 'number' && Number.isFinite(qty) && qty > 0) {
        shelfFood += qty;
      }
    }
  }
  return shelfFood;
}

// V3.1353: one reachable-food total — warehouse food only when it
// can reach people through a staffed food source or a staffed
// point of sale whose shelf the warehouse can restock (the
// advisor's V3.1351 law: a standing shop with no crew sells
// nobody), plus the staffed shelf itself (V3.1343 law). A full
// warehouse behind stopped buildings is a locked storehouse.
export function reachableFoodTotal(
  state: Pick<GameState, 'warehouse' | 'population' | 'citizens' | 'cubes' | 'totalMonths'>
    & { chains?: GameState['chains'] }
): number {
  const REACH_THEMES = [
    'farm', 'wheat_farm', 'sea', 'orchard', 'pasture',
    // V3.2599: palm grove/apiary reach warehouse food
    // like every other staffed food source (advisor
    // FOOD_SOURCE_THEME_IDS law); bakery already here.
    'palm_grove', 'apiary',
    'shop', 'grand_market', 'bakery',
  ];
  const staffing = computeStaffing(
    state.cubes as Cube[], state.population, state.citizens as Citizen[]
  );
  const warehouseReachable = state.cubes.some((cube) =>
    cube.owner === 'player' && !cube.degraded &&
    ([0, 1] as const).some((slot) => {
      const themeId = slot === 0 ? cube.themeId : cube.secondThemeId;
      return themeId !== null && REACH_THEMES.includes(themeId) &&
        staffing.staffedSlots.has(makeSlotKey(cube.id, slot));
    }));
  const warehouseFood = warehouseReachable
    ? getTotalFood(state.warehouse)
    : 0;
  return warehouseFood + staffedShelfFood(state);
}

// ── V3.342 citizen food need/variety/effect honesty ────────────────
// One view over the same aggregateDailyFood scores the engine
// records at day rollover, read by the citizen card (one citizen in
// focus) and the satisfaction panel (the whole registry). It fixes
// what the V3.304 card text hid: the detailed need (0.6/1/0.8,
// ×1.3 heavy) only scores satisfaction while the units actually
// deducted are a flat 1 per person; variety is the reachable type
// union (warehouse through an operating source + his own household
// pantry) capped at 4, and its +5-per-extra-type bonus is nominal
// inside a score already capped at 100, so it can add less or
// nothing at the ceiling; health under 30 drags the score by 10;
// the work effect reads however many days are actually recorded
// (not always 7), is neutral at a 60–89 mean, drags below 60 to a
// 70% floor and adds at most +5% from 90, and it only bends a crew
// pace averaged with co-workers who have a record — a citizen with
// no job has no pace to bend. No numbers or logic changed.
export interface CitizenFoodNeedVarietyEffectView {
  titleAr: string;
  linesAr: string[];
  citizenCount: number;
  population: number;
  avgFoodScore: number;
  hungerActive: boolean;
  operatingSource: boolean;
  warehouseFood: number;
  shelfFood: number;
  warehouseTypes: number;
  pantryTotal: number;
  pantryHouseholds: number;
  detailedNeedTotal: number;
  actualDailyUnits: number;
  heavyCount: number;
  scoreBelow25: number;
  score25To59: number;
  score60To89: number;
  score90Plus: number;
  varietyZero: number;
  varietyOne: number;
  varietyTwo: number;
  varietyThree: number;
  varietyFourPlus: number;
  historyNone: number;
  historyDrag: number;
  historyNeutral: number;
  historyBonus: number;
  citizenAge: number | null;
  citizenNeedPerDay: number | null;
  citizenFoodScore: number | null;
  citizenReachablePerCitizen: number | null;
  citizenCoverage: number | null;
  citizenHouseholdMembers: number | null;
  citizenHouseholdPantry: number | null;
  citizenVarietyRaw: number | null;
  citizenVarietyCount: number | null;
  citizenVarietyBonus: number | null;
  citizenHealthDrag: number | null;
  citizenHistoryDays: number | null;
  citizenAvgHistory: number | null;
  citizenWorkFactor: number | null;
  citizenHasJob: boolean | null;
}

export function citizenFoodNeedVarietyEffectView(
  state: Pick<GameState, 'warehouse' | 'population' | 'citizens' | 'totalMonths' | 'cubes' | 'hungerFlag'>
    & { chains?: GameState['chains'] },
  citizenId?: number | null,
): CitizenFoodNeedVarietyEffectView {
  const citizens = state.citizens ?? [];
  const population = Math.max(0, Math.floor(state.population) || 0);
  const operatingSource = hasRealFoodSource(state.cubes, citizens, state.totalMonths);
  const agg = aggregateDailyFood({
    warehouse: state.warehouse,
    population: state.population,
    citizens,
    totalMonths: state.totalMonths,
    cubes: state.cubes,
  });
  const households = pantryByHousehold(citizens);
  const workingIds = workingCitizenIds(state.cubes, citizens, state.totalMonths);
  const warehouseFood = getTotalFood(state.warehouse);
  const shelfFood = staffedShelfFood(state);
  let warehouseTypes = 0;
  for (const key of FOOD_RESOURCES) {
    if ((state.warehouse[key] ?? 0) > 0) warehouseTypes += 1;
  }
  let pantryTotal = 0;
  let pantryHouseholds = 0;
  for (const h of households.values()) {
    pantryTotal += h.total;
    if (h.total > 0) pantryHouseholds += 1;
  }

  let detailedNeedTotal = 0;
  let heavyCount = 0;
  let scoreBelow25 = 0;
  let score25To59 = 0;
  let score60To89 = 0;
  let score90Plus = 0;
  let varietyZero = 0;
  let varietyOne = 0;
  let varietyTwo = 0;
  let varietyThree = 0;
  let varietyFourPlus = 0;
  let historyNone = 0;
  let historyDrag = 0;
  let historyNeutral = 0;
  let historyBonus = 0;
  const varietyRawOf = (c: Citizen): number => {
    const household = households.get(c.householdId);
    let types = 0;
    for (const key of FOOD_RESOURCES) {
      if (
        (operatingSource && (state.warehouse[key] ?? 0) > 0) ||
        (household && (household.byGood[key] ?? 0) > 0)
      ) {
        types += 1;
      }
    }
    return types;
  };
  for (const c of citizens) {
    detailedNeedTotal += citizenDailyFoodNeed(c, state.totalMonths, workingIds);
    if (isWorkingHeavyJob(c, workingIds)) heavyCount += 1;
    const score = agg.scores.get(c.id) ?? 0;
    if (score < 25) scoreBelow25 += 1;
    else if (score < 60) score25To59 += 1;
    else if (score < 90) score60To89 += 1;
    else score90Plus += 1;
    const raw = varietyRawOf(c);
    if (raw === 0) varietyZero += 1;
    else if (raw === 1) varietyOne += 1;
    else if (raw === 2) varietyTwo += 1;
    else if (raw === 3) varietyThree += 1;
    else varietyFourPlus += 1;
    const mean = meanNeedHistory7(c.needHistory7);
    if (mean === null) historyNone += 1;
    else if (mean < 60) historyDrag += 1;
    else if (mean < 90) historyNeutral += 1;
    else historyBonus += 1;
  }
  detailedNeedTotal = Number(detailedNeedTotal.toFixed(2));
  const actualDailyUnits = population * FOOD_PER_PERSON_PER_DAY;
  const avgFoodScore = citizens.length > 0 ? Math.round(agg.avgScore) : 0;
  const hungerActive =
    population > 0 &&
    (state.hungerFlag || (citizens.length > 0 && agg.avgScore < HUNGER_AVG_SCORE_THRESHOLD));

  const citizen =
    citizenId != null ? citizens.find((c) => c.id === citizenId) ?? null : null;
  let citizenAge: number | null = null;
  let citizenNeedPerDay: number | null = null;
  let citizenFoodScore: number | null = null;
  let citizenReachablePerCitizen: number | null = null;
  let citizenCoverage: number | null = null;
  let citizenHouseholdMembers: number | null = null;
  let citizenHouseholdPantry: number | null = null;
  let citizenVarietyRaw: number | null = null;
  let citizenVarietyCount: number | null = null;
  let citizenVarietyBonus: number | null = null;
  let citizenHealthDrag: number | null = null;
  let citizenHistoryDays: number | null = null;
  let citizenAvgHistory: number | null = null;
  let citizenWorkFactor: number | null = null;
  let citizenHasJob: boolean | null = null;
  let citizenLinesAr: string[] = [];
  if (citizen) {
    citizenAge = ageYears(citizen, state.totalMonths);
    citizenNeedPerDay = citizenDailyFoodNeed(citizen, state.totalMonths, workingIds);
    citizenFoodScore = agg.scores.get(citizen.id) ?? 0;
    const household = households.get(citizen.householdId);
    citizenHouseholdMembers = household?.members ?? 1;
    citizenHouseholdPantry = household?.total ?? 0;
    const pantryPerMember =
      citizenHouseholdMembers > 0
        ? citizenHouseholdPantry / citizenHouseholdMembers
        : 0;
    citizenReachablePerCitizen = Number(
      (agg.access.foodPerCapita + pantryPerMember).toFixed(2),
    );
    citizenCoverage =
      citizenNeedPerDay > 0
        ? Number((citizenReachablePerCitizen / citizenNeedPerDay).toFixed(2))
        : 0;
    citizenVarietyRaw = varietyRawOf(citizen);
    citizenVarietyCount = Math.min(4, citizenVarietyRaw);
    citizenVarietyBonus =
      citizenVarietyCount > 1 ? (citizenVarietyCount - 1) * 5 : 0;
    const health =
      typeof citizen.attrs?.health === 'number' && Number.isFinite(citizen.attrs.health)
        ? citizen.attrs.health
        : 50;
    citizenHealthDrag = health < 30 ? -10 : 0;
    citizenHistoryDays = (citizen.needHistory7 ?? []).filter(
      (v) => typeof v === 'number' && Number.isFinite(v),
    ).length;
    citizenAvgHistory = meanNeedHistory7(citizen.needHistory7);
    citizenWorkFactor = livingEfficiencyFactor(citizen);
    citizenHasJob = workingIds.has(citizen.id);
    const heavy = isWorkingHeavyJob(citizen, workingIds);
    const pct = Math.round(citizenWorkFactor * 100);
    // V3.841: each fact its own short visual line (under-12 law);
    // panels render one entry per line and swallowed embedded breaks.
    citizenLinesAr = [
      `المواطن ده عمره ${yearsCountAr(citizenAge)}`,
      `حاجته التفصيلية ${unitsOrFractionCountAr(citizenNeedPerDay)} يوميًا`,
      ...(heavy
        ? [`شغل تقيل يزوّد حاجته ${HEAVY_FOOD_NEED_EXTRA_PCT}٪`]
        : citizenAge < 14
          ? ['طفل أقل من 14']
          : citizenAge >= 60
            ? ['من 60 سنة']
            : []),
      'الحاجة بتحسب درجة غذاؤه ورضاه بس',
      'الخصم الفعلي ثابت وحدة واحدة',
      'عن كل شخص يوميًا مهما حاجته',
      `الواصل له حوالي ${unitsOrFractionCountAr(citizenReachablePerCitizen)} للفرد`,
      `نصيب مخزن المملكة ${unitsOrFractionCountAr(Number(agg.access.foodPerCapita.toFixed(2)))}`,
      `مخزون أسرته ${unitsOrFractionCountAr(citizenHouseholdPantry)}`,
      `${countedVerbAr(citizenHouseholdMembers, 'فرد أسرته', 'فردا أسرته', 'أفراد أسرته')}: ${individualsCountAr(citizenHouseholdMembers)}`,
      ...(operatingSource
        ? []
        : ['مخزن المملكة مقفل بلا مصدر شغال', 'مش محسوب واصل له']),
      `تغطيته ${Math.round(citizenCoverage * 100)}٪ من حاجته`,
      `درجة غذاؤه دلوقتي ${citizenFoodScore} من 100`,
      ...(citizenHealthDrag < 0
        ? ['صحته تحت 30 من 100', 'الدرجة ناقصة 10 نقطة بسببها']
        : []),
      'الدرجة من مخزون واصل',
      'مش وجبة مسجلة أكلها بنفسه',
      ...(citizenVarietyRaw === 0
        ? [
            'تنوعه صفر',
            'مفيش نوع أكل واصل له',
            'لا مخزن مملكة ولا أسرته',
            'فلا تنوع ولا شبع',
            'أكل أسرة تانية مش بيتحسب',
            'رف محل ما اشتراش منه مش بيتحسب',
          ]
        : [
            `تنوعه الواصل ${typesCountAr(citizenVarietyRaw)}`,
            `بيتحسب ${typesCountAr(citizenVarietyCount)} من ${typesObjectCountAr(4)} بسقف التنوع`,
            ...(citizenVarietyBonus > 0
              ? [
                  `علاوته الاسمية +${pointsCountAr(citizenVarietyBonus)} في الدرجة`,
                  'الدرجة آخرها 100',
                  'ممكن تضيف أقل أو ما تضيفش',
                  'لو الدرجة مليانة أصلًا',
                ]
              : ['نوع واحد مش بيزوّد حاجة']),
            'التنوع من الأنواع الواصلة',
            'مش من وجبة اختارها',
            'كل نوع فوق أربعة مش بيزوّد',
          ]),
      ...(citizenAvgHistory === null
        ? [
            'لسه مفيش يوم أكل مسجل',
            'أكله مش مأثر على سرعته',
            'مفيش أثر متخمن',
          ]
        : [
            `سجل أكله ${daysObjectCountAr(citizenHistoryDays)} من آخر ${daysObjectCountAr(NEED_HISTORY_CAP)}`,
            `متوسطه ${citizenAvgHistory} من 100`,
            ...(citizenWorkFactor < 1
              ? [
                  'أقل من 60 نقطة',
                  `عامل سرعته الشخصي ${pct}%`,
                  'أقصى بطء 70% عند الجوع',
                ]
              : citizenWorkFactor > 1
                ? ['من 90 نقطة', `عامل سرعته الشخصي ${pct}%`, 'ده أقصاه +5%']
                : [
                    'من 60 لأقل من 90 نقطة',
                    'عامل سرعته كامل بلا زيادة',
                    'الشبع العادي مش مكافأة',
                  ]),
            ...(citizenHasJob
              ? [
                  'العامل بيتلخبط في متوسط طاقم شغله',
                  'سرعة الطاقم مش رقمه لوحده',
                ]
              : ['مالوش شغل حاليًا', 'مفيش سرعة إنتاج بيأثر فيها']),
          ]),
    ];
  }

  const linesAr = [
    ...(citizens.length === 0
      ? ['مفيش مواطنين مسجلين', 'مفيش حاجة ولا تنوع يتحسب']
      : [
          `${countedVerbAr(citizens.length, 'المواطن المسجل', 'المواطنان المسجلان', 'المواطنون المسجلون')}: ${citizensCountAr(citizens.length)}`,
          `متوسط درجة غذاؤهم ${avgFoodScore} من 100`,
          `تحت 25 نقطة: ${citizensCountAr(scoreBelow25)}`,
          `من 25 لأقل من 60 نقطة: ${citizensCountAr(score25To59)}`,
          `من 60 لأقل من 90 نقطة: ${citizensCountAr(score60To89)}`,
          `من 90 نقطة: ${citizensCountAr(score90Plus)}`,
          'الدرجة من مخزون واصل وحاجة',
          'مش سجل وجبة أكلها بنفسه',
        ]),
    `حاجتهم التفصيلية مجمعة ${unitsOrFractionCountAr(detailedNeedTotal)} يوميًا`,
    `حاجة الطفل ${CHILD_FOOD_NEED_PCT}٪ من البالغ`,
    'حاجة البالغ وحدة كاملة',
    `من 60 سنة ${ELDER_FOOD_NEED_PCT}٪ من البالغ`,
    `الشغل التقيل يزوّدها ${HEAVY_FOOD_NEED_EXTRA_PCT}٪`,
    `${countedVerbAr(heavyCount, 'صاحب الشغل التقيل', 'صاحبا الشغل التقيل', 'أصحاب الشغل التقيل')}: ${workersCountAr(heavyCount)}`,
    'الحاجة بتحسب الدرجة والرضا بس',
    `الخصم الفعلي ${unitsOrFractionCountAr(actualDailyUnits)} يوميًا`,
    'وحدة ثابتة عن كل شخص',
    `سكان المملكة: ${soulsCountAr(population)}`,
    ...(population !== citizens.length
      ? [
          'عدد السكان مختلف عن المسجلين',
          'الخصم على عدد السكان',
          'الحاجة التفصيلية على المسجلين',
        ]
      : []),
    'الخصم من مخزون الأسرة الأول',
    'بحد أفرادها',
    'الباقي من مخزن المملكة',
    'لو المصدر شغال بطاقمه',
    'الناقص مش دين',
    ...(operatingSource
      ? [
          'مصدر الأكل شغال بطاقمه',
          `مخزن المملكة ${unitsOrFractionCountAr(warehouseFood)}`,
          ...(shelfFood > 0
            ? [`ورفوف البيع ${unitsOrFractionCountAr(shelfFood)} أكل للبيع`]
            : []),
          `من ${typesAfterMinCountAr(warehouseTypes)} واصل للناس`,
          `مخزون بيوت الناس ${unitsOrFractionCountAr(pantryTotal)}`,
          `عند ${familiesAtCountAr(pantryHouseholds)}`,
          // V3.973: the remainder above comes from the kingdom
          // warehouse when a source operates, so own-stock-only
          // contradicted it; what stays true is another family's
          // pantry is never counted for this one.
          'مخزون أسرة تانية مش بيتحسب لها',
        ]
      : [
          'مفيش مصدر أكل شغال بطاقمه',
          `مخزن المملكة ${unitsOrFractionCountAr(warehouseFood)}`,
          ...(shelfFood > 0
            ? [`ورفوف البيع ${unitsOrFractionCountAr(shelfFood)} أكل للبيع`]
            : []),
          `من ${typesAfterMinCountAr(warehouseTypes)} مقفل ومش واصل لحد`,
          `اللي بيأكل الناس مخزون بيوتهم ${unitsOrFractionCountAr(pantryTotal)}`,
          `عند ${familiesAtCountAr(pantryHouseholds)}`,
          'كل أسرة من مخزونها هي بس',
        ]),
    'التنوع الواصل للمواطنين:',
    `بلا تنوع: ${citizensCountAr(varietyZero)}`,
    `${theyHaveAr(varietyOne)} نوع واحد: ${citizensCountAr(varietyOne)}`,
    `${theyHaveAr(varietyTwo)} نوعين: ${citizensCountAr(varietyTwo)}`,
    `${theyHaveAr(varietyThree)} تلاتة أنواع: ${citizensCountAr(varietyThree)}`,
    `${theyHaveAr(varietyFourPlus)} أربعة أنواع أو أكتر: ${citizensCountAr(varietyFourPlus)}`,
    'التنوع بيتحسب لحد 4 أنواع',
    'علاوته +5 نقطة عن كل نوع',
    'بعد الأول لحد +15 نقطة',
    'جوه درجة آخرها 100',
    'ممكن ما تضيفش كلها لو مليانة',
    'أي نوع فوق أربعة مش بيزوّد',
    'أثر سجل الأكل على العمل:',
    `بلا سجل: ${citizensCountAr(historyNone)}`,
    'مفيش أثر متخمن لهم',
    `متوسطهم أقل من 60 نقطة: ${citizensCountAr(historyDrag)}`,
    'عاملهم بين 70% وأقل من 100%',
    `متوسطهم من 60 لأقل من 90 نقطة: ${citizensCountAr(historyNeutral)}`,
    'عاملهم كامل بلا زيادة',
    `متوسطهم من 90 نقطة: ${citizensCountAr(historyBonus)}`,
    'عاملهم لحد +5%',
    'العامل بيتلخبط في متوسط الطاقم',
    'اللي مالوش شغل مفيش سرعة يأثر فيها',
    ...(hungerActive
      ? [
          'الجوع شغال دلوقتي',
          `بيحد رضا المملكة عند ${HUNGER_SATISFACTION_CAP} من 100`,
          `درجة الغذاء وزنها ${Math.round(WEIGHT_FOOD * 100)}% في الرضا`,
          'أضعف أساسي بيحد الرضا',
          'التنوع مش بيلغي حد الجوع',
          'الشبع الجزئي مش بيلغيه',
        ]
      : [
          'الجوع مش شغال دلوقتي',
          `لو المتوسط نزل تحت ${pointsCountAr(HUNGER_AVG_SCORE_THRESHOLD)}`,
          'أو انقطع المصدر',
          'ومخزون البيوت ما غطاش',
          `الجوع بيحد الرضا عند ${HUNGER_SATISFACTION_CAP} من 100`,
          `درجة الغذاء وزنها ${Math.round(WEIGHT_FOOD * 100)}% في الرضا`,
          'أضعف أساسي بيحده',
        ]),
    ...citizenLinesAr,
  ];

  return {
    titleAr: 'طعام المواطن — حاجة وتنوع وأثر',
    linesAr,
    citizenCount: citizens.length,
    population,
    avgFoodScore,
    hungerActive,
    operatingSource,
    warehouseFood,
    shelfFood,
    warehouseTypes,
    pantryTotal,
    pantryHouseholds,
    detailedNeedTotal,
    actualDailyUnits,
    heavyCount,
    scoreBelow25,
    score25To59,
    score60To89,
    score90Plus,
    varietyZero,
    varietyOne,
    varietyTwo,
    varietyThree,
    varietyFourPlus,
    historyNone,
    historyDrag,
    historyNeutral,
    historyBonus,
    citizenAge,
    citizenNeedPerDay,
    citizenFoodScore,
    citizenReachablePerCitizen,
    citizenCoverage,
    citizenHouseholdMembers,
    citizenHouseholdPantry,
    citizenVarietyRaw,
    citizenVarietyCount,
    citizenVarietyBonus,
    citizenHealthDrag,
    citizenHistoryDays,
    citizenAvgHistory,
    citizenWorkFactor,
    citizenHasJob,
  };
}

export interface FoodWaterStockView {
  warehouseFood: number;
  /** Food on a staffed shop/market/bakery shelf (V3.1347). */
  shelfFood: number;
  foodTypes: number;
  pantryTotal: number;
  operatingSource: boolean;
  /** Units actually deducted per day: population × 1, flat. */
  dailyFoodUnits: number;
  /** Warehouse-only days at the flat daily draw, no new production. */
  warehouseFoodDays: number;
  avgFoodScore: number;
  hungerActive: boolean;
  waterStock: number;
  waterSource: boolean;
  /** Units actually deducted per day for drinking (0 without a well). */
  dailyWaterUnits: number;
  waterScore: number;
  /** Planning estimate incl. production draw; Infinity = covered. */
  waterDays: number;
  linesAr: string[];
}

/**
 * V3.316: one honest kingdom food/water view — stock, consumption
 * and hunger with their real limits. The distinction the player
 * must see: units actually deducted each day are FLAT
 * (FOOD_PER_PERSON_PER_DAY = 1 per person, pantry first per
 * household, then the warehouse through an operating source),
 * while the detailed per-citizen need (0.6 child / 1 adult /
 * 0.8 elder, ×1.3 heavy job) only scores food satisfaction — it
 * does not change the units taken. Water drinking is
 * floor(population / 2) units a day and only through a standing
 * well; thirst is kingdom-level, there is no per-citizen thirst
 * record. No number or logic changed — this only reads the engine.
 */
export function foodWaterStockView(
  state: Pick<GameState, 'warehouse' | 'population' | 'citizens' | 'totalMonths' | 'cubes' | 'hungerFlag'>
    & { chains?: GameState['chains'] }
): FoodWaterStockView {
  const population = Math.max(0, Math.floor(state.population) || 0);
  const warehouseFood = getTotalFood(state.warehouse);
  let foodTypes = 0;
  for (const key of FOOD_RESOURCES) {
    if ((state.warehouse[key] ?? 0) > 0) foodTypes += 1;
  }
  const pantryTotal = pantryTotals(state.citizens).total;
  const operatingSource = hasRealFoodSource(state.cubes, state.citizens, state.totalMonths);
  const dailyFoodUnits = population * FOOD_PER_PERSON_PER_DAY;
  const warehouseFoodDays = dailyFoodUnits > 0
    ? Math.floor(warehouseFood / dailyFoodUnits)
    : 0;
  // V3.1347/V3.1348: shared staffed-shelf reading above.
  const shelfFood = staffedShelfFood(state);
  const stockFoodDays = dailyFoodUnits > 0
    ? Math.floor((warehouseFood + shelfFood) / dailyFoodUnits)
    : 0;
  const avgFoodScore = Math.round(aggregateDailyFood({
    warehouse: state.warehouse,
    population: state.population,
    citizens: state.citizens,
    totalMonths: state.totalMonths,
    cubes: state.cubes,
  }).avgScore);
  const hungerActive = population > 0
    && (state.hungerFlag || avgFoodScore < HUNGER_AVG_SCORE_THRESHOLD);
  const waterStock = Math.max(0, state.warehouse.water ?? 0);
  const waterSource = hasRealWaterSource(state.cubes);
  const dailyWaterUnits = waterSource
    ? Math.floor(population / PEOPLE_PER_WATER_PER_DAY)
    : 0;
  const waterScore = waterSource && population > 0
    ? Math.round(Math.min(100, (waterStock / population) * 100))
    : 0;
  const waterDays = computeWaterDaysOfSupply(state.warehouse, state.cubes, population);
  const linesAr: string[] = [
    shelfFood > 0
      ? `مخزون أكل المملكة ${unitsOrFractionCountAr(warehouseFood)} من ${typesAfterMinCountAr(foodTypes)}،\nورفوف البيع ${unitsOrFractionCountAr(shelfFood)}،\nومخزون بيوت الناس ${unitsOrFractionCountAr(pantryTotal)}؛\nمخزون البيت لأسرته بس ومش بيغذي غيرها،\nوالمية مش أكل.`
      : `مخزون أكل المملكة ${unitsOrFractionCountAr(warehouseFood)} من ${typesAfterMinCountAr(foodTypes)}،\nومخزون بيوت الناس ${unitsOrFractionCountAr(pantryTotal)}؛\nمخزون البيت لأسرته بس ومش بيغذي غيرها،\nوالمية مش أكل.`,
    operatingSource
      ? 'مصدر الأكل شغال، فأكل المخزن واصل للناس.'
      : 'مفيش مصدر أكل شغال بطاقمه،\nفأكل المخزن مقفل ومش واصل لحد؛\nاللي في بيوت الناس بس هو اللي بيأكل أصحابه.',
    `أكل الناس: كل يوم بيتخصم ${unitsOrFractionCountAr(dailyFoodUnits)} أكل —\nوحدة واحدة عن كل شخص،\nرقم ثابت للكل؛ الطفل والكبير وصاحب الشغل التقيل زي\nبعض في الخصم. الخصم من مخزون البيت الأول بحد\nاحتياج أسرته، والباقي من مخزن المملكة لو المصدر شغال،\nولو المخزون ما كفاش بياكلوا الموجود والباقي مش دين\nعليهم.`,
    `الاحتياج التفصيلي — طفل أقل من 14 سنة\nحاجته ${CHILD_FOOD_NEED_PCT}٪ من البالغ، والبالغ وحدة كاملة،\nومن 60 سنة ${ELDER_FOOD_NEED_PCT}٪، والشغل التقيل يزوّدها ${HEAVY_FOOD_NEED_EXTRA_PCT}٪ —\nده بيحسب درجة الغذاء والرضا\nبس، مش الوحدات اللي بتتخصم؛\nفالدرجة ممكن تنزل رغم إن الخصم اليومي ثابت.`,
    shelfFood > 0
      ? `المخزن ورفوف البيع يكفي حوالي ${daysCountAr(stockFoodDays)}\nبأكل اليوم ومن غير إنتاج جديد؛\nمخزون البيوت مش محسوب هنا لأنه\nلكل أسرة لوحدها.`
      : operatingSource
      ? `مخزن المملكة يكفي حوالي ${daysCountAr(warehouseFoodDays)} بأكل اليوم ومن\nغير إنتاج جديد؛ مخزون البيوت مش محسوب هنا لأنه\nلكل أسرة لوحدها.`
      : `مخزن المملكة فيه ما يكفي حوالي ${daysCountAr(warehouseFoodDays)}،\nبس الرقم ده مش واصل للناس طول ما مفيش\nمصدر شغال؛ مخزون البيوت مش محسوب هنا\nلأنه لكل أسرة لوحدها.`,
    hungerActive
      ? `الجوع شغال دلوقتي: متوسط درجة الغذاء ${avgFoodScore} من 100،\nوالجوع بيحد الرضا عند ${HUNGER_SATISFACTION_CAP} من 100 لحد ما الأكل يوصل.`
      : `الجوع مش شغال دلوقتي: متوسط درجة الغذاء ${avgFoodScore} من 100؛\nلو نزل تحت ${pointsCountAr(HUNGER_AVG_SCORE_THRESHOLD)} أو انقطع المصدر ومخزون البيوت\nما غطاش، الجوع بيشتغل وبيحد الرضا عند ${HUNGER_SATISFACTION_CAP} من 100.`,
    waterSource
      ? `المية المخزونة ${unitsOrFractionCountAr(waterStock)} والبئر شغال؛\nالشرب الفعلي ${unitsOrFractionCountAr(dailyWaterUnits)} في اليوم — وحدة عن\nكل شخصين — ودرجة المية ${waterScore} من 100.`
      : `المية المخزونة ${unitsOrFractionCountAr(waterStock)}، بس مفيش بئر صالح،\nفالمية مش واصلة للناس ودرجة المية صفر ومفيش شرب\nبيتخصم.`,
    'العطش على مستوى المملكة كلها،\nمفيش سجل عطش لكل مواطن لوحده؛\nدرجة المية من المخزون على عدد الناس.',
    // V3.1355: no standing well = locked water — never print
    // a days estimate beside the locked line above.
    !waterSource
      ? 'أيام المية مش محسوبة طول ما مفيش بئر شغال؛\nالمخزون مقفل ومش واصل لحد.\nابنِ بئر أو صلّح الواقف عشان المية توصل.'
      : waterDays === Infinity
      ? 'تقدير أيام المية: إنتاج الآبار بيغطي الشرب وسحب الإنتاج،\nفالمخزون مش بينقص بالوتيرة دي.\nالشرب مش السحب الوحيد؛ المزارع والإنتاج بيسحبوا مية من\nالمخزن كمان.'
      : `تقدير أيام المية حوالي ${daysCountAr(Math.floor(waterDays))}،\nوده حساب تخطيطي بيجمع شرب الناس وسحب المزارع والإنتاج\nوإنتاج الآبار بوتيرة كاملة؛ الشرب مش السحب الوحيد من\nالمخزن.`,
  ];
  return {
    warehouseFood, shelfFood, foodTypes, pantryTotal, operatingSource,
    dailyFoodUnits, warehouseFoodDays, avgFoodScore, hungerActive,
    waterStock, waterSource, dailyWaterUnits, waterScore, waterDays,
    linesAr,
  };
}
