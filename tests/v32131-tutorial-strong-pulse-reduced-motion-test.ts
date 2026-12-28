// V3.2131 — Tutorial strong pulse:
// the glow ring escalates to
// .tutorial-pulse-strong (fastest
// pulse, .55s) when the player is
// stuck 20s+, but that class was
// missing from the overlay's
// prefers-reduced-motion stop list
// while every other tutorial
// animation was stopped there. A
// reduced-motion player who is stuck
// got the fastest flashing ring.
// Now the strong pulse stops too;
// the static ring and its strong
// shadow stay, so guidance remains.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.', '')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32131-tutorial-strong-pulse-reduced-motion-test.ts'"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const mediaAt = overlay.indexOf(
  '@media (prefers-reduced-motion: reduce)');
const media = mediaAt >= 0
  ? overlay.slice(mediaAt, mediaAt + 320) : '';
ok('reduced-motion block found', mediaAt >= 0, media);
ok('strong pulse stopped for reduced motion',
  media.includes('.tutorial-pulse-strong'), media);
// Recurrence invariant: every tutorial
// animation class defined in the
// overlay style block is stopped
// under reduced motion.
const defined = [...overlay.matchAll(
  /\.(tutorial-[\w-]+)\s*\{[^}]*animation:/g)]
  .map((m) => m[1]);
const unique = [...new Set(defined)];
ok('tutorial animation classes found',
  unique.length >= 8, unique.join(','));
ok('every tutorial animation stopped',
  unique.every((c) => media.includes('.' + c)),
  unique.filter((c) => !media.includes('.' + c)).join(','));
// Effect preserved for everyone else:
// strong pulse still fastest, ring
// still escalates at idle level 2+.
ok('strong pulse effect preserved',
  overlay.includes(
    '.tutorial-pulse-strong { animation: tutorial-pulse .55s'));
ok('ring still escalates when stuck',
  overlay.includes(
    "idleHint.level >= 2 ? 'tutorial-pulse-strong'"));
// The strong pulse is reachable: idle
// hint level 2 at 20s on a real step.
const tut: any = await import('../src/game/tutorial');
const step = tut.TUTORIAL_STEPS.find(
  (s: any) => s.id === 'build-door')
  ?? tut.TUTORIAL_STEPS[1];
const beats = tut.tutorialBeats(step, [], [], 1);
const hint = tut.tutorialIdleHint(step, beats, 20000);
ok('idle level 2 reachable at 20s',
  hint?.level === 2, JSON.stringify(hint));
// Card placement 390x844 zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const target = { x: 24, y: 420, w: 342, h: 44 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 110 },
  obstacles: [{ x: 8, y: 90, w: 374, h: 640 }], target });
ok('390x844 zero overlap card ring target',
  overlap(spot, target) === 0, JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
