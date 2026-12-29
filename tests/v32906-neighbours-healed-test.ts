// V3.2906 — stale neighbours healed to current law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2906',
  Number(GAME_VERSION.replace('V3.', '')) >= 2906, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32906-neighbours-healed-test.ts'"));
const files = [
  'tests/v32542-advisor-missing-material-difference-test.ts',
  'tests/v32543-tutorial-uid-entry-gate-test.ts',
  'tests/v32544-fisher-rig-fish-test.ts',
  'tests/v32545-tutorial-entry-proof-invalidation-test.ts',
  'tests/v32547-advisor-poverty-production-test.ts',
  'tests/v32548-tutorial-entry-proof-epoch-test.ts',
  'tests/v32549-entry-epoch-door-gaps-test.ts',
  'tests/v32550-advisor-poverty-reason-test.ts',
  'tests/v32551-entry-wait-progress-settings-stamp-test.ts',
  'tests/v32552-stale-callback-noop-entry-timeout-epoch-test.ts',
  'tests/v32553-entry-wait-timer-rearm-test.ts',
  'tests/v32554-serve-tend-mill-drift-test.ts',
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  ok(`${f} no exact version pin`, !/GAME_VERSION\s*===/.test(s));
}
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
