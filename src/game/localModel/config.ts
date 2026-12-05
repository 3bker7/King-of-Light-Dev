// ── Local internal model (sandbox/ai-local-model) ──────────────────
// THE single place every tunable of the model lives (mission 1: the
// Q2 evidence threshold is explicit and configurable HERE, nowhere
// else). All values are integers by design — the model speaks the
// same integer arithmetic as the planted hooks (priors.ts), so a
// sandbox state and a live state can never drift apart in rounding.

export const MODEL_CONFIG = {
  /** Model definition version — stamped into every instantiated
   *  state so a future definition can refuse a foreign state. */
  version: 1,

  // ── Q2 trait umbrella (AI Engineer ruling, B36) ──
  /** Evidence units at which a learned prior MAY flip a concrete
   *  decision against the trait-preferred candidate. Below this,
   *  a prior may nudge scores but can NEVER change the winner
   *  (enforced structurally in engine.scoreCandidates). The
   *  philosopher's condition on Q2: this number is recorded in
   *  AI-LOG when fixed, and reviewed after the first generational
   *  measurement. */
  evidenceFlipThreshold: 8,
  /** Hard bound of any prior weight — mirrors priors.ts
   *  PRIOR_WEIGHT_LIMIT so engine state is hook-compatible. */
  priorWeightLimit: 100,
  /** Max learned contexts per citizen — mirrors MAX_PRIOR_CONTEXTS.
   *  A full map refuses NEW contexts; learned ones are never
   *  evicted (same law as the hook). */
  maxContexts: 24,

  // ── Learning update (D1: an evidence counter, not a magic number) ──
  /** Weight step of the first evidence unit for a tier-1 outcome. */
  baseStep: 12,
  /** Plasticity hardening: step(n) = baseStep * H / (H + n),
   *  floored at 1 — a prior with twenty evidence units hardens,
   *  exactly as the committee's D1 demands. Never reaches 0:
   *  a citizen can always still learn, just slowly. */
  hardeningEvidence: 12,
  /** Outcome magnitude tiers: |outcome| <=5 → tier 1, <=15 → 2,
   *  else 3. The signed tier multiplies the step. */
  outcomeTierBounds: [5, 15] as readonly number[],
  /** Age-stage step multipliers (committee growth stages):
   *  infant (0–3) writes NO evidence of his own; curious (4–13)
   *  moves fast with low confidence; adult rate is driven by the
   *  learning stat; elder writes slower but bequeaths heavier. */
  curiousStepMultiplier: 2,
  elderStepPermille: 500,
  elderAgeYears: 65,
  curiousUntilYears: 13,
  infantUntilYears: 3,
  /** Learning-stat factor: intelligence (0–100 bell) / 50,
   *  clamped to [0.5, 2] and applied in permille integer math. */
  learningStatDivisor: 50,
  learningFactorMinPermille: 500,
  learningFactorMaxPermille: 2000,
  /** Bequest weight of an elder's priors in a child's family
   *  blend, relative to a parent of adult age (permille). */
  elderBequestPermille: 1500,

  // ── Decay (D1: a prior that is never re-tested fades) ──
  /** Months a prior may sit untouched before decay starts. */
  decayGraceMonths: 3,
  /** Weight points a stale prior moves toward 0 per stale month.
   *  Decay never crosses zero and never touches the evidence
   *  count — history is not erased, conviction fades. */
  decayPerMonth: 1,

  // ── D3 family blend ──
  /** A newborn's inherited weight is shrunk to this permille of
   *  the parents' evidence-weighted mean — the family gives a
   *  beginning, not a destiny (committee D3). */
  familyShrinkPermille: 500,
  /** A newborn's inherited evidence is capped low: he has not
   *  lived any of it himself. */
  familyEvidenceCap: 3,
  /** Culture bias enters a newborn's blend at this permille of
   *  the kingdom culture value for the matching dimension. */
  cultureBlendPermille: 250,

  // ── D5 knowledge ──
  knowledgeCap: 24,
  /** Hearsay teaches at this permille of the direct-experience
   *  step — second-hand evidence is weaker evidence (D1/D5). */
  hearsayStepPermille: 500,

  // ── D6 person opinions ──
  /** Gossip moves an opinion by at most this much (committee:
   *  the conversation plan's ±2 law). */
  hearsayOpinionCap: 2,
  opinionLimit: 100,

  // ── Cycle 1 (B49): gossip weight by the speaker's social skill ──
  // (The cycle's other half — trait-scaling the hardening curve's
  // evidence — was measured and REVERTED on its numbers; see the
  // charter's cycle log. It is not kept here as a dead switch.)
  /** The speaker's social skill (attrs.social, 0–100) weights a
   *  gossip delta AFTER the ±2 cap has been applied: the factor
   *  is skill / divisor, clamped to [min, max] permille. */
  gossipSocialDivisor: 50,
  gossipSocialFactorMinPermille: 500,
  gossipSocialFactorMaxPermille: 1500,
  /** Omitting the speaker's skill means this neutral value —
   *  factor exactly 1000, i.e. Cycle-0 behaviour bit-for-bit. */
  gossipSocialNeutralSkill: 50,
  // ── Cycle 4 (B49): density-gated change-point shed ──
  // (Cycle 3 built the shed — 25% of |weight| toward zero on a
  // tier-2/3 contradicting outcome — and REJECTED it on its numbers:
  // the drift gain was real but the static margin fell on one seed,
  // because the tier gate leaks noise: a −4-quality context emits
  // tier-3 contradictions from ±8 noise alone, so the shed punished
  // convictions built on small real outcomes. Cycle 4 gates the
  // SAME shed on conviction DENSITY: only a prior at/above the Q2
  // evidence threshold can be "stale" — a young prior cannot be
  // stale by definition, and under Q2 it cannot even flip a
  // decision yet. If this variant is rejected, remove this whole
  // block with it — no dead switch, per the Cycle-1 rule.)
  /** Fraction of |weight| shed toward zero on a qualifying
   *  contradiction (permille). Evidence is never shed — history
   *  is not erased, conviction is what fades. */
  staleShedPermille: 250,
  /** Only tier-2/3 contradictions qualify as change-point
   *  signals; tier 1 is noise on near-zero quality. */
  staleShedMinTier: 2,
  /** Minimum PRE-outcome evidence for the shed to fire. Tied to
   *  the Q2 threshold by construction (pinned by an engine test). */
  staleShedMinEvidence: 8,
  // ── Cycle 5 (B49): density-proportional change-point shed ──
  // (Cycle 4 proved the density GATE — only a mature prior can be
  // "stale" — and kept the shed at a flat 250 permille. This cycle
  // makes the shed MAGNITUDE proportional to conviction density
  // instead of flat: 250 at the gate (evidence 8 — Cycle-4
  // behaviour exactly), ramping linearly to 500 at evidence >= 20.
  // The gate stays — the binary threshold is the on/off, the
  // magnitude is the proportional part. Rationale: a strong
  // contradiction against a CONFIDENT belief is the strongest
  // change-point evidence (McGuire et al. 2014: change-point
  // probability rises with accumulated knowledge about volatility;
  // Nassar et al. 2010: an outcome's influence depends on error
  // size AND the number of similar outcomes previously
  // experienced) — and a dense prior gets only ~1.7 contradicting
  // visits per 20-month epoch, so each firing must count more.
  // If this variant is rejected, remove this whole block with it —
  // no dead switch, per the Cycle-1 rule.)
  /** Shed fraction at deep conviction (permille) — reached once
   *  evidence is staleShedMinEvidence + staleShedRampEvidence. */
  staleShedMaxPermille: 500,
  /** Evidence span over which the shed ramps from
   *  staleShedPermille (at staleShedMinEvidence) to
   *  staleShedMaxPermille. */
  staleShedRampEvidence: 12,
  // ── Cycle 8 (B49): wage-pressure world representation (m4) ──
  // (m4 merged to main 381b369: a monthly labor-market signal on
  // a 3-month loop. The model must REPRESENT it to speak
  // truthfully about wages: until now the wage signal was hidden
  // state — inferable only from outcomes, i.e. a POMDP for the
  // learner (Sutton & Barto: the state must contain everything
  // relevant about the past; Kaelbling et al. 1998: hidden state
  // forces slow state estimation; Singh, Jaakkola & Jordan 1994:
  // learning without state estimation in POMDPs is slow and
  // theoretically inadequate). This cycle makes it OBSERVED: the
  // live signal is read into the decision as a base component, in
  // outcome units, 1:1 — a world reading, not a learned
  // conviction, so it sits OUTSIDE the Q2 umbrella (like `need`).
  // If this variant is rejected, remove this whole block with it —
  // no dead switch, per the Cycle-1 rule.)
  /** Months per wage-pressure loop (m4's 3-month loop). */
  wagePressureLoopMonths: 3,
  /** The live wage-pressure signal ranges in [-range, +range]. */
  wagePressureRange: 12,
  /** Weight of the live wage signal in a craft candidate's score
   *  (permille; 1000 = the signal enters 1:1, in outcome units). */
  wageViewWeightPermille: 1000,
} as const;

export type ModelConfig = typeof MODEL_CONFIG;
