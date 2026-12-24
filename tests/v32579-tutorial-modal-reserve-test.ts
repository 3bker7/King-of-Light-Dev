// V3.2579 — tutorial card vs modal/nav/stamp all-zero.
// Instinct live V3.2576/V3.2577 (390x844, settings open):
// top bar fixed, but settings text covered 9.6% again,
// card intersected bottom nav by 49px and covered the
// in-game stamp 50%. Geometry: panel y76 h692 bottom768,
// nav y780 h64, stamp y760 h16, card 360x68 — the free
// band below the panel is 12px, so placement alone can
// never reach zero. Reserve real space: while the card
// is visible, modal panels under lg shrink and lift so
// the card rests between panel and nav; modal placement
// also counts bottom-homes and the occluded stamp as
// ordinary obstacles (never protected-first).
import { readFileSync } from 'node:fs';
import {
  tutorialCardPlacement, filterOccludedProtectedRects,
  tutorialSafeTop,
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
ok('version at least V3.2579', num(GAME_VERSION) >= 2579, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32579-tutorial-modal-reserve-test.ts'"));

const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const css = readFileSync('src/index.css', 'utf8');
ok('overlay publishes card visibility for reserve',
  overlay.includes("dataset.tutorialActive") &&
  overlay.includes('delete document.documentElement.dataset.tutorialActive'));
ok('css reserves portrait modal band',
  css.includes('html[data-tutorial-active="true"]') &&
  css.includes('calc(100dvh - 252px)') &&
  css.includes('margin-bottom: 100px'));
ok('css reserves landscape modal band',
  css.includes('calc(100dvh - 208px)') &&
  css.includes('margin-bottom: 84px'));
ok('modal placement counts bottom homes',
  overlay.includes('bottomHomeRects') &&
  overlay.includes('...bottomHomeRects'));
ok('occluded stamp counts as ordinary obstacle',
  overlay.includes('occludedStampRects') &&
  overlay.includes('...occludedStampRects'));

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const card = { w: 360, h: 68 };

// Portrait settings, reserve applied: panel max-h
// 844-252=592, margin-bottom 100, centred wrapper ->
// top76 bottom668. Settings stamp pinned panel bottom.
const panel = { x: 18, y: 76, w: 354, h: 592 };
const settingsStamp = { x: 18, y: 636, w: 354, h: 32 };
const inGameStamp = { x: 8, y: 760, w: 72, h: 16 };
const header = { x: 0, y: 0, w: 390, h: 96 };
const ticker = { x: 0, y: 96, w: 390, h: 32 };
const nav = { x: 0, y: 780, w: 390, h: 64 };
const kept = filterOccludedProtectedRects(
  [inGameStamp, settingsStamp], [panel]);
const spot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [panel, header, ticker, nav, inGameStamp],
  target: null, safeTop: tutorialSafeTop(header, ticker),
  protectedRects: kept, dialogRects: [panel] });
ok('portrait card clear of settings panel/text',
  overlap(spot, panel) === 0, JSON.stringify(spot));
ok('portrait card clear of settings stamp',
  overlap(spot, settingsStamp) === 0, JSON.stringify(spot));
ok('portrait card clear of in-game stamp',
  overlap(spot, inGameStamp) === 0, JSON.stringify(spot));
ok('portrait card clear of bottom nav',
  overlap(spot, nav) === 0, JSON.stringify(spot));
ok('portrait card clear of top bar',
  overlap(spot, header) === 0 && overlap(spot, ticker) === 0,
  JSON.stringify(spot));

// Portrait bottom-sheet dialog (stock): wrapper pb64,
// reserve margin 100 -> panel bottom 680, same band.
const sheet = { x: 0, y: 88, w: 390, h: 592 };
const sheetSpot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [sheet, header, ticker, nav, inGameStamp],
  target: null, safeTop: tutorialSafeTop(header, ticker),
  protectedRects: [], dialogRects: [sheet] });
ok('portrait sheet card clear of sheet/nav/stamp',
  overlap(sheetSpot, sheet) === 0 &&
  overlap(sheetSpot, nav) === 0 &&
  overlap(sheetSpot, inGameStamp) === 0,
  JSON.stringify(sheetSpot));

// Landscape settings, reserve 84: panel max-h 390-208=182
// (V3.2581, was 154 — zero visible settings line),
// margin-bottom 84 -> top62 bottom244.
const lPanel = { x: 230, y: 62, w: 384, h: 182 };
const lStamp = { x: 230, y: 209, w: 384, h: 35 };
const lInGame = { x: 8, y: 366, w: 72, h: 16 };
const lHeader = { x: 0, y: 0, w: 844, h: 44 };
const lNav = { x: 0, y: 326, w: 844, h: 64 };
const lKept = filterOccludedProtectedRects(
  [lInGame, lStamp], [lPanel]);
const lSpot = tutorialCardPlacement({ vw: 844, vh: 390,
  card, obstacles: [lPanel, lHeader, lNav, lInGame],
  target: null, safeTop: tutorialSafeTop(lHeader, null),
  protectedRects: lKept, dialogRects: [lPanel] });
ok('landscape card clear of panel/text/stamps/nav/top',
  overlap(lSpot, lPanel) === 0 &&
  overlap(lSpot, lStamp) === 0 &&
  overlap(lSpot, lInGame) === 0 &&
  overlap(lSpot, lNav) === 0 &&
  overlap(lSpot, lHeader) === 0,
  JSON.stringify(lSpot));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
