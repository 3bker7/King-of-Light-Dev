// V3.2795 — v31419 pinned the old tutorial card (advisor
// image, tutorial-compact class, practiceHintAr). Current law
// is the slim bar: advisor 3D in world, one short instruction.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2795',
  Number(GAME_VERSION.replace('V3.', '')) >= 2795, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32795-tutorial-slim-bar-pins-test.ts'"));
const t = readFileSync('tests/v31419-tutorial-phone-compact-test.ts', 'utf8');
ok('no old advisor image pin', !t.includes('h-14 w-11'));
ok('no old compact class pin', !t.includes('tutorial-compact'));
ok('no old practiceHint pin', !t.includes("overlay.includes('practiceHintAr')"));
ok('slim bar law pinned', t.includes('beat.labelAr'));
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
