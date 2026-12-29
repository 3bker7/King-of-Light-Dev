// V3.2939 — clock healed to current law: time-of-day derives from
// totalGameSeconds (fixtures must be consistent), lamps every six
// owned lands, sea fixture on the one empty genesis plot, and the
// suite exits non-zero on failure.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2939',
  Number(GAME_VERSION.replace('V3.', '')) >= 2939, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32939-clock-current-law-test.ts'"));
const t = readFileSync('tests/clock-test.ts', 'utf8');
ok('midnight fixture clock consistent', t.includes('totalGameSeconds: 57_590'));
ok('lamp law every six lands', t.includes('exactly 1 lamp'));
ok('suite exits non-zero on failure', t.includes('if (fail > 0) process.exit(1);'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
