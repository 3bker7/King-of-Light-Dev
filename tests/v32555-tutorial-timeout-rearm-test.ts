// V3.2555 — tutorial gate timeout rearm: effect depended
// on the worldUser OBJECT; a same-uid auth callback
// (token refresh) builds a fresh object and rearmed the
// 8s tutorial gate cap. Timer key is uid+epoch+entered+
// ready only; same identity never rearms.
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

ok('version V3.2555', Number(GAME_VERSION.replace('V3.', '')) >= 2555, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32555-tutorial-timeout-rearm-test.ts'"));

const gate: any = await import('../src/components/entryCloudGate');
const key = gate.tutorialGateTimerKey;
ok('timer key helper exists', typeof key === 'function');
if (typeof key === 'function') {
  ok('same uid epoch same key',
    key('A', 3, true, false) === key('A', 3, true, false));
  ok('uid switch changes key',
    key('A', 3, true, false) !== key('B', 3, true, false));
  ok('epoch switch changes key',
    key('A', 1, true, false) !== key('A', 3, true, false));
  ok('guest arms no timer', key(null, 3, true, false) === null);
  ok('not entered arms no timer',
    key('A', 3, false, false) === null);
  ok('ready arms no timer', key('A', 3, true, true) === null);
}
const app = read('src/App.tsx');
ok('effect depends on timer key only',
  app.includes('[tutorialGateTimerKeyValue]'));
ok('effect no longer depends on user object',
  !app.includes('[entered, worldUser, tutorialReady, identityEpoch]'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
