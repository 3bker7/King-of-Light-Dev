// V3.1440 — guide replay shows even while the main tutorial
// card is open. Picking an explanation in «دليل المملكة» set
// replayStepId, but the overlay props gave the main sequence
// priority (jitStepId null while tutorialOpen, replay false),
// so the picked explanation never appeared — and closing the
// main card cleared replayStepId, losing it silently. The
// player's press must show the explanation he picked, then
// return to the main card underneath.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as tut from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1440, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31440-tutorial-guide-replay-test.ts'"));

const app = readFileSync('src/App.tsx', 'utf8');
// The picked replay wins over the open main card.
ok('replay step wins over main card',
  app.includes('jitStepId={replayStepId ?? (tutorialOpen ? null : jitStepId)}'));
ok('replay flag follows the picked step',
  app.includes('replay={!!replayStepId}'));
ok('main card no longer hides replay',
  !app.includes('jitStepId={tutorialOpen ? null : (replayStepId ?? jitStepId)}'));
// Closing a replay returns to the main card, never clears it.
ok('closing replay keeps main card',
  app.includes('if (replayStepId) { setReplayStepId(null); return; }'));
// Guide pick still sets the replay step.
ok('guide pick sets replay step',
  app.includes('setReplayStepId(stepId)'));
// Replay never advances main progress (overlay law holds).
const overlay = readFileSync('src/components/TutorialOverlay.tsx', 'utf8');
ok('replay claim closes without advancing',
  overlay.includes('if (replay) { close(); return; }'));
ok('guide lists every explanation',
  tut.guideSteps().length === tut.TUTORIAL_STEPS.length &&
  tut.guideSteps().length >= 28);
ok('guide lines under 12 words',
  tut.guideSteps().every((s) => s.textAr.split(/\s+/).length < 12));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);
ok('no tutorial gold without claim', !(sim.tutorialClaimed?.length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
