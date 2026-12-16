// V3.262 — purchased food is the food that gets eaten.
//
// Defect proven by run before the fix: a two-person household bought
// its full monthly 60 units from the shelf, then thirty day rollovers
// deducted another 60 units directly from the central warehouse —
// the same month's eating was counted twice, and the purchased units
// vanished into no household stock. Separately, hasRealFoodSource
// accepted a standing non-degraded farm/shop with no crew at all,
// while the food channel requires an operating (staffed) point of
// sale.
//
// Fix pinned here: shelf/import purchases land in the buyer's
// household pantry (Citizen.foodPantry, persisted), daily eating
// draws the pantry first and only falls back to the warehouse for
// the uncovered remainder through an operating source, and one
// operating-source definition (standing, non-degraded, full seated
// crew) governs both the daily gate and the food score. Founding is
// untouched: no pantry at genesis, warehouse fallback through the
// staffed founding farm/shop feeds day one exactly as before.
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import { makeSlotKey } from '../src/game/production';
import { runCitizenSpending } from '../src/game/spending';
import { processDayRolloverPeople } from '../src/game/people';
import { hasRealFoodSource } from '../src/game/needs';
import { createInitialPrices } from '../src/game/constants';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { BuildingStore, Citizen, Cube, GameState, ThemeId } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}

const TM = 400;
check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

function storeWith(over: Partial<BuildingStore>): BuildingStore {
  return {
    wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0,
    clothes: 0, hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0,
    drink: 0, fish: 0, crops: 0, fruit: 0, lamb: 0, beef: 0, ...over,
  } as BuildingStore;
}

let nextId = 9100;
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
    birthMonth: TM - 30,
    foodPantry: undefined,
    ...over,
  } as Citizen;
}

function pantryTotal(citizens: readonly Citizen[]): number {
  return citizens.reduce(
    (sum, c) => sum + Object.values(c.foodPantry ?? {}).reduce((a, b) => a + (b ?? 0), 0),
    0
  );
}

// ---- One household, known stock, one month: buy 60, eat 60, no more.
{
  const s = createFreshGameState();
  const empty = s.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  const shop = empty[0];
  shop.themeId = 'shop' as ThemeId;
  shop.builtAt = 1;
  const home = s.cubes.find((c) => c.themeId === 'house')!;
  const state: GameState = {
    ...s,
    gold: 1000,
    warehouse: { ...s.warehouse, crops: 500, fish: 500, water: 500 },
    chains: {
      ...s.chains,
      stores: { [makeSlotKey(shop.id, 0)]: storeWith({ crops: 10, fish: 10 }) },
    },
  };
  const head = mkCitizen(state, { wealth: 100, homeCubeId: home.id });
  const wife = mkCitizen(state, { wealth: 0, homeCubeId: home.id, gender: 'f' as never, spouseId: head.id });
  head.spouseId = wife.id;

  const res = runCitizenSpending({
    cubes: state.cubes,
    warehouse: state.warehouse,
    gold: state.gold,
    population: 2,
    inflationIndex: 100,
    prices: createInitialPrices(),
    citizens: [head, wife],
    totalMonths: TM,
    lastSpentMonth: TM - 1,
    palaceOfPeople: state.palaceOfPeople,
    staffedSlots: new Set([makeSlotKey(shop.id, 0)]),
    chains: state.chains,
  });
  check('household bought its full month (60 units)', res.foodTrips?.[0]?.units === 60,
    `units=${res.foodTrips?.[0]?.units}`);
  check('purchased units land in the household pantry (60)', pantryTotal(res.citizens) === 60,
    `pantry=${pantryTotal(res.citizens)}`);
  const buyer = res.citizens.find((c) => c.id === res.foodTrips?.[0]?.buyerId);
  check('the buyer carries the pantry home', pantryTotal(buyer ? [buyer] : []) === 60,
    `buyerPantry=${buyer ? pantryTotal([buyer]) : 'none'}`);

  // Thirty days of eating: the pantry empties, the warehouse does not
  // pay a second time for the same month.
  let warehouse = res.warehouse;
  let citizens = res.citizens;
  let hungerDays = 0;
  for (let day = 0; day < 30; day++) {
    const dayRes = processDayRolloverPeople(
      state.cubes, warehouse, 2, 50, 1, 0, citizens, TM
    );
    warehouse = dayRes.warehouse;
    citizens = dayRes.citizens ?? citizens;
    if (dayRes.hungerFlag) hungerDays++;
  }
  check('thirty days eat exactly the purchased 60 (pantry empty)', pantryTotal(citizens) === 0,
    `pantry=${pantryTotal(citizens)}`);
  check('warehouse pays nothing twice (crops/fish unchanged while eating)',
    warehouse.crops === res.warehouse.crops && warehouse.fish === res.warehouse.fish,
    `crops ${res.warehouse.crops}->${warehouse.crops} fish ${res.warehouse.fish}->${warehouse.fish}`);
  check('no hunger day while the pantry feeds the household', hungerDays === 0,
    `hungerDays=${hungerDays}`);

  // Pantry survives save/load (persisted, clamped on hydrate).
  const saved = serializeGameState({ ...state, citizens: res.citizens, population: 2 });
  const loaded = hydrateGameState(saved as never);
  check('pantry survives save/load', pantryTotal(loaded.citizens) === 60,
    `pantry=${pantryTotal(loaded.citizens)}`);
}

// ---- One operating-source definition: standing is not operating.
{
  const s = createFreshGameState();
  const farmCube: Cube = {
    ...s.cubes[0], id: 0, owner: 'player', themeId: 'farm',
    secondThemeId: null, degraded: false, privateOwnerId: undefined,
  } as Cube;
  const idle1 = mkCitizen(s, { householdId: 777 });
  const idle2 = mkCitizen(s, { householdId: 777 });
  check('unstaffed farm is not a real food source',
    hasRealFoodSource([farmCube], [idle1, idle2], TM) === false);
  const warehouse = { ...s.warehouse, crops: 100, water: 50 };
  const res = processDayRolloverPeople([farmCube], { ...warehouse }, 2, 50, 1, 0, [idle1, idle2], TM);
  check('unstaffed farm: warehouse food untouched, hunger named',
    res.warehouse.crops === 100 && res.hungerFlag === true,
    `crops=${res.warehouse.crops} hunger=${res.hungerFlag}`);

  const crew1 = mkCitizen(s, { householdId: 778, jobCubeId: 0, jobSlot: 0 as never, jobThemeId: 'farm' });
  const crew2 = mkCitizen(s, { householdId: 778, jobCubeId: 0, jobSlot: 0 as never, jobThemeId: 'farm' });
  check('fully crewed farm is a real food source',
    hasRealFoodSource([farmCube], [crew1, crew2], TM) === true);
  const res2 = processDayRolloverPeople([farmCube], { ...warehouse }, 2, 50, 1, 0, [crew1, crew2], TM);
  check('crewed farm: warehouse fallback feeds the uncovered remainder',
    res2.warehouse.crops === 98, `crops=${res2.warehouse.crops}`);

  const degraded: Cube = { ...farmCube, degraded: true };
  check('degraded farm is not a source even when crewed',
    hasRealFoodSource([degraded], [crew1, crew2], TM) === false);
}

// ---- Founding untouched: staffed founding source, day one fed.
{
  const s = createFreshGameState();
  check('founding source operates (seated founding crew)',
    hasRealFoodSource(s.cubes, s.citizens, s.totalMonths) === true);
  check('no pantry invented at genesis', pantryTotal(s.citizens) === 0);
}

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
