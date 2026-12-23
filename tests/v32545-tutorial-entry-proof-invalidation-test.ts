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

ok('version V3.2547', GAME_VERSION === 'V3.2547', GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32545-tutorial-entry-proof-invalidation-test.ts'"));

const gate: any = await import('../src/components/entryCloudGate');
const ready = gate.tutorialCloudGateReady;
const invalidate = gate.invalidateTutorialEntryProof;
ok('invalidation helper exists', typeof invalidate === 'function');
if (typeof invalidate === 'function' &&
    typeof ready === 'function') {
  // A entered past the cap, then A -> B: A's proof dies.
  let proof = invalidate('B', 'A', null);
  ok('A proof cleared on switch to B',
    proof.enteredUid === null && proof.timedOutUid === null,
    JSON.stringify(proof));
  // B -> A while A's gate is pending again: the stale
  // proof must not reopen A's tutorial.
  proof = invalidate('A', proof.enteredUid, proof.timedOutUid);
  ok('A->B->A stale proof never reopens pending A',
    ready('A', { uid: 'A', status: 'pending' },
      proof.enteredUid, proof.timedOutUid) === false);
  // Same for a stale wait-cap timeout.
  let timed = invalidate('B', null, 'A');
  timed = invalidate('A', timed.enteredUid, timed.timedOutUid);
  ok('A->B->A stale timeout never reopens pending A',
    ready('A', { uid: 'A', status: 'pending' },
      timed.enteredUid, timed.timedOutUid) === false);
  // Sign-out clears the signed-in proof too.
  ok('sign-out clears proof',
    invalidate(null, 'A', 'A').enteredUid === null &&
    invalidate(null, 'A', 'A').timedOutUid === null);
  // A repeated auth callback for the SAME uid (token
  // refresh) must not punish the player who entered.
  const same = invalidate('A', 'A', 'A');
  ok('same-uid callback keeps own proof',
    same.enteredUid === 'A' && same.timedOutUid === 'A');
  // A proof minted for the arriving uid before the App
  // callback lands survives (entry screen raced ahead).
  ok('arriving uid own proof survives',
    invalidate('B', 'B', null).enteredUid === 'B');
  // Settled gate still opens without any proof.
  ok('settled gate opens after invalidation',
    ready('A', { uid: 'A', status: 'ready' }, null, null) === true);
}

const app = read('src/App.tsx');
ok('auth callback invalidates stale entry proof',
  app.includes('invalidateTutorialEntryProof(u?.uid ?? null'));
ok('entered proof state follows invalidation',
  app.includes('setEnteredUid((prev) =>'));
ok('timeout proof state follows invalidation',
  app.includes('setTutorialGateTimedOutUid((prev) =>'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
