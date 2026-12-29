// V3.2966 — alphabetical sample promoted: market-bites,
// market-bites-insolvency, market-receipts, mizan-panel, mortality,
// night-building-visibility (all passing). Named remaining:
// market-silver-migration rules text, multi-buy duplicates.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2966',
  Number(GAME_VERSION.replace('V3.', '')) >= 2966, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
for (const f of [
  'v32966-curated-market-night-test', 'market-bites-test',
  'market-bites-insolvency-test', 'market-receipts-test',
  'mizan-panel-test', 'mortality-test',
  'night-building-visibility-test',
]) ok(`${f} in curated list`, runner.includes(`'tests/${f}.ts'`));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
