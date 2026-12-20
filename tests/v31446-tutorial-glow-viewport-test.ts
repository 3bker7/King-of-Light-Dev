// V3.1446 — tutorial glow ring lights a place on screen only.
// V3.1428 skipped folded 0x0 elements, but an element scrolled
// or translated outside the viewport still has real size, so
// the ring could light empty space off screen (or the first
// off-screen twin) instead of the explained place the player
// can actually see — against Ahmed's order that the bubble
// lights the explained place.
import { readFileSync } from 'node:fs';

const tutorial = await import('../src/game/tutorial');
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1446, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31446-tutorial-glow-viewport-test.ts'"));

const VW = 390, VH = 844;
const cand = (label: string, x: number, y: number, w = 60, h = 44) =>
  ({ label, x, y, w, h, vw: VW, vh: VH, insideTutorial: false });

// The defect: the first match sits fully off screen (scrolled
// header chip / translated panel) yet still wins the ring.
const offLeft = cand('قائمة البناء', -300, 100);
const onScreen = cand('قائمة البناء', 20, 700);
ok('off-screen twin does not win the ring',
  tutorial.pickGlowTarget([offLeft, onScreen], 'قائمة البناء') === onScreen);
ok('fully below viewport lights nothing',
  tutorial.pickGlowTarget([cand('قائمة البناء', 20, VH + 10)],
    'قائمة البناء') === null);
ok('fully above viewport lights nothing',
  tutorial.pickGlowTarget([cand('قائمة البناء', 20, -100)],
    'قائمة البناء') === null);
ok('fully right of viewport lights nothing',
  tutorial.pickGlowTarget([cand('قائمة البناء', VW + 10, 100)],
    'قائمة البناء') === null);
// Partially visible is still the explained place on screen.
const partial = cand('قائمة البناء', VW - 20, 100);
ok('partially visible place still rings',
  tutorial.pickGlowTarget([partial], 'قائمة البناء') === partial);
ok('on-screen place still rings',
  tutorial.pickGlowTarget([onScreen], 'قائمة البناء') === onScreen);
// The overlay must hand the picker real viewport geometry.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay passes viewport size',
  overlay.includes('window.innerWidth') &&
  overlay.includes('window.innerHeight'));
ok('overlay passes element position',
  overlay.includes('x: r.left') && overlay.includes('y: r.top'));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
