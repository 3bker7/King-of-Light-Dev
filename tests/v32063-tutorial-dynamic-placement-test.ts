// V3.2063 — owner defect (Ahmed 2026-12-21): tutorial menus
// ignored other menus and corner safety, no effect, no
// dynamics, boring. Guard: placement never overlaps open
// menus/buttons/corners at 390x844 or desktop, arrow stays
// on screen, and the advisor reacts live to the player.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2063', Number(GAME_VERSION.split('.')[1]) >= 2063, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32063-tutorial-dynamic-placement-test.ts'"));

const tut: any = await import('../src/game/tutorial');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');

const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const inside = (r: any, vw: number, vh: number) =>
  r.x >= 8 && r.y >= 8 && r.x + r.w <= vw - 8 && r.y + r.h <= vh - 8;

// Phone 390x844: bottom homes bar 64px + open build sheet
// (bottom 56px, 45dvh) — the old fixed card sat ON the sheet.
const phone = { vw: 390, vh: 844 };
const card = { w: 374, h: 170 };
const sheet = { x: 0, y: 844 - 56 - 380, w: 390, h: 380 };
const homes = { x: 0, y: 780, w: 390, h: 64 };
const hud = { x: 0, y: 0, w: 390, h: 56 };
let p = tut.tutorialCardPlacement({ ...phone, card,
  obstacles: [sheet, homes, hud], target: { x: 300, y: 786, w: 52, h: 52 } });
ok('phone+sheet: card inside safe corners', inside(p, 390, 844), JSON.stringify(p));
ok('phone+sheet: zero overlap sheet', overlap(p, sheet) === 0, JSON.stringify(p));
ok('phone+sheet: zero overlap homes bar', overlap(p, homes) === 0);
ok('phone+sheet: zero overlap HUD', overlap(p, hud) === 0);

// Phone, no sheet: card rests above the homes bar, not on it.
p = tut.tutorialCardPlacement({ ...phone, card,
  obstacles: [homes, hud], target: null });
ok('phone idle: inside, above homes', inside(p, 390, 844) &&
  overlap(p, homes) === 0 && overlap(p, hud) === 0, JSON.stringify(p));

// Phone, full modal open: card must dodge it (top strip).
const modal = { x: 8, y: 300, w: 374, h: 536 };
p = tut.tutorialCardPlacement({ ...phone, card: { w: 374, h: 150 },
  obstacles: [modal, homes, hud], target: null });
ok('phone+modal: zero overlap modal', overlap(p, modal) === 0, JSON.stringify(p));
ok('phone+modal: inside', inside(p, 390, 844), JSON.stringify(p));

// Desktop 1280x800: build panel right 64px w280 full height.
const panel = { x: 1280 - 64 - 280, y: 8, w: 280, h: 780 };
p = tut.tutorialCardPlacement({ vw: 1280, vh: 800, card: { w: 448, h: 190 },
  obstacles: [panel], target: { x: 1200, y: 700, w: 56, h: 56 } });
ok('desktop+panel: zero overlap panel', overlap(p, panel) === 0, JSON.stringify(p));
ok('desktop+panel: inside', inside(p, 1280, 800), JSON.stringify(p));

// Card never covers the glowing target itself.
const target = { x: 160, y: 640, w: 70, h: 70 };
p = tut.tutorialCardPlacement({ ...phone, card,
  obstacles: [homes, hud], target });
ok('card dodges glow target', overlap(p, target) === 0, JSON.stringify(p));

// Arrow direction keeps it on screen: target low -> arrow above.
ok('arrow above low target',
  tut.tutorialArrowSide({ x: 160, y: 760, w: 70, h: 70 }, 844) === 'above');
ok('arrow below high target',
  tut.tutorialArrowSide({ x: 160, y: 60, w: 70, h: 70 }, 844) === 'below');

// Live reaction lines: waiting / premature / done, <12 words.
const words = (s: string) => s.trim().split(/\s+/).length;
for (const state of ['waiting', 'premature', 'done', 'idle']) {
  const line = tut.tutorialReactionAr(state);
  ok(`reaction ${state} short`, !!line && words(line) < 12, line);
}
ok('reactions differ by state',
  new Set(['waiting', 'premature', 'done'].map(
    (s) => tut.tutorialReactionAr(s))).size === 3);

// Overlay wires it: measures open menus, places by function,
// celebrates, shakes on premature press, progress dots.
ok('overlay measures open menus',
  overlay.includes('tutorialCardPlacement') &&
  overlay.includes('data-ui="bottom-homes"') &&
  overlay.includes('build-sheet'));
ok('dock tags mobile sheet', dock.includes('data-ui="build-sheet"'));
ok('overlay celebrates done', overlay.includes('tutorial-celebrate'));
ok('overlay shakes premature', overlay.includes('tutorial-shake'));
ok('overlay progress dots', overlay.includes('tutorial-dots'));
ok('overlay arrow side aware', overlay.includes('tutorialArrowSide'));
ok('no fixed bottom card left',
  !overlay.includes('bottom-[calc(76px'));

// 60-tick simulation sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
