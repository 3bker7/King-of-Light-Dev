// V3.1423 — tutorial waiting hint must name the real missing
// condition: after V3.1422 a workerless shop / doctorless clinic
// does not finish its step, but the hint still said «ابنِه الأول»
// while the building already stands — it needs crew (or upkeep),
// not a second build. Same for a degraded well/house/lamp.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1423, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31423-tutorial-practice-hint-test.ts'"));

const tut: any = await import('../src/game/tutorial');
const cube = (id: number, themeId: any, secondThemeId: any = null,
  degraded = false) => ({ id, owner: 'player', themeId, secondThemeId, degraded });
const step = (id: string) => tut.TUTORIAL_STEPS.find((s: any) => s.id === id);
const words = (t: string) => t.trim().split(/\s+/).length;

// Buildings stand but serve nobody: step unfinished, hint must
// name crew/upkeep — never claim the building does not exist.
const idle = tut.practiceBuildingThemes(
  [cube(1, 'shop'), cube(2, 'clinic'), cube(3, 'clothing_shop')], 0, []);
ok('workerless shop step unfinished',
  !tut.practiceDone(step('food-shop'), idle));
ok('shop hint names crew, not build',
  /عامل|طاقم/.test(step('food-shop').practiceHintAr)
    && !step('food-shop').practiceHintAr.includes('ابنِه'),
  step('food-shop').practiceHintAr);
ok('service hint names crew, not build',
  /طاقم|طبيب|معلم/.test(step('staff-service').practiceHintAr)
    && !step('staff-service').practiceHintAr.startsWith('ابنِ'),
  step('staff-service').practiceHintAr);
// V3.1425: faith hint names the mosque build or crew-staffed
// clinic/school — either real practice finishes the step.
ok('faith hint names mosque or crew',
  /مسجد/.test(step('services-faith').practiceHintAr)
    && /طاقم|طبيب|معلم/.test(step('services-faith').practiceHintAr),
  step('services-faith').practiceHintAr);
ok('clothing hint names crew, not build',
  /عامل|طاقم/.test(step('clothing-family').practiceHintAr)
    && !step('clothing-family').practiceHintAr.startsWith('ابنِ'),
  step('clothing-family').practiceHintAr);

// Degraded crewless buildings stand too: hint names upkeep.
const stopped = tut.practiceBuildingThemes(
  [cube(4, 'well', null, true), cube(5, 'house', null, true),
   cube(6, 'lamp_post', null, true)], 10, []);
ok('degraded well step unfinished',
  !tut.practiceDone(step('water-well'), stopped));
ok('well hint names upkeep or build',
  /صيان|صلّح/.test(step('water-well').practiceHintAr),
  step('water-well').practiceHintAr);
ok('house hint names upkeep or build',
  /صيان|صلّح/.test(step('house-work').practiceHintAr),
  step('house-work').practiceHintAr);
ok('night hint names upkeep or build',
  /صيان|صلّح/.test(step('night-bridge').practiceHintAr),
  step('night-bridge').practiceHintAr);

// Every hint still under 12 words; staffed still finishes.
ok('all hints under 12 words', tut.TUTORIAL_STEPS.every(
  (s: any) => !s.practiceHintAr || words(s.practiceHintAr) < 12));
const staffed = tut.practiceBuildingThemes([cube(1, 'shop')], 10, []);
ok('staffed shop still finishes', tut.practiceDone(step('food-shop'), staffed));

// Simulation sound.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
