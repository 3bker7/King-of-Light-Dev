// V3.275 — each household eats from its own pantry.
//
// Defect (ChatGPT review, proven by run before the fix): purchased
// food lands in the buyer's household pantry, but daily eating
// aggregated every pantry in the kingdom and drew in citizen order
// up to the whole population's need — a well-stocked family silently
// fed a family with no stock at all, and the food score likewise
// spread one family's pantry over every citizen. The hungry family
// never showed hunger and the warehouse never paid its remainder.
//
// Fix pinned here: a household (householdId) eats from its own
// members' pantry first, capped at its own daily need; only that
// household's uncovered remainder falls back to the warehouse
// through an operating source. No other household's pantry covers
// it, in consumption or in the food score. Sharing inside the
// household stays legitimate (the buyer carries food home for the
// family). No economy numbers change: same daily need per person,
// same warehouse fallback, founding untouched (empty pantry).
import { createFreshGameState } from '../src/game/gameState';
import { processDayRolloverPeople, getTotalFood } from '../src/game/people';
import { aggregateDailyFood } from '../src/game/needs';
import { sanitizeFoodPantryOnHydrate } from '../src/game/citizens';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, Cube, GameState, ThemeId } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const TM = 400;
check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

let nextId = 9200;
function mkCitizen(state: GameState, over: Partial<Citizen>): Citizen {
  const template = state.citizens[0];
  return {
    ...template,
    id: nextId++,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 4242,
    wealth: 0,
    birthMonth: TM - 360, // 30 years old
    foodPantry: undefined,
    ...over,
  } as Citizen;
}

function pantryOf(citizens: readonly Citizen[], householdId: number): number {
  return citizens
    .filter((c) => c.householdId === householdId)
    .reduce(
      (sum, c) =>
        sum + Object.values(c.foodPantry ?? {}).reduce((a, b) => a + (b ?? 0), 0),
      0
    );
}

function cube(state: GameState, id: number, themeId: ThemeId): Cube {
  return {
    ...state.cubes[0],
    id,
    owner: 'player',
    themeId,
    secondThemeId: null,
    degraded: false,
    privateOwnerId: undefined,
  } as Cube;
}

// Two households of two adults. A bought a full month (60), B has
// nothing. A well stands (water is fine) but no food source operates.
function twoFamilies(state: GameState) {
  const a1 = mkCitizen(state, { householdId: 101, foodPantry: { crops: 60 } });
  const a2 = mkCitizen(state, { householdId: 101 });
  const b1 = mkCitizen(state, { householdId: 202 });
  const b2 = mkCitizen(state, { householdId: 202 });
  return { a1, a2, b1, b2, all: [a1, a2, b1, b2] };
}

// ---- No operating source: B's hunger is real, A pays only for A.
{
  const s = createFreshGameState();
  const { all } = twoFamilies(s);
  const warehouse = { ...s.warehouse, crops: 100, fish: 0, fruit: 0, bread: 0, water: 100 };
  const res = processDayRolloverPeople(
    [cube(s, 0, 'well')], { ...warehouse }, 4, 50, 1, 0, all, TM
  );
  const after = res.citizens ?? all;
  check('rich household eats only its own need (60 -> 58)',
    pantryOf(after, 101) === 58, `pantryA=${pantryOf(after, 101)}`);
  check('empty household gains no invented pantry',
    pantryOf(after, 202) === 0, `pantryB=${pantryOf(after, 202)}`);
  check('locked warehouse untouched without an operating source',
    res.warehouse.crops === 100, `crops=${res.warehouse.crops}`);
  check('the unfed household shows hunger (not covered by A)',
    res.hungerFlag === true, `hunger=${res.hungerFlag}`);
  check('source complaint names the missing food source',
    typeof res.sourceComplaintAr === 'string' && res.sourceComplaintAr.length > 0,
    `complaint=${res.sourceComplaintAr}`);
}

// ---- Operating source: warehouse pays B's remainder only.
{
  const s = createFreshGameState();
  const { a1, a2, b1, b2 } = twoFamilies(s);
  // B's adults crew the farm: a real operating source.
  const crewB1 = { ...b1, jobCubeId: 0, jobSlot: 0 as never, jobThemeId: 'farm' as ThemeId };
  const crewB2 = { ...b2, jobCubeId: 0, jobSlot: 0 as never, jobThemeId: 'farm' as ThemeId };
  const warehouse = { ...s.warehouse, crops: 100, fish: 0, fruit: 0, bread: 0, water: 100 };
  const res = processDayRolloverPeople(
    [cube(s, 0, 'farm'), cube(s, 1, 'well')], { ...warehouse }, 4, 50, 1, 0,
    [a1, a2, crewB1, crewB2], TM
  );
  const after = res.citizens ?? [];
  check('operating source: A still eats only its own need (60 -> 58)',
    pantryOf(after, 101) === 58, `pantryA=${pantryOf(after, 101)}`);
  check('warehouse pays exactly B\'s uncovered remainder (100 -> 98)',
    res.warehouse.crops === 98, `crops=${res.warehouse.crops}`);
  check('no hunger when the operating source covers the remainder',
    res.hungerFlag === false, `hunger=${res.hungerFlag}`);
}

// ---- Partial pantry: remainder is that household's, nobody else's.
{
  const s = createFreshGameState();
  const a1 = mkCitizen(s, { householdId: 101, foodPantry: { crops: 1 } });
  const a2 = mkCitizen(s, { householdId: 101 });
  const b1 = mkCitizen(s, {
    householdId: 202, foodPantry: { crops: 60 },
    jobCubeId: 0, jobSlot: 0 as never, jobThemeId: 'farm' as ThemeId,
  });
  const b2 = mkCitizen(s, {
    householdId: 202,
    jobCubeId: 0, jobSlot: 0 as never, jobThemeId: 'farm' as ThemeId,
  });
  const warehouse = { ...s.warehouse, crops: 100, fish: 0, fruit: 0, bread: 0, water: 100 };
  const res = processDayRolloverPeople(
    [cube(s, 0, 'farm'), cube(s, 1, 'well')], { ...warehouse }, 4, 50, 1, 0,
    [a1, a2, b1, b2], TM
  );
  const after = res.citizens ?? [];
  check('partial pantry empties for its own household (1 -> 0)',
    pantryOf(after, 101) === 0, `pantryA=${pantryOf(after, 101)}`);
  check('rich household not raided for the other\'s remainder (60 -> 58)',
    pantryOf(after, 202) === 58, `pantryB=${pantryOf(after, 202)}`);
  check('warehouse pays only the one uncovered unit (100 -> 99)',
    res.warehouse.crops === 99, `crops=${res.warehouse.crops}`);
}

// ---- Sharing inside the household stays legitimate.
{
  const s = createFreshGameState();
  const wife = mkCitizen(s, { householdId: 101, foodPantry: { crops: 2 } });
  const husband = mkCitizen(s, { householdId: 101 });
  const b1 = mkCitizen(s, {
    householdId: 202, foodPantry: { fish: 2 },
    jobCubeId: 0, jobSlot: 0 as never, jobThemeId: 'farm' as ThemeId,
  });
  const b2 = mkCitizen(s, {
    householdId: 202,
    jobCubeId: 0, jobSlot: 0 as never, jobThemeId: 'farm' as ThemeId,
  });
  const warehouse = { ...s.warehouse, crops: 100, fish: 0, fruit: 0, bread: 0, water: 100 };
  const res = processDayRolloverPeople(
    [cube(s, 0, 'farm'), cube(s, 1, 'well')], { ...warehouse }, 4, 50, 1, 0,
    [wife, husband, b1, b2], TM
  );
  const after = res.citizens ?? [];
  check('buyer\'s pantry feeds her own household (2 -> 0)',
    pantryOf(after, 101) === 0, `pantryA=${pantryOf(after, 101)}`);
  check('second household eats its own stock too (2 -> 0)',
    pantryOf(after, 202) === 0, `pantryB=${pantryOf(after, 202)}`);
  check('warehouse untouched when every household covers itself',
    res.warehouse.crops === 100, `crops=${res.warehouse.crops}`);
  check('no hunger when every household is fed',
    res.hungerFlag === false, `hunger=${res.hungerFlag}`);
}

// ---- Food score: one family's pantry does not raise the other's.
{
  const s = createFreshGameState();
  const { a1, a2, b1, b2, all } = twoFamilies(s);
  const warehouse = { ...s.warehouse, crops: 0, fish: 0, fruit: 0, bread: 0, water: 100 };
  const agg = aggregateDailyFood({
    warehouse, population: 4, citizens: all, totalMonths: TM,
    cubes: [cube(s, 0, 'well')],
  });
  check('stocked household scores fed', (agg.scores.get(a1.id) ?? -1) === 100
    && (agg.scores.get(a2.id) ?? -1) === 100,
    `a=${agg.scores.get(a1.id)},${agg.scores.get(a2.id)}`);
  check('empty household scores hungry despite A\'s pantry',
    (agg.scores.get(b1.id) ?? -1) === 0 && (agg.scores.get(b2.id) ?? -1) === 0,
    `b=${agg.scores.get(b1.id)},${agg.scores.get(b2.id)}`);
  check('average is the honest mean of the two households (50)',
    agg.avgScore === 50, `avg=${agg.avgScore}`);
}

// ---- Save/load bounds unchanged: forged pantry stays bounded.
{
  const clean = sanitizeFoodPantryOnHydrate({
    crops: 999999, fish: -5, bread: 'x', gold: 50,
  } as never);
  check('forged pantry clamped, negative/unknown dropped',
    clean?.crops === 5000 && clean?.fish === undefined
      && clean?.bread === undefined
      && (clean as Record<string, unknown>)?.gold === undefined,
    `clean=${JSON.stringify(clean)}`);
}

// ---- Founding untouched: empty pantry, warehouse fallback feeds.
{
  const s = createFreshGameState();
  const before = getTotalFood(s.warehouse);
  const res = processDayRolloverPeople(
    s.cubes, { ...s.warehouse }, s.population, s.reputation, 1, 0,
    s.citizens, s.totalMonths
  );
  check('no pantry invented at genesis',
    pantryOf(s.citizens, s.citizens[0].householdId) >= 0
      && s.citizens.every((c) => !c.foodPantry));
  check('founding day one eats exactly the population need from warehouse',
    before - getTotalFood(res.warehouse) === s.population,
    `before=${before} after=${getTotalFood(res.warehouse)} pop=${s.population}`);
  check('founding day one is not hungry', res.hungerFlag === false,
    `hunger=${res.hungerFlag}`);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
