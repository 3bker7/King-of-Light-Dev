/**
 * Investment: where surplus goes.
 *
 * NEW FILE. Options: keep it as cash (hoard), a workshop, stock, land, a loan
 * of goodwill (qard hasan, no interest), a child's training, a voyage.
 *
 * MECHANISMS AND SOURCES
 *  1. Safety first: take the best expected return among options whose chance of
 *     falling below a survival floor is acceptably small. Roy 1952,
 *     https://doi.org/10.2307/1907413. The floor is the household's own
 *     expenses, so ability to bear loss is real, not a number.
 *  2. Losses weigh LOSS_AVERSION (2.25) times gains: reused from NoorBrain.prospect.
 *  3. Risk appetite is not one number. It rises with wealth buffer (Calvet,
 *     Campbell and Sodini 2007, https://doi.org/10.1086/524204: richer
 *     households hold riskier portfolios), and it falls with lived bad times
 *     (Malmendier and Nagel 2011, https://doi.org/10.1093/qje/qjv037 family;
 *     QJE 126(1) 373, https://academic.oup.com/qje/article/126/1/373/1901343)
 *     which here arrives as the person's own belief about bad outcomes.
 *  4. Others' choices pull when one's own signal is weak: informational cascades,
 *     Bikhchandani, Hirshleifer and Welch 1992, https://doi.org/10.1086/261849.
 *     Herding weight falls as the person thinks harder (see Thinking.ts).
 *  5. Trust in the ruler cuts the expected return of options the ruler can
 *     reach (land, workshop, stock), by (1 - trust) x exposure. Guiso, Sapienza
 *     and Zingales 2008 found trust drives stock participation
 *     (https://onlinelibrary.wiley.com/doi/abs/10.1111/j.1540-6261.2008.01408.x).
 *  6. Halal: there is no interest-bearing option. The loan's return is goodwill
 *     (standing, trust), not money; its money return is 0.
 *
 * AUTHORED (design choice, not a measured result, and the toy world's, not a
 * measurement of any real economy): every number in OPTIONS, HERD_WEIGHT,
 * SOFTMAX_TEMP, SHORTFALL_TOLERANCE_BASE. Replace with the game's real
 * returns when the game hands them over (the adapter should pass the
 * real monthly yield of each chain).
 */
import { makeRng, hashInts, prospect } from './NoorBrain';

export type InvestId = 'hoard' | 'workshop' | 'stock' | 'land' | 'loan' | 'training' | 'voyage';

export interface InvestOption {
  id: InvestId;
  /** expected gross return over the horizon (0.1 = +10%) */
  mean: number;
  /** spread of that return */
  sd: number;
  /** months until the money can be used again */
  lockup: number;
  /** share of the value the ruler can reach (tax, seizure, decree) */
  rulerExposure: number;
  /** goodwill gained per unit lent or given, counted as a social return */
  social: number;
}

export const OPTIONS: readonly InvestOption[] = [
  { id: 'hoard', mean: -0.01, sd: 0.01, lockup: 0, rulerExposure: 0.1, social: 0 }, // coins lose a little to theft and waste
  { id: 'workshop', mean: 0.18, sd: 0.25, lockup: 12, rulerExposure: 0.5, social: 0.02 },
  { id: 'stock', mean: 0.1, sd: 0.2, lockup: 3, rulerExposure: 0.3, social: 0 },
  { id: 'land', mean: 0.08, sd: 0.1, lockup: 24, rulerExposure: 0.7, social: 0.03 },
  { id: 'loan', mean: 0, sd: 0.08, lockup: 6, rulerExposure: 0.1, social: 0.12 }, // qard hasan: returns goodwill, never interest
  { id: 'training', mean: 0.25, sd: 0.3, lockup: 36, rulerExposure: 0.2, social: 0.05 },
  { id: 'voyage', mean: 0.3, sd: 0.5, lockup: 8, rulerExposure: 0.4, social: 0 },
];

export const HERD_WEIGHT = 0.4;
export const SOFTMAX_TEMP = 0.06;
export const SHORTFALL_TOLERANCE_BASE = 0.05;

export interface Investor {
  id: number;
  /** liquid surplus available to invest */
  surplus: number;
  /** months of expenses held as a buffer */
  bufferMonths: number;
  monthlyExpenses: number;
  /** 0..1, own belief that a bad outcome comes (from Thinking.Belief) */
  badBelief: number;
  /** 0..1 */
  trustRuler: number;
  /** 0..1 chance this person actually deliberates (Thinking.thinkChance) */
  thinks: number;
  /** share of neighbours who chose each option last season */
  neighbours: Partial<Record<InvestId, number>>;
}

/**
 * Risk appetite: more buffer, more appetite; more belief in bad times, less.
 * Returns the tolerated chance of ending below the floor.
 */
export function shortfallTolerance(bufferMonths: number, badBelief: number): number {
  const wealthLift = Math.min(1, Math.max(0, bufferMonths) / 12); // 0..1 across a year of buffer
  const pessimism = Math.min(1, Math.max(0, badBelief));
  return SHORTFALL_TOLERANCE_BASE * (0.4 + 1.2 * wealthLift) * (1.5 - pessimism);
}

/** Five equal-probability quantile outcomes of a normal return (z for 10, 30, 50, 70, 90 percent). */
const Z = [-1.2816, -0.5244, 0, 0.5244, 1.2816] as const;
// The 10..90 spacing is used because five equal-probability bins are the cheapest discrete view of a bell; design choice.

export interface Scored {
  id: InvestId;
  score: number;
  shortfall: number;
  allowed: boolean;
  why: { name: string; amount: number }[];
}

/** Score one option for one investor, with named reasons. */
export function scoreOption(p: Investor, o: InvestOption): Scored {
  const stake = Math.max(1e-9, p.surplus);
  const floor = p.monthlyExpenses * Math.max(0, p.bufferMonths);
  const mean = o.mean - (1 - p.trustRuler) * o.rulerExposure * 0.5; // authored half: an untrusting person expects to lose up to half of what the ruler can reach
  const belief = p.badBelief - 0.5; // 0 is neutral
  const adjMean = mean - belief * o.sd * 0.5; // pessimists shade the mean down by half a spread per unit of belief (authored)
  let gain = 0, loss = 0, short = 0;
  for (const z of Z) {
    const r = adjMean + z * o.sd;
    if (r >= 0) gain += r / Z.length; else loss += -r / Z.length;
    // below the floor if the loss of stake takes the buffer under what a month of expenses needs
    if (floor - Math.max(0, -r) * stake < p.monthlyExpenses && r < 0) short += 1 / Z.length;
  }
  const own = prospect(Math.min(1, gain), Math.min(1, loss)) - 0.5 + o.social;
  const herd = HERD_WEIGHT * (1 - p.thinks) * (p.neighbours[o.id] ?? 0);
  const lock = -0.002 * o.lockup * (p.bufferMonths < 3 ? 2 : 1); // locking money away hurts more when the buffer is thin
  const allowed = short <= shortfallTolerance(p.bufferMonths, p.badBelief);
  return {
    id: o.id,
    score: own + herd + lock,
    shortfall: short,
    allowed,
    why: [
      { name: 'weighed_gain_vs_loss', amount: own - o.social },
      { name: 'goodwill', amount: o.social },
      { name: 'following_neighbours', amount: herd },
      { name: 'money_tied_up', amount: lock },
    ],
  };
}

/** Choose an option by safety-first filter then seeded softmax. Hoard is always allowed. */
export function chooseInvestment(p: Investor, seed: number, month: number): { pick: InvestId; scored: Scored[] } {
  const scored = OPTIONS.map((o) => scoreOption(p, o));
  const live = scored.filter((s) => s.allowed || s.id === 'hoard');
  const mx = Math.max(...live.map((s) => s.score));
  const w = live.map((s) => Math.exp((s.score - mx) / SOFTMAX_TEMP));
  const tot = w.reduce((a, b) => a + b, 0);
  const rng = makeRng(hashInts(seed, p.id, month, 77));
  let r = rng() * tot, pick = live[0].id;
  for (let i = 0; i < live.length; i++) { r -= w[i]; if (r <= 0) { pick = live[i].id; break; } }
  return { pick, scored };
}
