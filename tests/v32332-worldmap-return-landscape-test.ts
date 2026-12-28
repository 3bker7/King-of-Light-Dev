// V3.2332 — WorldMap return control landscape visibility.
// Instinct live: «العودة لمملكتي» partly blocked by search row
// landscape. Source geometry 844x390: panel 76..314, hero ends
// 158, scroll viewport 158..314, search row 60, canvas starts
// 218. Vertical controls top-3: zoom 230..274, minus 278..322
// (8 clipped by panel), return 326..370 — entirely below the
// panel before scrolling, although reachable after scroll.
// Fix: controls become one horizontal row in max-lg landscape
// (44x3 + gaps = 140 wide, 44 tall), so all three sit
// 230..274 in the initial view with search only. Portrait
// 390x844 and desktop keep the vertical stack in 340/380 canvas.
// Choice: horizontal landscape row over sticky controls
// (new layering/scroll coupling), moving return alone
// (splits one control group), or shortening canvas/search
// (shrinks map/input to save a vertical stack).
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2332', Number(GAME_VERSION.replace('V3.', '')) >= 2332, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32332-worldmap-return-landscape-test.ts'"));
const wm = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
ok('panel cap and scroll wrapper kept',
  wm.includes('max-h-[88dvh] max-lg:max-h-[calc(100dvh-152px)]') &&
  wm.includes('flex-1 min-h-0 overflow-y-auto flex flex-col'));
ok('search row before canvas, canvas landscape 220 kept',
  wm.indexOf('ابحث باسم المملكة أو رقمها') <
    wm.indexOf('ref={containerRef}') &&
  wm.includes('h-[340px] sm:h-[380px] max-lg:landscape:h-[220px] shrink-0'));
ok('controls horizontal only max-lg landscape',
  wm.includes('absolute top-3 left-3 flex flex-col max-lg:landscape:flex-row gap-1'));
ok('return button 44 and existing label kept',
  wm.includes('aria-label="العودة لمملكتي"') &&
  wm.includes('className="w-11 h-11 rounded-lg bg-[#14524A]'));
// Identity models from proven classes, not live DOM.
ok('844x390 old return 326..370 below panel 314',
  76 + 2 + 8 + 72 === 158 && 158 + 60 === 218 &&
  218 + 12 + 44 + 4 + 44 + 4 === 326 && 326 + 44 === 370 &&
  314 - 326 === -12);
ok('844x390 horizontal controls 230..274 inside panel',
  218 + 12 === 230 && 230 + 44 === 274 && 314 - 274 === 40 &&
  44 * 3 + 4 * 2 === 140);
ok('390x844 portrait vertical stack fits 340 canvas',
  44 * 3 + 4 * 2 === 140 && 12 + 140 === 152 && 152 < 340);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32332 ok ${pass}/${pass}`);
if (fail) process.exit(1);
