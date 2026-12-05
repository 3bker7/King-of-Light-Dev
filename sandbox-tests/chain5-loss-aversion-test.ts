// Noor Al-Shaab — Chain Step 5, NB-010 (owner-approved partial
// link from the NoorBrain harvest, 2026-12-05): LOSS AVERSION in
// the D2 outcome fold. Negative outcomes weigh LOSS_AVERSION
// (2.25x — Tversky & Kahneman's empirical loss/gain ratio) the
// evidence of equivalent positive outcomes: citizens learn faster
// from losses than from gains. The constant is a named م8 battery
// candidate (provisional, one place: localModel/adapters.ts).
//
// The weighting lives in hookApplyOutcome — the fold's only write
// path — so it exists ONLY inside the citizenLearningEnabled path:
// flag OFF never reaches the fold and stays byte-identical. One
// real event still counts as ONE evidence unit; only the weight
// delta of a downward move is scaled. Positive outcomes are never
// scaled. A disable-arm (setLossAversion(1.0)) restores symmetric
// learning exactly.
// Run: bun sandbox-tests/chain5-loss-aversion-test.ts
import { createFreshGameState } from '../src/game/gameState';
import { getPrior, setLearningEnabled } from '../src/game/priors';
import {
  LOSS_AVERSION,
  hookApplyOutcome,
  lossAversion,
  setLossAversion,
} from '../src/game/localModel/adapters';
import {
  applyOutcomeToPriors,
  learningStep,
  outcomeTier,
} from '../src/game/localModel/engine';
import { foldMonthlyLearning } from '../src/game/modelWiring';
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
const CTX = 'leisure:cafe';

// The engine's one-step weight for a fresh adult at this citizen's
// intelligence, for the outcome used below — expectations are
// DERIVED from the model's own curve, never hand-guessed.
const OUTCOME = 12;
const tier = Math.abs(outcomeTier(OUTCOME));
const step = learningStep(0, 'adult', intel) * tier;

// ── The constant ──────────────────────────────────────────────────

check('NB-010: LOSS_AVERSION is the named 2.25 constant', LOSS_AVERSION === 2.25);
check('NB-010: the live multiplier defaults to LOSS_AVERSION', lossAversion() === 2.25);

// ── Positive arm: untouched by the multiplier ─────────────────────

{
  let viaHook: Citizen = base;
  let enginePriors = {};
  for (let m = 1; m <= 3; m++) {
    viaHook = hookApplyOutcome(viaHook, CTX, OUTCOME, m, AGE);
    enginePriors = applyOutcomeToPriors(enginePriors, CTX, OUTCOME, m, 'adult', intel);
  }
  const hp = getPrior(viaHook, CTX);
  const ep = (enginePriors as Record<string, { weight: number }>)[CTX];
  check(
    'NB-010: positive outcomes keep exact engine parity (never scaled)',
    hp?.weight === ep.weight && (hp?.weight ?? 0) > 0,
    `hook=${hp?.weight} engine=${ep.weight}`,
  );
}

// ── Negative arm: the 2.25x law ───────────────────────────────────

{
  const burned = hookApplyOutcome(base, CTX, -OUTCOME, 1, AGE);
  const p = getPrior(burned, CTX);
  const expected = -Math.round(step * LOSS_AVERSION);
  check(
    'NB-010: one loss weighs 2.25x one equal gain (exact integer law)',
    p?.weight === expected,
    `weight=${p?.weight} expected=${expected} (step=${step})`,
  );
  check('NB-010: one loss is still ONE evidence unit', p?.evidence === 1, `${p?.evidence}`);
}

// ── Behavioural proof: burned once vs rewarded once ───────────────

{
  const rewarded = hookApplyOutcome(base, CTX, OUTCOME, 1, AGE);
  const burned = hookApplyOutcome(base, CTX, -OUTCOME, 1, AGE);
  const wA = getPrior(rewarded, CTX)?.weight ?? 0;
  const wB = getPrior(burned, CTX)?.weight ?? 0;
  check(
    'NB-010: a citizen burned once avoids more strongly than an equally-rewarded one approaches',
    wA > 0 && wB < 0 && Math.abs(wB) === Math.round(Math.abs(wA) * LOSS_AVERSION) && Math.abs(wB) > 2 * Math.abs(wA),
    `approach=${wA} avoid=${wB}`,
  );
}

// ── Disable-arm: multiplier 1.0 restores symmetric learning ───────

{
  setLossAversion(1.0);
  try {
    const burned = hookApplyOutcome(base, CTX, -OUTCOME, 1, AGE);
    const rewarded = hookApplyOutcome(base, CTX, OUTCOME, 1, AGE);
    const wB = getPrior(burned, CTX)?.weight ?? 0;
    const wA = getPrior(rewarded, CTX)?.weight ?? 0;
    check(
      'NB-010: disable-arm (1.0) — losses and gains weigh exactly the same',
      wB === -wA && wA === step,
      `approach=${wA} avoid=${wB} step=${step}`,
    );
  } finally {
    setLossAversion(LOSS_AVERSION);
  }
  const burned = hookApplyOutcome(base, CTX, -OUTCOME, 1, AGE);
  check(
    'NB-010: restoring the constant restores the 2.25x law',
    getPrior(burned, CTX)?.weight === -Math.round(step * LOSS_AVERSION),
  );
}

// ── Bounds and no-ops ─────────────────────────────────────────────

{
  let c: Citizen = base;
  for (let m = 1; m <= 40; m++) c = hookApplyOutcome(c, CTX, -30, m, AGE);
  const w = getPrior(c, CTX)?.weight ?? 0;
  check('NB-010: repeated losses never breach the -100 weight limit', w >= -100 && w === -100, `${w}`);
  check(
    'NB-010: a zero outcome writes nothing at the default multiplier',
    hookApplyOutcome(base, CTX, 0, 1, AGE) === base,
  );
  setLearningEnabled(false);
  try {
    check(
      'NB-010: calibration OFF — a negative outcome writes nothing (flag path only)',
      hookApplyOutcome(base, CTX, -OUTCOME, 1, AGE) === base,
    );
  } finally {
    setLearningEnabled(true);
  }
}

// ── Fold integration: the D2 path carries the law ─────────────────

{
  const month = 7;
  const citizen: Citizen = { ...base, id: 4242 };
  const out = foldMonthlyLearning(
    [citizen],
    [{ citizenId: 4242, month, action: 'mood_opinion', factors: [{ key: 'mood', weight: 30 }], outcome: -OUTCOME }],
    month,
  );
  const w = getPrior(out[0], 'king_opinion')?.weight ?? 0;
  check(
    'NB-010: the monthly fold applies the loss-averse weight to a real record',
    w === -Math.round(step * LOSS_AVERSION),
    `fold weight=${w}`,
  );
}

console.log(`\n==== NB-010 LOSS AVERSION RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail > 0 ? 1 : 0);
