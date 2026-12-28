// V3.2820 — visit movement notice claimed walking on published
// land even when no people are displayed and no land is
// published. Movement truth follows displayed people.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { sanitizeKingdomShape, visitTruth } from '../src/game/kingdomShape';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2820',
  Number(GAME_VERSION.replace('V3.', '')) >= 2820, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32820-visit-movement-truth-test.ts'"));
const countsOnly = sanitizeKingdomShape({
  cells: [],
  counts: { palace: 1, house: 9, _pop: 42 },
  updatedAt: 1000,
});
const none = visitTruth(countsOnly, { registryPopulation: 42 });
ok('no displayed people', none.displayedPeople === 0);
ok('movement unpublished when nobody displayed',
  none.movement === 'unpublished', none.movement);
ok('no walking-on-published-land notice when nobody displayed',
  !none.noticesAr.some((n) => n.includes('حركة السكان للعرض')));
const withCells = sanitizeKingdomShape({
  cells: [{ r: 10, c: 10, theme: 'palace' }, { r: 10, c: 11, theme: 'house' }],
  counts: { _pop: 5 },
  updatedAt: 1000,
});
const some = visitTruth(withCells, { registryPopulation: 5 });
ok('people displayed on published cells', some.displayedPeople > 0,
  String(some.displayedPeople));
ok('movement inferred when people displayed',
  some.movement === 'inferred', some.movement);
ok('walking notice present when people displayed',
  some.noticesAr.some((n) => n.includes('حركة السكان للعرض')));
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
