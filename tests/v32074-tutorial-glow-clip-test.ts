// V3.2074 — ready AUD candidate: clampGlowRing translated a
// partial target's full-size ring into empty space instead of
// clipping it to the viewport, so the glow lit a place beside
// the visible part the player must press. The ring is now the
// exact intersection of the padded target with the screen
// (2px inset kept): visible part ringed, nothing shifted.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2074', Number(GAME_VERSION.replace('V3.','')) >= 2074, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32074-tutorial-glow-clip-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const VW = 390, VH = 844;
const eq = (r: any, x: number, y: number, w: number, h: number) =>
  r.x === x && r.y === y && r.w === w && r.h === h;
// Overlay pads the target by 6px each side before clamping.
// Right-partial chip (370..430 shown 370..390): ring must hug
// the shown part 364..388, not slide left to 316..388.
let r = tut.clampGlowRing({ x: 364, y: 94, w: 72, h: 56 }, VW, VH);
ok('right partial clips, no shift', eq(r, 364, 94, 24, 56),
  JSON.stringify(r));
// Left-partial: shown -40..20, ring -46..26 clips to 2..26.
r = tut.clampGlowRing({ x: -46, y: 94, w: 72, h: 56 }, VW, VH);
ok('left partial clips, no shift', eq(r, 2, 94, 24, 56),
  JSON.stringify(r));
// Bottom-partial and top-partial likewise.
r = tut.clampGlowRing({ x: 94, y: 814, w: 112, h: 56 }, VW, VH);
ok('bottom partial clips, no shift', eq(r, 94, 814, 112, 28),
  JSON.stringify(r));
r = tut.clampGlowRing({ x: 94, y: -26, w: 112, h: 56 }, VW, VH);
ok('top partial clips, no shift', eq(r, 94, 2, 112, 28),
  JSON.stringify(r));
// Corner partial clips on both axes at once.
r = tut.clampGlowRing({ x: 364, y: 814, w: 72, h: 56 }, VW, VH);
ok('corner partial clips both axes', eq(r, 364, 814, 24, 28),
  JSON.stringify(r));
// Fully visible target: ring unchanged, padding kept.
r = tut.clampGlowRing({ x: 94, y: 94, w: 112, h: 56 }, VW, VH);
ok('fully visible unchanged', eq(r, 94, 94, 112, 56),
  JSON.stringify(r));
// Flush with an edge (only the 6px pad off screen, target
// fully shown): full ring shifts to the inset as before.
r = tut.clampGlowRing({ x: -6, y: 94, w: 72, h: 56 }, VW, VH);
ok('left-flush full ring shifts', eq(r, 2, 94, 72, 56),
  JSON.stringify(r));
r = tut.clampGlowRing({ x: 324, y: 788, w: 72, h: 56 }, VW, VH);
ok('right-bottom-flush full ring shifts', eq(r, 316, 786, 72, 56),
  JSON.stringify(r));
// Bigger than the screen: clipped to the 2px inset viewport,
// never translated or shrunk around a wrong centre.
r = tut.clampGlowRing({ x: -50, y: -50, w: 600, h: 1000 }, VW, VH);
ok('oversize clips to inset viewport', eq(r, 2, 2, 386, 840),
  JSON.stringify(r));
// Old V3.2064 corner pins still inside the screen.
r = tut.clampGlowRing({ x: -4, y: 830, w: 64, h: 64 }, VW, VH);
ok('v32064 bottom-left inside', r.x >= 2 && r.y >= 2 &&
  r.x + r.w <= 388 && r.y + r.h <= 842, JSON.stringify(r));
r = tut.clampGlowRing({ x: 340, y: -8, w: 64, h: 64 }, VW, VH);
ok('v32064 top-right inside', r.x + r.w <= 388 && r.y >= 2,
  JSON.stringify(r));
// 390x844: card still dodges HUD + build sheet, zero overlap,
// with the clipped ring as its target.
const ring = tut.clampGlowRing({ x: 364, y: 94, w: 72, h: 56 }, VW, VH);
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const hud = { x: 0, y: 0, w: 390, h: 64 };
const sheet = { x: 0, y: 520, w: 390, h: 324 };
const spot = tut.tutorialCardPlacement({ vw: VW, vh: VH,
  card: { w: 374, h: 170 }, obstacles: [hud, sheet], target: ring });
ok('390x844 card inside', spot.x >= 0 && spot.y >= 0 &&
  spot.x + 374 <= VW && spot.y + 170 <= VH, JSON.stringify(spot));
ok('390x844 zero overlap hud+sheet',
  overlap({ ...spot, w: 374, h: 170 }, hud) === 0 &&
  overlap({ ...spot, w: 374, h: 170 }, sheet) === 0,
  JSON.stringify(spot));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
