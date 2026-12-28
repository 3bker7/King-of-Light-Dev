// V3.2793 — v31375 clinic finder required plural «مرضى» while
// counted-noun law faces one patient as «1 مريض», so the real
// advisor line was never found and its action never checked.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2793',
  Number(GAME_VERSION.replace('V3.', '')) >= 2793, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32793-advisor-clinic-singular-finder-test.ts'"));
const t = readFileSync(
  'tests/v31375-advisor-monthly-clinic-action-test.ts', 'utf8');
ok('finder accepts singular مريض', t.includes("includes('مريض')"));
ok('finder accepts plural مرضى', t.includes("includes('مرضى')"));
ok('finder still requires clinic word', t.includes("includes('عيادة')"));

const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100,
  `gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
