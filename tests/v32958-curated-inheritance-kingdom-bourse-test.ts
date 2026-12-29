// V3.2958 — inheritance anchor healed to current 95; kingdom-divergence/live-bourse promoted
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2958',
  Number(GAME_VERSION.replace('V3.', '')) >= 2958, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32958-curated-inheritance-kingdom-bourse-test.ts'"));
ok('inheritance in curated list', runner.includes("'tests/inheritance-test.ts'"));
ok('kingdom-divergence in curated list', runner.includes("'tests/kingdom-divergence-test.ts'"));
ok('live-bourse in curated list', runner.includes("'tests/live-bourse-test.ts'"));
const inh = readFileSync('tests/inheritance-test.ts', 'utf8');
ok('fresh satisfaction anchor is current 95', inh.includes('EXACTLY 95'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
