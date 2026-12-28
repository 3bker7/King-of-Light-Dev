// V3.2103 — owner tutorial defect follow-up (team
// research): «ابحث وروح» ordered «اكتب كلمة في البحث»
// but its use beat carried no useTargetAr, so the glow
// rang nothing at the exact moment of writing — while
// the real search field already carries the unique
// aria-label «حقل البحث» (BuildDock, inside
// [data-search-panel]). Every other -used step rings
// its real inner control; visit-used alone stays
// glowless honestly (camera move on canvas, no
// control to ring).
// Choice recorded (Ahmed choices rule): ring the real
// field via useTargetAr instead of rewording the
// promise away; completion law unchanged (real
// non-empty word in that field only, V3.2086).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2163', Number(GAME_VERSION.replace('V3.','')) >= 2163, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes(
    "'tests/v32103-tutorial-search-glow-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const words = (s: string) =>
  (s ?? '').split(/\s+/).filter(Boolean).length;
const step = tut.tutorialStepById('search-place');
ok('step practice flag is search-used',
  step?.practiceFlag === 'search-used', step?.practiceFlag);
ok('reward unchanged at 3 gold', step?.rewardGold === 3);
ok('use label orders writing a word',
  step?.useLabelAr === 'اكتب كلمة في البحث', step?.useLabelAr);
ok('use beat rings the real search field',
  step?.useTargetAr === 'حقل البحث', step?.useTargetAr);
ok('labels under 12 words',
  words(step.useLabelAr) < 12 &&
  words(step.practiceHintAr) < 12, step?.practiceHintAr);
// Beats: open rings the door, use rings the field.
const fresh = tut.tutorialBeats(step, [], [], 1);
ok('two beats exist', fresh.length === 2, JSON.stringify(fresh));
ok('first beat opens search and rings its door',
  fresh[0]?.targetAr === 'بحث في كل شيء' &&
  fresh[0]?.done === false, JSON.stringify(fresh[0]));
ok('second beat writes a word and rings the field',
  fresh[1]?.labelAr === 'اكتب كلمة في البحث' &&
  fresh[1]?.targetAr === 'حقل البحث' &&
  fresh[1]?.done === false, JSON.stringify(fresh[1]));
const door = tut.tutorialBeats(step, [], ['search-opened'], 1);
ok('opening alone does not finish the step',
  door[0]?.done === true && door[1]?.done === false &&
  tut.currentTutorialBeat(door)?.id === 'use' &&
  door[1]?.targetAr === 'حقل البحث' &&
  tut.practiceDone(step, [], ['search-opened']) === false,
  JSON.stringify(door));
const used = tut.tutorialBeats(step, [],
  ['search-opened', 'search-used'], 1);
ok('search-used finishes every beat',
  tut.currentTutorialBeat(used) === null &&
  tut.practiceDone(step, [], ['search-used']) === true,
  JSON.stringify(used));
// Idle hint at 8s may now name the lit place truthfully
// (the field really rings); before the fix it could not.
const idleDoor = tut.tutorialIdleHint(step, door, 8000);
ok('8s hint points at the lit field',
  idleDoor?.textAr === 'بص على المكان المضيء، أنا معاك.',
  idleDoor?.textAr);
// Completion law unchanged: only a real word counts.
ok('real word in the field counts',
  tut.tutorialSearchWordCounts('حقل البحث', 'قمح') === true);
ok('empty/whitespace/other field never counts',
  tut.tutorialSearchWordCounts('حقل البحث', '') === false &&
  tut.tutorialSearchWordCounts('حقل البحث', '  ') === false &&
  tut.tutorialSearchWordCounts('بحث الممالك', 'قمح') === false);
ok('no press finishes search-used generically',
  tut.tutorialUsePressCounts('search-used', 'حقل البحث') === false);
// Invariant: every -used step rings a real control,
// visit-used alone glowless (canvas camera, honest).
const glowless = tut.TUTORIAL_STEPS
  .filter((s: any) => s.practiceFlag?.endsWith('-used') &&
    !s.useTargetAr)
  .map((s: any) => s.practiceFlag);
ok('only visit-used stays glowless',
  JSON.stringify(glowless) === JSON.stringify(['visit-used']),
  JSON.stringify(glowless));
// Wiring: the field is real, unique, inside the panel.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('search field carries the glow name once',
  dock.split('aria-label="حقل البحث"').length === 2);
ok('field lives inside the search panel',
  dock.includes('data-search-panel="true"') &&
  dock.indexOf('data-search-panel="true"') <
    dock.indexOf('aria-label="حقل البحث"'));
// 390x844: search panel inset-x-2 top-56 (x=8 y=56
// w=374), field approx x=62 y=66 w=278 h=44 inside.
// Compact card ~96px: inside screen, zero overlap.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
for (const [name, obstacles, target] of [
  ['search door', [{ x: 0, y: 788, w: 390, h: 56 }],
    { x: 320, y: 796, w: 44, h: 44 }],
  ['search field', [{ x: 8, y: 56, w: 374, h: 320 }],
    { x: 62, y: 66, w: 278, h: 44 }],
] as const) {
  const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
    card: { w: 374, h: 96 }, obstacles: [...obstacles], target });
  ok(`390x844 zero overlap card ${name}`,
    overlap(spot, target) === 0, JSON.stringify(spot));
  ok(`390x844 inside screen ${name}`, spot.x >= 0 && spot.y >= 0 &&
    spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
}
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
