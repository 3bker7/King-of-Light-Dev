// V3.1442 — a new kingdom starts its tutorial in the live
// session too: V3.1430 cleared saved progress, but handleNewGame
// never reopened the program or reset the overlay, so the new
// king got no tutorial until reload — and practice flags latched
// in the old reign could verify lessons never done in the new.
import { readFileSync } from 'node:fs';

const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1442, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31442-tutorial-new-kingdom-live-test.ts'"));

const app = readFileSync('src/App.tsx', 'utf8');
const start = app.indexOf('const handleNewGame');
const body = app.slice(start, app.indexOf('const handlePinGolden', start));
ok('new game handler found', start >= 0 && body.length > 0);
ok('new game clears saved progress first',
  body.includes('clearSavedGame(tutorialIdentity)'));
ok('new game reopens tutorial live',
  body.includes('setTutorialOpen(true)'));
ok('new game remounts overlay at step zero',
  body.includes('setTutorialNonce((n) => n + 1)'));
ok('new game clears stale place step',
  body.includes('setJitStepId(null)'));
ok('new game clears stale replay',
  body.includes('setReplayStepId(null)'));
ok('new game clears stale guide',
  body.includes('setTutorialGuideOpen(false)'));
ok('new game clears old practice flags',
  body.includes('setOpenedFlags([])'));

// Fresh reign reward still grants once, by press.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const claimed = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'welcome-treasury' } as any);
ok('welcome grants nothing', claimed.gold === s.gold);
const gift = gameReducer(claimed,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'build-menu' } as any);
ok('fresh gift grants', gift.gold === s.gold + 2,
  `${s.gold} -> ${gift.gold}`);
const again = gameReducer(gift,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'build-menu' } as any);
ok('fresh gift once only', again.gold === gift.gold);

let sim: any = gift;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
