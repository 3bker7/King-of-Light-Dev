// V3.1437 — «تخطي الكل» silences automatic tutorial steps.
// The expert who confirmed skip-all still got a just-in-time
// step on first opening the bourse/market/etc: the JIT effect
// never checked the skipped progress. Skip-all must disable
// automatic explanations (guide replay stays manual), while
// skipping one chapter or finishing normally keeps place
// lessons alive.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import * as tut from '../src/game/tutorial';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1437, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31437-tutorial-skip-all-silence-test.ts'"));

const off = (tut as any).tutorialAutoStepsOff as
  ((p: unknown) => boolean) | undefined;
const len = tut.TUTORIAL_MAIN_STEPS.length;
ok('skip-all predicate exists', typeof off === 'function');
ok('skip-all (end + skipped) silences automatic steps',
  !!off && off({ index: len, skipped: true, seen: [] }) === true);
ok('skipping last chapter also silences',
  !!off && off({ index: len + 2, skipped: true, seen: [] }) === true);
ok('finishing normally keeps place lessons',
  !!off && off({ index: len, skipped: false, seen: [] }) === false);
ok('skipping one chapter keeps place lessons',
  !!off && off({ index: 6, skipped: true, seen: [] }) === false);
ok('mid-program keeps place lessons',
  !!off && off({ index: 3, skipped: false, seen: [] }) === false);
ok('no progress keeps place lessons',
  !!off && off(null) === false);
ok('restart progress keeps place lessons',
  !!off && off(tut.restartTutorialProgress(
    { index: len, skipped: true, seen: ['bourse-trade'] })) === false);

// The JIT effect in App actually consults it before showing a
// step, so opening a place after skip-all stays silent.
const app = readFileSync('src/App.tsx', 'utf8');
ok('App imports the predicate', app.includes('tutorialAutoStepsOff'));
ok('JIT effect gated by skip-all',
  /tutorialAutoStepsOff\(loadTutorialProgress\(tutorialIdentity\)\)/.test(app));

// Guide replay is manual and untouched: steps still retrievable.
ok('guide still lists every step',
  tut.guideSteps().length === tut.TUTORIAL_STEPS.length);

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);
ok('no tutorial gold without claim', !(sim.tutorialClaimed?.length > 0));

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
