// V3.2070 — owner defect «مفيش ديناميكية في التعليم وممل»:
// beats advanced silently — reaction 'waiting' existed but was
// never set, and the advisor's spoken line never changed while
// the player opened/chose/used. Now each completed beat gets a
// live advisor reaction naming the next beat, with a light
// chime; the final beat still ends in the celebration.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2804',
  Number(GAME_VERSION.replace('V3.', '')) >= 2804, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32070-tutorial-beat-reaction-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const well = tut.tutorialStepById('water-well');
const words = (s: string) => s.trim().split(/\s+/).length;
// No beat done yet: no fake praise.
const b0 = tut.tutorialBeats(well, [], []);
ok('no progress no beat reaction',
  tut.tutorialBeatReactionAr?.(b0) === null,
  String(tut.tutorialBeatReactionAr?.(b0)));
// Opened the build menu: advisor reacts and names choosing.
const b1 = tut.tutorialBeats(well, [], ['build-opened:food']);
const r1 = tut.tutorialBeatReactionAr?.(b1) ?? '';
ok('open beat reaction names next', r1.includes('اختر بطاقة'), r1);
ok('open reaction under 12 words', !!r1 && words(r1) < 12, r1);
// Chose the card: reaction moves on to placing.
const b2 = tut.tutorialBeats(well, [], ['build-opened:food', 'theme-chosen:well']);
const r2 = tut.tutorialBeatReactionAr?.(b2) ?? '';
ok('choose beat reaction names placing',
  r2.includes('علامة زرقاء') && r2 !== r1, r2);
ok('choose reaction under 12 words', words(r2) < 12, r2);
// Placed (all done): celebration owns the finish, no beat line.
const b3 = tut.tutorialBeats(well, ['well'], []);
ok('all done no beat reaction',
  tut.tutorialBeatReactionAr?.(b3) === null);
// Flag steps: door opened -> reaction names the micro-use.
const bourse = tut.tutorialStepById('bourse-trade');
const bf = tut.tutorialBeats(bourse, [], ['bourse-opened'], 2);
const rf = tut.tutorialBeatReactionAr?.(bf) ?? '';
ok('flag open reaction names use',
  rf.includes(bourse.useLabelAr) && words(rf) < 12, rf);
// No beats (welcome): null, never invented.
const welcome = tut.tutorialStepById('welcome-treasury');
ok('beatless step null',
  tut.tutorialBeatReactionAr?.(tut.tutorialBeats(welcome, [], [])) === null);
// Overlay wiring: progress increase reacts live, once per beat.
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay uses beat reaction', overlay.includes('tutorialBeatReactionAr'));
ok('waiting reaction finally set',
  overlay.includes("setReaction('waiting')"));
ok('no new sound per beat',
  !/beatDoneCount[\s\S]{0,600}softChime/.test(overlay));
ok('beat line only after real progress',
  overlay.includes("reaction === 'waiting' && beatReaction"));
ok('reaction line pops per beat',
  overlay.includes('tutorial-beat-pop'));
ok('reduced motion stills beat pop',
  /prefers-reduced-motion[\s\S]{0,220}tutorial-beat-pop/.test(overlay));
ok('no claim from beat reaction',
  !/tutorialBeatReactionAr[\s\S]{0,400}onClaim/.test(overlay));
// 390x844: card with reaction line stays inside, zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const sheet = { x: 0, y: 540, w: 390, h: 304 };
const hud = { x: 0, y: 0, w: 390, h: 64 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 282 }, obstacles: [hud, sheet], target: null });
ok('390x844 card inside', spot.x >= 0 && spot.y >= 0 &&
  spot.x + 374 <= 390 && spot.y + 282 <= 844, JSON.stringify(spot));
ok('390x844 zero overlap sheet+hud',
  overlap({ ...spot, w: 374, h: 282 }, sheet) === 0 &&
  overlap({ ...spot, w: 374, h: 282 }, hud) === 0,
  JSON.stringify(spot));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
