// V3.2552 — stale callback complete no-op + entry
// timeout epoch. Epoch proof existed (V3.2548/49) but
// three writes were not no-ops: the door timeout minted
// mint(uid, epoch, epoch) (always succeeds) and wrote
// directly, so a stale timer could erase a newer proof;
// the tutorial timeout kept an old-epoch prev forever
// (prev ?? mint); a stale bootstrap gate write could
// overwrite the current gate and re-block the door.
// Now every stale write returns prev untouched.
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

ok('version at least V3.2552',
  Number(GAME_VERSION.replace('V3.', '')) >= 2552, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32552-stale-callback-noop-entry-timeout-epoch-test.ts'"));

const gate: any = await import('../src/components/entryCloudGate');
const applyTimeout = gate.applyEntryTimeoutProof;
const applyGate = gate.applyEntryCloudGate;
ok('timeout apply helper exists', typeof applyTimeout === 'function');
ok('gate apply helper exists', typeof applyGate === 'function');
if (typeof applyTimeout === 'function' &&
    typeof applyGate === 'function') {
  // A (epoch 1) -> B (2) -> A (3). Newer proof first,
  // then fire the two stale callbacks: both no-ops.
  const newer = { uid: 'A', epoch: 3 };
  ok('stale door timeout keeps newer proof',
    applyTimeout(newer, 'A', 1, 3) === newer);
  ok('stale tutorial timeout keeps newer proof',
    applyTimeout(newer, 'A', 1, 3) === newer);
  ok('stale timeout on empty writes nothing',
    applyTimeout(null, 'A', 1, 3) === null);
  ok('current timeout mints proof',
    JSON.stringify(applyTimeout(null, 'A', 3, 3)) ===
      '{"uid":"A","epoch":3}');
  ok('current timeout replaces old-epoch prev',
    JSON.stringify(applyTimeout({ uid: 'A', epoch: 1 },
      'A', 3, 3)) === '{"uid":"A","epoch":3}');
  ok('guest timeout writes nothing',
    applyTimeout(newer, null, 3, 3) === newer);
  const readyGate = { uid: 'A', status: 'ready', epoch: 3 };
  ok('stale bootstrap gate keeps current gate',
    applyGate(readyGate,
      { uid: 'A', status: 'pending', epoch: 1 }, 3) ===
      readyGate);
  ok('stale ready gate cannot settle current',
    applyGate({ uid: 'A', status: 'pending', epoch: 3 },
      { uid: 'A', status: 'ready', epoch: 1 }, 3).status ===
      'pending');
  ok('current gate write applies',
    applyGate(null, readyGate, 3) === readyGate);
}

const app = read('src/App.tsx');
const entry = read('src/components/EntryExperience.tsx');
ok('door timeout mints against live epoch ref',
  entry.includes('applyEntryTimeoutProof(prev, uid, epoch,') &&
  entry.includes('entryEpochRef.current'));
ok('door timeout never self-mints',
  !entry.includes('mintTutorialEntryProof(uid, epoch, epoch)'));
ok('tutorial timeout applies through helper',
  app.includes('applyEntryTimeoutProof(prev, uid, epoch,'));
ok('bootstrap gate writes apply through helper',
  app.includes('applyEntryCloudGate(prev,') &&
  !app.includes("setEntryCloudGate({ uid: worldUser.uid"));
ok('stale entered callback complete no-op any uid',
  app.includes('if (epoch !== identityEpochRef.current) return false;'));
ok('refused entry never hides new door',
  entry.includes('entryEpoch) === false') &&
  entry.includes('setLeaving(false); setGone(false);') &&
  entry.includes('goneTimerRef'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
