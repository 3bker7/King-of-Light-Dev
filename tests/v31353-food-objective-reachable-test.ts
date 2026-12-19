// V3.1353 — the level-1 food objective («اجمع 150 وحدة طعام»)
// counted the central warehouse alone, whatever its reach: a full
// warehouse behind a stopped farm and unstaffed shops completed
// the objective while nobody could reach a unit, and a staffed
// bakery shelf holding 300 bread counted zero. The objective and
// its display now read one reachable-food total — warehouse only
// through a working source or staffed point of sale (V3.1350 law),
// plus the staffed shelf (V3.1343 law).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { objectiveDisplay } from '../src/game/objectiveDisplay';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1353, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31353-food-objective-reachable-test.ts'"));

const NOW = 1_767_225_600_000;
const fresh = createFreshGameState(NOW, NOW);
const done = (s: GameState) =>
  s.objectives.find((o) => o.id === 'hold_30_food')?.completed === true;
const shown = (s: GameState) =>
  objectiveDisplay(s, s.objectives.find((o) => o.id === 'hold_30_food')!)
    .progressText;

// Founding farm/wheat/bakery stopped for maintenance and nobody
// seated or in the hiring pool to staff the shops: 300 warehouse
// crops reach nobody. build_farm already earned earlier.
const noCrew = fresh.citizens.map((c) => ({
  ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: false,
}));
const farmDone = fresh.objectives.map((o) =>
  o.id === 'build_farm' ? { ...o, completed: true } : o);
const locked: GameState = {
  ...fresh,
  citizens: noCrew,
  objectives: farmDone,
  warehouse: { ...fresh.warehouse, crops: 300, fish: 0, bread: 0 },
  cubes: fresh.cubes.map((c) =>
    [117, 140, 142].includes(c.id) ? { ...c, degraded: true } : c),
};
ok('locked warehouse shows zero reachable', shown(locked) === '0 / 150',
  shown(locked) ?? 'null');
ok('locked warehouse does not complete objective',
  !done(gameReducer(locked, { type: 'TICK' })));

// Staffed bakery shelf (cube 142 slot 1 has its baker at genesis)
// holding 300 bread, warehouse empty: reachable food the player
// really holds.
const shelf: GameState = {
  ...fresh,
  warehouse: { ...fresh.warehouse, crops: 0, fish: 0, bread: 0 },
  chains: {
    ...fresh.chains,
    stores: { '142:1': { bread: 300 } as never },
  },
};
ok('staffed shelf shows its food', shown(shelf) === '300 / 150',
  shown(shelf) ?? 'null');
ok('staffed shelf completes objective',
  done(gameReducer(shelf, { type: 'TICK' })));

// Unstaffed shop shelf sells nobody: not counted.
const unstaffed: GameState = {
  ...locked,
  warehouse: { ...fresh.warehouse, crops: 0, fish: 0, bread: 0 },
  chains: {
    ...fresh.chains,
    stores: { '129:0': { bread: 300 } as never },
  },
};
ok('unstaffed shelf shows zero', shown(unstaffed) === '0 / 150',
  shown(unstaffed) ?? 'null');
ok('unstaffed shelf does not complete objective',
  !done(gameReducer(unstaffed, { type: 'TICK' })));

// Clothes on the staffed shelf are not food.
const clothes: GameState = {
  ...shelf,
  chains: {
    ...fresh.chains,
    stores: { '142:1': { clothes: 300 } as never },
  },
};
ok('clothes are not food', shown(clothes) === '0 / 150',
  shown(clothes) ?? 'null');

// Working founding farm: warehouse food reachable as before.
const reachable: GameState = {
  ...fresh,
  warehouse: { ...fresh.warehouse, crops: 300, fish: 0, bread: 0 },
};
ok('reachable warehouse shows its food', shown(reachable) === '300 / 150',
  shown(reachable) ?? 'null');
ok('reachable warehouse completes objective',
  done(gameReducer(reachable, { type: 'TICK' })));

// One-minute simulation: 60 ticks stay sound.
let sim: GameState = fresh;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', sim.population >= 0 && Number.isFinite(sim.gold),
  `pop=${sim.population} gold=${sim.gold}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail > 0) process.exit(1);
