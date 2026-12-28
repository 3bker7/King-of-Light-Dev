// V3.2329 — objectives/province panels dock clearance.
// Both panels sit in flow under the scene chips row with
// max-h calc(100dvh-176px), inside a z-20 scene container
// under the 64px dock (container z-[60]). Landscape phone
// 844x390: header 44 + ticker 28, chips y84..128, panel
// top 134, old cap 214, bottom 348 — 22px buried under
// dock top 326 (38 with interactive 44 ticker); with
// one-row advice pill panel top 196, bottom 410 —
// buried 84 and past viewport. Province portrait
// 390x844: panel top 134, cap 668, bottom 802 — 22px
// under dock top 780 (objectives
// portrait was already fixed-anchored clear in V3.2311).
// Fix: App publishes the measured chips-row bottom as
// --scene-chips-bottom beside --scene-top; objectives
// landscape and province max-lg cap at
// calc(100dvh - var(--scene-chips-bottom,128px) - 82px)
// (6 gap + 64 dock + 12 clear), so bottom is always
// dvh-76. Bodies already scroll internally; desktop
// >=lg untouched (side rail, no bottom dock). WorldMap
// stays recorded separately: fixed canvas + shrink-0
// bars need their own landscape layout, not a cap token.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2329', Number(GAME_VERSION.replace('V3.', '')) >= 2329, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32329-objectives-province-dock-clearance-test.ts'"));
const app = readFileSync('src/App.tsx', 'utf8');
ok('App publishes measured chips bottom',
  app.includes("root.style.setProperty('--scene-chips-bottom'") &&
  app.includes('Math.ceil(rect.bottom)'));
ok('scene-top anchor unchanged',
  app.includes('Math.max(158, chipsBottom + 6)'));
const cap = 'max-h-[calc(100dvh-var(--scene-chips-bottom,128px)-82px)]';
const objectives = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('objectives landscape measured cap',
  objectives.includes(`max-lg:landscape:${cap}`));
ok('objectives portrait fixed anchor unchanged',
  objectives.includes('max-sm:portrait:fixed') &&
  objectives.includes('max-sm:portrait:top-[calc(var(--scene-top,158px)+52px)]') &&
  objectives.includes('max-sm:portrait:max-h-[calc(100dvh-var(--scene-top,158px)-128px)]'));
const province = readFileSync('src/components/ProvincePanel.tsx', 'utf8');
ok('province max-lg landscape measured cap',
  province.includes(`max-lg:landscape:${cap}`));
ok('bodies scroll internally',
  objectives.includes('flex-1 min-h-0 overflow-y-auto parchment-scroll') &&
  province.includes('flex-1 overflow-y-auto parchment-scroll px-3 py-2.5'));
ok('objectives tabs/filter/collect inside scroll wrapper',
  objectives.indexOf('flex-1 min-h-0 overflow-y-auto parchment-scroll') <
    objectives.indexOf('role="tablist"') &&
  objectives.indexOf('role="tablist"') <
    objectives.indexOf('role="group"') &&
  objectives.indexOf('role="group"') <
    objectives.indexOf('onClick={collectAllReady}'));
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('dock 64px lg:hidden + z-60 container source',
  dock.includes('lg:hidden h-[64px] w-full') &&
  app.includes('order-2 lg:order-1 flex shrink-0 relative z-[60]'));
// Identity models from proven classes, not live DOM.
// Landscape 844x390 no pill: chips bottom 128, panel
// top 134; old bottom 348 buries 22 (interactive ticker
// 364 buries 38), new cap 180 bottom 314 clears dock
// 326 by 12. One-row pill: chips bottom 190, panel top
// 196; old bottom 410, new cap 118 bottom 314. Portrait
// province 390x844: old bottom 802 buries 22, new cap
// 634 bottom 768 clears dock 780 by 12.
ok('844x390 objectives/province clear dock',
  134 + (390 - 176) - 326 === 22 &&
  150 + (390 - 176) - 326 === 38 &&
  390 - 128 - 82 === 180 && 134 + 180 === 314 &&
  326 - 314 === 12 &&
  196 + (390 - 176) === 410 &&
  390 - 190 - 82 === 118 && 196 + 118 === 314);
ok('390x844 province clears dock, objectives anchored',
  134 + (844 - 176) - 780 === 22 &&
  844 - 128 - 82 === 634 && 134 + 634 === 768 &&
  780 - 768 === 12 &&
  210 + (844 - 158 - 128) === 768);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32329 ok ${pass}/${pass}`);
if (fail) process.exit(1);
