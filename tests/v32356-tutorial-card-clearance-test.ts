// V3.2356 — tutorial card placement scored overlap only,
// with a low-resting tie-break: a grid candidate flush
// against an open menu (0px gap, zero overlap) beat the
// menu-edge candidate resting 8px clear, so the card
// touched the menu it was dodging. Clearance is now
// lexicographic after overlap: overlap first, then the
// 8px halo, then low resting. Geometry from the pure
// placement function (not live DOM).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2356', Number(GAME_VERSION.replace('V3.', '')) >= 2356, GAME_VERSION);
const run = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  run.includes('v32356-tutorial-card-clearance-test.ts'));

const tut: any = await import('../src/game/tutorial');
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const gapY = (a: any, b: any) =>
  Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h));

// Portrait 390x844, card 374x184: grid candidate y=580 is
// flush on the obstacle top (764); edge candidate y=572
// rests exactly 8px clear. Flush must not win.
const panelP = { x: 0, y: 764, w: 390, h: 80 };
let p = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [panelP], target: null });
ok('portrait: zero overlap', overlap(p, panelP) === 0, JSON.stringify(p));
ok('portrait: rests 8px clear, not flush',
  p.y === 572 && gapY(p, panelP) === 8, JSON.stringify(p));

// Landscape 844x390, compact card 448x122: grid y=188 is
// flush on obstacle top (310); edge y=180 rests 8px clear.
const panelL = { x: 0, y: 310, w: 844, h: 80 };
p = tut.tutorialCardPlacement({ vw: 844, vh: 390,
  card: { w: 448, h: 122 }, obstacles: [panelL], target: null });
ok('landscape: zero overlap', overlap(p, panelL) === 0, JSON.stringify(p));
ok('landscape: rests 8px clear, not flush',
  p.y === 180 && gapY(p, panelL) === 8, JSON.stringify(p));

// Glow target gets the same clearance as an obstacle.
const target = { x: 8, y: 764, w: 374, h: 80 };
p = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [], target });
ok('target: zero overlap, 8px clear',
  overlap(p, target) === 0 && gapY(p, target) >= 8, JSON.stringify(p));

// Clearance never outranks overlap: when the clear spots
// overlap another menu, a zero-overlap spot still wins.
const blocker = { x: 0, y: 700, w: 390, h: 56 };
p = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 184 }, obstacles: [panelP, blocker],
  target: null });
ok('overlap still outranks clearance',
  overlap(p, panelP) === 0 && overlap(p, blocker) === 0,
  JSON.stringify(p));

// Crowded phone (sheet + homes + HUD): still zero overlap
// everywhere and inside the safe corners.
const sheet = { x: 0, y: 844 - 56 - 380, w: 390, h: 380 };
const homes = { x: 0, y: 780, w: 390, h: 64 };
const hud = { x: 0, y: 0, w: 390, h: 56 };
p = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 170 }, obstacles: [sheet, homes, hud],
  target: { x: 300, y: 786, w: 52, h: 52 } });
ok('crowded portrait: zero overlap sheet/homes/hud',
  overlap(p, sheet) === 0 && overlap(p, homes) === 0 &&
  overlap(p, hud) === 0, JSON.stringify(p));
ok('crowded portrait: inside safe corners',
  p.x >= 8 && p.y >= 8 && p.x + p.w <= 382 && p.y + p.h <= 836,
  JSON.stringify(p));

console.log(`v32356 ${fail ? 'FAIL' : 'ok'} ${pass}/${pass + fail}`);
if (fail) process.exit(1);
