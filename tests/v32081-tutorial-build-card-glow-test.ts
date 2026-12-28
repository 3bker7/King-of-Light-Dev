// V3.2081 — owner tutorial defect follow-up: «ابنِ من هنا»
// (chapter 1, second step) walked open -> choose with the
// choose beat glowing nothing (targetAr ''), while every
// building card carries a real aria-label «بطاقة بناء …»
// in BuildDock. The choose beat now rings a real card, and
// glow selection skips disabled (level-locked) cards so the
// ring never orders a press that cannot land.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version bumped', Number(GAME_VERSION.replace('V3.','')) >= 2798, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32081-tutorial-build-card-glow-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const step = tut.tutorialStepById('build-menu');
ok('step exists, practice is build used',
  !!step && step.practiceFlag === 'build-placed');
// Door not opened yet: open beat rings the build menu.
const b0 = tut.tutorialBeats(step, [], [], 1);
ok('open beat current first, rings build menu',
  tut.currentTutorialBeat(b0)?.id === 'open' &&
  tut.currentTutorialBeat(b0)?.targetAr === 'الغذاء والزراعة',
  JSON.stringify(b0));
// Menu really opened (category open latches build-opened):
// choose beat must ring a real building card, not nothing.
const b1 = tut.tutorialBeats(step, [], ['build-opened:food'], 1);
ok('choose beat rings a building card',
  tut.currentTutorialBeat(b1)?.id === 'choose' &&
  tut.currentTutorialBeat(b1)?.targetAr === 'بطاقة بناء بئر ماء',
  JSON.stringify(b1));
ok('choose beat label under 12 words',
  (tut.currentTutorialBeat(b1)?.labelAr ?? '')
    .split(/\s+/).length < 12);
// Card labels really exist in BuildDock, locked = disabled.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('BuildDock card label matches glow target',
  dock.includes('aria-label={`بطاقة بناء ${STRINGS.themes[id].name}`}'));
ok('locked card is disabled in BuildDock',
  dock.includes('disabled={isLocked}'));
// Glow pick: a disabled locked card never wins the ring,
// even fully shown and first in DOM order.
const picked = tut.pickGlowTarget([
  { label: 'بطاقة بناء عيادة', w: 358, h: 84, disabled: true, card: true,
    insideTutorial: false, x: 16, y: 520, vw: 390, vh: 844 },
  { label: 'بطاقة بناء بئر ماء', w: 358, h: 84, card: true,
    insideTutorial: false, x: 16, y: 612, vw: 390, vh: 844 },
] , 'بطاقة بناء بئر ماء');
ok('glow skips disabled locked card',
  picked?.label === 'بطاقة بناء بئر ماء', picked?.label);
// Only disabled cards shown: no ring, honest hidden hint.
const onlyLocked = [
  { label: 'بطاقة بناء عيادة', w: 358, h: 84, disabled: true, card: true,
    insideTutorial: false, x: 16, y: 520, vw: 390, vh: 844 },
];
ok('only locked cards: no ring',
  tut.pickGlowTarget(onlyLocked, 'بطاقة بناء بئر ماء') === null);
ok('only locked cards: hidden hint, no fake direction',
  tut.tutorialOffscreenHint(onlyLocked, 'بطاقة بناء بئر ماء')?.dir ===
    'hidden');
// Overlay passes real disabled state into candidates.
const overlay = readFileSync(
  'src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay measures disabled candidates',
  overlay.includes('disabled:') &&
  overlay.includes('HTMLButtonElement'));
// Dynamics: reaction names the card after opening; idle
// hint at 40s orders choosing a card (a real press).
ok('reaction names next beat after opening',
  (tut.tutorialBeatReactionAr(b1) ?? '').includes('بطاقة'),
  tut.tutorialBeatReactionAr(b1));
const idle = tut.tutorialIdleHint(step, b1, 40000);
ok('idle 40s orders choosing a card',
  idle?.level === 3 && idle.textAr.includes('بطاقة'), idle?.textAr);
ok('idle 8s points at the glowing card',
  tut.tutorialIdleHint(step, b1, 8000)?.textAr
    .includes('المضيء') === true);
// Used finishes both beats.
const b2 = tut.tutorialBeats(step, [], ['build-placed'], 1);
ok('build used completes every beat',
  b2.length > 0 && b2.every((b: any) => b.done) &&
  !tut.currentTutorialBeat(b2), JSON.stringify(b2));
// V3.2103: search use beat rings the real field now.
const search = tut.tutorialStepById('search-place');
const sb = tut.tutorialBeats(search, [], ['search-opened'], 1);
ok('search use beat rings the real field',
  tut.currentTutorialBeat(sb)?.targetAr === 'حقل البحث',
  JSON.stringify(sb));
// 390x844: card in the build sheet; tutorial card dodges both.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const card = { x: 16, y: 612, w: 358, h: 84 };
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
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
