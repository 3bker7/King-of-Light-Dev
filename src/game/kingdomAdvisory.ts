/**
 * kingdomAdvisory — the kingdom advisory layer (NoorBrain
 * link study S11: NB-003 + NB-002 + NB-006 + presence +
 * derived trust, 2026-12-05).
 *
 * Source: NoorBrain NoorBrain.ts (stepLeaveResolve/
 * leavePressure/leaveBarrier, thresholdsOf lines) + the
 * study §4 notes, read 2026-12-05.
 *
 * Contents:
 *  - NB-003, the leaky integrator with a cap: a citizen's
 *    leave RESOLVE moves 10% of the way each month toward
 *    what the CURRENT pressure supports — nothing above the
 *    present cap can accumulate, so no phantom pressure
 *    stockpiles and bursts later. This is the SOLE
 *    accumulator feeding the visas motivation (study §3.1):
 *    visas.ts reads it through the optional hook; the flat
 *    satisfaction < 45 trigger remains the default when the
 *    hook is absent (flag-reversible by construction — the
 *    caller decides).
 *  - leaveBarrier: how resolved he must be, derived per
 *    person from the road's cost against what he has (three
 *    months of expenses), discounted in the loss domain by
 *    the model's own 2.25 loss aversion — no shared fixed
 *    threshold.
 *  - NB-002 derived lines, never authored: the poverty line
 *    is max(household expenses, 60% of median income); the
 *    dissatisfaction line is 60% of the ADAPTED satisfaction
 *    standard, which itself adapts monthly at the Di Tella
 *    rate 1 − (1 − 0.652)^(1/48).
 *  - Trust as a DERIVED read: (opinionOfKing + 100) / 200 —
 *    computed from the record a citizen already carries;
 *    no trust store exists and none is created. (The study
 *    names this "over royalMemory"; our tree has no such
 *    store — opinionOfKing is the royal record our citizens
 *    actually carry, recorded here so the seam is honest.)
 *  - NB-006 guard/advice: ONE evaluation (prepare) produces
 *    both the advice and the would-act decision; acting is
 *    refused below a declared effect threshold, so the
 *    advisory path and the decision path can never diverge
 *    into two evaluations.
 *  - Presence as DESCRIPTION: the share of citizens
 *    carrying an active want this month — a measurement
 *    for the king's eye, read by no decision (§3.3's law
 *    applied to the advisory layer).
 *
 * OUT of this step by the study's own ruling: the economy
 * `outputMultiplier` (the economy team's call, not ours).
 */
import type { Citizen } from './types';

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

// ── NB-003: pressure, resolve, barrier ──────────────────────

export const LEAVE_PUSH = 0.45; // pressure above this starts to build resolve
export const LEAVE_RATE = 0.1;  // authored: a ten-month settling time
export const LEAVE_COST_MONTHS = 3;

export interface LeaveSignals {
  /** effective satisfaction, 0..1 */
  satisfaction: number;
  /** derived trust in the ruler, 0..1 */
  rulerTrust: number;
  /** how much he knows of elsewhere, 0..1 */
  knownElsewhere: number;
  wealth: number;
  /** monthly expenses, same units as wealth */
  expenses: number;
  homeAttachment: number;
  /** 0..1 smooth degrees (0.5 at the line) */
  povertyDegree?: number;
  dissatisfactionDegree?: number;
}

/** 0..1 how hard this person is being pushed toward the
 *  road, right now (NoorBrain.ts leavePressure, copied). */
export function leavePressure(s: LeaveSignals): number {
  const trustGap = 1 - clamp01(s.rulerTrust);
  const sad = 1 - clamp01(s.satisfaction);
  const knows = clamp01(s.knownElsewhere);
  const means = clamp01(s.wealth / Math.max(1, s.expenses * LEAVE_COST_MONTHS));
  const line = 0.12 * (s.povertyDegree ?? 0) + 0.1 * (s.dissatisfactionDegree ?? 0);
  const pull = 0.45 * trustGap + 0.25 * sad + 0.2 * knows + 0.1 * means + line;
  return clamp01(pull * (1 - 0.5 * clamp01(s.homeAttachment)));
}

/** One month of resolve (NoorBrain.ts stepLeaveResolve,
 *  copied): moves LEAVE_RATE of the way toward what the
 *  present pressure supports — the cap is the present, so
 *  resolve fades when conditions heal. */
export function stepLeaveResolve(current: number, s: LeaveSignals): number {
  const p = leavePressure(s);
  const cur = clamp01(current);
  const target = p <= LEAVE_PUSH ? 0 : (p - LEAVE_PUSH) / (1 - LEAVE_PUSH);
  return clamp01(cur + LEAVE_RATE * (target - cur));
}

/** LOSS_AVERSION in our model (adapters.lossAversion) — the
 *  same 2.25 his barrier discount uses; named here so the
 *  advisory layer carries no second copy of the constant's
 *  MEANING, only its value at this seam. */
export const LOSS_AVERSION = 2.25;

/** How resolved a person must be before leaving is a
 *  candidate (NoorBrain.ts leaveBarrier, copied). */
export function leaveBarrier(wealth: number, expenses: number, povertyDegree = 0): number {
  const cost = Math.max(1, expenses) * LEAVE_COST_MONTHS;
  const road = LEAVE_RATE + (1 - LEAVE_RATE) * (cost / (Math.max(0, wealth) + cost));
  return road * (1 - clamp01(povertyDegree) * (1 - 1 / LOSS_AVERSION));
}

/** Derived trust in the king, 0..1, read off the opinion
 *  record the citizen already carries (-100..+100). */
export function trustDerivedOf(citizen: Citizen): number {
  return clamp01((citizen.opinionOfKing + 100) / 200);
}

/** Leave signals for one of our citizens, from real fields:
 *  satisfaction is the kingdom's (the shared condition),
 *  trust is derived, expenses are the NB-002 household
 *  estimate the caller supplies, knowledge of elsewhere and
 *  home attachment are the caller's measured inputs
 *  (absent knowledge reads 0 — he cannot long for a place he
 *  has never heard of; that is a fact about him, not a
 *  neutral-value case). */
export function leaveSignalsOf(
  citizen: Citizen,
  input: {
    satisfaction01: number;
    expenses: number;
    knownElsewhere?: number;
    homeAttachment?: number;
    povertyDegree?: number;
    dissatisfactionDegree?: number;
  },
): LeaveSignals {
  return {
    satisfaction: input.satisfaction01,
    rulerTrust: trustDerivedOf(citizen),
    knownElsewhere: input.knownElsewhere ?? 0,
    wealth: Math.max(0, citizen.wealth),
    expenses: input.expenses,
    homeAttachment: input.homeAttachment ?? 0,
    povertyDegree: input.povertyDegree,
    dissatisfactionDegree: input.dissatisfactionDegree,
  };
}

// ── NB-002: derived lines ───────────────────────────────────

/** The poverty line: the larger of household expenses and
 *  60% of median income. Derived, never authored. */
export function povertyLine(householdExpenses: number, medianIncome: number): number {
  return Math.max(householdExpenses, 0.6 * medianIncome);
}

/** Di Tella adaptation: the monthly rate at which the
 *  satisfaction standard adapts toward what people live. */
export const ADAPT_RATE_MONTHLY = 1 - Math.pow(1 - 0.652, 1 / 48);

/** One month of the adapted satisfaction standard. */
export function adaptStandard(current: number, observed: number): number {
  return current + ADAPT_RATE_MONTHLY * (observed - current);
}

/** The dissatisfaction line: 60% of the adapted standard. */
export function dissatisfactionLine(adaptedStandard: number): number {
  return 0.6 * adaptedStandard;
}

// ── NB-006: guard / advice from one evaluation ──────────────

export interface AdviceEvaluation<T> {
  /** the advice itself — always produced */
  advice: T;
  /** the effect size the action would have, 0..1 */
  effect: number;
}

export interface GuardedAdvice<T> {
  advice: T;
  /** true only when the effect clears the declared bar */
  act: boolean;
  effect: number;
  threshold: number;
}

/**
 * NB-006: one prepare() evaluation yields the advice AND
 * the act/refuse decision — the evaluation never forks.
 * Below the declared effect threshold the layer advises
 * and does not act.
 */
export function guardAdvice<T>(
  prepare: () => AdviceEvaluation<T>,
  effectThreshold: number,
): GuardedAdvice<T> {
  const { advice, effect } = prepare();
  return { advice, act: effect >= effectThreshold, effect, threshold: effectThreshold };
}

// ── presence as description ─────────────────────────────────

/** The share of citizens carrying an active want this
 *  month — a description of the kingdom's presence, read
 *  by no decision. */
export function presenceOf(carriers: readonly { wants: readonly { active: boolean }[] }[]): number {
  if (carriers.length === 0) return 0;
  const carrying = carriers.filter((c) => c.wants.some((w) => w.active)).length;
  return carrying / carriers.length;
}
