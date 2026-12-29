// V3.2956 — promote alphabetical sample to curated (embassy-refusal-test.ts, embassy-save-test.ts, entry-landscape-test.ts, entry-watchdog-test.ts, exploits-test.ts, family-test.ts, flax-test.ts, food-causes-save-test.ts, food-channel-test.ts, frame-pacing-test.ts)
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2956',
  Number(GAME_VERSION.replace('V3.', '')) >= 2956, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32956-curated-embassy-food-test.ts'"));
ok('embassy-refusal-test.ts in curated list', runner.includes("'tests/embassy-refusal-test.ts'"));
ok('embassy-save-test.ts in curated list', runner.includes("'tests/embassy-save-test.ts'"));
ok('entry-landscape-test.ts in curated list', runner.includes("'tests/entry-landscape-test.ts'"));
ok('entry-watchdog-test.ts in curated list', runner.includes("'tests/entry-watchdog-test.ts'"));
ok('exploits-test.ts in curated list', runner.includes("'tests/exploits-test.ts'"));
ok('family-test.ts in curated list', runner.includes("'tests/family-test.ts'"));
ok('flax-test.ts in curated list', runner.includes("'tests/flax-test.ts'"));
ok('food-causes-save-test.ts in curated list', runner.includes("'tests/food-causes-save-test.ts'"));
ok('food-channel-test.ts in curated list', runner.includes("'tests/food-channel-test.ts'"));
ok('frame-pacing-test.ts in curated list', runner.includes("'tests/frame-pacing-test.ts'"));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
