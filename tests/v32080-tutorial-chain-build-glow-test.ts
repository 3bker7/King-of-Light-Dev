// V3.2080 — owner tutorial defect follow-up: «سلاسل البناء»
// glowed the build list (targetAr «قائمة البناء») for the whole
// step with no beats, while its real practice is a working
// bread chain (مزرعة قمح -> طاحونة -> مخبز) stocking bread
// (bread-stocked). The step now walks the first missing chain
// link state-aware: open the build menu, choose that link's
// own card (glow rings the card), place it; when every link
// stands staffed, one beat waits for bread in the stock.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2080', Number(GAME_VERSION.replace('V3.','')) >= 2080, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32080-tutorial-chain-build-glow-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const step = tut.tutorialStepById('chain-build');
ok('step exists, practice is bread stocked',
  !!step && step.practiceFlag === 'bread-stocked');
// Nothing standing: first missing link is the wheat farm.
const b0 = tut.tutorialBeats(step, [], [], 1);
ok('three beats walk the missing link',
  b0.length === 3 && b0.map((b: any) => b.id).join() ===
    'open,choose,place', JSON.stringify(b0));
ok('open beat current, rings build menu',
  tut.currentTutorialBeat(b0)?.targetAr === 'الغذاء والزراعة',
  JSON.stringify(b0));
const b1 = tut.tutorialBeats(step, [], ['build-opened:food'], 1);
ok('choose beat rings the wheat farm card, not the list',
  tut.currentTutorialBeat(b1)?.id === 'choose' &&
  tut.currentTutorialBeat(b1)?.targetAr ===
    'بطاقة بناء مزرعة قمح', JSON.stringify(b1));
ok('choose beat names the wheat farm',
  (tut.currentTutorialBeat(b1)?.labelAr ?? '').includes('مزرعة قمح'),
  tut.currentTutorialBeat(b1)?.labelAr);
const b2 = tut.tutorialBeats(step, [],
  ['build-opened:food', 'theme-chosen:wheat_farm'], 1);
ok('place beat current, glows nothing fake',
  tut.currentTutorialBeat(b2)?.id === 'place' &&
  tut.currentTutorialBeat(b2)?.targetAr === '',
  JSON.stringify(b2));
// Wheat farm standing staffed: the walk advances to the mill.
const b3 = tut.tutorialBeats(step, ['wheat_farm'], [], 1);
ok('next missing link is the mill card',
  tut.tutorialBeats(step, ['wheat_farm'], ['build-opened:food'], 1)
    .find((b: any) => b.id === 'choose')?.targetAr ===
    'بطاقة بناء طاحونة', JSON.stringify(b3));
// Farm + mill standing: the bakery is the missing link.
ok('last missing link is the bakery card',
  tut.tutorialBeats(step, ['wheat_farm', 'mill'],
    ['build-opened:food'], 1)
    .find((b: any) => b.id === 'choose')?.targetAr ===
    'بطاقة بناء مخبز');
// A later link standing never skips an earlier missing one.
ok('bakery alone still walks the wheat farm first',
  tut.tutorialBeats(step, ['bakery'], ['build-opened:food'], 1)
    .find((b: any) => b.id === 'choose')?.targetAr ===
    'بطاقة بناء مزرعة قمح');
// Every link standing, no bread yet: wait beat rings stock.
const b4 = tut.tutorialBeats(step,
  ['wheat_farm', 'mill', 'bakery'], [], 1);
ok('all links standing waits for bread, no fake glow',
  b4.length === 3 && b4[0].done && b4[1].done &&
  b4[2].done === false && b4[2].targetAr === '' &&
  b4[2].labelAr.includes('خبز'), JSON.stringify(b4));
// Bread stocked finishes the step, whatever stands.
const b5 = tut.tutorialBeats(step, [], ['bread-stocked'], 1);
ok('bread stocked completes every beat',
  b5.length > 0 && b5.every((b: any) => b.done) &&
  !tut.currentTutorialBeat(b5), JSON.stringify(b5));
ok('practice done only by stocked bread',
  tut.practiceDone(step, ['wheat_farm', 'mill', 'bakery'], []) ===
    false &&
  tut.practiceDone(step, [], ['bread-stocked']) === true);
// Card labels really exist in BuildDock.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('BuildDock card label matches glow target',
  dock.includes('aria-label={`بطاقة بناء ${STRINGS.themes[id].name}`}'));
// Dynamics: reaction names the card after opening.
ok('reaction names next beat after opening',
  (tut.tutorialBeatReactionAr(b1) ?? '').includes('مزرعة قمح'),
  tut.tutorialBeatReactionAr(b1));
// Idle hint at the choose beat orders the real card.
const idle = tut.tutorialIdleHint(step, b1, 40000);
ok('idle 40s orders the wheat farm card',
  idle?.level === 3 && idle.textAr.includes('مزرعة قمح'),
  idle?.textAr);
for (const b of [...b0, ...b4])
  ok(`beat label under 12 words: ${b.labelAr}`,
    b.labelAr.split(/\s+/).length < 12);
ok('practice hint under 12 words, names staffing',
  step.practiceHintAr.split(/\s+/).length < 12 &&
  step.practiceHintAr.includes('طاقمها'), step.practiceHintAr);
// 390x844: chain card in the build sheet; card dodges both.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const card = { x: 16, y: 540, w: 168, h: 96 };
const ring = tut.clampGlowRing(
  { x: card.x - 6, y: card.y - 6, w: card.w + 12, h: card.h + 12 },
  390, 844, sheet);
ok('390x844 ring inside sheet clip',
  ring.x >= sheet.x && ring.y >= sheet.y &&
  ring.x + ring.w <= sheet.x + sheet.w &&
  ring.y + ring.h <= sheet.y + sheet.h, JSON.stringify(ring));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [sheet], target: ring });
ok('390x844 zero overlap sheet', overlap(spot, sheet) === 0,
  JSON.stringify(spot));
ok('390x844 zero overlap card ring', overlap(spot, ring) === 0,
  JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
// Glow pick: the chain card wins over the build-list label.
const picked = tut.pickGlowTarget([
  { label: 'قائمة البناء', w: 358, h: 84, insideTutorial: false,
    x: 16, y: 520, vw: 390, vh: 844 },
  { label: 'بطاقة بناء مزرعة قمح', w: 168, h: 96,
    insideTutorial: false, x: 16, y: 540, vw: 390, vh: 844 },
], tut.currentTutorialBeat(b1)?.targetAr ?? '');
ok('glow picks the chain card',
  picked?.label === 'بطاقة بناء مزرعة قمح', picked?.label);
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
