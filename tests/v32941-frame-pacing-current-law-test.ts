// V3.2941 — frame-pacing presentedFps is frames actually presented
// in the last second (owner law V3.1107/V3.1248), not 1000/avgMs.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2941',
  Number(GAME_VERSION.replace('V3.', '')) >= 2941, GAME_VERSION);
const runner = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runner.includes("'tests/v32941-frame-pacing-current-law-test.ts'"));
const t = readFileSync('tests/frame-pacing-test.ts', 'utf8');
ok('no stale 1000/avg presented fps', !t.includes('Math.round(1000 / s.avgMs)'));
ok('presented fps counts last-second frames', t.includes('s.presentedFps >= 40'));
const T = Date.UTC(2026, 11, 29, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
