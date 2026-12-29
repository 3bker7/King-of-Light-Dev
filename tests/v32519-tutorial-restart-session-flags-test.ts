// V3.2519 — Settings restart re-teaches honestly.
// Restart saved fresh progress but left session practice
// flags latched, so steps used earlier in the same session
// returned already done: no current beat, no glow ring and
// no «وديني هناك». Guide replay already clears its build
// flags and disarms (V3.2478/V3.2480); full restart must
// clear every session flag and disarm/close the build
// sheet so the latch effect cannot re-check beats at once.
// Seen just-in-time lessons stay seen (V3.1429).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import {
  TUTORIAL_MAIN_STEPS, practiceDone,
  restartTutorialProgress, tutorialBeats,
  tutorialStepById,
} from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2519',
  Number(GAME_VERSION.replace('V3.', '')) >= 2519, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32519-tutorial-restart-session-flags-test.ts'"));

const app = read('src/App.tsx');
const start = app.indexOf('onRestartTutorial={() => {');
const end = start === -1 ? -1 :
  app.indexOf('onOpenTutorialGuide=', start);
const handler = start === -1 || end === -1 ? '' :
  app.slice(start, end);
ok('restart handler found', handler.includes(
  'restartTutorialProgress'));
ok('restart clears every session practice flag',
  handler.includes('setOpenedFlags([])'));
ok('restart closes build category before latch effect',
  handler.includes('setOpenBuildCategory(null)'));
ok('restart disarms building before latch effect',
  handler.includes('setActiveBuildTheme(null)'));
ok('restart clears stale tutorial mark',
  handler.includes('setTutorialMarkPos(null)'));
ok('restart still clears replay and opens program',
  handler.includes('setReplayStepId(null)') &&
  handler.includes('setJitStepId(null)') &&
  handler.includes('setTutorialOpen(true)'));

// A real same-session history: placed a building and used
// advisor/satisfaction/goals/settings before restarting.
const staleFlags = [
  'build-opened', 'build-opened:food', 'theme-chosen:well',
  'build-used', 'build-placed', 'advisor-opened',
  'advisor-used', 'satisfaction-opened',
  'satisfaction-used', 'objectives-opened',
  'objectives-used', 'settings-opened', 'settings-used',
];
for (const id of ['build-menu', 'advisor-goals',
  'satisfaction', 'goals-claim', 'settings-restart']) {
  const step = tutorialStepById(id)!;
  const staleBeats = tutorialBeats(step, [], staleFlags);
  const freshBeats = tutorialBeats(step, [], []);
  ok(`${id} stale session had no current beat`,
    staleBeats.every((b) => b.done) &&
    practiceDone(step, [], staleFlags));
  ok(`${id} cleared session starts at open beat`,
    freshBeats[0]?.id === 'open' &&
    freshBeats[0]?.done === false &&
    !practiceDone(step, [], []));
}

const restarted = restartTutorialProgress({
  index: TUTORIAL_MAIN_STEPS.length,
  skipped: true,
  autoOff: true,
  seen: ['build-menu', 'search-place'],
});
ok('restart progress starts main sequence',
  restarted.index === 0 && !restarted.skipped &&
  !restarted.autoOff);
ok('restart keeps seen just-in-time lesson only',
  restarted.seen.length === 1 &&
  restarted.seen[0] === 'search-place');

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
