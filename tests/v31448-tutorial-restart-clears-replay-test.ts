// V3.1448 — restarting the tutorial from Settings shows the
// restarted program at once. The restart handler saved fresh
// progress and opened the main card, but never cleared an open
// guide replay (or just-in-time step): the overlay passes the
// replay id over the main card (V3.1440), so the player who
// pressed «البرنامج التعليمي» kept seeing the old replay and
// the restarted program stayed hidden underneath it.
import { readFileSync } from 'node:fs';

const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1448, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31448-tutorial-restart-clears-replay-test.ts'"));

const app = readFileSync('src/App.tsx', 'utf8');
const start = app.indexOf('onRestartTutorial={() => {');
const end = start === -1 ? -1 :
  app.indexOf('onOpenTutorialGuide=', start);
const handler = start === -1 || end === -1 ? '' :
  app.slice(start, end);
ok('restart handler found', handler.includes('restartTutorialProgress'));
// The defect: an open replay rides over the main card, so
// restart must clear it or the restarted program never shows.
ok('restart clears open guide replay',
  handler.includes('setReplayStepId(null)'));
ok('restart clears open just-in-time step',
  handler.includes('setJitStepId(null)'));
ok('restart closes the guide',
  handler.includes('setTutorialGuideOpen(false)'));
ok('restart still opens the program',
  handler.includes('setTutorialOpen(true)'));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
