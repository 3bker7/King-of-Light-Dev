// V3.2079 — owner tutorial defect follow-up: «شروط البناء»
// glowed the build list (targetAr «قائمة البناء») while its
// real practice press is the «؟» info button beside a building
// («معلومات عن …», BuildDock) opening the building's own card
// (building-info-opened). The step now walks two beats — open
// the build menu, then press «؟» — and the glow rings the
// current beat's real place, never the list the player must
// already be inside.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version at least V3.2079', Number(GAME_VERSION.replace('V3.','')) >= 2079, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32079-tutorial-build-conditions-glow-test.ts'"));
const tut: any = await import('../src/game/tutorial');
const step = tut.tutorialStepById('build-conditions');
ok('step exists, practice is the info card',
  !!step && step.practiceFlag === 'building-info-opened');
// Beat 1: menu not opened yet — glow the menu door.
const b0 = tut.tutorialBeats(step, [], [], 1);
ok('two beats walk open then info',
  b0.length === 2 && b0[0].id === 'open' && b0[1].id === 'use',
  JSON.stringify(b0));
ok('open beat current, rings build menu',
  tut.currentTutorialBeat(b0)?.targetAr === 'الغذاء والزراعة',
  JSON.stringify(b0));
// Beat 2: menu opened — glow the real «؟» info button.
const b1 = tut.tutorialBeats(step, [], ['build-opened'], 1);
ok('info beat current after opening',
  tut.currentTutorialBeat(b1)?.id === 'use' &&
  b1[0].done === true && b1[1].done === false,
  JSON.stringify(b1));
ok('info beat rings the info button, not the list',
  tut.currentTutorialBeat(b1)?.targetAr === 'معلومات عن',
  tut.currentTutorialBeat(b1)?.targetAr);
ok('info beat names the ؟ press',
  (tut.currentTutorialBeat(b1)?.labelAr ?? '').includes('؟'),
  tut.currentTutorialBeat(b1)?.labelAr);
// The info button label really exists in BuildDock.
const dock = readFileSync('src/components/BuildDock.tsx', 'utf8');
ok('BuildDock info button label matches glow target',
  dock.includes('aria-label={`معلومات عن ${STRINGS.themes[id].name}`}'));
// Done: info card opened finishes both beats + practice.
const b2 = tut.tutorialBeats(step, [],
  ['build-opened', 'building-info-opened'], 1);
ok('info opened completes every beat',
  b2.every((b: any) => b.done) && !tut.currentTutorialBeat(b2),
  JSON.stringify(b2));
ok('practice done only by the info card',
  tut.practiceDone(step, [], ['building-info-opened']) &&
  !tut.practiceDone(step, [], ['build-opened']));
// Beat reaction names the info press after opening (dynamics).
ok('reaction names next beat after opening',
  (tut.tutorialBeatReactionAr(b1) ?? '').includes('؟'),
  tut.tutorialBeatReactionAr(b1));
// Idle hint at the info beat points at the real glow.
const idle = tut.tutorialIdleHint(step, b1, 40000);
ok('idle 40s orders the ؟ press',
  idle?.level === 3 && idle.textAr.includes('؟'), idle?.textAr);
for (const b of [...b0, ...b1])
  ok(`beat label under 12 words: ${b.labelAr}`,
    b.labelAr.split(/\s+/).length < 12);
ok('practice hint under 12 words, names ؟',
  step.practiceHintAr.split(/\s+/).length < 12 &&
  step.practiceHintAr.includes('؟'), step.practiceHintAr);
// 390x844: info button in the build sheet; card dodges both.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const sheet = { x: 0, y: 470, w: 390, h: 374 };
const infoBtn = { x: 16, y: 540, w: 40, h: 44 };
const ring = tut.clampGlowRing(
  { x: infoBtn.x - 6, y: infoBtn.y - 6, w: infoBtn.w + 12,
    h: infoBtn.h + 12 }, 390, 844, sheet);
ok('390x844 ring inside sheet clip',
  ring.x >= sheet.x && ring.y >= sheet.y &&
  ring.x + ring.w <= sheet.x + sheet.w &&
  ring.y + ring.h <= sheet.y + sheet.h, JSON.stringify(ring));
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 238 }, obstacles: [sheet], target: ring });
ok('390x844 zero overlap sheet', overlap(spot, sheet) === 0,
  JSON.stringify(spot));
ok('390x844 zero overlap info ring', overlap(spot, ring) === 0,
  JSON.stringify(spot));
ok('390x844 inside screen', spot.x >= 0 && spot.y >= 0 &&
  spot.x + spot.w <= 390 && spot.y + spot.h <= 844);
// Glow pick: info button wins over the build-list label.
const picked = tut.pickGlowTarget([
  { label: 'قائمة البناء', w: 358, h: 84, insideTutorial: false,
    x: 16, y: 520, vw: 390, vh: 844 },
  { label: 'معلومات عن بئر', w: 40, h: 44, insideTutorial: false,
    x: 16, y: 540, vw: 390, vh: 844 },
], tut.currentTutorialBeat(b1)?.targetAr ?? '');
ok('glow picks the info button', picked?.label === 'معلومات عن بئر',
  picked?.label);
// 60 ticks still sound.
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
