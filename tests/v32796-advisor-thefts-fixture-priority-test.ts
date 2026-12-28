// V3.2796 — v31395 fixture emptied every cube, so all
// working-age citizens were unemployed and the high jobs line
// rightly outranked the medium thefts line. Fixture citizens
// are children (no working-age unemployment); law unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2796',
  Number(GAME_VERSION.replace('V3.', '')) >= 2796, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32796-advisor-thefts-fixture-priority-test.ts'"));
const t = readFileSync('tests/v31395-advisor-thefts-action-test.ts', 'utf8');
ok('fixture citizens not working-age unemployed',
  t.includes('birthMonth: 24 - 10'));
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
