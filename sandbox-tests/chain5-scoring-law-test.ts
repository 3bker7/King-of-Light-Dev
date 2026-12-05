// Noor Al-Shaab — Chain Step 5, NB-050 (E17): the cap is spent
// INSIDE the terms, never above the result (NoorBrain Self.ts
// decideWithSelf, commit c7dc3da).
// COPIED the LAW, ADAPTED its site — recorded:
//   - The source's decideWithSelf spends the hope pull (capped
//     at 0.15, the design's own cap) INSIDE the decision's
//     inputs — an ask that serves his dream is worth more
//     (`gain`) and waiting for it is easier (`patience` inside
//     the asking term only). Nothing is added above the result.
//     Two mistakes measured and kept as warnings:
//     (1) adding the want as extra terms in a MEAN changed
//     1,170/2,000 decisions for a dream that did not fit at
//     all — a zero term lowers an average, so a cause that
//     does not apply left a trace; it must leave NONE.
//     (2) adding it as an ABSOLUTE BONUS above the result
//     (0.15 + 0.20) let desire decide alone — agree/ask took
//     every situation, never refuse/plead/warn.
//   - OUR fold (hookApplyOutcome) has ONE capped pull: the
//     NB-010 loss-aversion multiplier (2.25x). It ALREADY
//     complies — it scales the DELTA (the term), never adds a
//     bonus to the stored weight (the result). This item makes
//     the compliance EXECUTABLE: the scaling goes through the
//     one lawful helper (scaleLossDelta), the law is written on
//     the fold for every future capped pull, and the two
//     properties are proven on the real fold:
//     P1 — a non-applicable reason changes ZERO decisions
//          (a tier-0 outcome, an infant, or another context's
//          outcome leaves the citizen byte-identical);
//     P2 — a capped pull never decides a situation alone
//          (with no outcome the multiplier moves nothing and
//          creates no prior; with a positive outcome it changes
//          nothing; with a loss it scales the term only,
//          proportional to the outcome's tier, bounded by the
//          cap plus one rounding unit).
//   - The source's companion rule (score acts by the MEAN of
//     their terms, not the sum — a sum rewards the act with the
//     most terms) has NO sum-scored decision in our fold to
//     apply to: our delta is a single step (learningStep x
//     tier), not a mean of terms. It is recorded here as the
//     rule for any future decision that scores by terms.
// Run: bun sandbox-tests/chain5-scoring-law-test.ts

import { createFreshGameState } from '../src/game/gameState';
import { getPrior, setLearningEnabled } from '../src/game/priors';
import {
  LOSS_AVERSION,
  hookApplyOutcome,
  lossAversion,
  scaleLossDelta,
  setLossAversion,
} from '../src/game/localModel/adapters';
import { learningStep, outcomeTier } from '../src/game/localModel/engine';
import type { Citizen } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

setLearningEnabled(true);
const fresh = createFreshGameState(21);
const base: Citizen = { ...fresh.citizens[0], priors: undefined };
const AGE = 30;
const intel = base.attrs.intelligence;
const CTX_A = 'leisure:cafe';
const CTX_B = 'venue:3';

// ── The lawful helper ─────────────────────────────────────────────

{
  check('NB-050: a zero delta stays zero at any multiplier (the pull needs a term)', scaleLossDelta(0, 2.25) === 0);
  check('NB-050: multiplier 1.0 returns the delta untouched', scaleLossDelta(-12, 1) === -12);
  check('NB-050: a loss scales exactly (round-half-away-from-zero)', scaleLossDelta(-12, 2.25) === -27, `${scaleLossDelta(-12, 2.25)}`);
  check('NB-050: the rounding case: -10 x 2.25 is -23, not -22', scaleLossDelta(-10, 2.25) === -23, `${scaleLossDelta(-10, 2.25)}`);
  check('NB-050: a gain is never scaled (positive deltas pass through)', scaleLossDelta(12, 2.25) === 12);
  check('NB-050: the helper never invents a delta from nothing', scaleLossDelta(0, 100) === 0);
}

// ── P1: a non-applicable reason changes ZERO decisions ────────────

{
  setLossAversion(2.25);
  const untouched = hookApplyOutcome(base, CTX_A, 0, 1, AGE);
  check(
    'NB-050 P1: a zero outcome leaves the citizen byte-identical (no prior, no evidence, no trace)',
    JSON.stringify(untouched) === JSON.stringify(base),
  );
  const infant = hookApplyOutcome(base, CTX_A, -12, 1, 2);
  check('NB-050 P1: an infant writes no evidence of his own', JSON.stringify(infant) === JSON.stringify(base));
  // Another context's outcome leaves this context byte-identical.
  const withB = hookApplyOutcome(base, CTX_B, 12, 1, AGE);
  const beforeB = JSON.stringify(getPrior(withB, CTX_B));
  const afterA = hookApplyOutcome(withB, CTX_A, -12, 2, AGE);
  check(
    'NB-050 P1: an outcome for A leaves B’s prior byte-identical (weight, evidence, month)',
    JSON.stringify(getPrior(afterA, CTX_B)) === beforeB,
    `before=${beforeB} after=${JSON.stringify(getPrior(afterA, CTX_B))}`,
  );
}

// ── P2: a capped pull never decides a situation alone ─────────────

{
  // With no outcome the multiplier creates no prior at all.
  setLossAversion(2.25);
  const noPrior = hookApplyOutcome(base, CTX_A, 0, 1, AGE);
  check('NB-050 P2: the pull alone creates no prior', getPrior(noPrior, CTX_A) === null);
  // With a positive outcome the multiplier changes nothing.
  const posScaled = hookApplyOutcome(base, CTX_A, 12, 1, AGE);
  setLossAversion(1);
  const posPlain = hookApplyOutcome(base, CTX_A, 12, 1, AGE);
  check(
    'NB-050 P2: a positive outcome is identical at 2.25x and 1.0x (the pull never touches gains)',
    getPrior(posScaled, CTX_A)?.weight === getPrior(posPlain, CTX_A)?.weight,
    `2.25x=${getPrior(posScaled, CTX_A)?.weight} 1.0x=${getPrior(posPlain, CTX_A)?.weight}`,
  );
  // With a loss the move is exactly the scaled term — and only that.
  const step = learningStep(0, 'adult', intel) * Math.abs(outcomeTier(-12));
  setLossAversion(2.25);
  const lossScaled = hookApplyOutcome(base, CTX_A, -12, 1, AGE);
  setLossAversion(1);
  const lossPlain = hookApplyOutcome(base, CTX_A, -12, 1, AGE);
  const moveScaled = getPrior(lossScaled, CTX_A)?.weight ?? 0;
  const movePlain = getPrior(lossPlain, CTX_A)?.weight ?? 0;
  check(
    'NB-050 P2: a loss moves exactly the scaled term (the helper’s value, nothing added above it)',
    moveScaled === scaleLossDelta(movePlain, 2.25) && moveScaled === -Math.round(step * LOSS_AVERSION),
    `scaled=${moveScaled} plain=${movePlain} step=${step}`,
  );
  check(
    'NB-050 P2: the scaled move is bounded by the cap (plus one rounding unit, never an absolute bonus)',
    Math.abs(moveScaled) <= LOSS_AVERSION * Math.abs(movePlain) + 1,
    `|${moveScaled}| vs ${LOSS_AVERSION} x |${movePlain}| + 1`,
  );
  // The pull scales the term, it does not replace it: a bigger
  // loss (higher tier) still moves more, at any multiplier.
  setLossAversion(2.25);
  const tier1 = hookApplyOutcome(base, CTX_A, -3, 1, AGE);
  const tier3 = hookApplyOutcome(base, CTX_A, -30, 1, AGE);
  const m1 = Math.abs(getPrior(tier1, CTX_A)?.weight ?? 0);
  const m3 = Math.abs(getPrior(tier3, CTX_A)?.weight ?? 0);
  check(
    'NB-050 P2: the term still decides the size — a tier-3 loss moves more than a tier-1 loss at 2.25x',
    m3 > m1,
    `tier1=${m1} tier3=${m3}`,
  );
  setLossAversion(LOSS_AVERSION);
  check('NB-050: the multiplier is restored to the named constant', lossAversion() === LOSS_AVERSION);
}

console.log(`\n==== NB-050 SCORING LAW RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
