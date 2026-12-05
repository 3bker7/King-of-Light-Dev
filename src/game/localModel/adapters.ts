// ── Integration adapters (sandbox/ai-local-model, mission 5) ───────
// STUBS against the planted Chain-Step-3 hooks (priors.ts,
// commit b601c56). The model ADAPTS TO the hooks — it does not
// invent parallel ones. Nothing here is imported by the live
// engine; the Chain-5 link job wires these in its own step.
// Contract-tested in sandbox-tests/ai-adapters-test.ts.

import {
  appendDecisionLog,
  applyPriorEvidence,
  cultureValue,
  getPrior,
  priorWeight,
  rebuildCultureFromEvidence,
  recordCultureEvidence,
  setLearningEnabled,
} from '../priors';
import { traitStepIndexOf } from '../personality';
import { TRAIT_AXES } from '../personality';
import type {
  Citizen,
  CultureEvidenceLedger,
  CultureVector,
  DecisionRecord,
} from '../types';
import {
  ageStageFor,
  applyOutcomeToPriors,
  learningStep,
  outcomeTier,
  type CitizenModelState,
  type DecisionEvaluation,
} from './engine';
import type { CitizenSeedInput, Dispositions, SpeakerSnapshot, SpeechStance, TraitSteps } from './snapshots';

/** Trait steps (-2..+2 per axis) from a live citizen's traits —
 *  the ONLY trait reading the model ever does (traits are identity;
 *  the model reads steps, never writes them). */
export function traitStepsOf(citizen: Citizen): TraitSteps {
  const out = {} as TraitSteps;
  // personality.ts step index: 0 = positive pole .. 4 = negative
  // pole. The model's contract is +2 (positive pole) .. -2.
  for (const axis of TRAIT_AXES) out[axis] = 2 - traitStepIndexOf(citizen.traits, axis);
  return out;
}

// ── NB-032 (E8): six seeded dispositions ─────────────────────────
// Source: NoorBrain Self.ts dispositionsOf + seeded (commit
// eaaeec6), READ. COPIED derivation + seeded residual, ADAPTED
// trait mapping + world seed (see the suite header for both).
// Their traits are -1..1; our model's contract is TraitSteps
// -2..+2 per axis (traitStepsOf above), so x = step / 2 and
// n(x) = (x+1)/2 = (step+2)/4 — the linear map, exact, no
// invented numbers. All five axes map 1:1 by name (ambition,
// generosity, honesty, piety, sociability); none refused.
// The law: a disposition measures stance, it never replaces a
// decision — this function is PURE and READ-ONLY (six bounded
// numbers, no decision, no mutation); consumers are bound by it
// (NB-034 passes closeness/rank through untouched).
// The world seed: the live state carries NO stored world seed
// (the genesis seed is consumed at creation, never kept — adding
// a field to GameState would break OFF≡ON), so callers pass 0
// live and the residual is per-id only, stable across sessions.
// Research cited there: Roberts & DelVecchio 2000 (rank-order
// stability); Tett & Burnett 2003 (a disposition shows only
// where the situation activates it); Frederick et al. 2002
// (patience as time preference).

/** NB-032: a stable number in 0..1 from a person's id, the world
 *  seed and a salt — the source's `seeded` VERBATIM (same
 *  constants, same mixing). The same man is the same man in
 *  every session; a different salt is a different residual. */
export function seeded01(id: number, seed: number, salt: number): number {
  let a = (id * 0x9e3779b1 + seed * 0x85ebca6b + salt * 0xc2b2ae35) >>> 0;
  a ^= a >>> 15;
  a = Math.imul(a, 0x2545f491) >>> 0;
  a ^= a >>> 13;
  return (a >>> 8) / 0x1000000;
}

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);

/** NB-032: the six dispositions for a citizen's trait steps.
 *  The formulas are the source's dispositionsOf VERBATIM
 *  (weights, offsets and salts 11/23/37/41/53/67); each is moved
 *  from its trait-derived base by a seeded personal residual of
 *  at most 0.15, so two men with the same traits are still not
 *  the same man, and neither is a copy of his own trait value. */
export function dispositionsOf(
  steps: TraitSteps,
  citizenId: number,
  worldSeed = 0,
): Dispositions {
  const res = (salt: number) => (seeded01(citizenId, worldSeed, salt) - 0.5) * 0.3;
  const n = (x: number) => clamp01((x + 1) / 2);
  const a = steps.ambition / 2;
  const g = steps.generosity / 2;
  const h = steps.honesty / 2;
  const p = steps.piety / 2;
  const so = steps.sociability / 2;
  return {
    fear: clamp01(n(-a) * 0.5 + 0.25 + res(11)),
    greed: clamp01(n(-g) * 0.85 + 0.1 + res(23)),
    loyalty: clamp01(n(h) * 0.5 + n(p) * 0.35 + 0.1 + res(37)),
    pride: clamp01(n(a) * 0.8 + 0.1 + res(41)),
    patience: clamp01(0.5 + res(53) + n(p) * 0.1),
    anger: clamp01(0.5 + res(67) - n(so) * 0.15),
  };
}

// ── NB-034 (E9): disposition-scaled stance ───────────────────────
// Source: NoorBrain Self.ts stanceFor + Morals.ts fearOf (commit
// eaaeec6), READ. COPIED transform + fear function, ADAPTED base
// stance (see the suite header): our snapshot has no stance
// object, so urgency and need are BOTH the top need level / 100
// (the want is the same number, scaled differently), and base
// fear IS the listener's frighteningness — in their system the
// situation has a fear apart from the listener, in ours the
// situation IS the listener. Rank is the source's Stance.rank:
// "how senior the listener is to him" (Generator.ts) — a
// RELATIVE seniority, clamp01(listenerStanding - speakerStanding),
// not the speaker's own standing. Trust is our affinity score /
// 100; standings are our standingOf (CLASS_RANK / 4,
// modelWiring). Closeness and rank pass through untouched, so the
// NB-019/NB-027 length and register rules stay valid.
// "A disposition never replaces the situation, it scales it"
// (their design choice 2) — the law this transform enforces.
/** NB-034: fear of consequence — culture power distance x the
 *  listener's standing, eased by trust (-1..1). The source's
 *  Morals.fearOf VERBATIM, with TRUST_RELIEF 0.5 and
 *  u01(v) = (v+1)/2. */
export const TRUST_RELIEF = 0.5;
export function fearOf(powerDistance: number, listenerStanding: number, trust: number): number {
  const u01 = (v: number) => (v + 1) / 2;
  return clamp01(powerDistance * clamp01(listenerStanding) * (1 - TRUST_RELIEF * clamp01(u01(trust))));
}

/** NB-034: his state, as his dispositions make it. The source's
 *  stanceFor VERBATIM: fear is a product, not a replacement —
 *  how afraid he gets times how frightening this listener is to
 *  him. Patience calms the hurry; anger sharpens it. Nothing here
 *  changes the length law's shape — it reads the scaled urgency,
 *  so a patient man is not automatically a quiet one, only a less
 *  hurried one. */
export function stanceFor(
  d: Dispositions,
  base: SpeechStance,
  listenerStanding: number,
  trust: number,
): SpeechStance {
  const fright = fearOf(base.rank, listenerStanding, trust);
  return {
    urgency: clamp01(base.urgency * (1 - 0.35 * d.patience) * (1 + 0.3 * d.anger)),
    fear: clamp01(base.fear * (0.5 + d.fear) * (0.6 + 0.8 * fright)),
    closeness: base.closeness,
    rank: base.rank,
    need: clamp01(base.need * (0.7 + 0.5 * d.loyalty)),
  };
}

/** Extract the model's seed input from a live citizen. */
export function citizenSeedFromCitizen(citizen: Citizen, _totalMonths: number): CitizenSeedInput {
  return {
    citizenId: citizen.id,
    traits: citizen.traits,
    intelligence: citizen.attrs.intelligence,
    birthMonth: citizen.birthMonth,
    motherPriors: undefined,
    fatherPriors: undefined,
  };
}

/**
 * NB-010 (owner-approved partial link from the NoorBrain harvest,
 * 2026-12-05): LOSS AVERSION. A negative outcome moves the weight
 * LOSS_AVERSION× as far as the engine's own delta for an equal
 * positive outcome — citizens learn faster from losses than from
 * gains (Tversky & Kahneman's empirical loss/gain ratio, 2.25).
 * The constant is a م8 battery candidate: provisional, named, in
 * exactly one place (here). It lives ONLY in this adapter — the
 * fold's write path — so it exists solely inside the
 * citizenLearningEnabled path; flag OFF never reaches it. One real
 * event still counts as ONE evidence unit (the hook's +1 is
 * untouched); only the downward weight delta is scaled, with
 * round-half-away-from-zero so the integer law never weakens it.
 * Positive outcomes are never scaled. setLossAversion(1.0) is the
 * disable-arm: symmetric learning returns exactly.
 *
 * NB-050 (E17): the SCORING LAW this pull obeys — and every
 * future capped pull in this fold must obey. The cap is spent
 * INSIDE the existing terms, never above the result: the
 * multiplier scales the DELTA (the term, via scaleLossDelta),
 * it is never added as an absolute bonus to the stored weight
 * (the result). A cause that does not apply leaves NOTHING
 * (a zero outcome changes nothing at any multiplier); a capped
 * pull never decides a situation alone (with no outcome it
 * creates no prior and moves no weight). The source's two
 * measured failures are the warning: a zero term in a mean
 * moved 1,170/2,000 decisions, and an absolute bonus above
 * the result let desire decide alone.
 */
export const LOSS_AVERSION = 2.25;

/** NB-050 (E17): the ONE lawful way a capped pull touches a
 *  fold delta — scale the TERM, never add above the result.
 *  A loss delta is scaled by the multiplier (round-half-away-
 *  from-zero, the integer law); a zero delta stays zero (the
 *  pull needs a term to act on — it creates nothing); a
 *  non-negative delta passes through untouched (a capped pull
 *  never touches gains). Any future capped pull in this fold
 *  goes through a helper of this shape. */
export function scaleLossDelta(delta: number, multiplier: number): number {
  if (delta >= 0 || multiplier === 1) return delta;
  return -Math.round(-delta * multiplier);
}

let lossAversionMultiplier = LOSS_AVERSION;

/** The live loss-aversion multiplier (LOSS_AVERSION by default). */
export function lossAversion(): number {
  return lossAversionMultiplier;
}

/** Set the loss-aversion multiplier (the م8 battery and tests use
 *  this; 1.0 = the disable-arm). Non-finite or negative input
 *  restores the named constant; the value is clamped to [0, 10]. */
export function setLossAversion(multiplier: number): void {
  lossAversionMultiplier =
    typeof multiplier === 'number' && Number.isFinite(multiplier) && multiplier >= 0
      ? Math.min(10, multiplier)
      : LOSS_AVERSION;
}

/**
 * Apply one real outcome THROUGH the hook (priors.applyPriorEvidence
 * is the only live write path for Citizen.priors). The adapter
 * computes the engine's target weight for the context and passes
 * the DELTA to the hook, so the hook's evidence +1 matches the
 * engine's evidence +1 exactly. NB-010: when the outcome is
 * negative and the engine's delta moves the weight DOWN, the delta
 * is scaled by the loss-aversion multiplier before it reaches the
 * hook (the hook still clamps the resulting weight to the shared
 * ±PRIOR_WEIGHT_LIMIT, so no model invariant can be breached).
 *
 * KNOWN EXTENSION POINT (recorded honestly, for the Chain-5 link
 * job — NOT a parallel path): the engine's monthly DECAY cannot be
 * expressed through the hook, because the hook counts every call
 * as fresh evidence. The link job must extend the hook with a
 * decay entry point; until then this adapter covers outcome
 * evidence only, and decay lives in the sandbox engine.
 */
export function hookApplyOutcome(
  citizen: Citizen,
  contextKey: string,
  outcome: number,
  month: number,
  ageYears: number
): Citizen {
  const stage = ageStageFor(ageYears);
  const tier = outcomeTier(outcome);
  if (tier === 0 || stage === 'infant') return citizen;
  const target = applyOutcomeToPriors(
    citizen.priors ?? {},
    contextKey,
    outcome,
    month,
    stage,
    citizen.attrs.intelligence
  );
  const targetEntry = target[contextKey];
  if (!targetEntry) return citizen; // map full / refused — the hook would refuse too
  const before = getPrior(citizen, contextKey);
  let delta = targetEntry.weight - (before?.weight ?? 0);
  // NB-010 + NB-050 (E17): a loss that moves the weight down
  // weighs more — spent INSIDE the term, through the one lawful
  // helper (scaleLossDelta). The multiplier scales the delta;
  // it never adds a bonus above the result, and a zero delta
  // stays zero at any multiplier (see the scoring law on
  // LOSS_AVERSION above).
  if (outcome < 0 && delta < 0 && lossAversionMultiplier !== 1) {
    delta = scaleLossDelta(delta, lossAversionMultiplier);
  }
  // Even a zero weight-delta is one real evidence unit: the hook
  // still counts it, exactly like the engine does.
  return applyPriorEvidence(citizen, contextKey, delta, month);
}

/** Read a learned weight through the hook (never Citizen.priors
 *  directly — the gate test fs-scans for exactly that). */
export function hookPriorWeight(citizen: Citizen, contextKey: string): number {
  return priorWeight(citizen, contextKey);
}

/** The citizen's strongest learned priors (Chain-5 E5: the speaker
 *  snapshot's D1 view) — |weight| descending, context key ascending
 *  on ties, at most `limit` entries. The context KEYS are enumerated
 *  here, on the model's sanctioned surface (the same module whose
 *  hookApplyOutcome already reads the map's shape); every VALUE is
 *  read back through the hook (getPrior), so no caller ever touches
 *  Citizen.priors itself. */
export function strongestPriorsOf(
  citizen: Citizen,
  limit: number,
): { contextKey: string; weight: number; evidence: number }[] {
  const map = citizen.priors ?? {};
  const out: { contextKey: string; weight: number; evidence: number }[] = [];
  for (const contextKey of Object.keys(map)) {
    const entry = getPrior(citizen, contextKey);
    if (entry) out.push({ contextKey, weight: entry.weight, evidence: entry.evidence });
  }
  out.sort(
    (a, b) =>
      Math.abs(b.weight) - Math.abs(a.weight) ||
      (a.contextKey < b.contextKey ? -1 : a.contextKey > b.contextKey ? 1 : 0),
  );
  return out.slice(0, Math.max(0, Math.trunc(limit) || 0));
}

/** The snapshot's STRONG priors (the selectTopic bar: |weight|
 *  ≥ 40, evidence ≥ 4), in selectTopic order (|weight| desc,
 *  contextKey asc — the same order strongestPriorsOf builds, so
 *  [0] is the topic the generator would choose). The SANCTIONED
 *  surface for gate code that reads a snapshot's priors: the
 *  fs-gate law (priors-test GATE) forbids modelWiring.ts from
 *  spelling `.priors` — the NB-013/NB-022 gate code reads priors
 *  only through this helper. */
export function strongPriorsOfSnapshot(
  sp: SpeakerSnapshot
): readonly { contextKey: string; weight: number; evidence: number }[] {
  return [...sp.priors]
    .filter((p) => Math.abs(p.weight) >= 40 && p.evidence >= 4)
    .sort(
      (a, b) =>
        Math.abs(b.weight) - Math.abs(a.weight) ||
        (a.contextKey < b.contextKey ? -1 : a.contextKey > b.contextKey ? 1 : 0)
    );
}

/** The step the engine WOULD take for the citizen's next evidence
 *  in a context — exposed so calibration can log the model's own
 *  expectations against the hook's behaviour. */
export function hookExpectedStep(citizen: Citizen, contextKey: string, ageYears: number): number {
  const entry = getPrior(citizen, contextKey);
  return learningStep(entry?.evidence ?? 0, ageStageFor(ageYears), citizen.attrs.intelligence);
}

/** Build a DecisionRecord from an evaluation and append it through
 *  the SINGLE write point (priors.appendDecisionLog). The record's
 *  action is the chosen context key; its factors are the chosen
 *  candidate's real top-2 — the «لماذا؟» audit trail. */
export function hookRecordDecision(
  log: readonly DecisionRecord[],
  citizenId: number,
  month: number,
  evaluation: DecisionEvaluation,
  outcome: number
): DecisionRecord[] {
  const record: DecisionRecord = {
    citizenId,
    month,
    action: evaluation.chosen.contextKey,
    factors: evaluation.topFactors,
    outcome,
  };
  return appendDecisionLog(log, record);
}

/** Record one unit of culture evidence through the hook (vector
 *  cache + ledger move together; NO-OP under calibration). */
export function hookRecordCulture(
  vector: CultureVector,
  ledger: CultureEvidenceLedger,
  dim: string,
  delta: number,
  month: number
): { vector: CultureVector; ledger: CultureEvidenceLedger } {
  return recordCultureEvidence(vector, ledger, dim, delta, month);
}

/** The Q4 gate function through the hook: rebuild the culture
 *  vector from its evidence ledger alone. */
export function hookRebuildCulture(ledger: CultureEvidenceLedger): CultureVector {
  return rebuildCultureFromEvidence(ledger);
}

export function hookCultureValue(vector: CultureVector, dim: string): number {
  return cultureValue(vector, dim);
}

/** The calibration switch (hook 5): with learning disabled, the
 *  SAME seed runs the «متعلِّم × عشوائي» comparison — prior
 *  evidence application and culture recording become no-ops in the
 *  live hooks, mirroring the sandbox battery's baseline design. */
export function hookSetCalibrationLearning(enabled: boolean): void {
  setLearningEnabled(enabled);
}

/** Project a sandbox model state's priors onto a live citizen
 *  shape for contract comparison (test-only helper): returns the
 *  CitizenPriors the state carries, unchanged. */
export function priorsOfState(state: CitizenModelState) {
  return state.priors;
}
