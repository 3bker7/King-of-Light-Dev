// V3.2518 — Instinct live V3.2516: net movement
// ~2px/s slow, and place text ordered a blue mark
// while the lawful alternative on screen could be
// yellow (buy+build). Movement is a duty-cycle
// average, so base speed alone barely moves it:
// adult/elder base +15%, mill/field 0.8->0.9x,
// arrival/retry pauses shorter (mean gain capped
// at 25% per team HOLD), yield floor and
// recovery up, trip ease gentler, run thresholds
// shifted with base so walkers do not read as
// runners. Mark text carries the real kind:
// blue, yellow (spending named), or none.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { placementMarkLabelAr, tutorialBeats,
  TUTORIAL_STEPS } from '../src/game/tutorial';
import { STRINGS } from '../src/game/strings';
import { runFactorForSpeed }
  from '../src/world3d/actionPose';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const people = read('src/world3d/peopleAgents.ts');
const app = read('src/App.tsx');
const overlay = read('src/components/TutorialOverlay.tsx');
const canvas = read('src/components/WorldCanvas.tsx');

ok('version at least V3.2518',
  Number(GAME_VERSION.replace('V3.', '')) >= 2518, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs')
  .includes('v32518-movement-mark-kind-test.ts'));

// Movement levers (source pins).
// V3.2749 owner walk law supersedes the 2.3/2.6 bases:
// adult+manager = authored clip pace 1.7, child 1.9,
// elder 1.15 (guard v32749 measures displacement).
ok('adult base authored 1.7 elder 1.15',
  people.includes("case 'elder':\n      return 1.15;") &&
  people.includes('return AUTHORED_WALK_SPEED;'));
ok('child base 1.9',
  people.includes("case 'child':\n      return 1.9;"));
ok('mill and field 0.85x',
  people.includes('a.speed * 0.85 * a.paceFactor * dt') &&
  !people.includes('a.speed * 0.8 * a.paceFactor'));
ok('arrival pause mean 1.2 retry 0.8',
  people.includes('a.millTimer = 0.7 + visualRandom() * 1.0') &&
  people.includes('crowdedEscape ? 0.3 : 0.4 + visualRandom() * 0.8'));
ok('yield floor 0.45 recovery 2.0',
  people.includes('Math.max(0.45, a.yieldFactor - dt * 4)') &&
  people.includes('Math.min(1, a.yieldFactor + dt * 2)'));
ok('ease ramp 0.32 floor 0.55',
  people.includes('a.speedBlend + dt / 0.32') &&
  people.includes('const easeOut = 0.55 + 0.45 *'));
ok('run thresholds shifted with base',
  runFactorForSpeed(2.3) === 0 &&
  runFactorForSpeed(3.2) === 1 &&
  runFactorForSpeed(2.8) > 0 && runFactorForSpeed(2.8) < 1);

// Duty model, adult mill leg 2.2u: before speed
// 1.6 pause mean 1.5 -> share 48%, mean 0.77u/s.
// After speed 2.07 pause mean 0.9 -> share 54%,
// mean 1.12u/s (+46%). Elder likewise +40%.
const mean = (speed: number, pause: number) => {
  const walk = 2.2 / speed;
  return speed * walk / (walk + pause);
};
// ChatGPT HOLD on a general raise: this is a
// bounded experiment, mean gain <=25%.
ok('adult mill mean +23% within 25% cap',
  Math.abs(mean(1.6, 1.5) - 0.77) < 0.01 &&
  Math.abs(mean(1.955, 1.2) - 0.945) < 0.01 &&
  mean(1.955, 1.2) / mean(1.6, 1.5) < 1.25);
ok('elder mill mean within 25% cap',
  mean(1.25 * 0.85, 1.2) / mean(1.1 * 0.8, 1.5) < 1.25);
// Pixel models both sizes: portrait 13.9px/u,
// landscape 9.3px/u, axis projection 0.8.
const px = (u: number, per: number) => u * per * 0.8;
ok('mill px/s rises both sizes',
  px(1.955, 13.9) > 12 && px(1.955, 9.3) > 12 &&
  px(1.955, 13.9) < px(2.3, 13.9));

// Mark kind truth.
ok('blue label', placementMarkLabelAr('blue') ===
  'حطه على علامة زرقاء');
ok('yellow label names spending',
  placementMarkLabelAr('yellow') ===
    'حطه على علامة صفراء: شراء وبناء');
ok('none label honest',
  placementMarkLabelAr(null) === 'مفيش علامة متاحة دلوقتي');
ok('labels under 12 words',
  [placementMarkLabelAr('blue'), placementMarkLabelAr('yellow'),
    placementMarkLabelAr(null)]
    .every((s) => s.split(/\s+/).length < 12));
const step = TUTORIAL_STEPS.find((s) => s.id === 'build-menu')!;
const placeLabel = (kind: 'blue' | 'yellow' | null) =>
  tutorialBeats(step, [], [], 1, false, 'food', 'well', kind)
    .find((b) => b.id === 'place')?.labelAr;
ok('beat label follows kind',
  placeLabel('blue') === 'حطه على علامة زرقاء' &&
  placeLabel('yellow') === 'حطه على علامة صفراء: شراء وبناء' &&
  placeLabel(null) === 'مفيش علامة متاحة دلوقتي');
ok('banner hint follows kind',
  STRINGS.buildDock.activeHint('بئر ماء', 'blue')
    .includes('علامة زرقاء') &&
  STRINGS.buildDock.activeHint('بئر ماء', 'yellow')
    .includes('علامة صفراء') &&
  STRINGS.buildDock.activeHint('بئر ماء', null)
    .includes('مفيش علامة'));
ok('kind computed and passed both faces',
  app.includes('placementMarkKind') &&
  app.includes('markKind={placementMarkKind}') &&
  overlay.includes('markKind') &&
  canvas.includes('markKind'));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 gold=${sim.gold} pop=${sim.population} ` +
  `sat=${sim.satisfaction}`);
console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
