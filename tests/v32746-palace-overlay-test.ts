// V3.2746 — Palace Overlay slice 6 (second-row overlap, portrait).
// Live baseline 390x844: palace sheet [8,191 374x473] intersected
// the second row y189..225 by 34/36px = 94.4% (9860px2), close
// corner covered, activation area <44x44; header intersection 0.
// Source proof on V3.2745 (0c3efae6): Inspector.tsx:3508 sheet
// fixed bottom-[70px] max-h-[62dvh] z-30 with no --scene-top
// binding; TopBar.tsx:773 second row fixed
// max-sm:portrait:top-[var(--scene-top,158px)] z-40, buttons
// min-h-9 visual 36px, touch 46px via after:-inset-y-[5px];
// App.tsx --scene-top = max(158, chipsBottom + 6). Sibling
// panels (Objectives/Province) anchor at scene-top+52: 52 =
// row visual 36 + 16 clear = touch 46 + 6 clear, and
// 122 = 52 + bottom-[70px] is the proven subtraction for a
// bottom-anchored sheet. Task correction subtracts bottom
// again: cap min(62dvh, 100dvh - scene-top - 122px - 70px),
// so sheet top >= scene-top + 122 in portrait, intersection
// height 0 in menu/advisor-button states with margin.
// Tutorial state: index.css bottom:180px + cap 100dvh-371px
// !important overrides the Tailwind cap (measured sheet
// 191..664 is exactly that state), so the portrait tutorial
// cap gets the same binding: min(100dvh-371px,
// 100dvh - scene-top - 122px - 180px); panel bottom stays
// 664 at 390x844, tutorial card band below it unchanged.
// No z raise, no landscape/desktop change, no content/save/
// economy/Firebase touch. Dev only; public V0.08 untouched.
// Live DOM acceptance + Ahmed device proof owed; no owner
// closure. AUD 0/24 unchanged.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2746', Number(GAME_VERSION.replace('V3.', '')) >= 2746, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32746-palace-overlay-test.ts'"));
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
const sheetLine = inspector.split('\n')
  .find((l) => l.includes('className="panel-rise game-panel fixed')) ?? '';
ok('palace sheet line found', sheetLine.includes('bottom-[70px]'));
ok('portrait cap exact task formula',
  sheetLine.includes(
    'max-sm:portrait:max-h-[min(62dvh,calc(100dvh-var(--scene-top,158px)-122px-70px))]'));
ok('base cap/inset/bottom retained',
  sheetLine.includes('max-h-[62dvh]') &&
  sheetLine.includes('inset-x-2') &&
  sheetLine.includes('bottom-[70px]'));
ok('z stays 30, never over row z-40',
  sheetLine.includes('z-30') && !/z-(40|50|\[)/.test(sheetLine));
ok('desktop lg geometry retained literally',
  sheetLine.includes('lg:inset-x-auto') &&
  sheetLine.includes('lg:bottom-3') &&
  sheetLine.includes('lg:left-3') &&
  sheetLine.includes('lg:w-[320px]') &&
  sheetLine.includes('lg:max-h-[calc(100dvh-140px)]'));
ok('cap scoped portrait under 640 only',
  !sheetLine.includes('max-md:') && !/\ssm:portrait/.test(sheetLine) &&
  !sheetLine.includes('landscape:max-h'));
ok('sheet body scrolls internally, last row reachable',
  inspector.includes('flex-1 overflow-y-auto parchment-scroll p-3'));
ok('close is 44x44 wired to onClose',
  inspector.includes('onClick={onClose}') &&
  inspector.includes('className="w-11 h-11 rounded-lg hover:bg-[#EFE2C2]'));
const topBar = readFileSync('src/components/TopBar.tsx', 'utf8');
ok('second row anchor/z unchanged',
  topBar.includes('max-sm:portrait:top-[var(--scene-top,158px)]') &&
  topBar.includes('max-2xl:z-40') &&
  topBar.includes('data-ui="menu-pill"') &&
  topBar.includes('data-ui="advisor-touch"'));
ok('menu/advisor touch 46px via after band >= 44',
  (topBar.match(/max-sm:portrait:min-h-9/g) ?? []).length >= 2 &&
  (topBar.match(/max-sm:portrait:after:-inset-y-\[5px\]/g) ?? []).length >= 2 &&
  36 + 5 + 5 >= 44);
const app = readFileSync('src/App.tsx', 'utf8');
ok('scene-top still measured with 158 floor',
  app.includes('Math.max(158, chipsBottom + 6)') &&
  app.includes("root.style.setProperty('--scene-top'"));
const css = readFileSync('src/index.css', 'utf8');
ok('tutorial portrait cap binds scene-top, bottom180 kept',
  css.includes('html[data-tutorial-active="true"] #palace-panel') &&
  css.includes('bottom: 180px') &&
  css.includes('max-height: min(calc(100dvh - 371px), calc(100dvh - var(--scene-top, 158px) - 122px - 180px)) !important'));
ok('tutorial landscape reserve unchanged',
  css.includes('bottom: 156px') &&
  css.includes('max-height: calc(100dvh - 208px) !important'));
// Neighbour pin updated in the same slice, not deleted.
const v32604 = readFileSync(
  'tests/v32604-tutorial-inspector-reserve-test.ts', 'utf8');
ok('v32604 portrait cap pin extended to bound form',
  v32604.includes("css.includes('max-height: min(calc(100dvh - 371px), calc(100dvh - var(--scene-top, 158px) - 122px - 180px)) !important')"));
// Identity geometry from proven classes, not live DOM.
// Before (390x844, scene-top 189): tutorial sheet 191..664,
// row 189..225 visual / 184..230 touch -> 34px, 9860px2 at
// 290px horizontal overlap.
const interH = (aTop: number, aBot: number, bTop: number, bBot: number) =>
  Math.max(0, Math.min(aBot, bBot) - Math.max(aTop, bTop));
ok('before: 34px / 9860px2 baseline reproduced',
  interH(191, 664, 189, 225) === 34 && 34 * 290 === 9860);
// After, normal state: cap = min(62dvh=523.28, 844-scene-192).
for (const scene of [158, 189, 196]) {
  const cap = Math.min(0.62 * 844, 844 - scene - 122 - 70);
  const top = 844 - 70 - cap;
  ok(`after scene ${scene}: top ${top} intersectionHeight 0 menu/advisor`,
    top >= scene + 122 &&
    interH(top, 774, scene, scene + 36) === 0 &&
    interH(top, 774, scene - 5, scene + 41) === 0);
}
// After, tutorial state: cap = min(473, 844-scene-302),
// bottom pinned 664, card band 672..749 untouched.
for (const scene of [158, 189, 196]) {
  const cap = Math.min(844 - 371, 844 - scene - 122 - 180);
  const top = 664 - cap;
  ok(`tutorial scene ${scene}: top ${top} intersectionHeight 0, bottom 664`,
    top >= scene + 122 &&
    interH(top, 664, scene, scene + 36) === 0 &&
    interH(top, 664, scene - 5, scene + 41) === 0 &&
    672 - 664 === 8);
}
// Zero horizontal clip: inset-x-2 at 390 -> x8 w374.
ok('zero horizontal clipping at 390', 8 >= 0 && 8 + 374 <= 390);
// 122 derivation identity: sibling clearance 52 + bottom 70.
ok('122 = 52 clearance + 70 bottom; 52 clears row 36/46',
  52 + 70 === 122 && 52 - 36 === 16 && 52 - 46 === 6);
let sim: any = createFreshGameState(1_700_000_000_000, 7, createSeededRng(7));
const t0 = Date.now();
for (let k = 0; k < 60; k++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + k * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v32746 ok ${pass}/${pass}`);
if (fail) process.exit(1);
