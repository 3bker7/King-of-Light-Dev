// V3.2553 — entry wait timer rearm: effect depended on
// the user OBJECT, and both auth legs build a fresh
// object for the same uid, so a second leg at 7.9s
// rearmed the 8s cap (~16s wait). Timer key is now
// uid+epoch+gate only; same identity never rearms.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2553',
  Number(GAME_VERSION.replace('V3.', '')) >= 2553, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32553-entry-wait-timer-rearm-test.ts'"));

const gate: any = await import('../src/components/entryCloudGate');
const key = gate.entryCloudWaitTimerKey;
ok('timer key helper exists', typeof key === 'function');
if (typeof key === 'function') {
  ok('same uid epoch gate same key',
    key('A', 3, 'pending') === key('A', 3, 'pending'));
  ok('uid switch changes key',
    key('A', 3, 'pending') !== key('B', 3, 'pending'));
  ok('epoch switch changes key',
    key('A', 1, 'pending') !== key('A', 3, 'pending'));
  ok('gate settle changes key',
    key('A', 3, 'pending') !== key('A', 3, 'ready'));
  ok('guest arms no timer', key(null, 3, 'pending') === null);
  ok('settled gate arms no timer',
    key('A', 3, 'ready') === null &&
    key('A', 3, 'failed') === null &&
    key('A', 3, 'not-required') === null);
}

const entry = read('src/components/EntryExperience.tsx');
ok('effect depends on timer key only',
  entry.includes('[cloudWaitTimerKey]'));
ok('effect no longer depends on user object',
  !entry.includes('[user, rawCloudGate, cloudWaitTimedOutFor, entryEpoch]'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
