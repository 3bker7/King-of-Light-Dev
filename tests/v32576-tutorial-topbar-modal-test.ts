// V3.2576 — tutorial card covers the top bar with a
// modal open. Instinct live V3.2569 (390x844, settings
// open): settings text 0%, stamps 0%, but card moved to
// the top band covering inventory 95.8%, fold-bar 95.8%
// and settings 82.8%. Root: filterOccludedProtectedRects
// (V3.2567) was never wired into TutorialOverlay, so the
// in-game stamp behind the modal backdrop stayed
// protected-first and pushed the card up; and modal-open
// placement replaced obstacles with dialogRects only and
// released safeTop to 8, so the top bar was no longer an
// independent obstacle. Wire the filter, keep the top
// bar an obstacle + hard floor with a modal, and keep
// settings text + version stamp at zero together.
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
ok('version at least V3.2576', num(GAME_VERSION) >= 2576, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32576-tutorial-topbar-modal-test.ts'"));

const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay wires occlusion filter into placement',
  overlay.includes('filterOccludedProtectedRects(') &&
  /protectedRects\s*=\s*filterOccludedProtectedRects/.test(overlay));
ok('overlay keeps top bar obstacle with modal',
  overlay.includes('topBarRects') &&
  overlay.includes('modalOpen ?') &&
  overlay.includes('...topBarRects'));
ok('overlay does not release safeTop to 8 with modal',
  !overlay.includes('modalOpen ? 8 : safeTop'));
ok('overlay modal floor is the top-bar floor',
  overlay.includes('modalSafeTop') &&
  overlay.includes('effectiveSafeTop'));

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

// Portrait 390x844 settings open, measured geometry:
// panel max-h 100dvh-152 centred, stamp pinned inside,
// in-game stamp bottom-left behind the backdrop.
const panel = { x: 18, y: 76, w: 354, h: 692 };
const settingsStamp = { x: 18, y: 734, w: 354, h: 32 };
const inGameStamp = { x: 8, y: 760, w: 72, h: 16 };
const header = { x: 0, y: 0, w: 390, h: 96 };
const ticker = { x: 0, y: 96, w: 390, h: 32 };
const card = { w: 360, h: 68 };

// Defect model (pre-fix wiring): every stamp protected,
// dialog-only obstacles, safeTop released to 8.
const before = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [panel], target: null, safeTop: 8,
  protectedRects: [settingsStamp, inGameStamp],
  dialogRects: [panel] });
ok('defect reproduced: old wiring covers top bar',
  overlap(before, header) > 0, JSON.stringify(before));

// Fixed wiring: occluded stamp dropped, top bar an
// independent obstacle, top-bar floor kept hard.
const kept = filterOccludedProtectedRects(
  [inGameStamp, settingsStamp], [panel]);
ok('occluded in-game stamp dropped',
  !kept.includes(inGameStamp), JSON.stringify(kept));
ok('settings stamp inside dialog kept',
  kept.includes(settingsStamp), JSON.stringify(kept));
const modalSafeTop = tutorialSafeTop(header, ticker);
const spot = tutorialCardPlacement({ vw: 390, vh: 844,
  card, obstacles: [panel, header, ticker], target: null,
  safeTop: modalSafeTop, protectedRects: kept,
  dialogRects: [panel] });
ok('portrait card clear of top bar',
  overlap(spot, header) === 0 && overlap(spot, ticker) === 0,
  JSON.stringify(spot));
ok('portrait card clear of settings text panel',
  overlap(spot, panel) === 0, JSON.stringify(spot));
ok('portrait card clear of settings stamp',
  overlap(spot, settingsStamp) === 0, JSON.stringify(spot));
ok('portrait card below top-bar floor',
  spot.y >= modalSafeTop, JSON.stringify(spot));

// Landscape 844x390 settings open: panel max-w-sm,
// max-h 100dvh-152 centred; header h-11.
const lPanel = { x: 230, y: 76, w: 384, h: 238 };
const lStamp = { x: 230, y: 282, w: 384, h: 32 };
const lInGame = { x: 8, y: 366, w: 72, h: 16 };
const lHeader = { x: 0, y: 0, w: 844, h: 44 };
const lKept = filterOccludedProtectedRects(
  [lInGame, lStamp], [lPanel]);
const lSpot = tutorialCardPlacement({ vw: 844, vh: 390,
  card, obstacles: [lPanel, lHeader], target: null,
  safeTop: tutorialSafeTop(lHeader, null),
  protectedRects: lKept, dialogRects: [lPanel] });
ok('landscape card clear of top bar',
  overlap(lSpot, lHeader) === 0, JSON.stringify(lSpot));
ok('landscape card clear of settings text panel',
  overlap(lSpot, lPanel) === 0, JSON.stringify(lSpot));
ok('landscape card clear of settings stamp',
  overlap(lSpot, lStamp) === 0, JSON.stringify(lSpot));

// No modal: every stamp stays protected as before.
ok('no dialog keeps every stamp',
  filterOccludedProtectedRects(
    [inGameStamp, settingsStamp], []).length === 2);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
