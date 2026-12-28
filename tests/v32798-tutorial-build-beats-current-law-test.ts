// V3.2798 — v32081 pinned pre-V3.2474 beats (قائمة البناء /
// any بطاقة بناء / build-used). Current law: food door ->
// well card -> place, finishing on build-placed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2798',
  Number(GAME_VERSION.replace('V3.', '')) >= 2798, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32798-tutorial-build-beats-current-law-test.ts'"));
const t = readFileSync('tests/v32081-tutorial-build-card-glow-test.ts', 'utf8');
ok('no exact old version pin', !/GAME_VERSION === 'V3\./.test(t));
ok('food door beat pinned', t.includes('الغذاء والزراعة'));
ok('well card beat pinned', t.includes('بطاقة بناء بئر ماء'));
ok('build-placed finish pinned', t.includes('build-placed'));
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
