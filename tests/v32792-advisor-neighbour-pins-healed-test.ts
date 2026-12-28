// V3.2792 — advisor neighbour version pins healed to
// at-least integer law; their behaviour asserts already pass.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2792',
  Number(GAME_VERSION.replace('V3.', '')) >= 2792, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32792-advisor-neighbour-pins-healed-test.ts'"));

const healed = [
  'tests/v3882-search-advisor-tabs-test.ts',
  'tests/v3858-advisor-blocker-fallback-short-lines-test.ts',
  'tests/v3784-advisor-salary-pending-under-12-words-test.ts',
  'tests/v3779-advisor-first-report-under-12-words-test.ts',
  'tests/v3741-advisor-housing-queue-standing-shelter-test.ts',
];
for (const f of healed) {
  const t = readFileSync(f, 'utf8');
  ok(`${f} integer at-least pin`,
    t.includes("Number(GAME_VERSION.replace('V3.','')) >= 2792") &&
    !/GAME_VERSION === 'V3\.\d+'/.test(t) &&
    !t.includes('parseFloat(GAME_VERSION'));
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
