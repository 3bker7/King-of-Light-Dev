// ── The learning engine (sandbox/ai-local-model, missions 1+2+6) ───
// Pure integer functions. No Math.random, no Date, no I/O: the same
// inputs always produce the same state, so offline replay stays
// bit-for-bit INCLUDING learning (committee §4, demand 4).
//
// The laws this file exists to enforce:
//  - D1: a prior is an EVIDENCE COUNTER {weight, evidence,
//    lastMonth} — never a bare weight (AI Engineer ruling, B36).
//  - Q2: a trait is identity and is NEVER written here. A prior
//    works INSIDE the trait umbrella: below the evidence threshold
//    it can nudge a score but structurally cannot change the
//    winner; at or above the threshold it may flip ONE concrete
//    decision. Both halves are proven by tests, not by comment.
//  - Learning reads ONLY real outcomes (from the decision log's
//    outcome field) — never another citizen's private state except
//    through the hearsay paths of D5/D6, at reduced strength.

import { hashSeedString } from '../rng';
import type { CitizenPriors, PriorEntry } from '../types';
import { MODEL_CONFIG as CFG } from './config';
import type { CandidateInput } from './snapshots';

// ── The per-citizen model state (D1 + D5 + D6 in one value) ───────

export interface KnowledgeRecord {
  /** Stable key of the fact, e.g. 'job:12:baker' (citizen 12 works
   *  as a baker — as it was when learned; it may have gone stale). */
  factKey: string;
  sourceKind: 'seen' | 'heard';
  /** The citizen who told him, when heard; null when seen. */
  sourceId: number | null;
  monthLearned: number;
  /** null = never checked since; true/false once reality answered. */
  verified: boolean | null;
}

export interface CitizenModelState {
  citizenId: number;
  /** D1 — context key -> evidence counter. */
  priors: CitizenPriors;
  /** D5 — who-knows-what, capped, oldest unverified fall first. */
  knowledge: KnowledgeRecord[];
  /** D6 — personId -> opinion counter (PriorEntry shape: weight is
   *  the opinion score, evidence is how much backs it). */
  opinions: Record<number, PriorEntry>;
}

export function createEmptyModelState(citizenId: number): CitizenModelState {
  return { citizenId, priors: {}, knowledge: [], opinions: {} };
}

// ── Age stages + learning step (committee growth stages) ──────────

export type AgeStage = 'infant' | 'curious' | 'adult' | 'elder';

export function ageStageFor(ageYears: number): AgeStage {
  if (ageYears <= CFG.infantUntilYears) return 'infant';
  if (ageYears <= CFG.curiousUntilYears) return 'curious';
  if (ageYears >= CFG.elderAgeYears) return 'elder';
  return 'adult';
}

function clampInt(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, Math.trunc(v) || 0));
}

/** Plasticity at evidence n: baseStep * H / (H + n), floored at 1.
 *  This is the hardening curve — the reason a twenty-evidence prior
 *  barely moves on one new outcome while a fresh one swings. */
export function plasticityStep(evidence: number): number {
  const n = Math.max(0, Math.trunc(evidence) || 0);
  return Math.max(
    1,
    Math.round((CFG.baseStep * CFG.hardeningEvidence) / (CFG.hardeningEvidence + n))
  );
}

/** The full step for one tier-1 evidence unit, with the age stage
 *  and the learning stat applied in integer permille math.
 *  Infant = 0: a child under 4 writes no evidence of his own.
 *  NOTE (Cycle 1, B49): trait-scaling the evidence the hardening
 *  curve reads was designed, built and MEASURED in Cycle 1 — and
 *  REVERTED on its numbers (headline margin fell on both battery
 *  seeds; see the charter's cycle log). Cycle 2 tested the
 *  ASYMMETRIC half (only above-neutral intelligence stays plastic
 *  longer) against a drifting-quality battery — and REVERTED it too
 *  on its numbers (static margin fell on both seeds, drifting gain
 *  ~nil on seed 1; see the charter). This function is exactly the
 *  Cycle-0 form. Do not reintroduce trait-scaled evidence without
 *  a new cycle's pre-declared verdict rule. */
export function learningStep(evidence: number, stage: AgeStage, intelligence: number): number {
  if (stage === 'infant') return 0;
  const base = plasticityStep(evidence);
  if (stage === 'curious') return base * CFG.curiousStepMultiplier;
  if (stage === 'elder') return Math.max(1, Math.round((base * CFG.elderStepPermille) / 1000));
  const factorPermille = clampInt(
    Math.round((clampInt(intelligence, 0, 100) * 1000) / CFG.learningStatDivisor),
    CFG.learningFactorMinPermille,
    CFG.learningFactorMaxPermille
  );
  return Math.max(1, Math.round((base * factorPermille) / 1000));
}

/** Signed magnitude tier of a decision outcome: 0 for a null
 *  outcome, ±1/±2/±3 by the config bounds. */
export function outcomeTier(outcome: number): number {
  const o = Math.trunc(outcome) || 0;
  if (o === 0) return 0;
  const a = Math.abs(o);
  const tier = a <= CFG.outcomeTierBounds[0] ? 1 : a <= CFG.outcomeTierBounds[1] ? 2 : 3;
  return o > 0 ? tier : -tier;
}

/** Change-point shed fraction (permille) for a contradicted prior
 *  of PRE-outcome evidence n (Cycle 5, B49): flat Cycle-4 250 at
 *  the density gate, ramping linearly to staleShedMaxPermille once
 *  the conviction is deep (evidence >= min + ramp span). A strong
 *  contradiction against a confident belief is the strongest
 *  change-point evidence — so the shed grows with the density of
 *  the belief it discounts. Pure integer math, no RNG; clamped to
 *  [staleShedPermille, staleShedMaxPermille] so the helper is total
 *  even where the density gate never lets it fire. */
export function staleShedPermilleFor(evidence: number): number {
  const n = Math.max(0, Math.trunc(evidence) || 0);
  const span = Math.max(1, CFG.staleShedRampEvidence);
  const ramp = clampInt(Math.round(((n - CFG.staleShedMinEvidence) * 1000) / span), 0, 1000);
  return (
    CFG.staleShedPermille +
    Math.round(((CFG.staleShedMaxPermille - CFG.staleShedPermille) * ramp) / 1000)
  );
}

// ── D1: applying outcome evidence ──────────────────────────────────

/**
 * Apply ONE real outcome to the prior of ONE context. Returns a
 * NEW priors map (the input is never mutated). A null outcome or
 * an infant stage changes nothing and returns the input as-is.
 * A brand-new context is refused when the map is full (the hook's
 * law: learned contexts are never evicted to make room).
 */
export function applyOutcomeToPriors(
  priors: CitizenPriors,
  contextKey: string,
  outcome: number,
  month: number,
  stage: AgeStage,
  intelligence: number
): CitizenPriors {
  const tier = outcomeTier(outcome);
  if (tier === 0 || stage === 'infant') return priors;
  const key = typeof contextKey === 'string' ? contextKey.slice(0, 40) : '';
  if (key.length === 0) return priors;
  const existing = priors[key];
  if (!existing && Object.keys(priors).length >= CFG.maxContexts) return priors;
  const step = learningStep(existing?.evidence ?? 0, stage, intelligence) * Math.abs(tier);
  const delta = tier > 0 ? step : -step;
  const next: CitizenPriors = { ...priors };
  // Cycle 4 (B49): density-gated change-point shed. After the
  // normal step, a STRONG outcome that contradicts a MATURE
  // conviction sheds a density-proportional fraction of |weight|
  // toward zero (Cycle 5: 25% at the gate, 50% once the conviction
  // is deep — staleShedPermilleFor) — the world moved, so the old
  // conviction is discounted fast. Gated on density (evidence >=
  // a young prior cannot be "stale" by definition, which is what
  // Cycle 3's ungated shed got wrong (it shed convictions built
  // on small real outcomes, fed by tier-3 noise from ±8 outcomes
  // on low-quality contexts). The shed moves toward zero only —
  // it never crosses zero and never flips a prior by itself (the
  // normal step is the only flipper). Evidence still +1: the
  // outcome happened and counts, whatever the conviction did.
  // Cycle 5 (B49): the shed fraction is density-proportional —
  // staleShedPermilleFor(pre-outcome evidence): 250 at the gate,
  // 500 once the conviction is deep. The gate itself is unchanged.
  let weight = clampInt((existing?.weight ?? 0) + delta, -CFG.priorWeightLimit, CFG.priorWeightLimit);
  const contradicts =
    existing !== undefined &&
    existing.weight !== 0 &&
    ((tier > 0 && existing.weight < 0) || (tier < 0 && existing.weight > 0));
  if (
    contradicts &&
    Math.abs(tier) >= CFG.staleShedMinTier &&
    (existing?.evidence ?? 0) >= CFG.staleShedMinEvidence
  ) {
    const shed = Math.round(
      (Math.abs(weight) * staleShedPermilleFor(existing?.evidence ?? 0)) / 1000
    );
    weight = weight - Math.sign(weight) * Math.min(shed, Math.abs(weight));
  }
  next[key] = {
    weight,
    evidence: (existing?.evidence ?? 0) + 1,
    lastMonth: Math.max(0, Math.trunc(month) || 0),
  };
  return next;
}

/** Hearsay teaches the same context at reduced strength (D5's law
 *  applied to D1): the evidence counts, the step is halved. */
export function applyHearsayToPriors(
  priors: CitizenPriors,
  contextKey: string,
  outcome: number,
  month: number,
  stage: AgeStage,
  intelligence: number
): CitizenPriors {
  const tier = outcomeTier(outcome);
  if (tier === 0 || stage === 'infant') return priors;
  const key = typeof contextKey === 'string' ? contextKey.slice(0, 40) : '';
  if (key.length === 0) return priors;
  const existing = priors[key];
  if (!existing && Object.keys(priors).length >= CFG.maxContexts) return priors;
  const full = learningStep(existing?.evidence ?? 0, stage, intelligence);
  const step = Math.max(1, Math.round((full * CFG.hearsayStepPermille) / 1000)) * Math.abs(tier);
  const delta = tier > 0 ? step : -step;
  const next: CitizenPriors = { ...priors };
  next[key] = {
    weight: clampInt((existing?.weight ?? 0) + delta, -CFG.priorWeightLimit, CFG.priorWeightLimit),
    evidence: (existing?.evidence ?? 0) + 1,
    lastMonth: Math.max(0, Math.trunc(month) || 0),
  };
  return next;
}

/**
 * Monthly decay fold: every prior untouched for longer than the
 * grace window fades toward 0 by decayPerMonth per stale month.
 * Evidence is NEVER decayed — the citizen still lived those
 * experiences; only the conviction fades. Never crosses zero.
 */
export function decayPriors(priors: CitizenPriors, currentMonth: number): CitizenPriors {
  const now = Math.max(0, Math.trunc(currentMonth) || 0);
  let changed = false;
  const next: CitizenPriors = {};
  for (const [key, e] of Object.entries(priors)) {
    const stale = now - e.lastMonth - CFG.decayGraceMonths;
    if (stale > 0 && e.weight !== 0) {
      const fade = Math.min(Math.abs(e.weight), stale * CFG.decayPerMonth);
      if (fade > 0) {
        next[key] = { ...e, weight: e.weight - Math.sign(e.weight) * fade };
        changed = true;
        continue;
      }
    }
    next[key] = e;
  }
  return changed ? next : priors;
}

// ── Mission 6: the decision layer (B12 utility decisions) ─────────

export interface ScoredCandidate {
  contextKey: string;
  /** Score WITHOUT the learned prior — the trait-side truth. */
  baseScore: number;
  /** The prior's contribution AFTER the umbrella clamp. */
  priorContribution: number;
  /** The raw learned weight before clamping (for audit/«لماذا»). */
  priorRawWeight: number;
  priorEvidence: number;
  totalScore: number;
  components: { key: string; weight: number }[];
}

export interface DecisionEvaluation {
  ranked: ScoredCandidate[];
  chosen: ScoredCandidate;
  /** Winner if priors did not exist — the trait-preferred choice. */
  baseWinnerKey: string;
  flip: {
    flipped: boolean;
    /** 'overrule' = a dense prior lifted another candidate over the
     *  trait favourite; 'self-demotion' = the favourite's own dense
     *  negative prior sank it; null when nothing flipped. */
    kind: 'overrule' | 'self-demotion' | null;
    byContextKey: string | null;
    evidence: number;
  };
  /** Top-2 deciding factors of the CHOSEN candidate, by absolute
   *  contribution — DecisionRecord.factors shape, the raw material
   *  of the «لماذا؟» line. */
  topFactors: { key: string; weight: number }[];
}

function baseOf(c: CandidateInput): number {
  return (
    clampInt(c.need, -100, 100) +
    clampInt(c.trait, -100, 100) +
    clampInt(c.mood, -100, 100) +
    clampInt(c.memory, -100, 100) +
    clampInt(c.relationship, -100, 100) +
    clampInt(c.goal, -100, 100) +
    // Cycle 8: the live wage signal is a world reading, scored
    // 1:1 in the base (absent = 0 = Cycle-5 behaviour exactly).
    clampInt(c.wage ?? 0, -100, 100)
  );
}

/** Deterministic tie-break: the smaller FNV hash of
 *  "citizenId:contextKey" wins. Stable across engines and runs —
 *  diversification WITHOUT randomness (B12's «تنويع بسيط»). */
function tieHash(citizenId: number, contextKey: string): number {
  return hashSeedString(`${citizenId}:${contextKey}`);
}

function pickWinner(scored: ScoredCandidate[], citizenId: number, byTotal: boolean): ScoredCandidate {
  let best = scored[0];
  for (const s of scored.slice(1)) {
    const sv = byTotal ? s.totalScore : s.baseScore;
    const bv = byTotal ? best.totalScore : best.baseScore;
    if (sv > bv || (sv === bv && tieHash(citizenId, s.contextKey) < tieHash(citizenId, best.contextKey))) {
      best = s;
    }
  }
  return best;
}

/**
 * Score every candidate and choose — with the Q2 umbrella enforced
 * STRUCTURALLY: a below-threshold prior's contribution is clamped
 * so it cannot change the winner in either direction (a weak prior
 * on a challenger is annulled before it could cross the leader; a
 * weak negative prior on the leader is annulled before it could
 * sink it). At/above the threshold the full learned weight speaks
 * and a flip is possible — and is REPORTED, never hidden.
 */
export function scoreCandidates(
  state: CitizenModelState,
  candidates: readonly CandidateInput[],
  citizenId: number
): DecisionEvaluation | null {
  if (candidates.length === 0) return null;
  const threshold = CFG.evidenceFlipThreshold;

  const prelim: ScoredCandidate[] = candidates.map((c) => {
    const entry = state.priors[c.contextKey];
    const components = [
      { key: 'need', weight: clampInt(c.need, -100, 100) },
      { key: 'trait', weight: clampInt(c.trait, -100, 100) },
      { key: 'mood', weight: clampInt(c.mood, -100, 100) },
      { key: 'memory', weight: clampInt(c.memory, -100, 100) },
      { key: 'relationship', weight: clampInt(c.relationship, -100, 100) },
      { key: 'goal', weight: clampInt(c.goal, -100, 100) },
      // Cycle 8: the wage component appears ONLY when the caller
      // passed a live signal — absent means no wage dimension,
      // and the components array is Cycle-5-identical.
      ...(c.wage !== undefined
        ? [{ key: 'wage', weight: clampInt(c.wage, -100, 100) }]
        : []),
    ];
    return {
      contextKey: c.contextKey,
      baseScore: baseOf(c),
      priorContribution: 0,
      priorRawWeight: entry?.weight ?? 0,
      priorEvidence: entry?.evidence ?? 0,
      totalScore: 0,
      components,
    };
  });

  const baseWinner = pickWinner(prelim, citizenId, false);
  const secondBase = prelim
    .filter((s) => s.contextKey !== baseWinner.contextKey)
    .reduce((m, s) => Math.max(m, s.baseScore), Number.NEGATIVE_INFINITY);

  for (const s of prelim) {
    const raw = s.priorRawWeight;
    if (raw === 0) {
      s.priorContribution = 0;
    } else if (s.priorEvidence >= threshold) {
      s.priorContribution = raw; // dense evidence: the prior speaks fully
    } else if (s.contextKey !== baseWinner.contextKey) {
      // Weak prior on a challenger: may narrow the gap, never cross it.
      if (raw > 0) {
        const cap = Math.max(0, baseWinner.baseScore - s.baseScore - 1);
        s.priorContribution = Math.min(raw, cap);
      } else {
        s.priorContribution = raw; // sinking itself changes no winner
      }
    } else {
      // Weak prior on the leader itself: a weak NEGATIVE may narrow
      // its lead, never sink it below the runner-up.
      if (raw < 0 && Number.isFinite(secondBase)) {
        const floor = secondBase - s.baseScore + 1;
        s.priorContribution = floor >= 0 ? 0 : Math.max(raw, floor);
      } else {
        s.priorContribution = raw;
      }
    }
    s.totalScore = s.baseScore + s.priorContribution;
    s.components = [...s.components, { key: 'prior', weight: s.priorContribution }];
  }

  const chosen = pickWinner(prelim, citizenId, true);
  const ranked = [...prelim].sort(
    (a, b) =>
      b.totalScore - a.totalScore ||
      tieHash(citizenId, a.contextKey) - tieHash(citizenId, b.contextKey)
  );

  let flip: DecisionEvaluation['flip'] = { flipped: false, kind: null, byContextKey: null, evidence: 0 };
  if (chosen.contextKey !== baseWinner.contextKey) {
    if (chosen.priorEvidence >= threshold && chosen.priorContribution > 0) {
      flip = { flipped: true, kind: 'overrule', byContextKey: chosen.contextKey, evidence: chosen.priorEvidence };
    } else {
      flip = {
        flipped: true,
        kind: 'self-demotion',
        byContextKey: baseWinner.contextKey,
        evidence: baseWinner.priorEvidence,
      };
    }
  }

  const topFactors = [...chosen.components]
    .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
    .slice(0, 2)
    .map((f) => ({ key: f.key, weight: f.weight }));

  return { ranked, chosen, baseWinnerKey: baseWinner.contextKey, flip, topFactors };
}

const FACTOR_LABELS_AR: Record<string, string> = {
  need: 'حاجته',
  trait: 'طبعه',
  mood: 'مزاجه',
  memory: 'ذكرياته',
  relationship: 'علاقاته',
  goal: 'هدفه في الحياة',
  prior: 'خبرته المتعلمة',
  wage: 'ضغط الأجور',
};

/** The «لماذا؟» extraction (mission 6): a readable Arabic reason
 *  built ONLY from the evaluation's real top factors — if a factor
 *  is not in the evaluation, it cannot appear in the sentence. */
export function whyLineAr(evaluation: DecisionEvaluation, actionLabelAr: string): string {
  const parts = evaluation.topFactors.map(
    (f) => `${FACTOR_LABELS_AR[f.key] ?? f.key} (${f.weight > 0 ? '+' : ''}${f.weight})`
  );
  const flipNote =
    evaluation.flip.kind === 'overrule'
      ? ' — خبرته غلبت طبعه هنا بأدلة كثيفة'
      : evaluation.flip.kind === 'self-demotion'
        ? ' — خبرته السيئة في اختياره الطبعي أبعدته عنه'
        : '';
  return `اختار ${actionLabelAr} لأن أثقل سببين: ${parts.join(' و')}${flipNote}`;
}

// ── D3: family blend (a beginning, not a destiny) ─────────────────

function blendOne(
  m: { weight: number; evidence: number } | undefined,
  f: { weight: number; evidence: number } | undefined,
  elderBoost: boolean
): PriorEntry | null {
  if (!m && !f) return null;
  const boost = elderBoost ? CFG.elderBequestPermille / 1000 : 1;
  const wm = (m?.weight ?? 0) * (m?.evidence ?? 0);
  const wf = (f?.weight ?? 0) * (f?.evidence ?? 0);
  const totalEvidence = (m?.evidence ?? 0) + (f?.evidence ?? 0);
  if (totalEvidence <= 0) return null;
  const mean = (wm + wf) / totalEvidence;
  return {
    weight: clampInt(
      Math.round(mean * (CFG.familyShrinkPermille / 1000) * boost),
      -CFG.priorWeightLimit,
      CFG.priorWeightLimit
    ),
    evidence: Math.min(CFG.familyEvidenceCap, Math.max(1, Math.round(totalEvidence / 4))),
    lastMonth: 0,
  };
}

/**
 * A newborn's starting priors: the evidence-weighted blend of both
 * parents' priors, shrunk by the family factor, plus the kingdom
 * culture bias at its small permille. Deterministic in its inputs.
 * `elderParent` raises the bequest weight of an elder parent's
 * priors (committee: wisdom is inherited heavier than practised).
 */
export function blendFamilyPriors(
  mother: CitizenPriors | undefined,
  father: CitizenPriors | undefined,
  cultureBias?: Readonly<Record<string, number>>,
  elderParent: 'mother' | 'father' | 'both' | 'none' = 'none',
  birthMonth = 0
): CitizenPriors {
  const out: CitizenPriors = {};
  const keys = new Set<string>([
    ...Object.keys(mother ?? {}),
    ...Object.keys(father ?? {}),
    ...Object.keys(cultureBias ?? {}),
  ]);
  for (const key of [...keys].sort()) {
    if (Object.keys(out).length >= CFG.maxContexts) break;
    const blended = blendOne(
      mother?.[key],
      father?.[key],
      elderParent === 'both' || (elderParent === 'mother' && !!mother?.[key]) || (elderParent === 'father' && !!father?.[key])
    );
    const bias = cultureBias?.[key];
    if (blended) {
      const withBias =
        bias !== undefined
          ? blended.weight + Math.round(bias * (CFG.cultureBlendPermille / 1000))
          : blended.weight;
      out[key] = {
        weight: clampInt(withBias, -CFG.priorWeightLimit, CFG.priorWeightLimit),
        evidence: blended.evidence,
        lastMonth: Math.max(0, Math.trunc(birthMonth) || 0),
      };
    } else if (bias !== undefined && bias !== 0) {
      out[key] = {
        weight: clampInt(Math.round(bias * (CFG.cultureBlendPermille / 1000)), -CFG.priorWeightLimit, CFG.priorWeightLimit),
        evidence: 1,
        lastMonth: Math.max(0, Math.trunc(birthMonth) || 0),
      };
    }
  }
  return out;
}

// ── D5: knowledge balances (who-knows-what) ────────────────────────

/** Record something learned. A re-learned fact refreshes in place;
 *  the book is capped — the oldest UNVERIFIED hearsay falls first
 *  (what he checked himself, he keeps). */
export function addKnowledge(state: CitizenModelState, rec: KnowledgeRecord): CitizenModelState {
  const existingIdx = state.knowledge.findIndex((k) => k.factKey === rec.factKey);
  let knowledge: KnowledgeRecord[];
  if (existingIdx >= 0) {
    knowledge = state.knowledge.map((k, i) => (i === existingIdx ? { ...rec } : k));
  } else {
    knowledge = [...state.knowledge, { ...rec }];
    if (knowledge.length > CFG.knowledgeCap) {
      const dropIdx = knowledge.findIndex((k) => k.sourceKind === 'heard' && k.verified === null);
      knowledge.splice(dropIdx >= 0 ? dropIdx : 0, 1);
    }
  }
  return { ...state, knowledge };
}

/** Reality answered: mark a fact verified true/false. Returns the
 *  state and the trust delta earned by the fact's source. */
export function verifyKnowledge(
  state: CitizenModelState,
  factKey: string,
  truth: boolean
): { state: CitizenModelState; sourceId: number | null; held: boolean } {
  const rec = state.knowledge.find((k) => k.factKey === factKey);
  if (!rec) return { state, sourceId: null, held: false };
  const knowledge = state.knowledge.map((k) => (k.factKey === factKey ? { ...k, verified: truth } : k));
  return { state: { ...state, knowledge }, sourceId: rec.sourceId, held: truth };
}

/** Trust in a named source, from THIS citizen's own checked
 *  history with him: +1 per fact that held, -2 per fact that
 *  failed (a lie costs more than a truth earns), clamped. A man
 *  whose word held twice is believed faster (committee L9). */
export function sourceTrust(state: CitizenModelState, sourceId: number): number {
  let trust = 0;
  for (const k of state.knowledge) {
    if (k.sourceId !== sourceId || k.verified === null) continue;
    trust += k.verified ? 1 : -2;
  }
  return clampInt(trust, -10, 10);
}

// ── D6: person opinions (heard-of, distinct from peer bonds) ──────

function applyOpinionDelta(
  opinions: Record<number, PriorEntry>,
  personId: number,
  delta: number,
  month: number
): Record<number, PriorEntry> {
  const existing = opinions[personId];
  return {
    ...opinions,
    [personId]: {
      weight: clampInt((existing?.weight ?? 0) + delta, -CFG.opinionLimit, CFG.opinionLimit),
      evidence: (existing?.evidence ?? 0) + 1,
      lastMonth: Math.max(0, Math.trunc(month) || 0),
    },
  };
}

/** Direct experience with a person moves his opinion by the real
 *  delta of the event. */
export function applyOpinionExperience(
  state: CitizenModelState,
  personId: number,
  delta: number,
  month: number
): CitizenModelState {
  if (!Number.isFinite(personId) || delta === 0) return state;
  return { ...state, opinions: applyOpinionDelta(state.opinions, personId, clampInt(delta, -100, 100), month) };
}

/** The weight a speaker's social skill gives his words: skill /
 *  divisor, clamped in permille (Cycle 1, B49). The neutral skill
 *  yields exactly 1000 — the Cycle-0 weight. */
export function gossipSocialFactorPermille(socialSkill: number): number {
  return clampInt(
    Math.round((clampInt(socialSkill, 0, 100) * 1000) / CFG.gossipSocialDivisor),
    CFG.gossipSocialFactorMinPermille,
    CFG.gossipSocialFactorMaxPermille
  );
}

/** Gossip moves an opinion by at most the committee's ±2 — one
 *  rumour never flips a reputation (committee L7). Cycle 1 (B49):
 *  the SPEAKER's social skill (attrs.social, 0–100) weights what
 *  lands — the ±2 cap is applied FIRST (the committee's law is
 *  the outer bound), then the speaker factor scales it: a strong
 *  speaker's mild rumour lands in full (1→2), a weak speaker's
 *  strong rumour lands softened (2→1), nothing ever exceeds ±2,
 *  and a nonzero rumour never lands as zero (min factor 500 ×
 *  min |delta| 1 rounds to 1). Omitting the skill = the neutral
 *  value → Cycle-0 behaviour bit-for-bit. */
export function applyOpinionHearsay(
  state: CitizenModelState,
  personId: number,
  delta: number,
  month: number,
  speakerSocialSkill: number = CFG.gossipSocialNeutralSkill
): CitizenModelState {
  if (!Number.isFinite(personId) || delta === 0) return state;
  const capped = clampInt(delta, -CFG.hearsayOpinionCap, CFG.hearsayOpinionCap);
  if (capped === 0) return state;
  const factor = gossipSocialFactorPermille(speakerSocialSkill);
  const landed =
    Math.sign(capped) *
    Math.min(CFG.hearsayOpinionCap, Math.round((Math.abs(capped) * factor) / 1000));
  if (landed === 0) return state;
  return { ...state, opinions: applyOpinionDelta(state.opinions, personId, landed, month) };
}

/** Apply one outcome to a whole model state (the D1 path). */
export function applyOutcome(
  state: CitizenModelState,
  contextKey: string,
  outcome: number,
  month: number,
  ageYears: number,
  intelligence: number
): CitizenModelState {
  const priors = applyOutcomeToPriors(
    state.priors,
    contextKey,
    outcome,
    month,
    ageStageFor(ageYears),
    intelligence
  );
  return priors === state.priors ? state : { ...state, priors };
}

/** The monthly fold over a whole state: priors decay, nothing else
 *  moves on a timer — culture and opinions move only by events. */
export function monthlyFold(state: CitizenModelState, currentMonth: number): CitizenModelState {
  const priors = decayPriors(state.priors, currentMonth);
  return priors === state.priors ? state : { ...state, priors };
}
