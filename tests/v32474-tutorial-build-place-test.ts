// V3.2474 — owner defect 2026-12-23 tutorial
// step 2/16: glow covered the whole build dock
// («التأثيرات على كله»), any card finished the
// step before placing on a blue mark, effects
// lagged scroll by up to 400ms. Fix: build-menu
// walks named beats (open food category -> choose
// well card -> place on blue mark), completion is
// build-placed (real placement, or a building
// already standing), pickGlowTarget tie-breaks to
// the smallest area (button beats its container),
// overlay re-locates on scroll/resize via rAF.
// Fly-to-blue-plot + hover-decal are next slice.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  TUTORIAL_MAIN_STEPS, tutorialBeats, practiceDone,
  pickGlowTarget,
} from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2474', Number(GAME_VERSION.replace('V3.', '')) >= 2474, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32474-tutorial-build-place-test.ts'));

const step = TUTORIAL_MAIN_STEPS[1];
ok('step 2 is build-menu', step.id === 'build-menu', step.id);
ok('completion flag is build-placed',
  step.practiceFlag === 'build-placed', step.practiceFlag);
const beats = tutorialBeats(step, [], [], 1);
ok('three named beats', beats.length === 3 &&
  beats[0].targetAr !== 'قائمة البناء' &&
  beats[1].targetAr.includes('بئر') &&
  beats[2].id === 'place' && beats[2].targetAr === '',
  JSON.stringify(beats));
ok('door beat names food category',
  beats[0]?.labelAr.includes('الغذاء') &&
  beats[0].targetAr.includes('الغذاء'), beats[0]?.labelAr);
ok('choose beat names well card',
  beats[1]?.labelAr.includes('بئر'), beats[1]?.labelAr);
ok('place beat names blue mark',
  beats[2]?.labelAr.includes('زرقاء'), beats[2]?.labelAr);
// Wrong category / any-card no longer finish beats.
const wrong = tutorialBeats(step, [],
  ['build-opened:industry'], 1);
ok('wrong category keeps door beat open',
  wrong[0].done === false, JSON.stringify(wrong));
ok('choosing alone does not finish step',
  practiceDone(step, [], ['build-used', 'theme-chosen:well']) === false);
ok('real placement finishes step',
  practiceDone(step, [], ['build-placed']) === true);
// V3.2477: standing buildings alone showed ✓
// before any placement (Instinct live) — only a
// real placement finishes the place beat now.
ok('standing building does not finish place',
  practiceDone(step, ['well'], []) === false);
// App latches build-placed on placement success.
ok('App latches build-placed',
  app.includes("'build-placed'") &&
  app.indexOf('placementSucceeded') <
    app.indexOf("'build-placed'") + 400);

// Glow: button beats its container on tie.
const picked = pickGlowTarget([
  { label: 'الغذاء والزراعة', w: 390, h: 64, insideTutorial: false, x: 0, y: 780, vw: 390, vh: 844 },
  { label: 'الغذاء والزراعة', w: 48, h: 52, insideTutorial: false, x: 300, y: 786, vw: 390, vh: 844 },
], 'الغذاء والزراعة');
ok('smallest area wins tie', picked?.w === 48,
  JSON.stringify(picked));
// Overlay re-locates on scroll/resize, not only 400ms.
ok('locate on scroll+resize',
  overlay.includes("addEventListener('scroll'") &&
  overlay.includes("addEventListener('resize'") &&
  overlay.includes('requestAnimationFrame'));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
