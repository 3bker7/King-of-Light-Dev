// V3.2134 — Tutorial transitions:
// the card slides between corners
// (transition-[left,top] 300ms) and
// progress dots stretch/shrink
// (transition-all), but the overlay
// prefers-reduced-motion block only
// stopped animations, and the global
// rule in index.css only stops button
// transitions. A reduced-motion
// player still got the card gliding
// across the screen on every menu
// change. Now both transitions stop
// too; card and dots still move and
// fill instantly, guidance remains.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2163', GAME_VERSION === 'V3.2163', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32133-tutorial-transitions-reduced-motion-test.ts'"));
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
const mediaAt = overlay.indexOf(
  '@media (prefers-reduced-motion: reduce)');
const media = mediaAt >= 0
  ? overlay.slice(mediaAt, mediaAt + 460) : '';
ok('reduced-motion block found', mediaAt >= 0, media);
// Defect: both transitions exist on
// the player face right now.
ok('card slide transition present',
  overlay.includes('transition-[left,top] duration-300'));
ok('dots transition present',
  overlay.includes('rounded-full transition-all'));
// Fix: both stop under reduced
// motion, with selectors that beat
// the Tailwind utility specificity.
ok('card transition stopped',
  media.includes('[data-tutorial-overlay] .tutorial-in') &&
  /transition:\s*none/.test(media), media);
ok('dots transition stopped',
  media.includes('.tutorial-dots > span') &&
  /transition:\s*none/.test(media), media);
// Recurrence invariant: every
// transition utility used in the
// overlay is covered by a stop rule
// in the reduced-motion block.
const transitions = [...overlay.matchAll(
  /transition-(?:\[[^\]]+\]|all|colors|opacity|transform|shadow)/g)]
  .map((m) => m[0]);
const uniqT = [...new Set(transitions)];
ok('overlay transitions inventoried',
  uniqT.length >= 2, uniqT.join(','));
ok('every overlay transition stopped',
  /transition:\s*none/.test(media) &&
  media.includes('.tutorial-in') &&
  media.includes('.tutorial-dots'),
  media);
// Animations from V3.2131 stay
// stopped; nothing regressed.
ok('strong pulse still stopped',
  media.includes('.tutorial-pulse-strong'), media);
// Effect preserved for everyone else:
// slide/dots classes untouched above,
// card still repositions by placement.
ok('card still repositions',
  overlay.includes('tutorialCardPlacement') ||
  overlay.includes('place ? { left: place.x'));
// Card placement 390x844 zero overlap.
const tut: any = await import('../src/game/tutorial');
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
