// V3.2957 — promote alphabetical sample to curated (fullscreen-first-tap-test.ts, health-test.ts, houses-unify-test.ts)
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2957',
  Number(GAME_VERSION.replace('V3.', '')) >= 2957, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32957-curated-fullscreen-health-houses-test.ts'"));
ok('fullscreen-first-tap-test.ts in curated list', runner.includes("'tests/fullscreen-first-tap-test.ts'"));
ok('health-test.ts in curated list', runner.includes("'tests/health-test.ts'"));
ok('houses-unify-test.ts in curated list', runner.includes("'tests/houses-unify-test.ts'"));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
