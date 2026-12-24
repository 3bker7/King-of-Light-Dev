// V3.2569 — occlusion predicate DOM truth + full
// registry margin (team audit caveats on V3.2567):
// containment is a proxy; keep stamp iff inside an
// aria-modal dialog or none open. Below-panel spot
// must still win with the full live obstacle set.
import { readFileSync } from 'node:fs';
import { tutorialCardPlacement } from '../src/game/tutorial';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2569', num(GAME_VERSION) >= 2569, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32569-tutorial-occlusion-dom-test.ts'"));

const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('aria-modal dialog predicate',
  overlay.includes("aria-modal") &&
  overlay.includes('dialogRects'));

const panel = { x: 18, y: 76, w: 354, h: 692 };
const settingsStamp = { x: 18, y: 734, w: 354, h: 32 };
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
// Full live registry approximation at 390x844 settings
// open: header, chips, advisor, camera, bottom homes,
// toasts — most inert under the modal backdrop.
const obstacles = [
  { x: 0, y: 0, w: 390, h: 64 },          // header
  { x: 8, y: 72, w: 374, h: 44 },         // chips row
  { x: 8, y: 124, w: 200, h: 44 },        // advisor pill
  { x: 322, y: 180, w: 60, h: 132 },      // camera controls
  panel,
  { x: 0, y: 780, w: 390, h: 64 },        // bottom homes
  { x: 24, y: 700, w: 342, h: 56 },       // toasts
];
const spot = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 360, h: 68 }, obstacles, target: null,
  safeTop: 128, protectedRects: [settingsStamp] });
ok('full registry: card clear of settings panel',
  overlap(spot, panel) === 0, JSON.stringify(spot));
ok('full registry: card clear of settings stamp',
  overlap(spot, settingsStamp) === 0, JSON.stringify(spot));
ok('full registry: card rests below panel',
  spot.y >= 768, JSON.stringify(spot));

const inGameStamp = { x: 8, y: 760, w: 72, h: 16 };
// V3.2576 law supersedes the V3.2569 top-band model:
// that spot covered the top bar live (95.8%). Occluded
// in-game stamp drops, top bar stays an obstacle with
// its hard floor, card rests below the panel.
const header = { x: 0, y: 0, w: 390, h: 96 };
const modalSpot = tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 360, h: 68 }, obstacles: [panel, header],
  target: null, safeTop: 104,
  protectedRects: [settingsStamp],
  dialogRects: [panel] } as any);
ok('modal model: panel text zero',
  overlap(modalSpot, panel) === 0, JSON.stringify(modalSpot));
ok('modal model: settings stamp zero',
  overlap(modalSpot, settingsStamp) === 0, JSON.stringify(modalSpot));
ok('modal model: top bar zero',
  overlap(modalSpot, header) === 0, JSON.stringify(modalSpot));
ok('overlay modal obstacles keep top bar',
  overlay.includes('...topBarRects'));
ok('overlay modal safeTop is top-bar floor',
  overlay.includes('effectiveSafeTop') &&
  !overlay.includes('modalOpen ? 8 : safeTop'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
