// V3.2550 — tutorial entry proof epoch. A stale entry
// callback (minted before an identity switch) could
// re-mint A's proof after A->B->A, and invalidate kept
// it because the uid matched again, reopening A's
// tutorial while A's cloud gate was pending. Proof and
// gate now carry the identity epoch; only the current
// epoch mints or opens.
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

ok('version at least V3.2550',
  Number(GAME_VERSION.replace('V3.', '')) >= 2550, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32548-tutorial-entry-proof-epoch-test.ts'"));

const gate: any = await import('../src/components/entryCloudGate');
const mint = gate.mintTutorialEntryProof;
const ready = gate.tutorialCloudGateReady;
ok('epoch mint helper exists', typeof mint === 'function');
if (typeof mint === 'function' && typeof ready === 'function') {
  ok('stale callback cannot mint proof',
    mint('A', 1, 3) === null);
  ok('current callback mints proof',
    JSON.stringify(mint('A', 3, 3)) ===
      '{"uid":"A","epoch":3}');
  ok('guest mints no proof', mint(null, 3, 3) === null);
  // Fire the two stale callbacks AFTER A->B->A (epoch 3):
  // old onEntered and old wait-cap timeout, both minted
  // at epoch 1, must write nothing.
  let currentEpoch = 3;
  const staleEntered = () => mint('A', 1, currentEpoch);
  const staleTimeout = () => mint('A', 1, currentEpoch);
  ok('stale onEntered callback writes nothing',
    staleEntered() === null);
  ok('stale timeout callback writes nothing',
    staleTimeout() === null);
  const pending = { uid: 'A', status: 'pending', epoch: 3 };
  ok('old-epoch entered proof never reopens A',
    ready('A', pending, { uid: 'A', epoch: 1 }, null, 3) === false);
  ok('old-epoch timeout proof never reopens A',
    ready('A', pending, null, { uid: 'A', epoch: 1 }, 3) === false);
  ok('current-epoch proof opens A',
    ready('A', pending, { uid: 'A', epoch: 3 }, null, 3) === true);
  ok('old-epoch ready gate never opens A',
    ready('A', { uid: 'A', status: 'ready', epoch: 1 },
      null, null, 3) === false);
  ok('current-epoch ready gate opens A',
    ready('A', { uid: 'A', status: 'ready', epoch: 3 },
      null, null, 3) === true);
  ok('other uid proof never opens A',
    ready('A', pending, { uid: 'B', epoch: 3 }, null, 3) === false);
  ok('guest needs no gate',
    ready(null, null, null, null, 3) === true);
}

const app = read('src/App.tsx');
const entry = read('src/components/EntryExperience.tsx');
ok('auth switch advances identity epoch',
  app.includes('identityEpochRef.current++'));
ok('entered callback mints through epoch',
  app.includes('mintTutorialEntryProof(uid, epoch,'));
ok('timeout proof carries epoch',
  app.includes('setTutorialGateTimedOutProof'));
ok('bootstrap gate carries epoch',
  app.includes("status: 'pending', epoch: gateEpoch"));
ok('entry screen passes its epoch',
  entry.includes('onEntered?.(user?.uid ?? null, entryEpoch)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
