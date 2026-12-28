// V3.2480 — Instinct live 14:13 on V3.2478:
// guide replay «الماء أولًا» showed 3 checkmarks
// before any press, zero glow before/after,
// choosing the well card flew nowhere and no
// blue mark showed. Reproduced exactly with
// the pure functions: tutorialBeats(water-well,
// ['well'], []) = all three beats done, current
// beat null (so no glow target exists). Root:
// V3.2478 cleared session flags on guide pick,
// but a theme step's placed verdict derives
// from the standing staffed building in the
// save itself — replay inherited it. Fix:
// replay beats/practiceDone ignore standing
// buildings; only a placement made during the
// replay (build-placed flag, cleared at pick)
// finishes the place beat. Main sequence keeps
// standing-building completion. Guide pick
// also closes any open build category so the
// latch effect cannot re-add build-opened:*
// in the same breath.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  tutorialBeats, tutorialStepById, practiceDone,
  currentTutorialBeat,
} from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const app = readFileSync('src/App.tsx', 'utf8');
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version at least V3.2480', Number(GAME_VERSION.replace('V3.', '')) >= 2480, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32480-replay-beats-test.ts'));

const water = tutorialStepById('water-well')!;
// Player path: mature save, staffed well standing,
// guide pick cleared flags, replay starts.
const replayBeats = tutorialBeats(water, ['well'], [], 1, true);
ok('replay beats start unchecked',
  replayBeats.length === 3 && replayBeats.every((b) => !b.done),
  JSON.stringify(replayBeats));
ok('replay has a current beat to glow',
  currentTutorialBeat(replayBeats)?.id === 'open');
ok('replay practice not done by standing well',
  !practiceDone(water, ['well'], [], true));
// Choosing during replay advances choose only.
const chosenBeats = tutorialBeats(water, ['well'],
  ['build-opened:food', 'theme-chosen:well'], 1, true);
ok('replay choose advances, place stays open',
  chosenBeats[0].done && chosenBeats[1].done &&
  !chosenBeats[2].done &&
  currentTutorialBeat(chosenBeats)?.id === 'place');
// Placing during replay finishes.
const placedBeats = tutorialBeats(water, ['well'],
  ['build-opened:food', 'theme-chosen:well', 'build-placed'], 1, true);
ok('replay placement finishes place beat',
  placedBeats.every((b) => b.done) &&
  practiceDone(water, ['well'], ['build-placed'], true));
// Main sequence unchanged: standing well counts.
ok('main sequence standing well still counts',
  practiceDone(water, ['well'], []) &&
  tutorialBeats(water, ['well'], [], 1).every((b) => b.done));
// Build-menu replay likewise honest.
const build = tutorialStepById('build-menu')!;
ok('build-menu replay starts unchecked',
  tutorialBeats(build, ['well'], [], 1, true)
    .every((b) => !b.done));

ok('overlay passes replay to beats',
  overlay.includes('tutorialBeats(step, buildingThemes, practiceFlags, playerLevel, replay,'));
ok('overlay passes replay to practiceDone',
  (overlay.match(/practiceDone\(step, buildingThemes, practiceFlags, replay\)/g) || []).length === 2);
ok('guide pick closes build category',
  app.includes('setOpenBuildCategory(null);\n          setActiveBuildTheme(null);\n          setReplayStepId(stepId);'));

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
