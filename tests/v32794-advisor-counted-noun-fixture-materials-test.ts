// V3.2794 — counted-noun advisor fixtures ran at level 2 with
// no wood, so V3.2748 gather-first law rightly routed to the
// forest and the homeless/school/clothing lines never surfaced.
// Fixtures carry building materials; law unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2794',
  Number(GAME_VERSION.replace('V3.', '')) >= 2794, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32794-advisor-counted-noun-fixture-materials-test.ts'"));
for (const f of [
  'tests/v31806-advisor-homeless-outfit-counted-noun-test.ts',
  'tests/v31995-advisor-school-teaches-pronoun-test.ts',
  'tests/v31996-advisor-clothing-clothes-pronoun-test.ts',
]) {
  const t = readFileSync(f, 'utf8');
  ok(`${f} fixture carries wood`, /wood:\s*500/.test(t));
}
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
