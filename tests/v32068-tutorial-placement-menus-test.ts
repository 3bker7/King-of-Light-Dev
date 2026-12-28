// V3.2068 — owner defect follow-up: «قوائم غير مناسبه مش
// بتعمل حساب القوائم الاخري واحتياطات زوايات». Proven in code:
// the obstacle filter dropped every full-width menu
// (build-sheet is inset-x-0, bottom-homes too), the registry
// missed the top HUD / floating advisor / chips, and card
// candidates were a fixed 3x5 grid never derived from the
// open menus' own edges — so the card sat ON open menus.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2068',
  Number(GAME_VERSION.replace('V3.', '')) >= 2068, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32068-tutorial-placement-menus-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const place = (obstacles: any[], target: any = null,
  card = { w: 374, h: 262 }) => tut.tutorialCardPlacement(
  { vw: 390, vh: 844, card, obstacles, target });
const inside = (s: any) => s.x >= 0 && s.y >= 0 &&
  s.x + s.w <= 390 && s.y + s.h <= 844;
// 390x844: top stack (HUD+chips 150) + full-width sheet at 540.
// Free band 150..540 fits the card only at an edge-derived y.
const top = { x: 0, y: 0, w: 390, h: 150 };
const sheet = { x: 0, y: 540, w: 390, h: 304 };
let spot = place([top, sheet]);
ok('edge-derived spot zero overlap', overlap(spot, top) === 0 &&
  overlap(spot, sheet) === 0, JSON.stringify(spot));
ok('edge-derived spot inside', inside(spot), JSON.stringify(spot));
// Full-width bottom homes + sheet + HUD together.
const hud = { x: 0, y: 0, w: 390, h: 64 };
const homes = { x: 0, y: 788, w: 390, h: 56 };
spot = place([hud, { x: 0, y: 560, w: 390, h: 228 }, homes]);
ok('full-width menus all dodged',
  [hud, homes].every((o) => overlap(spot, o) === 0) &&
  overlap(spot, { x: 0, y: 560, w: 390, h: 228 }) === 0,
  JSON.stringify(spot));
// Glow target in a corner is never covered when room exists.
const corner = { x: 300, y: 700, w: 82, h: 88 };
spot = place([hud, homes], corner);
ok('corner target uncovered', overlap(spot, corner) === 0 &&
  inside(spot), JSON.stringify(spot));
// Side menu right + panel bottom: card uses the free corner.
spot = place([{ x: 262, y: 0, w: 128, h: 500 }, sheet],
  null, { w: 240, h: 220 });
ok('side menu corner used',
  overlap(spot, { x: 262, y: 0, w: 128, h: 500 }) === 0 &&
  overlap(spot, sheet) === 0 && inside(spot), JSON.stringify(spot));
// Overlay registry + filter: full-width menus count, HUD and
// floating controls count, only true full-screen is skipped.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
for (const name of ['hud-vitals', 'advisor-touch', 'goals-chip',
  'mood-chip', 'need-tiles', 'header-settings'])
  ok(`registry counts ${name}`, overlay.includes(name));
ok('full-width menu not filtered out',
  !/r\.w < window\.innerWidth && r\.h < window\.innerHeight/
    .test(overlay));
const tutSrc = readFileSync('src/game/tutorial.ts', 'utf8');
ok('only full-screen skipped',
  /r\.w >= vw && r\.h >= vh/.test(tutSrc) &&
  overlay.includes('tutorialObstacleRects'));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
