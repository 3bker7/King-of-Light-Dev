// V3.1351 — V3.1350 taught the bourse gauge that warehouse food
// counts only when reachable, but the advisor's food-days count
// (first step, monthly/daily summaries, food-guide toast) still
// counted a locked warehouse unconditionally: 3000 units with no
// standing source at all read «المخزون 375 أيام» while nobody can
// reach a unit. Warehouse food now counts only through a staffed
// food source or staffed point of sale; pantry food already home
// still counts, and an unknown cube list keeps the old reading.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorFoodDaysLeft } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1351, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31351-advisor-locked-warehouse-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const foodKeys = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
const warehouse = { ...base.warehouse };
for (const k of foodKeys) warehouse[k] = 0;
warehouse.crops = 3000;
const citizens = base.citizens.map((c: any) => ({ ...c, foodPantry: {} }));
const days = (cubes: any, people: any = citizens) =>
  advisorFoodDaysLeft(warehouse, people.length, people, {}, cubes);

// Genesis has staffed farm + bakery: warehouse is reachable.
ok('reachable warehouse counts', days(base.cubes) === 375, String(days(base.cubes)));

// No building at all: the warehouse is a locked storehouse.
const noBuildings = base.cubes.map((c: any) => ({
  ...c, themeId: null, secondThemeId: null,
}));
ok('locked warehouse feeds nobody', days(noBuildings) === 0,
  String(days(noBuildings)));

const only = (themeId: string) => base.cubes.map((c: any) => ({
  ...c,
  themeId: c.id === 129 ? themeId : null,
  secondThemeId: null,
}));
const noCrew = citizens.map((c: any) => ({
  ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: false,
}));
const poolCrew = citizens.map((c: any) => ({
  ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));

ok('unstaffed shop keeps warehouse locked',
  days(only('shop'), noCrew) === 0, String(days(only('shop'), noCrew)));
ok('staffed point of sale reaches warehouse',
  days(only('shop'), poolCrew) === 375, String(days(only('shop'), poolCrew)));
ok('unstaffed farm keeps warehouse locked',
  days(only('farm'), noCrew) === 0, String(days(only('farm'), noCrew)));
ok('staffed farm reaches warehouse',
  days(only('farm'), poolCrew) === 375, String(days(only('farm'), poolCrew)));

// Food already carried home feeds its household even locked.
const pantry = citizens.map((c: any, i: number) =>
  i === 0 ? { ...c, foodPantry: { bread: 30 } } : c);
ok('pantry still counts when locked', days(noBuildings, pantry) === 3,
  String(days(noBuildings, pantry)));

// Unknown cube list (legacy caller) keeps the old reading.
ok('unknown cubes keep old reading',
  (advisorFoodDaysLeft as any)(warehouse, citizens.length, citizens, {}) === 375);

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31351 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
