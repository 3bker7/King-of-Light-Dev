// V3.2831 — stale neighbours healed to current law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2831',
  Number(GAME_VERSION.replace('V3.', '')) >= 2831, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32831-tutorial-used2-neighbours-healed-test.ts'"));
const files = [
  'tests/v32093-tutorial-provinces-used-card-only-test.ts',
  'tests/v32094-tutorial-diamond-used-package-only-test.ts',
  'tests/v32095-tutorial-palace-used-office-only-test.ts',
  'tests/v32096-tutorial-satisfaction-used-reason-only-test.ts',
  'tests/v32097-tutorial-objectives-used-filter-claim-only-test.ts',
  'tests/v32098-tutorial-advisor-used-first-step-only-test.ts',
];
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  ok(`${f} no exact version pin`, !/GAME_VERSION\s*===/.test(s));
}
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
