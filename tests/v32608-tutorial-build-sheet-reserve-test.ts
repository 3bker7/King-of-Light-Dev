// V3.2608 — tutorial card over the landscape build sheet.
// Instinct live V3.2604 (844x390): build sheet
// [8,145 828x176], tutorial card [8,136 360x77],
// intersection 360x68 = 24,480px2, and the sheet close
// button [22,155 44x44] covered in full (card z-[95]
// over sheet z-30, elementFromPoint = card). Portrait
// was already zero (card above the sheet, 8px gap).
// Source: the sheet wrapper is fixed bottom-[64px] and
// its inner panel max-h-[45dvh] (=176 at 390), so the
// panel bottom sits 5px above the nav and no zero-overlap
// spot exists below it; safeTop leaves no band above.
// The V3.2579 modal reserve and V3.2604 Inspector reserve
// never covered this non-modal sheet. Fix: while the
// card is visible, landscape short screens lift and cap
// the sheet exactly like the Inspector reserve, reserving
// the card band between sheet and nav; cards scroll.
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
ok('version at least V3.2608', num(GAME_VERSION) >= 2608,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32608-tutorial-build-sheet-reserve-test.ts'"));

const css = readFileSync('src/index.css', 'utf8');
ok('css lifts landscape build sheet under tutorial',
  css.includes(
    'html[data-tutorial-active="true"] [data-ui="build-sheet"]') &&
  css.includes('bottom: 156px'));
ok('css caps landscape build sheet inner panel',
  css.includes(
    'html[data-tutorial-active="true"] [data-ui="build-sheet"] > div') &&
  css.includes('max-height: calc(100dvh - 208px) !important'));
ok('reserve is landscape-short only, portrait untouched',
  (css.match(/\[data-ui="build-sheet"\]/g) || []).length === 2 &&
  css.indexOf('@media (max-width: 1023.5px) and (orientation: landscape)') <
    css.indexOf('[data-ui="build-sheet"]'));

const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('sheet keeps pinned header and scrollable cards',
  dock.includes('data-ui="build-sheet"') &&
  dock.includes('panel-pinned-header') &&
  dock.includes('flex-1 overflow-y-auto parchment-scroll p-2.5'));
ok('sheet close button keeps 44px touch',
  dock.includes('min-h-11 w-11 h-11 rounded-lg bg-[#E7D5AE]/60'));

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const card = { w: 360, h: 77 };

// Landscape 844x390 live model: header44, chips row
// y84..128 -> hard safeTop136 (the live card top was
// exactly 136), nav y326, stamp y306 left. Old inner
// panel measured [8,145 828x176]; the band above it is
// closed by the chips floor and 5px below to the nav.
const lHeader = { x: 0, y: 0, w: 844, h: 44 };
const lGoals = { x: 12, y: 84, w: 150, h: 44 };
const lProvinces = { x: 168, y: 84, w: 122, h: 44 };
const lNav = { x: 0, y: 326, w: 844, h: 64 };
const lStamp = { x: 8, y: 306, w: 72, h: 19 };
const lSafeTop = Math.max(
  tutorialSafeTop(lHeader, null), 128 + 8);
const lOldPanel = { x: 8, y: 145, w: 828, h: 176 };
const lOldSpot = tutorialCardPlacement({ vw: 844, vh: 390,
  card, obstacles: [lOldPanel, lHeader, lGoals, lProvinces,
    lNav, lStamp],
  target: null, safeTop: lSafeTop, protectedRects: [lStamp] });
ok('landscape pre-reserve card forced onto build sheet',
  overlap(lOldSpot, lOldPanel) > 0, JSON.stringify(lOldSpot));
// Reserved: wrapper bottom156 -> bottom234, inner cap
// 390-208=182; the wrapper pb-1.5 (6px) sits under the
// inner panel, so inner is y46..228 and the wrapper
// obstacle y46..234 (independent audit correction).
const lSheet = { x: 0, y: 46, w: 844, h: 188 };
const lInner = { x: 8, y: 46, w: 828, h: 182 };
const lSpot = tutorialCardPlacement({ vw: 844, vh: 390,
  card, obstacles: [lSheet, lHeader, lGoals, lProvinces,
    lNav, lStamp],
  target: null, safeTop: lSafeTop, protectedRects: [lStamp] });
ok('landscape card clear of build sheet',
  overlap(lSpot, lSheet) === 0 && overlap(lSpot, lInner) === 0,
  JSON.stringify(lSpot));
ok('landscape card clear of header/nav/stamp',
  overlap(lSpot, lHeader) === 0 && overlap(lSpot, lNav) === 0 &&
  overlap(lSpot, lStamp) === 0 && lSpot.y >= lSafeTop,
  JSON.stringify(lSpot));
ok('landscape card keeps sheet gap and touch height',
  lSpot.y - (lInner.y + lInner.h) >= 7 && lSpot.h >= 44,
  JSON.stringify(lSpot));
// Close button inside the pinned header: inner top46 +
// header py-2 (8) + border -> y56..100, x22..66. Card
// below the sheet can never cover it.
const lClose = { x: 22, y: 56, w: 44, h: 44 };
ok('landscape close button fully uncovered',
  overlap(lSpot, lClose) === 0, JSON.stringify(lSpot));

// Portrait 390x844 stays as measured live V3.2604: sheet
// [8,394 374x380], card above it with an 8px gap, zero.
const header = { x: 0, y: 0, w: 390, h: 96 };
const ticker = { x: 0, y: 96, w: 390, h: 32 };
const goals = { x: 12, y: 139, w: 150, h: 44 };
const provinces = { x: 168, y: 139, w: 122, h: 44 };
const nav = { x: 0, y: 780, w: 390, h: 64 };
const stamp = { x: 8, y: 757, w: 72, h: 19 };
const safeTop = Math.max(
  tutorialSafeTop(header, ticker), 183 + 8);
const pSheet = { x: 8, y: 394, w: 374, h: 380 };
const pSpot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [pSheet, header, ticker, goals,
    provinces, nav, stamp],
  target: null, safeTop, protectedRects: [stamp] });
ok('portrait card still clear of build sheet',
  overlap(pSpot, pSheet) === 0 && overlap(pSpot, nav) === 0 &&
  overlap(pSpot, stamp) === 0, JSON.stringify(pSpot));

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
