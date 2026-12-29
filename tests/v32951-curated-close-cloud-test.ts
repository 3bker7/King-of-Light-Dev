// V3.2951 — alphabetical sample promoted: close/cloud/collision/
// conversations/destination/determinism suites, all passing.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2951',
  Number(GAME_VERSION.replace('V3.', '')) >= 2951, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
for (const f of ['close-readiness-test.ts', 'close-visual-test.ts',
  'close-workers-test.ts', 'cloud-save-freshness-test.ts',
  'collision-quality-test.ts', 'conversations-test.ts',
  'destination-reservation-v383-test.ts', 'determinism-resume-test.ts',
  'v32951-curated-close-cloud-test.ts'])
  ok(`curated ${f}`, runner.includes(`'tests/${f}'`));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
