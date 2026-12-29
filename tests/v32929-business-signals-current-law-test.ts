// V3.2929 — business-signals healed to current genesis/investment law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2929',
  Number(GAME_VERSION.replace('V3.', '')) >= 2929, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32929-business-signals-current-law-test.ts'"));
const s = readFileSync('tests/business-signals-test.ts', 'utf8');
ok('fresh satisfaction anchor is 95', s.includes('fresh.satisfaction === 95'));
ok('fixture neutralises genesis signal buildings', s.includes('GENESIS_SIGNAL_THEMES'));
ok('pool judged at kingdom level 2', s.includes('getRequestableBusinessThemes(2)'));
ok('full crew may found (no exclusion law)', s.includes('full 2-crew -> may request'));
const n = readFileSync('tests/v3569-degraded-business-signals-test.ts', 'utf8');
ok('neighbour version compare is integer', n.includes("Number(GAME_VERSION.replace('V3.', '')) >= 569"));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
