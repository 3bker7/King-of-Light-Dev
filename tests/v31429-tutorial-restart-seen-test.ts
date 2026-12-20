// V3.1429 — full tutorial restart must not repeat place steps:
// Settings restart saved {index:0} with no seen list, wiping the
// just-in-time seen record, so every place taught itself again
// (with no reward left) despite the never-repeats law (V3.1416).
// Restart replays the main sequence; seen places stay seen.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import * as tutorial from '../src/game/tutorial';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1429, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31429-tutorial-restart-seen-test.ts'"));

const restart = (tutorial as any).restartTutorialProgress;
ok('restart helper exists', typeof restart === 'function');
const before = { index: 15, skipped: true, seen: ['bourse-trade', 'bank-wages'] };
const after = typeof restart === 'function' ? restart(before) : null;
ok('restart replays main from start',
  after?.index === 0 && after?.skipped === false, JSON.stringify(after));
ok('restart keeps seen places',
  JSON.stringify(after?.seen) === JSON.stringify(before.seen),
  JSON.stringify(after));
ok('seen place stays silent after restart',
  !!after && tutorial.justInTimeStep('bourse', after.seen ?? []) === null);
ok('unseen place still teaches after restart',
  !!after && tutorial.justInTimeStep('market', after.seen ?? [])?.id ===
    'market-players');
ok('restart with no progress is clean',
  typeof restart === 'function' &&
  JSON.stringify(restart(null)) ===
    JSON.stringify({ index: 0, skipped: false, autoOff: false, seen: [] }));

const app = readFileSync('src/App.tsx', 'utf8');
ok('settings restart uses helper', app.includes('restartTutorialProgress'));
ok('settings restart does not wipe seen',
  !app.includes('saveTutorialProgress({ index: 0, skipped: false })'));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
let sim: any = s;
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound', Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
