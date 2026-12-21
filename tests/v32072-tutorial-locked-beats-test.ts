// V3.2072 — ready AUD candidate: tutorialBeats had no
// playerLevel, so a level-1 player was ordered «اختر بطاقة
// عيادة» (clinic unlocks at level 2) on staff-service and
// services-faith, and the glow hunted the locked card.
// Beats must walk only buildings open at the player's level:
// staff-service at level 1 chooses the open cemetery, an
// all-locked step names its opening level and orders no
// press, and level 2 keeps the clinic walk unchanged.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
ok('version is V3.2072', GAME_VERSION === 'V3.2072', GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32072-tutorial-locked-beats-test.ts'"));
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay passes playerLevel to beats',
  /tutorialBeats\(step, buildingThemes, practiceFlags, playerLevel\)/
    .test(overlay));
const tut: any = await import('../src/game/tutorial');
const step = (id: string) => tut.tutorialStepById(id);
const labels = (bs: any[]) => bs.map((b) => b.labelAr).join(' | ');
// Level 1: clinic locked, cemetery open — walk the open one.
const staff1 = tut.tutorialBeats(step('staff-service'), [], [], 1);
ok('L1 staff-service never orders clinic card',
  !labels(staff1).includes('عيادة'), labels(staff1));
ok('L1 staff-service chooses open cemetery',
  staff1[1]?.labelAr === 'اختر بطاقة مقبرة من الرفاهية والمجتمع' &&
  staff1[1]?.targetAr === 'بطاقة بناء مقبرة', labels(staff1));
ok('L1 choosing cemetery completes choose beat',
  tut.tutorialBeats(step('staff-service'), [],
    ['build-opened', 'theme-chosen:cemetery'], 1)[1].done === true);
// Level 1: every services-faith building locked at level 2.
const faith1 = tut.tutorialBeats(step('services-faith'), [], [], 1);
ok('L1 services-faith orders no locked card',
  !/اختر بطاقة/.test(labels(faith1)), labels(faith1));
ok('L1 services-faith names opening level, no glow target',
  faith1.length === 1 &&
  faith1[0].labelAr === 'تمرينها يفتح في المستوى 2' &&
  faith1[0].targetAr === '' && faith1[0].done === false,
  labels(faith1));
ok('L1 clothing-family locked the same way',
  tut.tutorialBeats(step('clothing-family'), [], [], 1)[0]
    ?.labelAr === 'تمرينها يفتح في المستوى 2');
// Idle escalation must never order pressing the locked beat.
const idle = tut.tutorialIdleHint(step('services-faith'), faith1, 60000);
ok('locked idle hint orders no press',
  !!idle && !idle.textAr.includes('اضغط') &&
  idle.textAr.includes('المستوى 2'), JSON.stringify(idle));
// Level 2: the clinic walk is unchanged.
const faith2 = tut.tutorialBeats(step('services-faith'), [], [], 2);
ok('L2 services-faith chooses clinic card',
  faith2[1]?.labelAr === 'اختر بطاقة عيادة من الرفاهية والمجتمع' &&
  faith2[1]?.targetAr === 'بطاقة بناء عيادة', labels(faith2));
ok('L2 staff-service still chooses clinic first',
  tut.tutorialBeats(step('staff-service'), [], [], 2)[1]
    ?.labelAr === 'اختر بطاقة عيادة من الرفاهية والمجتمع');
// Same root: bridge has no card name — walk the named lamp.
ok('night-bridge never orders raw bridge card',
  tut.tutorialBeats(step('night-bridge'), [], [], 1)[1]
    ?.labelAr === 'اختر بطاقة عمود نور من الرفاهية والمجتمع');
// Already standing (founding mosque) finishes, never locked.
ok('standing mosque beats all done at L1',
  tut.tutorialBeats(step('services-faith'), ['mosque'], [], 1)
    .every((b: any) => b.done));
// Every beat label stays under 12 words.
for (const bs of [staff1, faith1, faith2])
  for (const b of bs)
    ok(`label under 12 words: ${b.labelAr}`,
      b.labelAr.split(/\s+/).length < 12);
// 390x844: locked-beat card (one chip row) dodges HUD and
// the build sheet the step points at, zero overlap, inside.
const overlap = (a: any, b: any) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
const hud = { x: 0, y: 0, w: 390, h: 64 };
const sheet = { x: 0, y: 520, w: 390, h: 324 };
const spot = tut.tutorialCardPlacement({ vw: 390, vh: 844,
  card: { w: 374, h: 170 }, obstacles: [hud, sheet], target: null });
ok('390x844 locked card inside', spot.x >= 0 && spot.y >= 0 &&
  spot.x + 374 <= 390 && spot.y + 170 <= 844, JSON.stringify(spot));
ok('390x844 zero overlap hud+sheet',
  overlap({ ...spot, w: 374, h: 170 }, hud) === 0 &&
  overlap({ ...spot, w: 374, h: 170 }, sheet) === 0,
  JSON.stringify(spot));
const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
let s: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  s = gameReducer(s, { type: 'TICK', now: 1_700_000_000_000 + i * 1000 });
ok('60 ticks sound', !!s && typeof s.gold === 'number');
console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
