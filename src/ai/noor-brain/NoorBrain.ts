/**
 * NoorBrain: one small decision model for every actor in Noor Al-Shaab
 * (the ruler, private businesses, workers, citizens).
 *
 * THE RULER IS THE PLAYER. Every player is king of their own kingdom, so the
 * model never decides for a player's ruler: it advises (recommend()) and it is
 * blocked by code (decide() returns guard 'player_ruler') unless the actor's
 * rulerMode is 'npc'. Subjects, businesses and NPC-run kingdoms are fully
 * model-driven.
 *
 * NEW FILE. It imports nothing from the game, so it type-checks on its own
 * and can be dropped in later through the hooks named in
 * docs/NOOR-BRAIN-INTEGRATION.md. Nothing calls it yet.
 *
 * SHAPE (a hybrid, chosen on purpose, see the integration doc section 3):
 *   1. Blackboard      shared facts with an age, so "how well do I know this"
 *                      is a number (Sun Tzu: know yourself, know the other).
 *   2. Needs           deficit pressures derived from the actor (security,
 *                      livelihood, belonging, standing, duty, discontent).
 *   3. Utility scoring each action = weighted geometric mean of response
 *                      curves ("considerations"), with hard vetoes
 *                      (Dave Mark's Infinite Axis Utility System idea).
 *   4. Bounded choice  perception noise by knownness, a satisficing
 *                      aspiration level, then a softmax over a short list
 *                      (Herbert Simon: bounded rationality; Gary Klein:
 *                      people act on the first workable option).
 *   5. Influence map   grid layers (demand, supply, wealth, unrest) blurred
 *                      outward; it answers "where" (Sun Tzu: terrain).
 *   6. Memory          capped habit bias and tit-for-tat trust, so learning
 *                      can never lock in a bad economy (Axelrod).
 *
 * DETERMINISM: no Date, no Math.random. Every draw comes from a PRNG seeded
 * by (worldSeed, actorId, month, role). Same inputs, same decision.
 * PURE: it never moves money. It only RETURNS a decision; the game applies it
 * through its own reducer actions, so `transferGold` stays the only money path.
 */

// ---------------------------------------------------------------- basics

export type Role = 'ruler' | 'business' | 'worker' | 'citizen';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number) => (Number.isFinite(n) ? clamp(n, 0, 1) : 0);

/** FNV-1a over ints. Same family as src/game/rng.ts hashSeedString. */
export function hashInts(...ints: number[]): number {
  let h = 0x811c9dc5;
  for (const n of ints) {
    let v = Math.trunc(n) >>> 0;
    for (let i = 0; i < 4; i++) {
      h ^= v & 0xff;
      h = Math.imul(h, 0x01000193);
      v >>>= 8;
    }
  }
  return h >>> 0;
}

/** mulberry32, same algorithm as src/game/rng.ts createSeededRng. */
export function makeRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROLE_ID: Record<Role, number> = { ruler: 1, business: 2, worker: 3, citizen: 4 };

/** Cheap bell-shaped noise in about -1..1 (sum of 3 uniforms). */
function bell(rng: () => number): number {
  return (rng() + rng() + rng() - 1.5) / 1.5;
}

// ------------------------------------------------------------ response curves

export type Curve =
  | { kind: 'linear' }
  | { kind: 'inverse' }
  | { kind: 'power'; exp: number }
  | { kind: 'logistic'; mid: number; steep: number };

export const LIN: Curve = { kind: 'linear' };
export const INV: Curve = { kind: 'inverse' };
export const pow = (exp: number): Curve => ({ kind: 'power', exp });
export const sig = (mid: number, steep = 10): Curve => ({ kind: 'logistic', mid, steep });

/** Maps a raw 0..1 input to a 0..1 appropriateness. Logistic is rescaled so 0 maps to 0 and 1 to 1. */
export function applyCurve(c: Curve, x: number): number {
  const v = clamp01(x);
  switch (c.kind) {
    case 'linear':
      return v;
    case 'inverse':
      return 1 - v;
    case 'power':
      return Math.pow(v, c.exp);
    case 'logistic': {
      const f = (t: number) => 1 / (1 + Math.exp(-c.steep * (t - c.mid)));
      const lo = f(0);
      const hi = f(1);
      return (f(v) - lo) / (hi - lo);
    }
  }
}

/**
 * Prospect theory (Kahneman and Tversky 1979/1984): a loss weighs about
 * 2.25 times a gain of the same size. Returns a 0..1 score where 0.5 is
 * "gains and losses cancel". Inputs are both 0..1 magnitudes.
 */
export const LOSS_AVERSION = 2.25;
export function prospect(gain: number, loss: number, mult = LOSS_AVERSION): number {
  const m = mult > 0 ? mult : LOSS_AVERSION;
  return clamp01(0.5 + (gain - m * loss) / (2 * m));
}

// -------------------------------------------------------------- blackboard

export interface Fact {
  value: number;
  month: number;
  source: string;
}

/**
 * Shared facts with an age. Anyone can post (the advisor's briefing, the
 * bourse rollover, a ruler's announced decree). Anyone can read, and a read
 * returns how well the reader can trust it (fresh = known, old = guessed).
 */
export class Blackboard {
  private facts = new Map<string, Fact>();
  /** Months until a fact is worth nothing (0 knownness). */
  static readonly SHELF_LIFE = 6;

  post(key: string, value: number, month: number, source: string): void {
    if (Number.isFinite(value)) this.facts.set(key, { value, month, source });
  }
  get(key: string): Fact | undefined {
    return this.facts.get(key);
  }
  /** 0..1, 1 when posted this month, 0 when missing or SHELF_LIFE months old. */
  knownness(key: string, month: number): number {
    const f = this.facts.get(key);
    if (!f) return 0;
    return clamp01(1 - Math.max(0, month - f.month) / Blackboard.SHELF_LIFE);
  }
  value(key: string, fallback: number): number {
    return this.facts.get(key)?.value ?? fallback;
  }
  keys(): string[] {
    return [...this.facts.keys()].sort();
  }
}

// ----------------------------------------------------------- influence map

export type Layer = 'demand' | 'supply' | 'wealth' | 'unrest' | 'traffic';
export const LAYERS: readonly Layer[] = ['demand', 'supply', 'wealth', 'unrest', 'traffic'];

/**
 * Grid fields over the plots. Stamp sources, blur them outward, then ask
 * which cell scores best for a weighted mix of layers. Terrain, in Sun Tzu's
 * sense: where to stand decides much of the result. Row-major, id = y*w + x,
 * matching board.ts cellIndex when the board is 12 wide (or 50 for sparse).
 */
export class InfluenceMap {
  readonly layers: Record<Layer, Float32Array>;
  constructor(readonly w: number, readonly h: number) {
    const n = Math.max(1, w * h);
    this.layers = { demand: new Float32Array(n), supply: new Float32Array(n), wealth: new Float32Array(n), unrest: new Float32Array(n), traffic: new Float32Array(n) };
  }
  idx(x: number, y: number): number {
    return y * this.w + x;
  }
  inside(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  clear(): void {
    for (const l of LAYERS) this.layers[l].fill(0);
  }
  /** Add a source with linear falloff out to `radius` cells (Chebyshev distance). */
  stamp(layer: Layer, x: number, y: number, amount: number, radius = 2): void {
    if (!Number.isFinite(amount)) return;
    for (let dy = -radius; dy <= radius; dy++)
      for (let dx = -radius; dx <= radius; dx++) {
        const cx = x + dx;
        const cy = y + dy;
        if (!this.inside(cx, cy)) continue;
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        this.layers[layer][this.idx(cx, cy)] += amount * (1 - d / (radius + 1));
      }
  }
  /** One diffusion pass: each cell moves `rate` of the way to its 4-neighbour mean. Stable and order-independent. */
  diffuse(layer: Layer, passes = 1, rate = 0.25): void {
    const src = this.layers[layer];
    for (let p = 0; p < passes; p++) {
      const out = new Float32Array(src.length);
      for (let y = 0; y < this.h; y++)
        for (let x = 0; x < this.w; x++) {
          let sum = 0;
          let n = 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            if (this.inside(x + dx, y + dy)) {
              sum += src[this.idx(x + dx, y + dy)];
              n++;
            }
          }
          const i = this.idx(x, y);
          out[i] = src[i] + rate * ((n ? sum / n : src[i]) - src[i]);
        }
      src.set(out);
    }
  }
  /** Scale a layer to 0..1 by its own maximum (a layer with no signal stays 0). */
  normalized(layer: Layer): Float32Array {
    const src = this.layers[layer];
    let mx = 0;
    for (const v of src) mx = Math.max(mx, v);
    const out = new Float32Array(src.length);
    if (mx > 0) for (let i = 0; i < src.length; i++) out[i] = src[i] / mx;
    return out;
  }
  /**
   * Best cell for a weighted mix of normalised layers. Negative weight means
   * "avoid". `allowed` filters cells (for example only empty owned plots).
   * Ties break by the lowest index, so the answer is reproducible.
   */
  best(weights: Partial<Record<Layer, number>>, allowed?: (cell: number) => boolean): { cell: number; score: number } | null {
    const norm: Partial<Record<Layer, Float32Array>> = {};
    for (const l of LAYERS) if (weights[l]) norm[l] = this.normalized(l);
    let bestCell = -1;
    let bestScore = -Infinity;
    for (let i = 0; i < this.w * this.h; i++) {
      if (allowed && !allowed(i)) continue;
      let s = 0;
      for (const l of LAYERS) if (weights[l]) s += (weights[l] as number) * (norm[l] as Float32Array)[i];
      if (s > bestScore) {
        bestScore = s;
        bestCell = i;
      }
    }
    return bestCell < 0 ? null : { cell: bestCell, score: bestScore };
  }
}

// ------------------------------------------------------------- world and actors

/**
 * Who actually decides for a kingdom's ruler.
 *   'player'    a human. The model may NOT decide: decide() returns a blocked
 *               no-op and recommend() offers advice instead. Every player is
 *               king of their own kingdom, so this is the normal case.
 *   'npc'       an unclaimed or computer-run kingdom. The model decides.
 *   'caretaker' the player is away. Survival only, no growth (design law:
 *               "offline = survival, not growth"), so the model is blocked too.
 * Omitted rulerMode means 'npc', which keeps single-kingdom tests simple.
 */
export type RulerMode = 'player' | 'npc' | 'caretaker';

/**
 * The slice of a grown culture (Culture.ts CultureView) that decide() reads.
 * Structural, so Culture.ts needs no import from here and NoorBrain stays
 * standalone. dims are 0..1 with 0.5 as the middle; absent means neutral.
 */
export interface CultureReading {
  dims: Record<string, number>;
  spends?: Record<string, number>;
  angers?: Record<string, number>;
  prides?: Record<string, number>;
  voice?: string;
}

/** Everything is already normalised by the adapter (see the integration doc, section 5). */
export interface WorldView {
  month: number;
  seed: number;
  population: number;
  unemployment: number; // 0..1 share of adults without a job
  zeroWealth: number; // 0..1 share of citizens with no wealth
  gini: number; // 0..1
  /**
   * 0..1 GENERAL satisfaction: how life is going (goods, work, prices, mood).
   * This is not trust in the ruler. A kingdom can be materially fine and still
   * stop trusting the man running it, and it is that trust, not satisfaction,
   * that makes people think about leaving.
   */
  approval: number;
  /**
   * 0..1 TRUST IN THE RULER HIMSELF, separate from satisfaction on purpose.
   * Fed by what he did rather than by how rich the month was: promises kept or
   * broken, taxes sprung on people, arrears, public shaming, whether petitions
   * are answered, whether one group is favoured. Omitted means "no separate
   * signal", and the model then falls back to satisfaction alone.
   */
  rulerTrust?: number;
  /**
   * 0..1 how confident people are to commit, the LAGGED form of trust in the
   * ruler: it falls fast and rises slowly (stepConfidence). Absent: the model
   * uses rulerTrust as it stands. With neither there is no separate trust
   * signal, so no trust drag (satisfaction already carries that path).
   */
  confidence?: number;
  priceChange: number; // monthly basket change, -1..1 (0.1 = +10%)
  shortage: number; // 0..1 worst shortage among staples
  shortageTrend: number; // -1..1 change of shortage versus last month
  surplus: number; // 0..1 worst unsold surplus
  businessCount: number; // private businesses now
  businessTarget: number; // businesses the population could support
  ruler: { gold: number; monthlyIncome: number; monthlyCommitments: number; taxTakePct: number; taxCapPct: number };
  rivalAttraction: number; // 0..1 how good the best rival ruler looks (exit pull, economic only)
  grantCandidates: number; // citizens ready for a concession or seed capital
  partnerFit: number; // 0..1 best outside trade partner's fit
  /** this month's change of the ruler's tax take in percentage points (WorldLayer / tax policy) */
  rulerTaxDelta?: number;
  /** 0..1 how strongly each grievance is live right now, measured by the adapter */
  grievances?: Partial<Record<string, number>>;
  /** 0..1 how strongly each source of pride is live right now */
  pride?: Partial<Record<string, number>>;
  /** 0..1 how far a new practice has spread in this kingdom (Era.ts) */
  eraAdoption?: number;
  /** monthly income of the median household, same unit as wealth. Absent: the poverty line is the household's own cost of living. */
  medianIncome?: number;
  /** the kingdom's own recent average approval, 0..1. Absent: DEFAULT_APPROVAL_NORM. The dissatisfaction line is derived from it. */
  approvalNorm?: number;
  /** cost of living as a share of the typical household's income, 0..1. Absent: 0.7. Sets how hard a tax bites. */
  livingShare?: number;
  /** true when `approval` already contains the effect of the tax (the game's own formula, or this model's own correction) */
  approvalIncludesTax?: boolean;
  /** 0..1 how well this actor knows that other kingdoms exist and what they are like (feeds leaving) */
  knownElsewhere?: number;
}

export interface Traits {
  generosity: number; // each -1..1
  sociability: number;
  ambition: number;
  honesty: number;
  piety: number;
}

export interface ActorView {
  id: number;
  role: Role;
  wealth: number;
  income: number; // per month
  expenses: number; // per month, > 0 for anything that eats
  mood: number; // -100..100
  traits: Traits;
  employed: boolean;
  /** how much this actor knows of the world, 0 (blind) .. 1 (sees the books) */
  knownness: number;
  /** -1..1 per other actor id; absent means no opinion */
  trust: Record<number, number>;
  /** share 0..1 of this actor's peers that did each action last month (Granovetter) */
  peersDoing: Partial<Record<ActionId, number>>;
  /** business only */
  margin?: number; // -1..1 monthly profit over sales
  backlog?: number; // 0..1 unmet orders
  inventory?: number; // 0..1 stock versus normal
  wageGap?: number; // worker: market wage minus own wage, -1..1
  bestPartnerTrust?: number; // -1..1
  /** which kingdom this actor lives in (WorldLayer.ts kingdom id) */
  kingdom?: number;
  /** ruler only: who decides. Omitted means 'npc'. */
  rulerMode?: RulerMode;
  /** the culture this actor actually carries; a migrant carries a blended one */
  culture?: CultureReading;
  /**
   * 0..1 accumulated intent to leave. Not a mood: it builds over months and
   * only then becomes a decision. Carried by the caller between months.
   */
  leaveResolve?: number;
  /** memory */
  memory: Memory;
}

export interface Memory {
  lastAction?: ActionId;
  lastMonth?: number;
  /** capped learned preference per action, -MAX_BIAS..MAX_BIAS */
  bias: Partial<Record<ActionId, number>>;
}
export const newMemory = (): Memory => ({ bias: {} });
export const MAX_BIAS = 0.15;

// ----------------------------------------------------------------- needs

export interface Needs {
  security: number; // 0..1 deficit: little cash cushion
  livelihood: number; // 0..1 deficit: no income source
  belonging: number; // 0..1 deficit: few trusted people
  standing: number; // 0..1 ambition not yet satisfied
  duty: number; // 0..1 pull of religious and civic duty
  discontent: number; // 0..1 from mood
}

/**
 * Deficit-based needs (Maslow-style ordering only as weights in the action
 * tables, not as a rigid ladder). Culture bends the SAME needs rather than
 * adding new ones, so one function still answers "what does this person lack":
 *   - thrift makes a given cushion feel thinner or thicker (saving cultures
 *     feel safe with less, and saving is what they do with spare money)
 *   - collectivism means kin already supply belonging, so the deficit is
 *     smaller; the same collectivism raises the pull of duty
 *   - power distance raises how much standing at the top of the ladder matters
 *   - forgiveness decides how much a bad mood actually bites
 */
export function needsOf(a: ActorView): Needs {
  const dim = (d: string) => clamp01(a.culture?.dims[d] ?? 0.5);
  const lean = (d: string) => (dim(d) - 0.5) * 2;
  const runway = a.wealth / Math.max(1, a.expenses); // months of cushion
  const trusts = Object.values(a.trust);
  const meanTrust = trusts.length ? trusts.reduce((s, v) => s + v, 0) / trusts.length : 0;
  const norm = (t: number) => clamp01((t + 1) / 2);
  const hasIncome = a.role === 'business' ? (a.margin ?? 0) > 0 : a.employed || a.income > 0;
  return {
    security: clamp01(1 - (runway * (0.7 + 0.6 * dim('thrift'))) / 6),
    livelihood: hasIncome ? 0 : 1,
    belonging: clamp01(1 - (meanTrust + 1) / 2) * (1 - 0.3 * dim('collectivism')),
    standing: norm(a.traits.ambition) * clamp01(1 - a.wealth / Math.max(1, a.wealth + 400)) * (0.7 + 0.6 * dim('powerDistance')),
    duty: clamp01(norm(a.traits.piety) * (0.7 + 0.6 * dim('collectivism'))),
    discontent: clamp01((10 - a.mood) / 110) * (1 - 0.4 * lean('forgiveness')),
  };
}

// -------------------------------------------------------------- thresholds

/**
 * Behaviour does not slide; at some point it flips. Two lines, both meant to be
 * readable to a player without ever showing a number:
 *
 * THE POVERTY LINE: less than one month of expenses in hand (POVERTY_MONTHS = 1).
 *   Near side: you keep a little, you can choose, you save, you take an evening.
 *   Far side:  saving stops (you cannot save what you do not have), leisure and
 *              charity stop, ANY work at ANY wage becomes attractive, a shop
 *              cuts to cost or closes rather than wait, and the wish to leave
 *              rises by a step - though the money to leave is exactly what you
 *              no longer have, so the poorest want out first and manage it last.
 *
 * THE DISSATISFACTION LINE: satisfaction below 0.35 (mood around -30).
 *   Near side: a bad month stays private; people endure.
 *   Far side:  complaints become action. Petition and voice get a large step up
 *              and the peers bar collapses: past the line a crowd needs no
 *              example. Leaving resolve also builds faster.
 *
 * Both are steps in the weights, not new systems: the same actions exist on
 * both sides, with different availability and different pulls.
 */
export const POVERTY_MONTHS = 1;
/** PREFERENCE: a line drawn at 60% of the norm, the same share the at-risk-of-poverty convention uses (Eurostat: 60% of median income). */
export const RELATIVE_LINE_SHARE = 0.6;
export const DISSATISFACTION_RATIO = 0.6;
export const DEFAULT_APPROVAL_NORM = 0.35 / DISSATISFACTION_RATIO;
/** the line at the default norm; kept as a name for readers, but the working line is DERIVED, see dissatisfactionLineOf */
export const DISSATISFACTION_LINE = DISSATISFACTION_RATIO * DEFAULT_APPROVAL_NORM;

const logistic = (x: number): number => 1 / (1 + Math.exp(-x));

/**
 * The poverty line, in silver in hand, DERIVED: the larger of this household's
 * own monthly cost of living and 60% of the kingdom's median monthly income.
 * A rich kingdom has a higher line; a dear one too. Nothing here is a constant
 * silver amount.
 */
export function povertyLineOf(a: ActorView, w: WorldView): number {
  return Math.max(Math.max(1, a.expenses), RELATIVE_LINE_SHARE * Math.max(0, w.medianIncome ?? 0)) * POVERTY_MONTHS;
}

/** The dissatisfaction line, DERIVED from what this kingdom has been used to: people judge against their own recent norm. */
export function dissatisfactionLineOf(w: WorldView): number {
  return DISSATISFACTION_RATIO * clamp01(w.approvalNorm ?? DEFAULT_APPROVAL_NORM);
}

/**
 * How a tax rise lands on approval, DIRECTLY and in proportion. The rise (a
 * fraction of wage, above what people were used to) is set against the margin
 * a household has above its cost of living: the thinner the margin, the harder
 * the same tax bites (poverty-tied, as the design law says). A cut gives the
 * same amount back. Every 0.01 of tax moves approval, with no threshold in the
 * way. Zero when the game's own formula already carries it.
 */
export function taxApprovalPenalty(w: WorldView): number {
  if (w.approvalIncludesTax) return 0;
  const delta = w.rulerTaxDelta ?? 0;
  const live = clamp(w.livingShare ?? 0.7, 0.1, 0.9);
  return delta * (live / (1 - live)) * TAX_APPROVAL_PREFERENCE;
}
/** PREFERENCE: how much approval a household gives up per unit of thin-margin tax. */
export const TAX_APPROVAL_PREFERENCE = 0.15;

/** The approval the people actually feel: the reading, less the tax bite (when not already counted). */
export function effectiveApproval(w: WorldView): number {
  return clamp01(w.approval - taxApprovalPenalty(w));
}

export interface Thresholds {
  belowPoverty: boolean;
  pastDissatisfaction: boolean;
  /** 0..1 how far over each line, smooth: 0.5 at the line itself. A line changes behaviour on either side but never swallows a small effect. */
  povertyDegree: number;
  dissatisfactionDegree: number;
}

export function thresholdsOf(a: ActorView, w: WorldView): Thresholds {
  const pl = povertyLineOf(a, w);
  const dl = dissatisfactionLineOf(w);
  const wealth = Math.max(0, a.wealth);
  const appr = clamp01(w.approval);
  return {
    belowPoverty: wealth < pl,
    pastDissatisfaction: appr < dl,
    povertyDegree: logistic((pl - wealth) / (0.1 * pl)),
    dissatisfactionDegree: logistic((dl - appr) / 0.04),
  };
}

// ----------------------------------------------------- the ruler's presence

/**
 * Being governed is itself a good. A ruler who is seen governing every day
 * earns a slow accrual of trust, reputation and satisfaction; absence lets all
 * three decay. This is NOT a login bonus: it is paid for by governing, and the
 * adapter measures it from what the ruler actually did (decrees, builds,
 * answered petitions, showing up at the majlis), never from a session count.
 *
 * Rates, chosen so a year of governing is worth about a tenth of the scale and
 * a year of absence costs about the same: slow enough to be fair, real enough
 * that a player who stops showing up feels it inside a season.
 */
export const PRESENCE_ACTIVE = 0.5; // at or above this, the ruler is being seen
export const PRESENCE_ABSENT = 0.2; // below this, he is not
export const PRESENCE_GAIN_TRUST = 0.01;
export const PRESENCE_GAIN_REPUTATION = 0.3;
export const PRESENCE_DECAY_TRUST = 0.008;
export const PRESENCE_DECAY_REPUTATION = 0.25;

/** The three things presence moves. trust and satisfaction are 0..1, reputation 0..100. */
export interface RulerStanding {
  trust: number;
  satisfaction: number;
  reputation: number;
  /**
   * 0..1 how much of its capacity the kingdom is realising because it is being
   * governed. 0.5 is an ordinary governed kingdom; 1 is the most presence can
   * lift it; 0 is a kingdom that has stopped coordinating. Absent: 0.5.
   */
  drive?: number;
}

/**
 * PRESENCE AS A MULTIPLIER, and absence as a standing subtraction.
 *
 * The owner's rule: a king's presence lifts morale and performance by up to
 * 100%; absence subtracts from performance, so the kingdom declines and
 * collapses on its own, and a returning king finds it weaker.
 *
 * Mechanism (a stock that is built and wears out, the perpetual-inventory
 * form of capital: K' = I - delta*K, Solow 1956 and standard depreciation of
 * organisational capital, Atkeson and Kehoe 2005 "Modeling and Measuring
 * Organization Capital", JPE 113(5)): coordination under a ruler who is seen is
 * organisational capital. Presence adds to it in proportion to the room left
 * (diminishing returns); absence wears it away in proportion to what is there
 * (the more there is, the more there is to lose, and it never goes negative).
 * It runs every month, not as an event, because the stock simply is what it
 * is. Because wear is proportional and building is slow, a returning king
 * finds less than he left and must build it back at the building rate.
 *
 * OUTPUT_MULTIPLIER = 2 * drive: 1.0 at an ordinary governed kingdom, 2.0 at the
 * top ("100%", the owner's figure), approaching 0 at the bottom.
 *
 * ONE authored rate, DRIVE_GAIN. The wear rate is DERIVED from it and from the
 * owner's own account of how fast absence undoes governing (14 months of absence
 * give back 24 months of governing, measured on trust and kept): solve
 * 0.5 = D24 * (1 - wear)^14, where D24 is the stock after 24 months of full
 * presence from 0.5.
 *
 * NOT DOUBLE COUNTED. The same stock feeds two readings that are one cause,
 * not two: morale (the game's satisfaction moves by the change in drive, the
 * old separate satisfaction accrual is removed) and output (the multiplier).
 * Trust is a different mechanism (a belief about the man, which drives leaving
 * and the trust drag on commitment) and keeps its own accrual.
 */
export const DRIVE_GAIN = 0.04; // authored: the monthly share of the room left that a seen king builds
const DRIVE_FULL_24 = 1 - 0.5 * Math.pow(1 - DRIVE_GAIN, 24);
export const DRIVE_WEAR = 1 - Math.pow(0.5 / DRIVE_FULL_24, 1 / 14); // derived
export const OUTPUT_MULTIPLIER_PER_DRIVE = 2; // owner: presence lifts performance by 100%
export const outputMultiplier = (drive: number): number => OUTPUT_MULTIPLIER_PER_DRIVE * clamp01(drive);

export function stepDrive(drive: number, presence: number): number {
  const d = clamp01(drive);
  const f = clamp((clamp01(presence) - PRESENCE_NEUTRAL) / (PRESENCE_ACTIVE - PRESENCE_NEUTRAL), -1, 1);
  return f >= 0 ? clamp01(d + f * DRIVE_GAIN * (1 - d)) : clamp01(d + f * DRIVE_WEAR * d);
}

/**
 * One month of governing. Accrual is proportional to the room left, so a
 * well-loved ruler gains slowly at the top and a distrusted one recovers at a
 * visible pace; decay is absolute, so absence always costs the same amount.
 */
export const PRESENCE_NEUTRAL = 0.35; // break-even: neither seen nor missed
export function stepRulerStanding(s: RulerStanding, presence: number): RulerStanding {
  const p = clamp01(presence);
  const drive0 = s.drive ?? 0.5;
  const drive = stepDrive(drive0, p);
  // morale is the same stock read another way: it moves by what drive moved
  const satisfaction = clamp01(s.satisfaction + (drive - drive0));
  // continuous: any presence above neutral earns in proportion, any below costs in proportion.
  const f = clamp((p - PRESENCE_NEUTRAL) / (PRESENCE_ACTIVE - PRESENCE_NEUTRAL), -1, 1);
  if (f >= 0) {
    return {
      trust: clamp01(s.trust + f * PRESENCE_GAIN_TRUST * (1 - s.trust)),
      satisfaction, drive,
      reputation: clamp(s.reputation + f * PRESENCE_GAIN_REPUTATION * (1 - s.reputation / 100), 0, 100),
    };
  }
  const g = -f;
  return {
    trust: clamp01(s.trust - g * PRESENCE_DECAY_TRUST),
    satisfaction, drive,
    reputation: clamp(s.reputation - g * PRESENCE_DECAY_REPUTATION, 0, 100),
  };
}

// ------------------------------------------------------- leaving a kingdom

/**
 * Leaving is not a mood. It costs money, needs somewhere to go, and takes more
 * than one bad month to reach. Four separate signals, on purpose:
 *   1. TRUST IN THE RULER (0.45) - the main spring. A kingdom can be materially
 *      fine and still lose trust in the man running it; that is the state that
 *      makes people think about leaving, and it is NOT the same number as
 *      satisfaction.
 *   2. GENERAL SATISFACTION (0.25) - a poor month adds pressure, but cannot
 *      cause a departure on its own.
 *   3. KNOWING SOMEWHERE TO GO (0.2) - the least informed leave last.
 *   4. MEANS TO MOVE (0.1) - about three months of expenses. The poorest leave
 *      last, because they cannot afford the road.
 * The culture's home attachment shrinks the whole thing, by up to half.
 *
 * THE BOUND: pressure only builds `leaveResolve`, and resolve must reach
 * leaveBarrier(wealth, expenses) before the model will even consider the move. One terrible month
 * therefore cannot produce an exodus: it takes a sustained push to get there,
 * and when the ruler earns trust back the resolve drains back toward what the present pressure supports.
 */
export const LEAVE_PUSH = 0.45; // pressure above this starts to build resolve
/**
 * ONE time constant, and the rest is mechanism. The wish to leave is a leaky
 * integrator: each month it moves LEAVE_RATE of the way toward what the present
 * pressure supports (`over`). Its ceiling is therefore not a number someone
 * picked: it is where building and fading balance, the pressure itself. A
 * kingdom that is merely unhappy settles low and stays there; only a real
 * collapse settles high. LEAVE_RATE is authored (a ten-month settling time).
 */
export const LEAVE_RATE = 0.1;
export const LEAVE_COST_MONTHS = 3; // months of expenses a move costs

export interface LeaveSignals {
  satisfaction: number;
  rulerTrust: number;
  knownElsewhere: number;
  wealth: number;
  expenses: number;
  homeAttachment: number;
  /** below the poverty line the wish to leave jumps, even though the means to leave have gone */
  belowPoverty: boolean;
  /** past the dissatisfaction line a private grumble becomes a plan */
  pastDissatisfaction: boolean;
  /** smooth versions (0.5 at the line); used when present so a small change still moves the pressure */
  povertyDegree?: number;
  dissatisfactionDegree?: number;
}

/** 0..1 how hard this person is being pushed toward the road, right now. */
export function leavePressure(s: LeaveSignals): number {
  const trustGap = 1 - clamp01(s.rulerTrust);
  const sad = 1 - clamp01(s.satisfaction);
  const knows = clamp01(s.knownElsewhere);
  const means = clamp01(s.wealth / Math.max(1, s.expenses * LEAVE_COST_MONTHS));
  // thresholds, not only gradients: crossing either line adds a step, not a slope
  const line = 0.12 * (s.povertyDegree ?? (s.belowPoverty ? 1 : 0)) + 0.1 * (s.dissatisfactionDegree ?? (s.pastDissatisfaction ? 1 : 0));
  const pull = 0.45 * trustGap + 0.25 * sad + 0.2 * knows + 0.1 * means + line;
  return clamp01(pull * (1 - 0.5 * clamp01(s.homeAttachment)));
}

/** One month of resolve: it builds only while the pressure is sustained, and it fades otherwise. */
export function stepLeaveResolve(current: number, s: LeaveSignals): number {
  const p = leavePressure(s);
  const cur = clamp01(current);
  const target = p <= LEAVE_PUSH ? 0 : (p - LEAVE_PUSH) / (1 - LEAVE_PUSH);
  return clamp01(cur + LEAVE_RATE * (target - cur));
}

/**
 * How resolved a person must be before leaving is a candidate: the cost of the
 * road against what they have. Someone with three months of expenses to spare
 * needs less resolve than someone with nothing, and nobody can decide in a
 * single month (the settling rate is the floor). Derived per person, no shared
 * threshold. Destination crowding is the aggregate limit and lives in WorldLayer.
 */
export function leaveBarrier(wealth: number, expenses: number, povertyDegree = 0): number {
  const cost = Math.max(1, expenses) * LEAVE_COST_MONTHS;
  const road = LEAVE_RATE + (1 - LEAVE_RATE) * (cost / (Math.max(0, wealth) + cost));
  // Below the line people are in the domain of losses and take the gamble (Kahneman and Tversky:
  // risk seeking for losses). A destitute household does not wait to afford the road, it goes on
  // credit, kin or foot (Stark, migration as a household strategy). The size of the discount is
  // the loss aversion already in the model: staying is felt 2.25 times as heavy as the road, so
  // at full poverty the bar falls to 1/2.25 of its height. No new constant, and never zero.
  return road * (1 - clamp01(povertyDegree) * (1 - 1 / LOSS_AVERSION));
}

/** The signals for one actor, from what the adapter measured. */
export function leaveSignalsOf(a: ActorView, w: WorldView): LeaveSignals {
  const eff = effectiveApproval(w);
  const th = thresholdsOf(a, { ...w, approval: eff });
  return {
    satisfaction: eff,
    rulerTrust: clamp01((w.rulerTrust ?? w.approval) - taxApprovalPenalty(w) * 0.5),
    knownElsewhere: clamp01(w.knownElsewhere ?? 0.5),
    wealth: Math.max(0, a.wealth),
    expenses: Math.max(1, a.expenses),
    homeAttachment: clamp01(a.culture?.dims.homeAttachment ?? 0.5),
    belowPoverty: th.belowPoverty,
    pastDissatisfaction: th.pastDissatisfaction,
    povertyDegree: th.povertyDegree,
    dissatisfactionDegree: th.dissatisfactionDegree,
  };
}

// ----------------------------------------------------------------- actions

export type ActionId =
  // ruler
  | 'r_hold' | 'r_probe' | 'r_cut_tax' | 'r_raise_tax' | 'r_subsidize' | 'r_stipend_floor' | 'r_reserve' | 'r_invest_place' | 'r_grant_concession' | 'r_seek_pact'
  // business
  | 'b_hold' | 'b_raise_price' | 'b_cut_price' | 'b_hire' | 'b_reduce_crew' | 'b_expand' | 'b_stock_up' | 'b_seek_pact' | 'b_borrow' | 'b_close'
  // worker
  | 'w_stay' | 'w_ask_raise' | 'w_switch_job' | 'w_voice' | 'w_upskill'
  // citizen
  | 'c_save' | 'c_seek_work' | 'c_leisure' | 'c_charity' | 'c_start_business' | 'c_petition' | 'c_defect';

export interface Ctx {
  a: ActorView;
  w: WorldView;
  needs: Needs;
  bb: Blackboard;
  map: InfluenceMap | null;
  /**
   * Loss aversion as THIS person weighs it (Kahneman and Tversky). Cultures
   * uneasy with the unknown feel a loss more sharply; the default is 2.25.
   */
  loss: number;
  /** blur a 0..1 reading by how little the actor knows */
  see: (x: number, knownness?: number) => number;
}

export interface Consideration {
  name: string;
  weight: number;
  curve: Curve;
  input: (c: Ctx) => number;
  /** if the curved value is below VETO_BELOW the action is dropped */
  veto?: boolean;
  /** research idea this rule comes from (shown in docs, not at runtime) */
  from?: string;
}

export interface ActionDef {
  id: ActionId;
  role: Role;
  /** the game action or function this maps to when integrated */
  hook: string;
  /** months a started action keeps a small inertia bonus (tempo, switching cost) */
  commit: number;
  /** months of recurring spend if chosen (long campaign vs long economy) */
  horizon?: number;
  /** needs the influence map to pick a cell */
  place?: Partial<Record<Layer, number>>;
  available?: (c: Ctx) => boolean;
  /** how much of a commitment the action is, 0..1. Absent: derived from commit and horizon (commitmentBurden). */
  burden?: number;
  cons: Consideration[];
}

// ------------------------------------------------------- trust and commitment
/**
 * Low trust is a punishment of its own, before anyone leaves. Where trust in
 * the ruler is low, people hold back from what binds them for a long time:
 * building, hiring, borrowing, big purchases, new ventures (Knack and Keefer
 * 1997, QJE 112(4): trust and civic norms raise investment and growth;
 * https://doi.org/10.1162/003355300555475 is the same author's strand, and
 * Guiso, Sapienza and Zingales 2008 "Trusting the Stock Market", J. Finance,
 * show distrust alone keeps people out of commitments; the mechanism is
 * contract and expropriation risk, which is what a ruler's broken promises are).
 * It acts on the choice itself, as a cost on the committing options, so the
 * drag needs no new state and nothing in it is outcome-level.
 *
 * Trust is LAGGED into confidence: Slovic 1993 (Risk Analysis 13(6), "Perceived
 * Risk, Trust, and Democracy") on the asymmetry principle, trust is destroyed
 * faster than it is built. The ratio reuses LOSS_AVERSION (Kahneman and
 * Tversky), so there is one asymmetry in the model, not two.
 *
 * NOT DOUBLE COUNTED: satisfaction reaches spending through discontent (mood).
 * The options below that carry the drag (hiring, expanding, borrowing, starting
 * a business, long pacts, upskilling, big purchases) read no satisfaction or
 * approval consideration, only margin, backlog, capital and the like, and
 * the drag reads trust only. When the game offers no separate trust signal
 * the drag is zero.
 *
 * CONFIDENCE_RATE and TRUST_DRAG are authored (preference, not measured).
 */
export const CONFIDENCE_RATE = 0.1; // per month, how fast confidence climbs toward trust
export const TRUST_DRAG = 0.3; // the most score a fully committing option can lose at zero confidence

/** One month of confidence: toward trust, quickly down, slowly up. */
export function stepConfidence(current: number, trust: number): number {
  const cur = clamp01(current);
  const t = clamp01(trust);
  const rate = t >= cur ? CONFIDENCE_RATE : Math.min(1, CONFIDENCE_RATE * LOSS_AVERSION);
  return clamp01(cur + rate * (t - cur));
}

/** How binding an action is, 0..1: the months it commits plus a third of the months it keeps spending. */
export function commitmentBurden(def: { commit: number; horizon?: number; burden?: number }): number {
  if (def.burden !== undefined) return clamp01(def.burden);
  return clamp01((def.commit + (def.horizon ?? 0) / 3) / 8);
}

/** The score an option loses to low confidence. 0 when no trust signal exists or the actor is the ruler. */
export function trustDrag(w: WorldView, def: { role: Role; commit: number; horizon?: number; burden?: number }): number {
  if (def.role === 'ruler') return 0;
  const conf = w.confidence ?? w.rulerTrust;
  if (conf === undefined) return 0;
  return TRUST_DRAG * (1 - clamp01(conf)) * commitmentBurden(def);
}

const VETO_BELOW = 0.05;
const FLOOR = 0.02;

const K = (name: string, weight: number, curve: Curve, input: (c: Ctx) => number, extra: Partial<Consideration> = {}): Consideration => ({ name, weight, curve, input, ...extra });

/**
 * Sun Tzu, Waging War: "no country has ever profited from protracted war."
 * Here: an action that burns cash every month must fit inside the treasury
 * runway with room to spare. Ratio 1 = the burn exactly uses the runway.
 */
const runwayFit = (horizon: number): Consideration =>
  K('runway_fit', 2, sig(0.34, 12), (c) => {
    const burn = Math.max(1, c.w.ruler.monthlyCommitments - c.w.ruler.monthlyIncome, 1);
    const runway = c.w.ruler.gold / burn;
    return clamp01(runway / horizon / 3);
  }, { veto: true, from: 'Sun Tzu ch.2 Waging War: cost of a long campaign' });

const ownRunwayFit = (horizon: number): Consideration =>
  K('own_runway_fit', 2, sig(0.34, 12), (c) => clamp01(c.a.wealth / Math.max(1, c.a.expenses) / horizon / 3), { veto: true, from: 'Sun Tzu ch.2 Waging War' });

/**
 * Granovetter: join a behaviour once enough of your peers do; the bar is lower
 * for sociable people.
 *
 * MISSING IS NOT ZERO. A share the caller never measured means "nobody told
 * me", not "nobody does this", so it reads as a neutral 0.5. A measured zero
 * is real information and stays zero. Without this distinction an action that
 * has not happened yet can never happen, which is a cold-start trap rather
 * than a threshold.
 */
const peers = (id: ActionId, w = 1.2): Consideration =>
  K('peers_doing', w, sig(0.35, 9), (c) => clamp01((c.a.peersDoing[id] ?? 0.5) * (0.6 + 0.4 * ((c.a.traits.sociability + 1) / 2))), { from: 'Granovetter 1978 threshold models; no measurement is not a zero' });

/** The ruler's tax bite as a subject feels it. Complaints and exits rise with it, not with the tax rate label. */
const taxBite = (w: number): Consideration =>
  K('tax_bite', w, LIN, (c) => 0.5 + 0.5 * Math.tanh(6 * (c.w.rulerTaxDelta ?? 0)), { from: 'fiscal burden, then Hirschman voice and exit: people complain and leave when the bite is felt' });

/** A new practice spreading in the world (Era.ts). Rogers: the early adopter captures the advantage. */
const newPractice = (w: number): Consideration =>
  K('new_practice', w, LIN, (c) => clamp01(c.w.eraAdoption ?? 0), { from: 'Rogers, Diffusion of Innovations: early adopters gain, resisters pay' });

// threshold readers, used as STEP considerations: 0 on the near side, 1 on the far side
// The two lines, as considerations. Scores are a weighted GEOMETRIC mean, so a
// consideration that reads 0 drags the whole score toward the floor: that is how
// a line behaves as a step rather than a slope. The gradients around it (mood,
// the tax bite, the wish to leave) still move behaviour on the near side.
const belowLine = (c: Ctx): number => 0.3 + 0.7 * thresholdsOf(c.a, c.w).povertyDegree;
// The lines enter a geometric mean, where a factor near zero would swallow every other cause. So the near side keeps 0.3 and the far side adds up to 1:
// the line changes behaviour on either side and a small cause still reaches the outcome on the near side.
const pastLine = (c: Ctx): number => 0.3 + 0.7 * thresholdsOf(c.a, c.w).dissatisfactionDegree;
const hasMargin = (w: number): Consideration => K('margin', w, LIN, (c) => 1 - thresholdsOf(c.a, c.w).povertyDegree, { veto: true, from: 'poverty line: you cannot spare what you do not have' });

const unknown = (): Consideration => K('uncertainty', 1.5, LIN, (c) => 1 - c.a.knownness, { from: 'Sun Tzu ch.3: know yourself and the other' });

export const ACTIONS: readonly ActionDef[] = [
  // ---------------------------------------------------------------- ruler
  { id: 'r_hold', role: 'ruler', hook: 'no-op (advance the month)', commit: 0, cons: [
    K('calm', 1.5, LIN, (c) => 1 - Math.max(c.w.shortage, c.w.unemployment, 1 - c.w.approval)),
    K('status_quo', 0.7, LIN, () => 0.45, { from: 'Simon satisficing: good enough, stop searching' }),
  ] },
  { id: 'r_probe', role: 'ruler', hook: 'advisorBriefing(state) in advisor.ts', commit: 1, cons: [
    unknown(),
    K('stale_facts', 1.2, LIN, (c) => 1 - (c.bb.knownness('shortage', c.w.month) + c.bb.knownness('approval', c.w.month)) / 2, { from: 'Sun Tzu ch.13 use of spies: information is cheap, mistakes are not' }),
  ] },
  { id: 'r_cut_tax', role: 'ruler', hook: 'SET_TAX_POLICY (taxPolicy.ts normalizeTaxPolicy)', commit: 2, horizon: 6, available: (c) => c.w.ruler.taxTakePct > 0, cons: [
    K('discontent', 2, pow(1.5), (c) => 1 - c.w.approval, { from: 'Sun Tzu ch.1 moral law: the people in accord with the ruler' }),
    K('headroom', 1, LIN, (c) => c.w.ruler.taxTakePct / Math.max(1, c.w.ruler.taxCapPct)),
    runwayFit(6),
  ] },
  { id: 'r_raise_tax', role: 'ruler', hook: 'SET_TAX_POLICY (taxPolicy.ts normalizeTaxPolicy)', commit: 3, available: (c) => c.w.ruler.taxTakePct < c.w.ruler.taxCapPct, cons: [
    // gain = how much of the commitments are uncovered; loss = approval at risk. Losses weigh 2.25x.
    K('revenue_vs_approval', 2, LIN, (c) => prospect(clamp01((c.w.ruler.monthlyCommitments - c.w.ruler.monthlyIncome) / Math.max(1, c.w.ruler.monthlyCommitments)), clamp01(0.25 * (1 - c.w.approval) + 0.15 * c.w.unemployment), c.loss), { from: 'Kahneman and Tversky: loss aversion' }),
    K('headroom', 1, INV, (c) => c.w.ruler.taxTakePct / Math.max(1, c.w.ruler.taxCapPct), { veto: true }),
    // a ruler with a deep treasury has no reason to squeeze the people
    K('treasury_thin', 1.5, INV, (c) => clamp01(c.w.ruler.gold / Math.max(1, c.w.ruler.monthlyCommitments - c.w.ruler.monthlyIncome, 1) / 12), { from: 'Sun Tzu ch.2: do not burden the people while the granary is full' }),
  ] },
  { id: 'r_subsidize', role: 'ruler', hook: 'SET_KING_LEVERS startup subsidy (concessions.ts)', commit: 3, horizon: 6, available: (c) => c.w.grantCandidates > 0, cons: [
    K('business_gap', 2, pow(1.3), (c) => 1 - clamp01(c.w.businessCount / Math.max(1, c.w.businessTarget)), { from: 'Sun Tzu ch.3: win by shaping the plan before the fight' }),
    K('unemployment', 1.5, LIN, (c) => c.w.unemployment),
    runwayFit(6),
  ] },
  { id: 'r_stipend_floor', role: 'ruler', hook: 'SET_UNEMPLOYED_FLOOR (centralBank.ts planRecirculation)', commit: 3, horizon: 3, cons: [
    K('zero_wealth', 2, pow(1.3), (c) => c.w.zeroWealth),
    K('inequality', 1, LIN, (c) => c.w.gini),
    runwayFit(3),
  ] },
  { id: 'r_reserve', role: 'ruler', hook: 'treasury buys staples from surplus holders (spending.ts path, then transferGold)', commit: 2, horizon: 4, cons: [
    // Sun Tzu ch.2: feed on the enemy. Buy where goods are cheap and idle, before the shortage arrives.
    K('surplus_to_use', 1.8, LIN, (c) => c.w.surplus, { from: 'Sun Tzu ch.2: forage on the enemy, one cartload of theirs is worth twenty of your own' }),
    K('shortage_coming', 1.6, LIN, (c) => clamp01(c.w.shortage * 0.5 + Math.max(0, c.w.shortageTrend))),
    runwayFit(4),
  ] },
  { id: 'r_invest_place', role: 'ruler', hook: 'BUILD action on the chosen cell (construction.ts)', commit: 2, horizon: 4, place: { demand: 1, supply: -0.6, unrest: 0.5 }, cons: [
    K('urgency', 1.5, sig(0.3, 8), (c) => Math.max(c.w.shortage, 1 - c.w.approval), { from: 'Sun Tzu ch.2: speed, not length' }),
    K('map_signal', 1.5, LIN, (c) => (c.map ? (c.map.best({ demand: 1, supply: -0.6, unrest: 0.5 })?.score ?? 0) / 1.5 : 0), { veto: true, from: 'Sun Tzu ch.10 terrain' }),
    runwayFit(4),
  ] },
  { id: 'r_grant_concession', role: 'ruler', hook: 'GRANT_CONCESSION (concessions.ts)', commit: 1, available: (c) => c.w.grantCandidates > 0, cons: [
    K('business_gap', 2, LIN, (c) => 1 - clamp01(c.w.businessCount / Math.max(1, c.w.businessTarget))),
    K('candidates', 1.2, LIN, (c) => clamp01(c.w.grantCandidates / 5)),
    K('hiring_need', 1, LIN, (c) => c.w.unemployment),
  ] },
  { id: 'r_seek_pact', role: 'ruler', hook: 'contracts.ts negotiateAssetSale / supply contract (not wired yet)', commit: 2, available: (c) => c.w.partnerFit > 0, cons: [
    // Sun Tzu ch.3: the best policy is to attack the enemy's alliances. Here: build ours with good partners.
    K('partner_fit', 2, LIN, (c) => c.w.partnerFit, { from: 'Sun Tzu ch.3: alliances' }),
    K('partner_trust', 1.2, LIN, (c) => ((c.a.bestPartnerTrust ?? 0) + 1) / 2),
    K('need', 1, LIN, (c) => Math.max(c.w.shortage, c.w.surplus)),
  ] },
  // -------------------------------------------------------------- business
  { id: 'b_hold', role: 'business', hook: 'no-op', commit: 0, cons: [
    K('stable', 1.5, LIN, (c) => clamp01(0.5 + (c.a.margin ?? 0))),
    K('status_quo', 0.7, LIN, () => 0.45),
  ] },
  { id: 'b_raise_price', role: 'business', hook: 'npcMarket.ts price offer (askMult) / pricing.ts', commit: 1, cons: [
    K('backlog', 1.8, LIN, (c) => c.a.backlog ?? 0),
    K('shortage', 1.2, LIN, (c) => c.w.shortage),
    K('margin_gain_vs_customer_loss', 1.5, LIN, (c) => prospect(clamp01(0.3 - (c.a.margin ?? 0)), clamp01(0.5 * (1 - (c.a.backlog ?? 0))), c.loss), { from: 'Kahneman and Tversky: losing a customer hurts 2.25x a small extra margin' }),
    K('not_gouging', 1, INV, (c) => (c.a.traits.honesty + 1) / 2 * c.w.shortage, { from: 'Halal rule: no gharar, no gouging' }),
  ] },
    { id: 'b_cut_price', role: 'business', hook: 'npcMarket.ts price offer (askMult) / pricing.ts', commit: 1, cons: [
    K('below_line', 1.6, LIN, belowLine, { from: 'poverty line: sell at cost before selling nothing' }),
    K('inventory', 1.8, LIN, (c) => c.a.inventory ?? 0),
    K('surplus', 1.2, LIN, (c) => c.w.surplus),
    K('margin_room', 1, LIN, (c) => clamp01(0.5 + (c.a.margin ?? 0))),
  ] },
  { id: 'b_hire', role: 'business', hook: 'privateJobs.ts opening / laborOffice.ts', commit: 2, horizon: 3, available: (c) => c.w.unemployment > 0, cons: [
    K('backlog', 2, LIN, (c) => c.a.backlog ?? 0),
    K('labour_available', 1, LIN, (c) => c.w.unemployment),
    ownRunwayFit(3),
  ] },
  { id: 'b_reduce_crew', role: 'business', hook: 'privateJobs.ts release (crew.ts crewSizeFor)', commit: 3, cons: [
    K('losing_money', 2, pow(1.5), (c) => clamp01(-(c.a.margin ?? 0) * 2)),
    K('idle_stock', 1, LIN, (c) => c.a.inventory ?? 0),
    // Sun Tzu ch.7: leave an exit; and the people are the real asset.
    K('keep_people', 1.2, INV, (c) => (c.a.traits.generosity + 1) / 2, { from: 'Sun Tzu ch.10: treat soldiers as children and they follow you' }),
  ] },
  { id: 'b_expand', role: 'business', hook: 'privateLand.ts land request (advisor.ts approval) at the chosen cell', commit: 4, horizon: 12, place: { demand: 1, supply: -1, wealth: 0.4 }, cons: [
    K('margin', 2, pow(1.2), (c) => clamp01((c.a.margin ?? 0) * 2)),
    K('demand_cell', 1.5, LIN, (c) => (c.map ? (c.map.best({ demand: 1, supply: -1, wealth: 0.4 })?.score ?? 0) / 1.4 : 0), { veto: true, from: 'Sun Tzu ch.10 terrain: stand where demand is and rivals are not' }),
    K('ambition', 1, LIN, (c) => (c.a.traits.ambition + 1) / 2),
    newPractice(0.8),
    ownRunwayFit(12),
  ] },
  { id: 'b_stock_up', role: 'business', hook: 'production/stock rules (production.ts)', commit: 2, horizon: 3, cons: [
    K('shortage_coming', 2, LIN, (c) => clamp01(c.w.shortage * 0.5 + Math.max(0, c.w.shortageTrend))),
    K('cheap_now', 1, INV, (c) => clamp01(0.5 + c.w.priceChange / 2)),
    ownRunwayFit(3),
  ] },
  { id: 'b_seek_pact', role: 'business', hook: 'contracts.ts supply contract (not wired yet)', commit: 2, available: (c) => (c.a.bestPartnerTrust ?? -1) > -1, cons: [
    K('input_cost_pressure', 1.4, LIN, (c) => clamp01(0.5 + c.w.priceChange)),
    // Axelrod: cooperate with partners who cooperated before.
    K('partner_trust', 2, LIN, (c) => ((c.a.bestPartnerTrust ?? 0) + 1) / 2, { from: 'Axelrod 1984: reciprocity' }),
  ] },
  { id: 'b_borrow', role: 'business', hook: 'bank.ts qard hasan loan request (no riba)', commit: 3, cons: [
    K('cash_stress', 2, LIN, (c) => c.needs.security),
    K('still_viable', 1.5, LIN, (c) => clamp01(0.4 + (c.a.margin ?? 0))),
    K('repayment_character', 0.8, LIN, (c) => (c.a.traits.honesty + 1) / 2, { from: 'qard hasan: the lender trusts the borrower to repay' }),
  ] },
    { id: 'b_close', role: 'business', hook: 'closureSale.ts', commit: 6, cons: [
    K('below_line', 1.4, LIN, belowLine, { from: 'poverty line: closing frees the capital' }),
    K('hopeless', 3, pow(2), (c) => clamp01(-(c.a.margin ?? 0) * 2 * c.needs.security), { veto: true, from: 'Sun Tzu ch.3: know when you cannot win and do not fight' }),
    K('no_backlog', 1, INV, (c) => c.a.backlog ?? 0),
  ] },
  // ---------------------------------------------------------------- worker
  { id: 'w_stay', role: 'worker', hook: 'no-op', commit: 0, cons: [
    K('content', 1.5, LIN, (c) => 1 - c.needs.discontent),
    K('status_quo', 0.8, LIN, () => 0.5, { from: 'status quo bias, Kahneman Knetsch Thaler' }),
  ] },
  { id: 'w_ask_raise', role: 'worker', hook: 'wagePressure.ts / wageSettlement.ts request', commit: 3, cons: [
    K('wage_gap', 2, LIN, (c) => clamp01(c.a.wageGap ?? 0)),
    K('employer_can_pay', 1.2, LIN, (c) => clamp01(0.5 + (c.a.margin ?? 0))),
    K('boldness', 0.8, LIN, (c) => (c.a.traits.ambition + 1) / 2),
  ] },
  { id: 'w_switch_job', role: 'worker', hook: 'laborOffice.ts apply to another opening', commit: 4, cons: [
    // Hirschman: exit when voice has failed and loyalty is low.
    K('wage_gap', 1.8, LIN, (c) => clamp01(c.a.wageGap ?? 0), { from: 'Hirschman: exit' }),
    K('must_earn', 1.6, LIN, belowLine, { from: 'poverty line: a bad job beats no job' }),
    K('discontent', 1.6, LIN, (c) => c.needs.discontent, { veto: true }),
    K('low_loyalty', 1, INV, (c) => (c.a.traits.piety + 1) / 2 * 0.5 + (c.a.traits.honesty + 1) / 2 * 0.2),
    K('openings', 1, INV, (c) => c.w.unemployment, { veto: true }),
  ] },
  { id: 'w_voice', role: 'worker', hook: 'conversations.ts / advisor fax to the ruler', commit: 2, cons: [
    K('discontent', 1.6, LIN, (c) => c.needs.discontent, { from: 'Hirschman: voice' }),
    K('loyalty', 1.2, LIN, (c) => (c.a.traits.piety + 1) / 4 + (c.a.traits.sociability + 1) / 4),
    K('line_crossed', 2, LIN, pastLine, { from: 'dissatisfaction line: past it a grumble becomes a demand' }),
    taxBite(1),
    peers('w_voice'),
  ] },
  { id: 'w_upskill', role: 'worker', hook: 'skills.ts training', commit: 3, horizon: 3, cons: [
    K('ambition', 1.8, LIN, (c) => (c.a.traits.ambition + 1) / 2),
    K('security_ok', 1.2, INV, (c) => c.needs.security),
    K('wage_gap', 1, LIN, (c) => clamp01(c.a.wageGap ?? 0)),
  ] },
  // --------------------------------------------------------------- citizen
  // below the poverty line there is nothing to save: the action stops existing
  { id: 'c_save', role: 'citizen', hook: 'no-op (keep silver)', commit: 0, cons: [
    hasMargin(1.6),
    K('security', 1.8, LIN, (c) => c.needs.security),
    K('status_quo', 0.7, LIN, () => 0.45),
  ] },
  { id: 'c_seek_work', role: 'citizen', hook: 'laborOffice.ts apply', commit: 1, available: (c) => !c.a.employed, cons: [
    K('livelihood', 2.4, LIN, (c) => c.needs.livelihood),
    K('must_earn', 2.2, LIN, belowLine, { from: 'poverty line: below it, any work at any wage' }),
    K('openings', 1, INV, (c) => c.w.unemployment),
  ] },
  // below the line, an evening out is not a choice anyone has
  { id: 'c_leisure', role: 'citizen', hook: 'needs.ts resolvePreferredLeisureTheme + spending.ts', commit: 0, burden: 0.3, cons: [
    hasMargin(1.6),
    K('belonging', 1.4, LIN, (c) => c.needs.belonging),
    K('can_afford', 1.6, INV, (c) => c.needs.security, { veto: true }),
    K('low_mood', 1, LIN, (c) => c.needs.discontent),
  ] },
  { id: 'c_charity', role: 'citizen', hook: 'assetShares.ts / zakat (B32, not built)', commit: 1, cons: [
    hasMargin(1.6),
    K('duty', 1.8, LIN, (c) => c.needs.duty, { from: 'zakat / sadaqa, game design law' }),
    K('generosity', 1.4, LIN, (c) => (c.a.traits.generosity + 1) / 2),
    K('can_afford', 1.6, INV, (c) => c.needs.security, { veto: true }),
    peers('c_charity', 1),
  ] },
  { id: 'c_start_business', role: 'citizen', hook: 'privateLand.ts land request + concessions.ts', commit: 4, horizon: 6, place: { demand: 1, supply: -1 }, available: (c) => !c.a.employed || c.a.wealth > 200, cons: [
    K('ambition', 1.8, pow(1.3), (c) => (c.a.traits.ambition + 1) / 2),
    K('business_gap', 1.4, LIN, (c) => 1 - clamp01(c.w.businessCount / Math.max(1, c.w.businessTarget))),
    newPractice(1),
    K('demand_cell', 1.2, LIN, (c) => (c.map ? (c.map.best({ demand: 1, supply: -1 })?.score ?? 0) / 1.2 : 0), { veto: true }),
    K('some_capital', 1.4, sig(0.2, 10), (c) => clamp01(c.a.wealth / 300), { veto: true }),
  ] },
  { id: 'c_petition', role: 'citizen', hook: 'conversations.ts / office fax to the advisor', commit: 2, cons: [
    K('discontent', 1.8, LIN, (c) => c.needs.discontent, { from: 'Hirschman: voice' }),
    K('line_crossed', 2.2, LIN, pastLine, { from: 'dissatisfaction line: past it a grumble becomes a demand' }),
    taxBite(1.4),
    K('trust_in_ruler', 1.2, LIN, (c) => c.w.approval),
    peers('c_petition'),
  ] },
  // Leaving is gated by accumulated resolve (see leavePressure), so a single bad
  // month can never empty a kingdom. The considerations below only matter once
  // that gate is open.
  { id: 'c_defect', role: 'citizen', hook: 'visas.ts / provinces.ts move to a rival kingdom (economic exit only)', commit: 6,
    // leaving is an exit from the ruler's realm, not a commitment to it: distrust must never make it harder
    burden: 0,
    available: (c) => (c.a.leaveResolve ?? 0) >= leaveBarrier(c.a.wealth, c.a.expenses, thresholdsOf(c.a, c.w).povertyDegree), cons: [
    K('trust_gap', 2, LIN, (c) => 1 - clamp01(c.w.rulerTrust ?? c.w.approval), { from: 'trust in the ruler, kept separate from satisfaction' }),
    K('satisfaction_gap', 1.2, LIN, (c) => 1 - c.w.approval),
    K('somewhere_to_go', 1.6, LIN, (c) => clamp01(c.w.knownElsewhere ?? 0.5), { from: 'you cannot leave for a place you know nothing about' }),
    K('means_to_move', 1.2, LIN, (c) => clamp01(c.a.wealth / Math.max(1, c.a.expenses * LEAVE_COST_MONTHS))),
    K('staying_power', 1.4, INV, (c) => clamp01(c.a.culture?.dims.homeAttachment ?? 0.5)),
    K('line_crossed', 1.4, LIN, pastLine, { from: 'dissatisfaction line: leaving stops being talk' }),
    K('rival_pull', 1.2, LIN, (c) => c.w.rivalAttraction, { from: 'design law: citizens defect to the better ruler' }),
    taxBite(1), // a spring tax is one of the things that erodes trust in the man, not just in the month
    peers('c_defect', 1.2),
  ] },
];

const BY_ID = new Map<ActionId, ActionDef>(ACTIONS.map((a) => [a.id, a]));
export const actionsFor = (role: Role): ActionDef[] => ACTIONS.filter((a) => a.role === role);

// ---------------------------------------------------------------- deciding

export interface Why {
  name: string;
  value: number; // curved 0..1
  from?: string;
}
export interface Scored {
  id: ActionId;
  score: number;
  vetoedBy?: string;
  why: Why[];
}
export interface Decision {
  actor: number;
  role: Role;
  month: number;
  action: ActionId;
  hook: string;
  score: number;
  /** chosen cell when the action has a place rule */
  cell?: number;
  /** top reasons, signed like judgment.ts: '+runway_fit', '-uncertainty' */
  reasons: string[];
  /** every candidate, best first, so a UI or a test can show "why not that" */
  ranked: Scored[];
  satisficed: boolean;
}

/** Role temperatures: the ruler deliberates (low), a worried citizen is noisier (higher). */
const TEMPERATURE: Record<Role, number> = { ruler: 0.06, business: 0.09, worker: 0.1, citizen: 0.12 };
const SHORTLIST = 3;
const INERTIA = 0.12;

export interface DecideInput {
  actor: ActorView;
  world: WorldView;
  bb?: Blackboard;
  map?: InfluenceMap | null;
}

/** Why a decision was refused. Both are hard guards in code, not comments. */
export type Guard = 'player_ruler' | 'caretaker';

export interface Decision {
  actor: number;
  role: Role;
  month: number;
  action: ActionId;
  hook: string;
  score: number;
  /** chosen cell when the action has a place rule */
  cell?: number;
  /** top reasons, signed like judgment.ts: '+runway_fit', '-uncertainty' */
  reasons: string[];
  /** every candidate, best first, so a UI or a test can show "why not that" */
  ranked: Scored[];
  satisficed: boolean;
  /**
   * false for a blocked decision: nothing may be applied. The game's adapter
   * throws if it is asked to apply an effect for a non-applicable decision.
   */
  applicable: boolean;
  guard?: Guard;
  /** when money leaves the actor's hand, what it went on, from the actor's own culture weights */
  spendOn?: string;
  /** when the actor complains, what about, from the culture's angers against the live grievances */
  complaint?: string;
}

function scoreAction(def: ActionDef, ctx: Ctx, month: number): Scored {
  const why: Why[] = [];
  let wsum = 0;
  let acc = 0;
  for (const k of def.cons) {
    const v = applyCurve(k.curve, k.input(ctx));
    why.push({ name: k.name, value: v, from: k.from });
    if (k.veto && v < VETO_BELOW) return { id: def.id, score: 0, vetoedBy: k.name, why };
    acc += k.weight * Math.log(Math.max(v, FLOOR));
    wsum += k.weight;
  }
  let score = wsum > 0 ? Math.exp(acc / wsum) : 0;
  const drag = trustDrag(ctx.w, def);
  if (drag > 0) {
    score -= drag;
    why.push({ name: 'low_trust_drag', value: 1 - drag, from: 'Knack and Keefer 1997; Slovic 1993' });
  }
  // memory: capped habit bias, and inertia while a recent action is still "in progress"
  const m = ctx.a.memory;
  score += clamp(m.bias[def.id] ?? 0, -MAX_BIAS, MAX_BIAS);
  if (m.lastAction === def.id && m.lastMonth !== undefined && def.commit > 0) {
    const left = 1 - (month - m.lastMonth) / def.commit;
    if (left > 0) score += INERTIA * left;
  }
  return { id: def.id, score: clamp01(score), why };
}

/** Who decides for this actor. An absent rulerMode is 'npc'. */
export function rulerModeOf(a: ActorView): RulerMode {
  return a.rulerMode ?? 'npc';
}

interface Prepared {
  ctx: Ctx;
  ranked: Scored[];
  live: Scored[];
  satisficed: boolean;
  rng: () => number;
}

/**
 * Perception, then scoring. One place, so decide() and recommend() can never
 * disagree about what a ruler is looking at: the player's advice and an NPC's
 * choice come from the same evaluation, which is what makes the advice honest.
 */
function prepare(input: DecideInput): Prepared {
  const { actor, world } = input;
  const bb = input.bb ?? new Blackboard();
  const map = input.map ?? null;
  const rng = makeRng(hashInts(world.seed, actor.id, world.month, ROLE_ID[actor.role]));
  const ua = clamp01(actor.culture?.dims.uncertaintyAvoidance ?? 0.5);
  const ctx: Ctx = {
    a: actor,
    w: world,
    needs: needsOf(actor),
    bb,
    map,
    loss: LOSS_AVERSION * (1 + 0.35 * (ua - 0.5) * 2),
    // Simon: the decider sees a blurred world. Noise shrinks as knownness grows.
    see: (x, k = actor.knownness) => clamp01(x + bell(rng) * 0.3 * (1 - clamp01(k))),
  };
  // perceive once: blur the actor's picture of the world, then score against that picture
  const seen: WorldView = {
    ...world,
    unemployment: ctx.see(world.unemployment),
    zeroWealth: ctx.see(world.zeroWealth),
    approval: clamp01(ctx.see(world.approval) - taxApprovalPenalty(world)),
    approvalIncludesTax: true,
    shortage: ctx.see(world.shortage),
    surplus: ctx.see(world.surplus),
    shortageTrend: clamp(world.shortageTrend + bell(rng) * 0.3 * (1 - actor.knownness), -1, 1),
  };
  ctx.w = seen;

  const defs = actionsFor(actor.role).filter((d) => !d.available || d.available(ctx));
  const scored = defs.map((d) => scoreAction(d, ctx, world.month));
  const live = scored.filter((s) => !s.vetoedBy).sort((x, y) => y.score - x.score || x.id.localeCompare(y.id));
  const ranked = [...live, ...scored.filter((s) => s.vetoedBy)];
  // Satisficing (Simon): an aspiration level, higher for ambitious actors.
  const aspiration = 0.42 + 0.1 * ((actor.traits.ambition + 1) / 2);
  return { ctx, ranked, live, satisficed: live.some((s) => s.score >= aspiration), rng };
}

/** Actions where money visibly leaves the hand, so the culture can say what it was for. */
const SPENDING: ReadonlySet<ActionId> = new Set<ActionId>(['c_leisure', 'c_charity', 'c_start_business', 'r_invest_place']);

/** Draw what the money went on, by the actor's own culture weights. Seeded, so it repeats. */
export function pickSpendFor(a: ActorView, rng: () => number): string | undefined {
  const sp = a.culture?.spends;
  if (!sp) return undefined;
  const keys = Object.keys(sp).sort();
  const total = keys.reduce((t, k) => t + (sp[k] ?? 0), 0);
  if (total <= 0) return undefined;
  let r = rng() * total;
  for (const k of keys) {
    r -= sp[k] ?? 0;
    if (r <= 0) return k;
  }
  return keys[keys.length - 1];
}

/** What this actor would complain about: the live grievance their culture is angriest about. */
export function pickComplaint(a: ActorView, w: WorldView): string | undefined {
  const live = w.grievances;
  if (!live) return undefined;
  const angers = a.culture?.angers ?? {};
  let best: string | undefined;
  let bestV = 0;
  for (const k of Object.keys(live).sort()) {
    const v = clamp01(live[k] ?? 0) * (angers[k] ?? 0.3);
    if (v > bestV) {
      bestV = v;
      best = k;
    }
  }
  return best;
}

function blockedDecision(actor: ActorView, world: WorldView, guard: Guard): Decision {
  const idle = actionsFor(actor.role)[0];
  return {
    actor: actor.id, role: actor.role, month: world.month, action: idle.id,
    hook: 'none: the player decides', score: 0, reasons: ['-' + guard], ranked: [],
    satisficed: false, applicable: false, guard,
  };
}

/**
 * The one entry point for an actor the model runs. Pure and deterministic for
 * the same (actor, world, bb, map).
 *
 * THE GUARD: a ruler whose mode is 'player' or 'caretaker' gets a blocked
 * no-op. A player is never played by the model, and a kingdom left alone does
 * not grow on its own (design law: offline is survival, not growth). Subjects
 * keep acting in both cases; only the ruler's own decisions are refused.
 */
export function decide(input: DecideInput): Decision {
  const { actor, world } = input;
  if (actor.role === 'ruler') {
    const mode = rulerModeOf(actor);
    if (mode !== 'npc') return blockedDecision(actor, world, mode === 'player' ? 'player_ruler' : 'caretaker');
  }
  const { ctx, ranked, live, satisficed, rng } = prepare(input);
  if (live.length === 0) {
    // everything vetoed: fall back to the role's idle action
    const idle = actionsFor(actor.role)[0];
    return { actor: actor.id, role: actor.role, month: world.month, action: idle.id, hook: idle.hook, score: 0, reasons: ['-all_vetoed'], ranked, satisficed: false, applicable: true };
  }

  // NOTHING IS ABSORBED: every live option keeps a probability, however small, and it moves with its score.
  // The older shortlist (top 3, nothing under half the best, nothing under the aspiration when something met it)
  // made a rising grievance invisible until it overtook the leader, which is an effect dying before its outcome.
  // Simon's satisficing is kept as what it is in people: when something is good enough the choice is sharper
  // (lower temperature), not closed to everything else.
  const shortlist = live;
  // Softmax over the options (judgment.ts pickBySoftmax uses the same idea). Seeded.
  const T = TEMPERATURE[actor.role] * (satisficed ? 0.75 : 1) * (1 - 0.2 * ((clamp01(actor.culture?.dims.uncertaintyAvoidance ?? 0.5) - 0.5) * 2));
  const mx = shortlist[0].score;
  const weights = shortlist.map((s) => Math.exp((s.score - mx) / T));
  const total = weights.reduce((s, v) => s + v, 0);
  let r = rng() * total;
  let pick = shortlist[0];
  for (let i = 0; i < shortlist.length; i++) {
    r -= weights[i];
    if (r <= 0) {
      pick = shortlist[i];
      break;
    }
  }

  const def = BY_ID.get(pick.id) as ActionDef;
  let cell: number | undefined;
  if (def.place && ctx.map) cell = ctx.map.best(def.place)?.cell;

  // reasons: the two strongest supports and the weakest link, like judgment.ts "+track_record"
  const byVal = [...pick.why].sort((a, b) => b.value - a.value);
  const reasons = [...byVal.slice(0, 2).map((w) => '+' + w.name), '-' + byVal[byVal.length - 1].name];
  return {
    actor: actor.id, role: actor.role, month: world.month, action: pick.id, hook: def.hook,
    score: pick.score, cell, reasons, ranked, satisficed, applicable: true,
    spendOn: SPENDING.has(pick.id) ? pickSpendFor(actor, rng) : undefined,
    complaint: pick.id === 'c_petition' || pick.id === 'w_voice' || pick.id === 'c_defect' ? pickComplaint(actor, ctx.w) : undefined,
  };
}

/** One piece of advice for a human ruler. Advisory only: it carries no effect. */
export interface Recommendation {
  action: ActionId;
  hook: string;
  score: number;
  /** signed reasons, same format as Decision.reasons */
  reasons: string[];
  /** full consideration values, so a briefing can explain the ranking */
  why: Why[];
  cell?: number;
  advisory: true;
}

/**
 * What the model would do if this ruler were an NPC, offered as advice.
 * A player's ruler is never decided for, so this is the only output the game
 * may show them: a ranked shortlist with its reasons, and no applicable effect.
 * Returns [] for any role other than ruler.
 */
export function recommend(input: DecideInput, count = 3): Recommendation[] {
  const { actor, world } = input;
  if (actor.role !== 'ruler') return [];
  const { ctx, live } = prepare(input);
  const top = live.slice(0, Math.max(1, count));
  return top.map((s) => {
    const def = BY_ID.get(s.id) as ActionDef;
    const byVal = [...s.why].sort((a, b) => b.value - a.value);
    return {
      action: s.id,
      hook: def.hook,
      score: s.score,
      reasons: [...byVal.slice(0, 2).map((w) => '+' + w.name), '-' + byVal[byVal.length - 1].name],
      why: s.why,
      cell: def.place && ctx.map ? ctx.map.best(def.place)?.cell : undefined,
      advisory: true as const,
    };
  });
}

// ------------------------------------------------------------------ memory

/**
 * Learn from a realised outcome in -1..1 (decision-outcome join, like
 * judgment.ts logOutcome). Moves the bias a small step toward the result and
 * clamps at +/-MAX_BIAS, so experience tilts choices but never overrules the
 * considerations. This is the answer to "learning from outcomes can lock in
 * a bad economy" (handoff section 9).
 */
export function learn(mem: Memory, action: ActionId, outcome: number, month: number): Memory {
  const cur = mem.bias[action] ?? 0;
  const next = clamp(cur + 0.25 * (clamp(outcome, -1, 1) * MAX_BIAS - cur), -MAX_BIAS, MAX_BIAS);
  return { lastAction: action, lastMonth: month, bias: { ...mem.bias, [action]: next } };
}

/** Bias drifts back to zero every month so old lessons fade (same spirit as mind.ts decay). */
export function fade(mem: Memory): Memory {
  const bias: Partial<Record<ActionId, number>> = {};
  for (const k of Object.keys(mem.bias) as ActionId[]) {
    const v = (mem.bias[k] ?? 0) * 0.9;
    if (Math.abs(v) > 0.005) bias[k] = v;
  }
  return { ...mem, bias };
}

/**
 * Axelrod's tit-for-tat with forgiveness: copy the partner's last move, but
 * forgive a defection with probability `forgive` so one mistake does not
 * end a trade relationship for good. Trust is -1..1.
 */
export function updateTrust(trust: number, partnerCooperated: boolean, rng: () => number, forgive = 0.1): number {
  if (partnerCooperated) return clamp(trust + 0.25 * (1 - trust), -1, 1);
  if (rng() < forgive) return clamp(trust - 0.05, -1, 1);
  // trust falls faster than it grows (loss aversion again)
  return clamp(trust - 0.25 * LOSS_AVERSION * 0.5 * (1 + trust) - 0.1, -1, 1);
}
