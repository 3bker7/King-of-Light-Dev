// V3.2069 — owner defect follow-up: «مفيش تاثير». Live practice
// completion celebrated for one beat (V3.2063), but pressing فهمت
// on a non-practice step (welcome) or an already-standing practice
// claimed and jumped instantly — no visible effect at all.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2803',
  Number(GAME_VERSION.replace('V3.', '')) >= 2803, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32069-tutorial-press-celebration-test.ts'"));
const tut: any = await import('../src/game/tutorial');
// The welcome step has no practice: فهمت is its only finish.
const welcome = tut.tutorialStepById('welcome-treasury');
ok('welcome practice treasury-opened',
  welcome?.practiceFlag === 'treasury-opened');
ok('welcome done only on flag',
  tut.practiceDone(welcome, [], []) === false &&
  tut.practiceDone(welcome, [], ['treasury-opened']) === true);
// Press outcome law: done -> celebrate first, not-done -> wait,
// already celebrating -> ignore (no double claim/advance).
ok('celebration beat is visible but light',
  typeof tut.TUTORIAL_CELEBRATION_MS === 'number' &&
  tut.TUTORIAL_CELEBRATION_MS >= 700 &&
  tut.TUTORIAL_CELEBRATION_MS <= 1500,
  String(tut.TUTORIAL_CELEBRATION_MS));
ok('done press celebrates',
  tut.tutorialPressOutcome?.(true, false) === 'celebrate');
ok('premature press waits',
  tut.tutorialPressOutcome?.(false, false) === 'premature');
ok('double press ignored',
  tut.tutorialPressOutcome?.(true, true) === 'ignore' &&
  tut.tutorialPressOutcome?.(false, true) === 'ignore');
// Overlay wiring: understood() celebrates BEFORE any transition.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const start = overlay.indexOf('const understood = () => {');
const seg = overlay.slice(start, overlay.indexOf('const skipChapter', start));
ok('understood uses press outcome', seg.includes('tutorialPressOutcome'));
ok('understood celebrates visibly',
  seg.includes("setReaction('done')") && seg.includes('setCelebrating(true)'));
ok('claim once before the beat ends',
  seg.indexOf('onClaim(step.id)') >= 0 &&
  seg.indexOf('onClaim(step.id)') < seg.lastIndexOf('setTimeout'));
ok('transition waits for the beat',
  seg.lastIndexOf('setTimeout') >= 0 &&
  seg.lastIndexOf('setTimeout') < seg.lastIndexOf('go(adv.next') &&
  seg.includes('TUTORIAL_CELEBRATION_MS'));
ok('sparkle burst rendered while celebrating',
  overlay.includes('tutorial-sparkles') &&
  /\{celebrating &&/.test(overlay));
ok('sparkles never block touches',
  /tutorial-sparkles[^"]*pointer-events-none/.test(overlay) ||
  /\.tutorial-sparkles \{[^}]*pointer-events: none/.test(overlay));
ok('reduced motion stills sparkles',
  /prefers-reduced-motion[\s\S]{0,200}tutorial-sparkles/.test(overlay));
ok('buttons locked during celebration',
  (overlay.match(/disabled=\{celebrating\}/g) ?? []).length >= 2);
ok('exit paths guarded mid-celebration',
  (overlay.match(/if \(celebrating\) return;/g) ?? []).length >= 3);
ok('celebration timer cleaned on switch/unmount',
  overlay.includes('celebrateTimer') &&
  (overlay.match(/clearTimeout\(celebrateTimer\.current\)/g) ?? [])
    .length >= 2);
// 390x844: card + sparkles stay inside, zero overlap with sheet.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const sheet = { x: 0, y: 540, w: 390, h: 304 };
const hud = { x: 0, y: 0, w: 390, h: 64 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 262 }, obstacles: [hud, sheet], target: null });
ok('390x844 card inside', spot.x >= 0 && spot.y >= 0 &&
  spot.x + 374 <= 390 && spot.y + 262 <= 844, JSON.stringify(spot));
ok('390x844 zero overlap sheet+hud',
  overlap({ ...spot, w: 374, h: 262 }, sheet) === 0 &&
  overlap({ ...spot, w: 374, h: 262 }, hud) === 0,
  JSON.stringify(spot));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
