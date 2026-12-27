// V3.2604 — tutorial card over the farm (Inspector) panel.
// Instinct live V3.2601: «خلصت الخطوة دي» card 167x69
// covered 69px of the farm panel. Source proof: the sheet
// (Inspector.tsx aside#palace-panel, bottom-[70px]
// inset-x-2 max-h-[62dvh], z-30) is a registered obstacle,
// but geometry leaves no zero-overlap spot for the worst
// 360x77 card (V3.2583) in either orientation — portrait
// panel top251/bottom774, chips floor safeTop191, band
// above 52px and 6px below to nav780; landscape panel
// top78/bottom320, nav326, 6px below and safeTop52 above.
// Placement alone must rest on the panel/buttons, stealing
// taps (card z-[95]). The V3.2579 reserve covered only
// aria-modal dialogs, never this non-modal sheet. Fix:
// while the card is visible, the sheet under lg lifts and
// shrinks like the modal reserve, reserving the card band
// between panel and nav; content scrolls inside.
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
ok('version at least V3.2604', num(GAME_VERSION) >= 2604,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32604-tutorial-inspector-reserve-test.ts'"));

const css = readFileSync('src/index.css', 'utf8');
ok('css reserves portrait inspector band',
  css.includes('html[data-tutorial-active="true"] #palace-panel') &&
  css.includes('bottom: 180px') &&
  css.includes('max-height: calc(100dvh - 371px) !important'));
ok('css portrait reserve binds scene-top (V3.2746)',
  css.includes('max-height: min(calc(100dvh - 371px), calc(100dvh - var(--scene-top, 158px) - 122px - 180px)) !important'));
ok('css reserves landscape inspector band',
  css.includes('bottom: 156px') &&
  css.includes('max-height: calc(100dvh - 208px) !important'));
const inspector = readFileSync(
  'src/components/Inspector.tsx', 'utf8');
ok('sheet keeps scrollable body under reserve',
  inspector.includes('id="palace-panel"') &&
  inspector.includes('flex-1 overflow-y-auto'));

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const card = { w: 360, h: 77 };

// Portrait 390x844. Header 96 + ticker 32, chips y139..183
// (V3.2509 live model) -> safeTop191. Stamp y757 above nav.
const header = { x: 0, y: 0, w: 390, h: 96 };
const ticker = { x: 0, y: 96, w: 390, h: 32 };
const goals = { x: 12, y: 139, w: 150, h: 44 };
const provinces = { x: 168, y: 139, w: 122, h: 44 };
const nav = { x: 0, y: 780, w: 390, h: 64 };
const stamp = { x: 8, y: 757, w: 72, h: 19 };
const safeTop = Math.max(
  tutorialSafeTop(header, ticker), 183 + 8);
// Pre-reserve sheet: bottom70, max-h 62dvh=523.
const oldPanel = { x: 8, y: 251, w: 374, h: 523 };
const oldSpot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [oldPanel, header, ticker, goals,
    provinces, nav, stamp],
  target: null, safeTop, protectedRects: [stamp] });
ok('portrait pre-reserve card forced onto panel',
  overlap(oldSpot, oldPanel) > 0, JSON.stringify(oldSpot));
// Reserved sheet: bottom180 -> bottom664, cap 844-371=473
// -> top191, below the chips floor, never over the chips.
const panel = { x: 8, y: 191, w: 374, h: 473 };
const spot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [panel, header, ticker, goals,
    provinces, nav, stamp],
  target: null, safeTop, protectedRects: [stamp] });
ok('portrait card clear of farm panel', overlap(spot, panel) === 0,
  JSON.stringify(spot));
ok('portrait card clear of chips/header/ticker',
  overlap(spot, goals) === 0 && overlap(spot, provinces) === 0 &&
  overlap(spot, header) === 0 && overlap(spot, ticker) === 0 &&
  spot.y >= safeTop, JSON.stringify(spot));
ok('portrait card clear of nav and stamp',
  overlap(spot, nav) === 0 && overlap(spot, stamp) === 0,
  JSON.stringify(spot));
ok('portrait card keeps 8px panel/stamp gaps',
  spot.y - (panel.y + panel.h) >= 8 &&
  stamp.y - (spot.y + spot.h) >= 8, JSON.stringify(spot));

// Landscape 844x390. Header44 -> safeTop52, nav y326,
// stamp y306 left. Pre-reserve sheet bottom70, h242.
const lHeader = { x: 0, y: 0, w: 844, h: 44 };
const lNav = { x: 0, y: 326, w: 844, h: 64 };
const lStamp = { x: 8, y: 306, w: 72, h: 19 };
const lSafeTop = tutorialSafeTop(lHeader, null);
const lOldPanel = { x: 8, y: 78, w: 828, h: 242 };
const lOldSpot = tutorialCardPlacement({ vw: 844, vh: 390,
  card, obstacles: [lOldPanel, lHeader, lNav, lStamp],
  target: null, safeTop: lSafeTop, protectedRects: [lStamp] });
ok('landscape pre-reserve card forced onto panel',
  overlap(lOldSpot, lOldPanel) > 0, JSON.stringify(lOldSpot));
// Reserved sheet: bottom156 -> bottom234, cap 390-208=182
// -> top52 at the safeTop floor.
const lPanel = { x: 8, y: 52, w: 828, h: 182 };
const lSpot = tutorialCardPlacement({ vw: 844, vh: 390,
  card, obstacles: [lPanel, lHeader, lNav, lStamp],
  target: null, safeTop: lSafeTop, protectedRects: [lStamp] });
ok('landscape card clear of farm panel',
  overlap(lSpot, lPanel) === 0, JSON.stringify(lSpot));
ok('landscape card clear of header/nav/stamp',
  overlap(lSpot, lHeader) === 0 && overlap(lSpot, lNav) === 0 &&
  overlap(lSpot, lStamp) === 0 && lSpot.y >= lSafeTop,
  JSON.stringify(lSpot));
ok('landscape card keeps panel gap and touch height',
  lSpot.y - (lPanel.y + lPanel.h) >= 7 && lSpot.h >= 44,
  JSON.stringify(lSpot));

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
