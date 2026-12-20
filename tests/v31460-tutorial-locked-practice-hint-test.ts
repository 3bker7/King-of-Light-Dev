// V3.1460 — tutorial practice steps whose every practice
// building unlocks at level 2 (services-faith: clinic/school/
// mosque; clothing-family: clothing_shop) told a level-1 king
// to build them («ابنِ مسجدًا…», «محل الملابس محتاج عامل») —
// an impossible instruction, AUD-11 law (V3.1457-59): name the
// opening level instead. Level 2 keeps the real practice hint;
// a step with any level-1 practice building (staff-service:
// cemetery) keeps its hint at level 1 too.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  tutorialStepById, tutorialPracticeHintAr,
} from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1460, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31460-tutorial-locked-practice-hint-test.ts'"));

const services = tutorialStepById('services-faith')!;
const clothing = tutorialStepById('clothing-family')!;
const staff = tutorialStepById('staff-service')!;

const lockedServices = tutorialPracticeHintAr(services, 1);
ok('level 1 services hint names opening level, not build order',
  lockedServices.includes('المستوى 2') &&
  !lockedServices.includes('ابنِ'), lockedServices);
const lockedClothing = tutorialPracticeHintAr(clothing, 1);
ok('level 1 clothing hint names opening level, not worker order',
  lockedClothing.includes('المستوى 2') &&
  !lockedClothing.includes('عامل'), lockedClothing);
ok('locked hints under 12 words',
  [lockedServices, lockedClothing]
    .every((s) => s.split(/\s+/).length < 12),
  JSON.stringify([lockedServices, lockedClothing]));

ok('level 2 services hint is the real practice hint',
  tutorialPracticeHintAr(services, 2) === services.practiceHintAr);
ok('level 2 clothing hint is the real practice hint',
  tutorialPracticeHintAr(clothing, 2) === clothing.practiceHintAr);
ok('level 1 staff-service keeps hint (cemetery is level 1)',
  tutorialPracticeHintAr(staff, 1) === staff.practiceHintAr);

const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('overlay renders the level-aware hint',
  overlay.includes('tutorialPracticeHintAr(step, playerLevel)'));
const app = readFileSync('src/App.tsx', 'utf8');
ok('app passes the real player level',
  /<TutorialOverlay[\s\S]*?playerLevel=\{playerLevel\}/.test(app));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31460 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
