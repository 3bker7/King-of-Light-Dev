// V3.1356 — the personal food goal («اجمع مخزون غذاء») counted
// the central warehouse alone, whatever its reach: a full warehouse
// behind stopped farm/bakery and crewless shops advanced and
// completed the goal while nobody could reach a unit, and a staffed
// bakery shelf holding 300 bread counted zero. Same law as the
// level-1 food objective (V3.1353): the metric now reads the one
// reachable-food total — warehouse only through a staffed food
// source or staffed point of sale, plus the staffed shelf itself.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { personalGoalMetric } from '../src/game/personalGoals';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1356, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31356-personal-food-goal-reachable-test.ts'"));

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);
const metric = (s: GameState) => personalGoalMetric(s, 'food');
const emptyFood = {
  ...fresh.warehouse,
  crops: 0, fish: 0, bread: 0, fruit: 0, dates: 0, honey: 0,
  lamb: 0, beef: 0, wheat: 0,
};

// Founding farm/wheat/bakery stopped for maintenance and nobody
// seated or in the hiring pool to staff the shops: 300 warehouse
// crops reach nobody.
const noCrew = fresh.citizens.map((c) => ({
  ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: false,
}));
const locked: GameState = {
  ...fresh,
  citizens: noCrew,
  warehouse: { ...emptyFood, crops: 300 },
  cubes: fresh.cubes.map((c) =>
    [117, 140, 142].includes(c.id) ? { ...c, degraded: true } : c),
};
ok('locked warehouse counts zero', metric(locked) === 0,
  String(metric(locked)));

// Staffed bakery shelf (cube 142 slot 1 has its baker at genesis)
// holding 300 bread, warehouse empty: reachable food really held.
const shelf: GameState = {
  ...fresh,
  warehouse: { ...emptyFood },
  chains: {
    ...fresh.chains,
    stores: { '142:1': { bread: 300 } as never },
  },
};
ok('staffed shelf counts its food', metric(shelf) === 300,
  String(metric(shelf)));

// Unstaffed shop shelf sells nobody: not counted.
const unstaffed: GameState = {
  ...locked,
  warehouse: { ...emptyFood },
  chains: {
    ...fresh.chains,
    stores: { '129:0': { bread: 300 } as never },
  },
};
ok('unstaffed shelf counts zero', metric(unstaffed) === 0,
  String(metric(unstaffed)));

// Clothes on the staffed shelf are not food.
const clothes: GameState = {
  ...shelf,
  chains: {
    ...fresh.chains,
    stores: { '142:1': { clothes: 300 } as never },
  },
};
ok('clothes are not food', metric(clothes) === 0, String(metric(clothes)));

// Working founding farm: warehouse food reachable as before.
const reachable: GameState = {
  ...fresh,
  warehouse: { ...emptyFood, crops: 300 },
};
ok('reachable warehouse counts its food', metric(reachable) === 300,
  String(metric(reachable)));

// One-minute simulation: 60 ticks stay sound.
let sim: GameState = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', sim.population >= 0 && Number.isFinite(sim.gold),
  `pop=${sim.population} gold=${sim.gold}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
