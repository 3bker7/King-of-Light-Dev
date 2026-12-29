// V3.2955 — promote alphabetical sample to curated (dev-console-test.ts, dev-dashboard-test.ts, dev-news-test.ts, developer-mode-test.ts, dissimilarity-test.ts, dissimilarity2c-test.ts, dynamic-land-build-test.ts, dynamic-quality-test.ts)
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2955',
  Number(GAME_VERSION.replace('V3.', '')) >= 2955, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32955-curated-dev-dynamic-test-test.ts'"));
ok('dev-console-test.ts in curated list', runner.includes("'tests/dev-console-test.ts'"));
ok('dev-dashboard-test.ts in curated list', runner.includes("'tests/dev-dashboard-test.ts'"));
ok('dev-news-test.ts in curated list', runner.includes("'tests/dev-news-test.ts'"));
ok('developer-mode-test.ts in curated list', runner.includes("'tests/developer-mode-test.ts'"));
ok('dissimilarity-test.ts in curated list', runner.includes("'tests/dissimilarity-test.ts'"));
ok('dissimilarity2c-test.ts in curated list', runner.includes("'tests/dissimilarity2c-test.ts'"));
ok('dynamic-land-build-test.ts in curated list', runner.includes("'tests/dynamic-land-build-test.ts'"));
ok('dynamic-quality-test.ts in curated list', runner.includes("'tests/dynamic-quality-test.ts'"));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
