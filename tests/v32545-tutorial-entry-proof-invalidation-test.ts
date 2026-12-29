// V3.2545 — tutorial entry-proof invalidation.
// V3.2543 bound entry proof to a uid, but nothing
// cleared it on identity switch: A entered, switched
// to B, then back to A while A's cloud gate was
// pending again, and A's stale proof (or stale wait-cap
// timeout) opened A's tutorial before A's save check
// settled. Every uid switch now invalidates proofs
// that do not belong to the arriving identity.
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
  "'tests/v32545-tutorial-entry-proof-invalidation-test.ts'"));

const gate: any = await import('../src/components/entryCloudGate');
const ready = gate.tutorialCloudGateReady;
const mint = gate.mintTutorialEntryProof;
ok('epoch mint helper exists', typeof mint === 'function');
if (typeof mint === 'function' && typeof ready === 'function') {
  // A entered at epoch 1, A -> B (epoch 2) -> A (epoch 3):
  // A's old proof must not reopen pending A.
  ok('A->B->A stale proof never reopens pending A',
    ready('A', { uid: 'A', status: 'pending', epoch: 3 },
      { uid: 'A', epoch: 1 }, null, 3) === false);
  ok('A->B->A stale timeout never reopens pending A',
    ready('A', { uid: 'A', status: 'pending', epoch: 3 },
      null, { uid: 'A', epoch: 1 }, 3) === false);
  ok('stale callback mints nothing',
    mint('A', 1, 3) === null);
  ok('same-uid same-epoch proof keeps opening',
    ready('A', { uid: 'A', status: 'pending', epoch: 3 },
      mint('A', 3, 3), null, 3) === true);
  ok('settled current gate opens after invalidation',
    ready('A', { uid: 'A', status: 'ready', epoch: 3 },
      null, null, 3) === true);
}

const app = read('src/App.tsx');
ok('auth switch advances identity epoch',
  app.includes('identityEpochRef.current++'));
ok('entered proof state follows epoch',
  app.includes('setEnteredProof(null)'));
ok('timeout proof state follows epoch',
  app.includes('setTutorialGateTimedOutProof(null)'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
