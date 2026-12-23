// V3.1430 — a new kingdom is a new reign: its tutorial rewards
// are fresh in the save, but the finished local progress of the
// old reign kept the program from ever opening and kept every
// place seen-silent. Clearing the save for a new kingdom must
// clear the tutorial progress too (golden slot untouched).
import { readFileSync } from 'node:fs';

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, v); },
  removeItem: (k: string) => { store.delete(k); },
};

const { createFreshGameState, gameReducer } =
  await import('../src/game/gameState');
const { GAME_VERSION } = await import('../src/game/updateGuard');
const tutorial = await import('../src/game/tutorial');
const { clearSavedGame } = await import('../src/game/save');
const { SAVE_KEY, GOLDEN_SAVE_KEY } = await import('../src/game/constants');

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1430, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31430-tutorial-new-kingdom-test.ts'"));

// Old reign finished the program and saw the bourse place.
store.set(SAVE_KEY, '{"old":true}');
store.set(GOLDEN_SAVE_KEY, '{"golden":true}');
tutorial.saveTutorialProgress('guest', {
  index: tutorial.TUTORIAL_MAIN_STEPS.length,
  skipped: false, seen: ['bourse-trade'],
});
ok('old progress finished', tutorial.loadTutorialProgress('guest')?.index ===
  tutorial.TUTORIAL_MAIN_STEPS.length);
ok('seen place silent in old reign',
  tutorial.justInTimeStep('bourse',
    tutorial.loadTutorialProgress('guest')?.seen ?? []) === null);

ok('new kingdom clears save', clearSavedGame('guest') === true);
ok('old save gone', store.get(SAVE_KEY) === undefined);
ok('golden slot untouched', store.get(GOLDEN_SAVE_KEY) === '{"golden":true}');
ok('tutorial progress cleared for new reign',
  tutorial.loadTutorialProgress('guest') === null,
  JSON.stringify(tutorial.loadTutorialProgress('guest')));
ok('place teaches again in new reign',
  tutorial.justInTimeStep('bourse', [])?.id === 'bourse-trade');

// Fresh reign rewards are claimable once, by press.
const s: any = createFreshGameState(1_700_000_000_000, 4242);
const claimed = gameReducer(s,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'bourse-trade' } as any);
ok('fresh reward grants', claimed.gold === s.gold + 4,
  `${s.gold} -> ${claimed.gold}`);
const again = gameReducer(claimed,
  { type: 'CLAIM_TUTORIAL_REWARD', stepId: 'bourse-trade' } as any);
ok('fresh reward once only', again.gold === claimed.gold);

let sim: any = claimed;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
