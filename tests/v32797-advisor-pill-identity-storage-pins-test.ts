// V3.2797 — v31454/v31456 pinned raw localStorage access in
// App; dismissal storage is now identity-scoped helpers
// (load/save/clearAdvisorPillDismissals). Behaviour unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2797',
  Number(GAME_VERSION.replace('V3.', '')) >= 2797, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32797-advisor-pill-identity-storage-pins-test.ts'"));
for (const f of [
  'tests/v31454-advisor-pill-dismissal-persistence-test.ts',
  'tests/v31456-advisor-pill-dismissal-set-test.ts',
]) {
  const t = readFileSync(f, 'utf8');
  ok(`${f} identity helpers pinned`,
    t.includes('loadAdvisorPillDismissals(') &&
    t.includes('saveAdvisorPillDismissals(') &&
    t.includes('clearAdvisorPillDismissals('));
}
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
