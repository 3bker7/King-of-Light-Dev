// V3.2543 — tutorial UID entry gate (team audit GO).
// tutorialReady let the global `entered` flag bypass the
// cloud-save gate for ANY identity: A entered, identity
// switched to B while B's gate was pending, and B's
// tutorial opened before B's save check settled. Entry
// proof is now bound to the uid that actually entered;
// B waits for B's gate to settle or B's own wait cap.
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

ok('version V3.2546', GAME_VERSION === 'V3.2546', GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32543-tutorial-uid-entry-gate-test.ts'"));

const gate: any = await import('../src/components/entryCloudGate');
const ready = gate.tutorialCloudGateReady;
ok('pure gate helper exists', typeof ready === 'function');
if (typeof ready === 'function') {
  ok('guest needs no cloud gate',
    ready(null, null, null, null) === true);
  ok('A entered, B pending: B tutorial held',
    ready('B', { uid: 'B', status: 'pending' }, 'A', null) === false);
  ok('A entered, B gate missing: B tutorial held',
    ready('B', null, 'A', null) === false);
  ok('B gate ready opens B',
    ready('B', { uid: 'B', status: 'ready' }, 'A', null) === true);
  ok('B gate failed opens B (never trapped)',
    ready('B', { uid: 'B', status: 'failed' }, 'A', null) === true);
  ok('B own wait cap opens B',
    ready('B', { uid: 'B', status: 'pending' }, 'A', 'B') === true);
  ok('A timeout never opens B',
    ready('B', { uid: 'B', status: 'pending' }, 'A', 'A') === false);
  ok('same uid entered past cap stays ready',
    ready('A', { uid: 'A', status: 'pending' }, 'A', null) === true);
  ok('stale gate of A never opens B',
    ready('B', { uid: 'A', status: 'ready' }, 'A', null) === false);
}

const app = read('src/App.tsx');
ok('global entered no longer bypasses tutorial gate',
  !app.includes('(!worldUser || entered'));
ok('tutorialReady uses uid-bound helper',
  app.includes('tutorialCloudGateReady(worldUser?.uid ?? null'));
ok('entry proof captured by uid',
  app.includes('setEnteredUid(uid)'));
const entry = read('src/components/EntryExperience.tsx');
ok('entry screen reports entering uid',
  entry.includes('onEntered?.(user?.uid ?? null)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
