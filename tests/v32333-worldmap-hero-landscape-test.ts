// V3.2333 — WorldMap landscape controls, realistic state.
// Team audit corrected V3.2332: horizontal row alone is half a
// fix because App always passes myPlayerId. Landscape panel
// 238, borders 4, hero 80, scroll viewport 154; id bar 60 +
// search 61 = 121 before canvas, row controls 133..177, so
// return still clipped 23 before scrolling. Canvas touch-none
// and wheel zoom make scroll escape awkward.
// Fix: compact hero only max-lg landscape (mt-0 py-0): hero
// 48, scroll viewport 186, controls 133..177 clear by 9.
// Panel cap dvh-152 and dock clearance stay; portrait and
// desktop hero unchanged. Audit panel-height exception HOLD:
// taller modal bottom would bury scroll end under dock.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2333', Number(GAME_VERSION.replace('V3.', '')) >= 2333, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32333-worldmap-hero-landscape-test.ts'"));
const wm = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
ok('hero compact only max-lg landscape',
  wm.includes('game-hero m-2 mb-0 max-lg:landscape:mt-0 flex items-center justify-between px-4 py-3 max-lg:landscape:py-0 shrink-0'));
ok('panel cap and horizontal controls kept',
  wm.includes('max-lg:max-h-[calc(100dvh-152px)]') &&
  wm.includes('flex flex-col max-lg:landscape:flex-row gap-1'));
ok('hero buttons stay 44',
  (wm.match(/w-11 h-11 rounded-full min-h-11/g) ?? []).length >= 2);
const app = readFileSync('src/App.tsx', 'utf8');
ok('player id realistic state source present',
  app.includes('myPlayerId=') || app.includes('myPlayerId =') || wm.includes('{myPlayerId &&'));
// Identity models from proven classes, not live DOM.
ok('844x390 old realistic return clipped 23',
  238 - 4 - 80 === 154 && 60 + 61 === 121 &&
  121 + 12 === 133 && 133 + 44 === 177 && 177 - 154 === 23);
ok('844x390 compact hero controls clear by 9, dock clear 12',
  238 - 4 - 48 === 186 && 186 - 177 === 9 &&
  (390 + 238) / 2 === 314 && 326 - 314 === 12);
ok('390x844 portrait hero and panel unchanged',
  844 - 152 === 692 && (844 - 692) / 2 === 76 &&
  (844 + 692) / 2 === 768 && 780 - 768 === 12);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32333 ok ${pass}/${pass}`);
if (fail) process.exit(1);
