/**
 * Thinking: how much a person thinks before deciding, what they think with,
 * and how a belief moves when evidence arrives.
 *
 * NEW FILE. Imports only helpers from NoorBrain. Deterministic, no dependencies.
 *
 * MECHANISMS AND SOURCES
 *  1. Belief as a count of good and bad outcomes (a Beta belief). Every new
 *     observation adds one to a count, so the n-th bad harvest moves the belief
 *     by 1/(n0+n+1) of the gap: the first moves it a lot, the tenth far less.
 *     This is standard Bayesian updating with a conjugate prior (design choice
 *     of form; the form is textbook, the prior strengths are authored, below).
 *  2. Recent experience weighs more than old experience: Malmendier and Nagel,
 *     "Learning from Inflation Experiences", QJE 2016,
 *     https://doi.org/10.1093/qje/qjv037. Their weight on an experience is its
 *     age-since-birth raised to lambda; for stock returns they set lambda = 1.25
 *     (NBER w14813, https://www.nber.org/system/files/working_papers/w14813.pdf).
 *     We use 1.25 as the cited figure. They also find the young update more than
 *     the old, which the count form reproduces (an old head holds a big count).
 *  3. Whether to stop and think: attention is costly, so people think only when
 *     the stake times the surprise is worth the cost. Rational inattention,
 *     Sims 2003, https://www.sciencedirect.com/science/article/abs/pii/S0304393203000291
 *     and the sparse "less than fully attentive" max of Gabaix 2014,
 *     https://doi.org/10.1093/qje/qju024. The functional form is a design choice.
 *  4. When not thinking, decide by the first cue that tells options apart: the
 *     take-the-best heuristic of Gigerenzer and Goldstein 1996,
 *     https://doi.org/10.1037/0033-295X.103.4.650. The cue order is authored.
 *  5. When thinking, combine what you consult by how reliable each source is:
 *     precision weighting (the Kalman gain: gain = prior variance / (prior
 *     variance + signal variance)). Trust in a source raises its precision.
 *
 * AUTHORED (design choice, not a measured result): PRIOR_STRENGTH_BASE,
 * PRIOR_STRENGTH_PER_YEAR, THINK_COST, THINK_STEEPNESS, and the trust to variance map.
 */
import { LOSS_AVERSION } from './NoorBrain';

const clamp01 = (n: number): number => (Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0);

// ---------------------------------------------------------------- belief

/** "a" counts bad outcomes seen (plus the prior), "b" counts good ones. */
export interface Belief { bad: number; good: number }

/** Authored: a young person starts with a weak prior, an older one with a heavier one. */
export const PRIOR_STRENGTH_BASE = 2;
export const PRIOR_STRENGTH_PER_YEAR = 0.15;

export function newBelief(priorBadShare: number, ageYears: number): Belief {
  const n0 = PRIOR_STRENGTH_BASE + PRIOR_STRENGTH_PER_YEAR * Math.max(0, ageYears);
  const p = Math.min(0.999, Math.max(0.001, priorBadShare));
  return { bad: p * n0, good: (1 - p) * n0 };
}

export const beliefMean = (b: Belief): number => b.bad / (b.bad + b.good);

/** How big the next observation's pull is: 1 / (count + 1). */
export const beliefPull = (b: Belief): number => 1 / (b.bad + b.good + 1);

/**
 * One observation. `weight` lets a vivid or recent event count for more
 * (see recencyWeights). The belief never ignores a small piece of evidence.
 */
export function observeOutcome(b: Belief, bad: boolean, weight = 1): Belief {
  return bad ? { bad: b.bad + weight, good: b.good } : { bad: b.bad, good: b.good + weight };
}

// ---------------------------------------------------------- recent weighs more

/** Malmendier and Nagel 2016: 1.25 for stock returns. Cited, not authored. */
export const EXPERIENCE_LAMBDA = 1.25;

/**
 * Weights for a history ordered oldest first. Weight of the k-th experience
 * (k = 1 is the oldest) is k^lambda, normalised to sum to 1.
 */
export function recencyWeights(n: number, lambda = EXPERIENCE_LAMBDA): number[] {
  const w: number[] = [];
  let s = 0;
  for (let k = 1; k <= n; k++) { const x = Math.pow(k, lambda); w.push(x); s += x; }
  return w.map((x) => x / (s || 1));
}

/** Experience-weighted mean of a 0..1 history (oldest first). */
export function experienceMean(history: readonly number[], lambda = EXPERIENCE_LAMBDA): number {
  if (history.length === 0) return 0;
  const w = recencyWeights(history.length, lambda);
  let m = 0;
  for (let i = 0; i < history.length; i++) m += w[i] * history[i];
  return m;
}

// ---------------------------------------------------------- stop and think

export const THINK_COST = 0.03;
export const THINK_STEEPNESS = 60;

export interface ThinkSignals {
  /** 0..1 how much is at stake (share of the household's means) */
  stakes: number;
  /** 0..1 how far today's signal is from what the person expected */
  surprise: number;
  /** 0..1 how much the person has slack to spare (time, money, calm) */
  slack: number;
  /** 0..1 how much the person likes to settle things (uncertainty avoidance) */
  needForClosure: number;
}

/**
 * Chance the person actually deliberates this time. The gain from thinking is
 * stakes x surprise. The cost falls with slack. A person who dislikes
 * uncertainty thinks more about a surprise. Everything moves it, nothing is
 * absorbed (the governing law): even 0.01 more stakes raises the chance.
 */
export function thinkChance(s: ThinkSignals): number {
  const gain = clamp01(s.stakes) * clamp01(s.surprise) * (0.75 + 0.5 * clamp01(s.needForClosure));
  const cost = THINK_COST * (1.5 - clamp01(s.slack));
  return 1 / (1 + Math.exp(-THINK_STEEPNESS * (gain - cost)));
}

/** Take-the-best: the first cue (in the given order) where options differ decides. */
export interface Cue { name: string; value: (option: string) => number }
export function takeTheBest(options: readonly string[], cues: readonly Cue[], habit: string): { pick: string; cue: string } {
  for (const c of cues) {
    let best = options[0], bestV = c.value(options[0]), tie = false;
    for (let i = 1; i < options.length; i++) {
      const v = c.value(options[i]);
      if (v > bestV + 1e-9) { best = options[i]; bestV = v; tie = false; }
      else if (Math.abs(v - bestV) <= 1e-9) tie = true;
    }
    if (!tie) return { pick: best, cue: c.name };
  }
  return { pick: habit, cue: 'habit' };
}

// ---------------------------------------------------------- what they think with

export interface Source {
  name: 'memory' | 'neighbours' | 'ruler' | 'rumour' | string;
  /** what the source says, 0..1 */
  says: number;
  /** how far the person trusts it, 0..1 */
  trust: number;
}

/** Authored map: a fully trusted source has variance 0.02, an untrusted one 0.5. */
export const sourceVariance = (trust: number): number => 0.5 - 0.48 * clamp01(trust);

/**
 * Combine the prior with what was consulted, each by its precision.
 * Returns the new estimate and how much each source moved it (so the log can
 * say who changed the person's mind).
 */
export function consult(prior: number, priorVariance: number, sources: readonly Source[]): { estimate: number; variance: number; moved: { name: string; by: number }[] } {
  let prec = 1 / priorVariance;
  let acc = prior * prec;
  for (const s of sources) {
    const p = 1 / sourceVariance(s.trust);
    prec += p; acc += s.says * p;
  }
  const estimate = acc / prec;
  const moved = sources.map((s) => ({ name: s.name, by: ((s.says - prior) / sourceVariance(s.trust)) / prec }));
  return { estimate, variance: 1 / prec, moved };
}

/**
 * Bad news counts more than good news at the same size (the loss aversion
 * already in the model, reused, not re-authored): a drop is read at 2.25 times
 * the size of a rise when it is folded into a belief about one's own means.
 */
export function readChange(delta: number): number { return delta < 0 ? delta * LOSS_AVERSION : delta; }
