// V3.2935 — dynamic-land-build healed to door/sea-reserve/verdict law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2935',
  Number(GAME_VERSION.replace('V3.', '')) >= 2935, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runner.includes("'tests/v32935-dynamic-land-current-law-test.ts'"));
const s = readFileSync('tests/dynamic-land-build-test.ts', 'utf8');
ok('anchor is 95', s.includes('s.satisfaction === 95'));
ok('fixture opens farm door', s.includes('DOOR_FIXTURE'));
ok('verdict toasts answer every attempt', s.includes('refusals.length === 3'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
