import {
  ARREARS_PENALTY_MAX,
  ARREARS_PENALTY_PER_CAPITA,
  ENTERTAINMENT_CAFE_BONUS,
  ENTERTAINMENT_MOSQUE_BONUS,
  ENTERTAINMENT_RESTAURANT_BONUS,
  ENTERTAINMENT_SEA_BONUS,
  ENTERTAINMENT_SHOP_OR_MARKET_BONUS,
  ENTERTAINMENT_THEATER_BONUS,
  ENTERTAINMENT_VARIETY_BONUS,
  ENTERTAINMENT_VARIETY_MIN_TYPES,
  FOOD_PER_PERSON_PER_DAY,
  FOOD_RESOURCES,
  GRID_SIZE,
  GROWTH_SATISFACTION_MIN,
  HOUSE_CAPACITY,
  HUNGER_SATISFACTION_CAP,
  LEVEL_1_POPULATION_FLOOR,
  PEOPLE_PER_WATER_PER_DAY,
  POPULATION_CHANGE_STEP,
  REPUTATION_DRIFT_FACTOR,
  SCHOOL_REPUTATION_MULTIPLIER,
  SHRINK_SATISFACTION_BELOW,
  THEMES,
  TICKS_PER_DAY,
  WAGE_BY_THEME,
  WEIGHT_ENTERTAINMENT,
  WEIGHT_FOOD,
  WEIGHT_HOUSING,
  WEIGHT_WATER,
} from './constants';
import { aggregateDailyFood, citizenHousingScore, hasRealFoodSource, pantryByHousehold, pantryTotals, personalSatisfactionScore, citizenHealthScore, HUNGER_AVG_SCORE_THRESHOLD } from './needs';
import { computeCitizenMood } from './mood';
export { hasRealFoodSource };
import { CHAIN_RECIPES } from './chains';
import { needComfortBonus } from './humanNeeds';
import { computeEmploymentCounts, workingCitizenIds } from './workerCounts';
import { computeStaffing, makeSlotKey } from './production';
import { CLASS_RANK } from './classes';
import type { Citizen, Cube, FoodResourceKey, NeedsBreakdown, ThemeId, Warehouse } from './types';

// Strictly counts Fish + Crops + Wheat + Fruit + Meat + Bread. Water NEVER counts as food.
export function getTotalFood(warehouse: Warehouse): number {
  return FOOD_RESOURCES.reduce((sum, key) => sum + Math.max(0, warehouse[key] ?? 0), 0);
}

/** Families' bought pantry, eaten before the central warehouse.
 *  Only finite positive quantities count; forged values are refused. */
export function getPantryFoodTotal(
  citizens: readonly Pick<Citizen, 'foodPantry'>[]
): number {
  let pantry = 0;
  for (const c of citizens) {
    if (!c.foodPantry) continue;
    for (const qty of Object.values(c.foodPantry)) {
      if (typeof qty === 'number' && Number.isFinite(qty) && qty > 0) {
        pantry += qty;
      }
    }
  }
  return pantry;
}

/**
 * First-session fix S1: how many days the stored water lasts, computed
 * from the REAL flows — never a scripted day count.
 *   daily drinking   = floor(population / PEOPLE_PER_WATER_PER_DAY)
 *                      (the same draw processDayRolloverPeople makes)
 *   daily farm draw  = Σ over the king's own buildings of water-per-cycle
 *                      × cycles-per-day at full pace, where water-per-cycle
 *                      comes from the chain recipe when the theme is
 *                      chain-managed (its single source of truth), else
 *                      from the theme's declared inputs
 *   daily production = Σ themes whose output is water (wells) on
 *                      standing, non-degraded buildings only — the
 *                      same definition hasRealWaterSource uses, so a
 *                      stopped well never stretches this estimate
 *                      and hides the shortage it exists to warn of
 *                      (V3.282)
 * Returns Infinity when production covers consumption (a well-fed
 * kingdom is never warned), and the raw stored amount when nobody
 * drinks yet. This is a planning figure for guidance: it assumes
 * buildings run at full pace, so it warns early rather than late.
 */
export function computeWaterDaysOfSupply(
  warehouse: Warehouse,
  cubes: Cube[],
  population: number
): number {
  const stored = Math.max(0, warehouse.water ?? 0);
  let consumption = Math.floor(population / PEOPLE_PER_WATER_PER_DAY);
  let production = 0;
  for (const cube of cubes) {
    // V3.582: a degraded building is stopped — it produces nothing
    // (production below already excluded it) and drinks nothing, so
    // its water use must not invent a shortage in this figure.
    if (cube.owner !== 'player' || cube.degraded) continue;
    for (const themeId of [cube.themeId, cube.secondThemeId]) {
      if (!themeId) continue;
      const theme = THEMES[themeId];
      if (!theme || !theme.cycleSeconds || theme.cycleSeconds <= 0) continue;
      const cyclesPerDay = TICKS_PER_DAY / theme.cycleSeconds;
      const recipe = CHAIN_RECIPES[themeId];
      let waterPerCycle = 0;
      if (recipe) {
        waterPerCycle += recipe.usesWarehouseWater ?? 0;
        for (const input of recipe.warehouseInputs ?? []) {
          if (input.resource === 'water') waterPerCycle += input.amount;
        }
      } else {
        for (const input of theme.inputs ?? []) {
          if (input.resource === 'water') waterPerCycle += input.amount;
        }
      }
      consumption += waterPerCycle * cyclesPerDay;
      if (theme.outputResource === 'water' && !cube.degraded) {
        production += (theme.outputAmount ?? 0) * cyclesPerDay;
      }
    }
  }
  const net = consumption - production;
  if (net <= 0) return Infinity;
  return stored / net;
}

// Bread counts double toward food variety.
export function getFoodVarietyCount(warehouse: Warehouse): number {
  let variety = 0;
  for (const key of FOOD_RESOURCES) {
    if ((warehouse[key] ?? 0) > 0) {
      variety += key === 'bread' ? 2 : 1;
    }
  }
  return variety;
}

export function getHouseCapacity(cubes: Cube[]): number {
  let houses = 0;
  for (const cube of cubes) {
    // V3.593: a degraded house is stopped (unpaid upkeep) — its
    // capacity is phantom in the housing score, newcomer growth
    // and the migration panel, same law as the degraded hotel
    // granting no lodging (V3.557). Residents already home keep
    // their homeCubeId; only the capacity promise stops.
    if (cube.owner !== 'player' || cube.degraded) continue;
    if (cube.themeId === 'house') houses += 1;
    if (cube.secondThemeId === 'house') houses += 1;
  }
  return houses * HOUSE_CAPACITY;
}

// V3.552: a degraded building is stopped (unpaid upkeep) and
// grants no standing benefit — same rule the mosque (V3.273),
// well and clinic (V3.17) already applied individually. Every
// caller reads this as a working institution: entertainment,
// trade-office discount, grand-market bonus, school gains.
export function hasThemeBuilt(cubes: Cube[], themeId: ThemeId): boolean {
  return cubes.some(
    (cube) =>
      cube.owner === 'player' &&
      !cube.degraded &&
      (cube.themeId === themeId || cube.secondThemeId === themeId)
  );
}

export function hasAnyShopOrMarket(cubes: Cube[]): boolean {
  return hasThemeBuilt(cubes, 'shop') || hasThemeBuilt(cubes, 'grand_market');
}

export function hasSeaAdjacentToHouse(cubes: Cube[]): boolean {
  const dirs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];

  for (const cube of cubes) {
    // V3.608: the house side is standing-only too (V3.574 made the
    // sea side so) — a degraded stopped house earns no sea bonus.
    if (cube.owner !== 'player' || cube.degraded) continue;
    const hasHouse = cube.themeId === 'house' || cube.secondThemeId === 'house';
    if (!hasHouse) continue;

    for (const [dr, dc] of dirs) {
      const nr = cube.row + dr;
      const nc = cube.col + dc;
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) continue;
      const neighbor = cubes[nr * GRID_SIZE + nc];
      // V3.574: both slots, standing only (see countAdjacentSeas).
      if (
        neighbor &&
        neighbor.owner === 'player' &&
        !neighbor.degraded &&
        (neighbor.themeId === 'sea' || neighbor.secondThemeId === 'sea')
      ) {
        return true;
      }
    }
  }
  return false;
}

export function getEntertainmentBreakdown(
  cubes: Cube[],
  warehouse: Warehouse,
  citizens?: readonly Citizen[],
  totalMonths = 0
) {
  const seaAdjacent = hasSeaAdjacentToHouse(cubes);
  // V3.1316: a venue with no staff serves nobody — its bonus is
  // silent until a real crew stands in it (V3.1315 law). Without
  // a citizen list the standing reading stays (legacy callers);
  // V3.1321: an empty list is known nobody, not an unknown.
  const staffedSlots = citizens
    ? computeStaffing(cubes, citizens.length, citizens as Citizen[])
        .staffedSlots
    : null;
  const hasStaffed = (themeId: ThemeId): boolean =>
    cubes.some(
      (cube) =>
        cube.owner === 'player' &&
        !cube.degraded &&
        ((cube.themeId === themeId &&
          (!staffedSlots || staffedSlots.has(makeSlotKey(cube.id, 0)))) ||
          (cube.secondThemeId === themeId &&
            (!staffedSlots || staffedSlots.has(makeSlotKey(cube.id, 1)))))
    );
  const shopOrMarket = hasStaffed('shop') || hasStaffed('grand_market');
  const theater = hasStaffed('theater');
  // V3.273: the mosque's +30 is an EXISTENCE effect — a standing
  // (non-degraded) mosque in the kingdom — not measured prayer
  // attendance. Attendance has its own real effects (prayer memory,
  // production bonus); this score must never be sold as attendance.
  // A degraded/stopped mosque is not standing and grants nothing.
  const mosque = cubes.some(
    (cube) =>
      cube.owner === 'player' &&
      !cube.degraded &&
      (cube.themeId === 'mosque' || cube.secondThemeId === 'mosque')
  );
  const foodVariety = hasRealFoodSource(cubes, citizens, totalMonths) && getFoodVarietyCount(warehouse) >= ENTERTAINMENT_VARIETY_MIN_TYPES;
  const cafe = hasStaffed('cafe');
  const restaurant = hasStaffed('restaurant');

  // Exact WP4 formula, capped at 100
  const score = Math.min(
    100,
    (seaAdjacent ? ENTERTAINMENT_SEA_BONUS : 0) +
      (shopOrMarket ? ENTERTAINMENT_SHOP_OR_MARKET_BONUS : 0) +
      (theater ? ENTERTAINMENT_THEATER_BONUS : 0) +
      (mosque ? ENTERTAINMENT_MOSQUE_BONUS : 0) +
      (foodVariety ? ENTERTAINMENT_VARIETY_BONUS : 0) +
      (cafe ? ENTERTAINMENT_CAFE_BONUS : 0) +
      (restaurant ? ENTERTAINMENT_RESTAURANT_BONUS : 0)
  );

  return {
    seaAdjacent,
    shopOrMarket,
    theater,
    mosque,
    foodVariety,
    cafe,
    restaurant,
    score,
  };
}

export function computeNeedsAndSatisfaction(
  cubes: Cube[],
  warehouse: Warehouse,
  population: number,
  hungerFlag: boolean,
  taxMoodDelta = 0,
  citizens?: readonly Citizen[],
  totalMonths = 0
): { needs: NeedsBreakdown; satisfaction: number } {
  const denom = Math.max(1, population);
  const houseCapacity = getHouseCapacity(cubes);

  // V5 Prompt 6 Element 2: Food component is aggregated from each living citizen's daily need, access & variety.
  const foodAgg = aggregateDailyFood({
    warehouse,
    population,
    citizens,
    totalMonths,
    cubes,
  });
  const foodScore = foodAgg.avgScore;
  // V3.192: stored water nobody can draw (no well) satisfies no one.
  const waterScore = hasRealWaterSource(cubes)
    ? Math.min(100, (Math.max(0, warehouse.water) / denom) * 100)
    : 0;
  // V3.2963 (Instinct live): housing counts housed PEOPLE when the
  // registry is known — capacity alone read «البيوت تكفي 100%»
  // beside «بلا سكن 2». Capacity stands only without a registry.
  const housingScore = citizens && citizens.length > 0
    ? Math.min(100, citizens.reduce(
        (sum, c) => sum + citizenHousingScore(c, cubes), 0) / citizens.length)
    : Math.min(100, (houseCapacity / denom) * 100);
  const entertainmentScore = getEntertainmentBreakdown(cubes, warehouse, citizens, totalMonths).score;

  const weighted =
    WEIGHT_FOOD * foodScore +
    WEIGHT_WATER * waterScore +
    WEIGHT_HOUSING * housingScore +
    WEIGHT_ENTERTAINMENT * entertainmentScore;

  const baseFormula = Math.round(Math.max(0, Math.min(100, weighted)));
  // V3.1077 (owner): kingdom satisfaction IS the people's own
  // satisfaction — mean of each citizen's personal score (his food,
  // shared water, his housing, entertainment + his comfort, his mood
  // from memories, his opinion of the king), each capped by his
  // weakest basic need. No separate services number contradicting
  // the faces. Without a registry the aggregate formula stands.
  const peopleMean = citizens && citizens.length > 0
    ? Math.round(citizens.reduce((sum, c) => {
        const comfort = c.needComfortMonth === totalMonths
          ? Math.max(0, Math.min(5, c.needComfortPoints ?? 0)) : 0;
        return sum + personalSatisfactionScore({
          foodScore: foodAgg.scores.get(c.id) ?? foodScore,
          waterScore,
          housingScore: citizenHousingScore(c, cubes),
          entertainmentScore: Math.min(100, entertainmentScore + comfort),
          healthScore: citizenHealthScore(c as never),
          mood: computeCitizenMood(c, totalMonths),
          opinionOfKing: c.opinionOfKing,
          taxMoodDelta,
        }).personalScore;
      }, 0) / citizens.length)
    : null;
  const withMood = peopleMean !== null
    ? Math.max(0, Math.min(100, peopleMean))
    : Math.max(0, Math.min(100, baseFormula + taxMoodDelta + needComfortBonus(citizens ?? [], totalMonths)));
  // Active hunger cap: triggers when hungerFlag is set OR avg food score < 25 (caps satisfaction at 30).
  const effectiveHunger =
    hungerFlag || (population > 0 && foodScore < HUNGER_AVG_SCORE_THRESHOLD);
  const hungerCapped = effectiveHunger
    ? Math.min(HUNGER_SATISFACTION_CAP, withMood)
    : withMood;
  // V3.192 (احمد): basics complement each other — no floor under
  // satisfaction; it can fall to 1. A kingdom that does not feed,
  // water, house or employ its people cannot be "satisfied" because
  // a mosque or a full locked storehouse exists: satisfaction is
  // capped by the weakest basic need per person. Employment counts
  // when the citizen registry is known (adults with a real seat).
  let weakestBasic = Math.min(foodScore, waterScore, housingScore);
  if (citizens && citizens.length > 0) {
    const meanHealth = citizens.reduce(
      (sum, c) => sum + citizenHealthScore(c as never), 0) / citizens.length;
    weakestBasic = Math.min(weakestBasic, meanHealth);
  }
  if (citizens && citizens.length > 0) {
    const employment = computeEmploymentCounts(cubes, citizens, totalMonths);
    if (employment.workingAge > 0) {
      weakestBasic = Math.min(weakestBasic, employment.employmentRate * 100);
    }
  }
  const capped =
    population > 0
      ? Math.min(hungerCapped, Math.max(0, Math.round(weakestBasic))) // V3.1087: no floor of 1
      : hungerCapped;

  return {
    needs: {
      food: Math.round(foodScore),
      water: Math.round(waterScore),
      housing: Math.round(housingScore),
      entertainment: Math.round(entertainmentScore),
    },
    satisfaction: capped,
  };
}

/**
 * Mega-audit Tier 2 (S3): the satisfaction cost of unpaid obligations.
 * Pure and shared by EVERY satisfaction path (live reducer, monthly
 * processor, offline restore) so the number a player sees can never
 * depend on which code path computed it. 0 when there are no arrears;
 * otherwise proportional to arrears per citizen, capped.
 */
export function arrearsSatisfactionPenalty(
  arrears: number,
  population: number
): number {
  // V3.1511: exact pool — silver remainder counts, never floored away.
  const a =
    typeof arrears === 'number' && Number.isFinite(arrears)
      ? Math.max(0, arrears)
      : 0;
  if (a <= 0) return 0;
  const pop =
    typeof population === 'number' && Number.isFinite(population)
      ? Math.max(1, Math.floor(population))
      : 1;
  return Math.min(
    ARREARS_PENALTY_MAX,
    Math.round((a / pop) * ARREARS_PENALTY_PER_CAPITA)
  );
}

/** Applies the arrears penalty to a satisfaction score (clamped 0..100). */
export function applyArrearsPenalty(
  satisfaction: number,
  arrears: number,
  population: number
): number {
  const next = satisfaction - arrearsSatisfactionPenalty(arrears, population);
  return Math.max(0, Math.min(100, next));
}

// ── Mega-audit Tier 6 (F2): INFLUENCE → KINGDOM REPUTATION ─────────────
// The audit (§C.5): reputation "does not read any citizen's
// opinionOfKing, memories, class, or standing — a kingdom of furious
// notables and a kingdom of furious nobodies drift identically if
// satisfaction matches." This is the missing substrate:
//
// - Every citizen carries a derived INFLUENCE (0..100) — never stored,
//   computed from what he IS: his derived class, the wage weight of
//   the office he holds, his wealth, the size of his family, and the
//   notable events of his recorded life (land bought, a child born, a
//   job gained, housing granted, an illness survived).
// - The kingdom's STANDING is the influence-weighted mean of its
//   citizens' real opinions of the king, mapped onto the reputation
//   scale. A notable's fury weighs more than a nobody's — because in
//   every real kingdom, it does.
// - Reputation keeps its satisfaction drift (the people's daily
//   bread) and gains a second, slower pull toward standing (what the
//   people who matter SAY about the king). With every opinion at 0 —
//   a fresh kingdom — standing is exactly 50 and the pull moves
//   nothing that the old drift would not have moved anyway at the
//   starting reputation; the gates that read reputation (village
//   joins, visas) were tuned against the satisfaction drift and this
//   pull is deliberately the smaller force (5% of the gap per day).

export const INFLUENCE_REPUTATION_PULL = 0.05;

const NOTABLE_MEMORY_KINDS: ReadonlySet<string> = new Set([
  'land_bought',
  'investment_grant',
  'child_born',
  'job_gained',
  'got_housing',
  'recovered',
  'married',
]);

/** Family reach per citizen id: household mates + children, counted once. */
function buildFamilySizeById(
  citizens: readonly Citizen[]
): Map<number, number> {
  const householdCounts = new Map<number, number>();
  const childrenCounts = new Map<number, number>();
  for (const c of citizens) {
    householdCounts.set(
      c.householdId,
      (householdCounts.get(c.householdId) ?? 0) + 1
    );
    if (c.parentIds) {
      for (const parentId of c.parentIds) {
        childrenCounts.set(parentId, (childrenCounts.get(parentId) ?? 0) + 1);
      }
    }
  }
  const out = new Map<number, number>();
  for (const c of citizens) {
    out.set(
      c.id,
      (householdCounts.get(c.householdId) ?? 0) +
        (childrenCounts.get(c.id) ?? 0)
    );
  }
  return out;
}

function influenceWithFamilySize(
  citizen: Citizen,
  familySize: number,
  working?: ReadonlySet<number> | null
): number {
  const classScore = (CLASS_RANK[citizen.wealthClass ?? 'unemployed'] ?? 0) * 10;
  // V3.648: office weight is a real seat in a standing workplace
  // (workingCitizenIds, V3.611) — a degraded stopped building, a
  // demolished/repurposed workplace or a child record carries no
  // office. Raw fallback only when the caller cannot supply cubes.
  const officeScore = citizen.jobThemeId && (!working || working.has(citizen.id))
    ? Math.min(15, Math.max(0, Math.floor(WAGE_BY_THEME[citizen.jobThemeId] ?? 0)))
    : 0;
  const wealthScore = Math.min(
    15,
    Math.floor(Math.sqrt(Math.max(0, citizen.wealth)))
  );
  const familyScore = Math.min(15, familySize * 2);
  let notable = 0;
  for (const m of citizen.memories ?? []) {
    if (NOTABLE_MEMORY_KINDS.has(m.kind)) notable += 1;
  }
  const memoryScore = Math.min(15, notable * 3);
  return Math.max(
    0,
    Math.min(100, classScore + officeScore + wealthScore + familyScore + memoryScore)
  );
}

/**
 * One citizen's standing in the kingdom, 0..100, from real components
 * only: class (0..40) + office wage weight (0..15) + wealth (0..15) +
 * family size (0..15) + notable memories (0..15).
 */
export function computeCitizenInfluence(
  citizen: Citizen,
  citizens: readonly Citizen[],
  cubes?: readonly Cube[],
  totalMonths?: number
): number {
  const familySize = buildFamilySizeById(citizens).get(citizen.id) ?? 0;
  const working = cubes ? workingCitizenIds(cubes, citizens, totalMonths) : null;
  return influenceWithFamilySize(citizen, familySize, working);
}

/**
 * The kingdom's standing on the reputation scale (0..100): the
 * influence-weighted mean opinion of the king, mapped from
 * [-100, 100] onto [0, 100]. Returns null when no citizen carries any
 * influence weight (an empty registry) — reputation then follows the
 * satisfaction drift alone, exactly as before F2.
 */
export function computeKingdomStanding(
  citizens: readonly Citizen[],
  cubes?: readonly Cube[],
  totalMonths?: number
): number | null {
  const familySizeById = buildFamilySizeById(citizens);
  const working = cubes ? workingCitizenIds(cubes, citizens, totalMonths) : null;
  let weightSum = 0;
  let opinionSum = 0;
  for (const c of citizens) {
    const influence = influenceWithFamilySize(c, familySizeById.get(c.id) ?? 0, working);
    if (influence <= 0) continue;
    weightSum += influence;
    opinionSum += influence * Math.max(-100, Math.min(100, c.opinionOfKing));
  }
  if (weightSum <= 0) return null;
  return 50 + opinionSum / weightSum / 2;
}

export interface DayRolloverPeopleResult {
  warehouse: Warehouse;
  population: number;
  popDelta: number;
  popEvent: 'grow' | 'shrink' | 'none';
  hungerFlag: boolean;
  satisfaction: number;
  needs: NeedsBreakdown;
  reputation: number;
  /** V3.18: named complaint when food/water could not be consumed
   *  because no real shop/source stands; null when sources exist. */
  sourceComplaintAr: string | null;
  /** People who would have defected today but were held by the
   * declared absence shield (0 in ordinary live play). */
  shieldedDefections: number;
  /** V3.261: citizens after today's pantry draw (present when the
   *  caller supplied the registry). */
  citizens?: Citizen[];
}

/**
 * V3.18 (owner: no fake life) — a real food source is a standing,
 * non-degraded distribution point (shop / grand market / bakery) or
 * a real producer the people can actually get food from (farm, sea,
 * orchard, pasture, wheat farm, palm grove, apiary).
 * Drinking water needs a real well. Warehouse
 * stock alone is NOT a source: nobody eats or drinks from a locked
 * storehouse with no shop and no producer.
 */
export function hasRealWaterSource(cubes: readonly Cube[]): boolean {
  return cubes.some(
    (cube) =>
      cube.owner === 'player' &&
      !cube.degraded &&
      (cube.themeId === 'well' || cube.secondThemeId === 'well')
  );
}

export function processDayRolloverPeople(
  cubes: Cube[],
  warehouse: Warehouse,
  population: number,
  reputation: number,
  level: 1 | 2,
  taxMoodDelta = 0,
  citizens?: readonly Citizen[],
  totalMonths = 0,
  options?: { defectionShieldFloor?: number }
): DayRolloverPeopleResult {
  const nextWarehouse: Warehouse = { ...warehouse };
  // V5 Prompt 6 Element 2: Hunger triggers when aggregated citizen daily food score < 25
  const preConsumeFood = aggregateDailyFood({
    warehouse: nextWarehouse,
    population,
    citizens,
    totalMonths,
    cubes,
  });
  // V3.18 + V3.261: without an operating source there is no eating
  // from the locked storehouse — but food already bought and carried
  // home (the household pantry) feeds its people regardless.
  const foodSource = hasRealFoodSource(cubes, citizens, totalMonths);
  const waterSource = hasRealWaterSource(cubes);
  const dailyNeed = Math.max(0, population * FOOD_PER_PERSON_PER_DAY);
  const pantryBefore = pantryTotals(citizens).total;
  // V3.274: a pantry covers TODAY only household by household — every
  // household's own stock must meet its own members' need. One rich
  // family's month of food no longer declares the whole kingdom fed
  // while another family has nothing. Mouths beyond the registry
  // (population > citizens) have no household pantry at all.
  const households = pantryByHousehold(citizens);
  const unregisteredNeed = citizens
    ? Math.max(0, dailyNeed - citizens.length * FOOD_PER_PERSON_PER_DAY)
    : dailyNeed;
  const pantryCoversToday =
    dailyNeed > 0 &&
    unregisteredNeed <= 0 &&
    [...households.values()].every(
      (h) => h.total >= h.members * FOOD_PER_PERSON_PER_DAY
    ) &&
    (citizens !== undefined || pantryBefore >= dailyNeed);
  const sourceComplaintAr =
    population <= 0
      ? null
      : !foodSource && !pantryCoversToday && !waterSource
        ? 'لا محل أكل ولا مصدر إنتاج ولا بئر\nماء في المملكة — الشعب لا يأكل ولا\nيشرب من مخزن مقفل، ابنِ محلًا أو مزرعة\nوبئرًا.'
        : !foodSource && !pantryCoversToday
          ? 'لا محل أكل ولا مصدر إنتاج في المملكة\n— الشعب جائع رغم مخزون المخزن، ابنِ محلًا\nأو مزرعة.'
          : !waterSource
            ? 'لا بئر ماء في المملكة — الشعب عطشان،\nابنِ بئرًا ليصل الماء للناس.'
            : null;
  const hungerFlag =
    population > 0 &&
    ((!foodSource && !pantryCoversToday) ||
      preConsumeFood.avgScore < HUNGER_AVG_SCORE_THRESHOLD);

  // V3.261 one purchased/consumed stock + V3.274 own household only:
  // today's eating draws each household's pantry FIRST — the exact
  // units that family bought from the shelf, capped at that family's
  // own daily need — and only each household's uncovered remainder
  // falls back to the warehouse through an operating source. A
  // month bought in full is never charged to the warehouse a second
  // time, and no family's stock is raided to feed another family.
  let nextCitizens: Citizen[] | undefined = citizens ? [...citizens] : undefined;
  let remainingFoodToEat = dailyNeed;
  if (nextCitizens) {
    const householdRemaining = new Map<number, number>();
    for (const [householdId, h] of households) {
      householdRemaining.set(
        householdId,
        h.members * FOOD_PER_PERSON_PER_DAY
      );
    }
    if (pantryBefore > 0) {
      nextCitizens = nextCitizens.map((c) => {
        let needLeft = householdRemaining.get(c.householdId) ?? 0;
        if (needLeft <= 0 || !c.foodPantry) return c;
        const pantry = { ...c.foodPantry };
        let changed = false;
        for (const key of FOOD_RESOURCES) {
          if (needLeft <= 0) break;
          const heldRaw = pantry[key as keyof typeof pantry] ?? 0;
          const held =
            typeof heldRaw === 'number' && Number.isFinite(heldRaw)
              ? Math.max(0, Math.floor(heldRaw))
              : 0;
          if (held <= 0) continue;
          const take = Math.min(held, needLeft);
          pantry[key as keyof typeof pantry] = held - take;
          needLeft -= take;
          changed = true;
        }
        householdRemaining.set(c.householdId, needLeft);
        return changed ? { ...c, foodPantry: pantry } : c;
      });
    }
    remainingFoodToEat =
      unregisteredNeed +
      [...householdRemaining.values()].reduce((a, b) => a + b, 0);
  }
  if (!foodSource) remainingFoodToEat = 0;
  while (remainingFoodToEat > 0) {
    const availableKeys: FoodResourceKey[] = FOOD_RESOURCES.filter(
      (k) => (nextWarehouse[k] ?? 0) > 0
    );
    if (availableKeys.length === 0) break;

    const perTypeShare = Math.max(
      1,
      Math.floor(remainingFoodToEat / availableKeys.length)
    );
    for (const key of availableKeys) {
      if (remainingFoodToEat <= 0) break;
      const take = Math.min(nextWarehouse[key], perTypeShare, remainingFoodToEat);
      nextWarehouse[key] = Math.max(0, nextWarehouse[key] - take);
      remainingFoodToEat -= take;
    }
  }

  // Consume 1 Water per 2 people at day rollover — only with a real
  // well to draw it from (V3.18).
  const waterNeeded = waterSource
    ? Math.floor(population / PEOPLE_PER_WATER_PER_DAY)
    : 0;
  nextWarehouse.water = Math.max(0, nextWarehouse.water - waterNeeded);

  const preGrowthEval = computeNeedsAndSatisfaction(
    cubes,
    nextWarehouse,
    population,
    hungerFlag,
    taxMoodDelta,
    nextCitizens ?? citizens,
    totalMonths
  );

  const capacity = getHouseCapacity(cubes);
  // V3.1313: a clinic with no doctor halves nothing — staffed
  // slot required, same law as treatment (V3.17 degraded too).
  const staffing = computeStaffing(
    cubes, population, citizens as Citizen[] | undefined);
  const clinicExists = cubes.some(
    (cube) =>
      cube.owner === 'player' &&
      !cube.degraded &&
      ((cube.themeId === 'clinic' &&
        staffing.staffedSlots.has(makeSlotKey(cube.id, 0))) ||
        (cube.secondThemeId === 'clinic' &&
          staffing.staffedSlots.has(makeSlotKey(cube.id, 1))))
  );
  // V3.1314: a school with no teacher speeds no reputation.
  const schoolExists = cubes.some(
    (cube) =>
      cube.owner === 'player' &&
      !cube.degraded &&
      ((cube.themeId === 'school' &&
        staffing.staffedSlots.has(makeSlotKey(cube.id, 0))) ||
        (cube.secondThemeId === 'school' &&
          staffing.staffedSlots.has(makeSlotKey(cube.id, 1))))
  );

  let nextPopulation = population;
  let popEvent: 'grow' | 'shrink' | 'none' = 'none';
  let shieldedDefections = 0;

  // Newcomers are attracted by work as well as housing: growth
  // requires a real vacant job seat (crown + private themes).
  // Without this valve population tripled into 6 seats and
  // unemployment/poverty were structural (certification 2026-12-09).
  // V3.561: a degraded workplace is stopped and produces nothing —
  // its seats attract no newcomers.
  const jobSeats = cubes.reduce((sum, cube) => {
    if (cube.owner !== 'player' || cube.degraded) return sum;
    return sum + [cube.themeId, cube.secondThemeId].reduce(
      (a, t) => a + (t ? (THEMES[t]?.workers ?? 0) : 0), 0);
  }, 0);
  // V3.677: the holders subtracted from those standing seats are
  // working seats only — a registered holder in a degraded stopped
  // workplace filled a standing vacancy on paper and blocked
  // newcomers despite a real vacant seat (V3.611 law).
  const employedAdults = workingCitizenIds(
    cubes, citizens ?? [], totalMonths
  ).size;
  if (
    preGrowthEval.satisfaction >= GROWTH_SATISFACTION_MIN &&
    capacity > population &&
    employedAdults < jobSeats
  ) {
    nextPopulation = population + POPULATION_CHANGE_STEP;
    popEvent = 'grow';
  } else if (preGrowthEval.satisfaction < SHRINK_SATISFACTION_BELOW) {
    const popFloor = level === 1 ? LEVEL_1_POPULATION_FLOOR : 0;
    // Clinic halves population decline (rounded down)
    const loss = clinicExists
      ? Math.floor(POPULATION_CHANGE_STEP / 2)
      : POPULATION_CHANGE_STEP;
    const unshieldedCandidate = Math.max(popFloor, population - loss);
    const shieldFloor =
      typeof options?.defectionShieldFloor === 'number' &&
      Number.isFinite(options.defectionShieldFloor)
        ? Math.max(popFloor, Math.floor(options.defectionShieldFloor))
        : popFloor;
    const candidate = Math.max(shieldFloor, unshieldedCandidate);
    shieldedDefections = Math.max(0, candidate - unshieldedCandidate);
    if (candidate < population) {
      nextPopulation = candidate;
      popEvent = 'shrink';
    }
  }

  const popDelta = nextPopulation - population;

  // Reputation moves 10% toward Satisfaction; School speeds up positive Reputation gain x1.5
  const repDelta = preGrowthEval.satisfaction - reputation;
  const repFactor =
    repDelta > 0 && schoolExists
      ? REPUTATION_DRIFT_FACTOR * SCHOOL_REPUTATION_MULTIPLIER
      : REPUTATION_DRIFT_FACTOR;

  let nextReputation = Math.max(
    0,
    Math.min(100, reputation + repDelta * repFactor)
  );

  // Mega-audit Tier 6 (F2): the citizens' aggregated standing pulls
  // reputation too — slower than the satisfaction drift, and weighted
  // by each citizen's real influence, so a kingdom of furious notables
  // no longer drifts like a kingdom of furious nobodies. No citizens
  // (legacy callers) or zero total influence => the drift above is
  // the whole story, bit-for-bit the pre-F2 behaviour.
  if (citizens && citizens.length > 0) {
    const standing = computeKingdomStanding(citizens, cubes, totalMonths);
    if (standing !== null) {
      nextReputation = Math.max(
        0,
        Math.min(
          100,
          nextReputation + (standing - nextReputation) * INFLUENCE_REPUTATION_PULL
        )
      );
    }
  }

  const finalEval = computeNeedsAndSatisfaction(
    cubes,
    nextWarehouse,
    nextPopulation,
    hungerFlag,
    taxMoodDelta,
    nextCitizens ?? citizens,
    totalMonths
  );

  return {
    warehouse: nextWarehouse,
    population: nextPopulation,
    popDelta,
    popEvent,
    hungerFlag,
    satisfaction: finalEval.satisfaction,
    needs: finalEval.needs,
    reputation: nextReputation,
    sourceComplaintAr,
    shieldedDefections,
    citizens: nextCitizens,
  };
}
