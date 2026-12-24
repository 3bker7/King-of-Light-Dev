// V3.2609 — tutorial card over the portrait goals panel.
// Instinct live V3.2607 (390x844): card x goals panel
// intersection 9,180px2, close button covered
// 572px2 = 29.5% (44x13). Source: portrait panel is
// fixed top scene-top+52 (=210), left-3 w340, max-h
// calc(100dvh-scene-top-128) (=558, bottom768); the
// chips floor safeTop191 leaves 19px above the panel
// and 12px below it to the nav, so no zero-overlap
// spot exists for the 360x77 card and placement rests
// on the panel header. The panel is non-modal, so the
// V3.2579 modal reserve never covered it. Fix: while
// the card is visible, portrait caps the panel like
// the Inspector reserve (bottom664, card 672..749,
// stamp757, nav780); content scrolls inside.
// Landscape keeps a zero spot right of the narrow
// left-anchored panel and stays untouched.
import { readFileSync } from 'node:fs';
import {
  tutorialCardPlacement, tutorialSafeTop,
} from '../src/game/tutorial';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2609', num(GAME_VERSION) >= 2609,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32609-tutorial-goals-panel-reserve-test.ts'"));

const css = readFileSync('src/index.css', 'utf8');
ok('css caps portrait goals panel under tutorial',
  css.includes(
    'html[data-tutorial-active="true"] [data-ui="goals-panel"]') &&
  css.includes(
    'max-height: calc(100dvh - var(--scene-top, 158px) - 232px) !important'));
ok('reserve is portrait phone only, landscape untouched',
  (css.match(/\[data-ui="goals-panel"\]/g) || []).length === 1 &&
  css.indexOf('@media (max-width: 639.5px) and (orientation: portrait)') <
    css.indexOf('[data-ui="goals-panel"]'));

const obj = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('panel keeps pinned header and scrollable body',
  obj.includes('data-ui="goals-panel"') &&
  obj.includes('panel-pinned-header') &&
  obj.includes('flex-1 min-h-0 overflow-y-auto parchment-scroll'));
ok('panel close button keeps 44px touch',
  obj.includes('className="w-11 h-11 rounded-full'));

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const card = { w: 360, h: 77 };

// Portrait 390x844 live model: header96, ticker32,
// chips y139..183 -> hard safeTop191, nav y780,
// stamp y757. Old panel [12,210 340x558] bottom768.
const header = { x: 0, y: 0, w: 390, h: 96 };
const ticker = { x: 0, y: 96, w: 390, h: 32 };
const goals = { x: 12, y: 139, w: 150, h: 44 };
const provinces = { x: 168, y: 139, w: 122, h: 44 };
const nav = { x: 0, y: 780, w: 390, h: 64 };
const stamp = { x: 8, y: 757, w: 72, h: 19 };
const safeTop = Math.max(
  tutorialSafeTop(header, ticker), 183 + 8);
const oldPanel = { x: 12, y: 210, w: 340, h: 558 };
const oldSpot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [oldPanel, header, ticker, goals,
    provinces, nav, stamp],
  target: null, safeTop, protectedRects: [stamp] });
ok('portrait pre-reserve card forced onto goals panel',
  overlap(oldSpot, oldPanel) > 0, JSON.stringify(oldSpot));
// Reserved: cap 844-158-232=454, panel 210..664,
// card band 672..749 above stamp757/nav780.
const panel = { x: 12, y: 210, w: 340, h: 454 };
const spot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [panel, header, ticker, goals,
    provinces, nav, stamp],
  target: null, safeTop, protectedRects: [stamp] });
ok('portrait card clear of goals panel',
  overlap(spot, panel) === 0, JSON.stringify(spot));
ok('portrait card clear of header/chips/nav/stamp',
  overlap(spot, header) === 0 && overlap(spot, ticker) === 0 &&
  overlap(spot, goals) === 0 && overlap(spot, provinces) === 0 &&
  overlap(spot, nav) === 0 && overlap(spot, stamp) === 0 &&
  spot.y >= safeTop, JSON.stringify(spot));
ok('portrait card keeps panel gap and touch height',
  spot.y - (panel.y + panel.h) >= 7 && spot.h >= 44,
  JSON.stringify(spot));
// Close button inside pinned header: panel top210 +
// pt-3 (12) -> y222..266, right side x296..340 in RTL
// header row end. Card below the panel never covers it.
const close = { x: 296, y: 222, w: 44, h: 44 };
ok('portrait close button fully uncovered',
  overlap(spot, close) === 0, JSON.stringify(spot));

// Landscape 844x390 stays untouched: panel left
// [12,134 340x180] bottom314, card fits right of it
// under safeTop136 with zero overlap.
const lHeader = { x: 0, y: 0, w: 844, h: 44 };
const lGoals = { x: 12, y: 84, w: 150, h: 44 };
const lProvinces = { x: 168, y: 84, w: 122, h: 44 };
const lNav = { x: 0, y: 326, w: 844, h: 64 };
const lStamp = { x: 8, y: 306, w: 72, h: 19 };
const lSafeTop = Math.max(
  tutorialSafeTop(lHeader, null), 128 + 8);
const lPanel = { x: 12, y: 134, w: 340, h: 180 };
const lSpot = tutorialCardPlacement({ vw: 844, vh: 390,
  card, obstacles: [lPanel, lHeader, lGoals, lProvinces,
    lNav, lStamp],
  target: null, safeTop: lSafeTop, protectedRects: [lStamp] });
ok('landscape card still clear of goals panel',
  overlap(lSpot, lPanel) === 0 && overlap(lSpot, lNav) === 0 &&
  overlap(lSpot, lStamp) === 0, JSON.stringify(lSpot));

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
