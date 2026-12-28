// V3.2807 — corner/panel/placement obstacle neighbours
// pinned exact old versions; fullscreen-skip moved into
// tutorialObstacleRects helper. Heal to current law.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2807',
  Number(GAME_VERSION.replace('V3.', '')) >= 2807, GAME_VERSION);
ok('guard in curated list',
  readFileSync('scripts/run-tests.mjs', 'utf8')
    .includes("'tests/v32807-tutorial-obstacle-neighbours-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const rects = tut.tutorialObstacleRects([
  { x: 0, y: 0, w: 390, h: 844 },
  { x: 0, y: 700, w: 390, h: 100 },
  { x: 10, y: 10, w: 50, h: 50 },
], 390, 844);
ok('only full-screen skipped', rects.length === 2 &&
  rects.some((r: any) => r.w === 390 && r.h === 100),
  JSON.stringify(rects));
for (const f of ['v32064-tutorial-corner-obstacles-test.ts',
  'v32071-tutorial-panel-obstacles-test.ts',
  'v32068-tutorial-placement-menus-test.ts']) {
  const t = readFileSync(`tests/${f}`, 'utf8');
  ok(`neighbour ${f} no exact old version pin`,
    !/GAME_VERSION === 'V3\./.test(t));
}
const T = Date.UTC(2026, 11, 28, 12);
let sim: any = createFreshGameState(T);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: T + i * 1000 } as never);
ok('60 ticks bounded', Number.isFinite(sim.gold) && sim.citizens.length > 0 &&
  sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(`60-tick gold=${sim.gold} pop=${sim.citizens.length} sat=${sim.satisfaction}`);
console.log(`\n${pass} pass, ${fail} FAIL`);
if (fail > 0) process.exit(1);
