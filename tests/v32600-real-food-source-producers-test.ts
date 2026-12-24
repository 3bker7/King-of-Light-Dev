// V3.2600 — wheat farm, palm grove and apiary are real
// food sources. needs FOOD_SOURCE_THEMES listed only
// shop/grand_market/bakery/farm/sea/orchard/pasture, so a
// fully crewed wheat farm (wheat), palm grove (dates) or
// apiary (honey) alone — outputs all in FOOD_RESOURCES,
// all recognised by advisor/reachableFoodTotal — still
// locked warehouse food in hasRealFoodSource: aggregate
// food scored 0 and day rollover named hunger beside a
// working producer and stocked warehouse. Tea/sheep stay
// out (tea/wool are not FOOD_RESOURCES); uncrewed and
// degraded producers still feed nobody.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { hasRealFoodSource, aggregateDailyFood }
  from '../src/game/needs';
import { processDayRolloverPeople }
  from '../src/game/people';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2600', num(GAME_VERSION) >= 2600,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32600-real-food-source-producers-test.ts'"));

const TM = 400;
function fixture(theme: string, crew: number,
  degraded = false) {
  const s: any = createFreshGameState(
    Date.UTC(2026, 11, 24, 12), 4242);
  const cube = { ...s.cubes[0], id: 128, owner: 'player',
    themeId: theme, secondThemeId: null, degraded,
    privateOwnerId: null };
  const citizens = Array.from({ length: 2 }, (_, i) => ({
    ...s.citizens[0], id: 9100 + i, householdId: 778,
    spouseId: null, parentIds: null, employerId: null,
    homeCubeId: null, wealth: 0, birthMonth: TM - 360,
    foodPantry: undefined,
    jobCubeId: i < crew ? 128 : null,
    jobSlot: i < crew ? 0 : null,
    jobThemeId: i < crew ? theme : null,
  }));
  const warehouse = { ...s.warehouse, fish: 0, crops: 0,
    wheat: 100, fruit: 0, dates: 100, honey: 100,
    lamb: 0, beef: 0, bread: 0, water: 100 };
  return { cube, citizens, warehouse };
}

// Fully crewed producers the list omitted.
for (const [theme, crew] of [
  ['wheat_farm', 2], ['palm_grove', 2], ['apiary', 1],
] as const) {
  const f = fixture(theme, crew);
  ok(`crewed ${theme} is a real food source`,
    hasRealFoodSource([f.cube], f.citizens, TM));
  const agg = aggregateDailyFood({
    warehouse: f.warehouse, population: 2,
    citizens: f.citizens, totalMonths: TM,
    cubes: [f.cube],
  });
  ok(`crewed ${theme} warehouse food scores above zero`,
    agg.avgScore > 0, `avg=${agg.avgScore}`);
}

// Day rollover eats through the crewed wheat farm instead
// of naming hunger beside a stocked warehouse.
{
  const f = fixture('wheat_farm', 2);
  const res = processDayRolloverPeople([f.cube],
    { ...f.warehouse }, 2, 50, 1, 0, f.citizens, TM);
  ok('crewed wheat farm: warehouse food is eaten',
    res.warehouse.wheat < 100,
    `wheat=${res.warehouse.wheat}`);
  ok('crewed wheat farm: no false hunger flag',
    res.hungerFlag === false,
    `hunger=${res.hungerFlag}`);
}

// Honest neighbours stay shut.
for (const [theme, crew, degraded, label] of [
  ['wheat_farm', 0, false, 'uncrewed wheat farm'],
  ['palm_grove', 2, true, 'degraded palm grove'],
  ['apiary', 0, false, 'uncrewed apiary'],
  ['tea_farm', 2, false, 'crewed tea farm'],
  ['sheep_pasture', 2, false, 'crewed sheep pasture'],
] as const) {
  const f = fixture(theme, crew, degraded);
  ok(`${label} is not a real food source`,
    !hasRealFoodSource([f.cube], f.citizens, TM));
}
// Audit negatives: partial/minor/wrong-seat/foreign crew
// and non-food producers never open the warehouse.
{
  const partial = fixture('wheat_farm', 1);
  ok('partial wheat crew is not a source',
    !hasRealFoodSource([partial.cube], partial.citizens, TM));
  const minor = fixture('apiary', 1);
  minor.citizens[0].birthMonth = TM - 10;
  ok('minor apiary crew is not a source',
    !hasRealFoodSource([minor.cube], minor.citizens, TM));
  const wrong = fixture('palm_grove', 2);
  wrong.citizens.forEach((c: any) => { c.jobSlot = 1; });
  ok('wrong-slot palm crew is not a source',
    !hasRealFoodSource([wrong.cube], wrong.citizens, TM));
  const foreign = fixture('wheat_farm', 2);
  foreign.cube.owner = 'neighbor';
  ok('foreign wheat farm is not a source',
    !hasRealFoodSource([foreign.cube], foreign.citizens, TM));
  for (const theme of ['restaurant', 'cafe', 'mill']) {
    const f = fixture(theme, 2);
    ok(`crewed ${theme} alone is not a food source`,
      !hasRealFoodSource([f.cube], f.citizens, TM));
  }
}
{
  const f = fixture('farm', 2);
  ok('crewed farm still a real food source',
    hasRealFoodSource([f.cube], f.citizens, TM));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
