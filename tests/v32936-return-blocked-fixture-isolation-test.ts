// V3.2936 — return_blocked live-tick fixture isolation.
// The founding kingdom's other chains legitimately drain the full
// warehouse, freeing return room behind the test's back; the fixture
// must isolate the warehouse/shop pair and stamp a non-colliding
// nextJobId so the blocked-return law is what is measured.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2936',
  Number(GAME_VERSION.replace('V3.', '')) >= 2936, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32936-return-blocked-fixture-isolation-test.ts'"));
const t = readFileSync('tests/destination-reservation-v383-test.ts', 'utf8');
ok('fixture isolates warehouse/shop pair',
  t.includes('c !== whCube && c !== shopCube'));
ok('fixture nextJobId cannot collide with held job',
  t.includes('base.nextJobId = 2;'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
