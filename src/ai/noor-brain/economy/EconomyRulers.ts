/**
 * EconomyRulers.ts - the line of rulers and the succession of kings. NEW FILE.
 *
 * A faithful port of economy/kingdom_economy/rulers.py (release v3). One man on the throne at a time, each with his own
 * character, and what his reign did. Every ruler reaches the economy only through seams that already exist - authority
 * (tax, relief, property rights, favouritism), freedom (movement, permits, which trades are open), education (who pays,
 * who may go, whether girls go) - and the crown purse (war, building, court). Nothing here touches a price or a
 * decision directly, which is why it can be ported without touching the engine's arithmetic.
 *
 * THE CHARACTERS ARE AUTHORED, NOT MEASURED. Five readings of a king, in the same spirit as params.AUTHORED: the point
 * is to see whether a man's choices move the economy at all, not to claim this is how kings were. The five are carried
 * unchanged, with the reference's own one-line promise for each.
 *
 * THE RANDOM STREAM IS ITS OWN. The reference gives the rulers their own generator, seeded `seed + 7717`, so a kingdom
 * with kings and a kingdom without are otherwise the same run. The port does the same: the same seed, the same draws,
 * the same line of men.
 *
 * WHEN THE RULER ACTS: at the START of the year, before the households are read (engine.py step), so a new tax or a new
 * permit bites in the year it is set. The metrics a reign is judged by are the PREVIOUS year's row, because that is the
 * last one recorded when the ruler is called. A reign ends at the start of a year, once its length has run out: the old
 * man governs that one last year and the next is installed for the year after.
 *
 * Research: rulers.py (v3) line for line. The succession risk weights and the usurper's kind weights are the
 * reference's authored numbers, carried unchanged; they are not findings about real dynasties.
 */

import { integers, type Pcg64 } from './NumpyRandom';
import type { Society } from './EconomySociety';

export interface RulerKind {
  tax: number; relief: number; property: number; favour: number;
  may_move: boolean; may_trade: boolean; may_open: boolean; permit: number;
  edu_paid: 'household' | 'shared' | 'crown'; edu_crown: number; girls: boolean;
  war: number; build: number; court: number;
  promise: string;
}

/** The five authored characters, exactly as the reference has them. */
export const KINDS: Record<string, RulerKind> = {
  just: {
    tax: 1.00, relief: 0.55, property: 1.00, favour: 0.00,
    may_move: true, may_trade: true, may_open: true, permit: 0.0,
    edu_paid: 'shared', edu_crown: 0.5, girls: true,
    war: 0.00, build: 0.05, court: 0.02,
    promise: 'the same law for the rich and the poor',
  },
  greedy: {
    tax: 1.65, relief: 0.00, property: 0.55, favour: 0.45,
    may_move: true, may_trade: true, may_open: true, permit: 0.6,
    edu_paid: 'household', edu_crown: 0.0, girls: false,
    war: 0.02, build: 0.00, court: 0.30,
    promise: "the crown's dues come first",
  },
  weak: {
    tax: 0.70, relief: 0.10, property: 0.30, favour: 0.60,
    may_move: false, may_trade: true, may_open: true, permit: 1.2,
    edu_paid: 'household', edu_crown: 0.0, girls: false,
    war: 0.04, build: 0.00, court: 0.15,
    promise: 'order will be restored',
  },
  warlike: {
    tax: 1.40, relief: 0.05, property: 0.70, favour: 0.20,
    may_move: false, may_trade: true, may_open: true, permit: 0.3,
    edu_paid: 'crown', edu_crown: 1.0, girls: false,
    war: 0.35, build: 0.00, court: 0.05,
    promise: 'the border will be made safe',
  },
  builder: {
    tax: 1.20, relief: 0.30, property: 1.00, favour: 0.05,
    may_move: true, may_trade: true, may_open: true, permit: 0.0,
    edu_paid: 'crown', edu_crown: 1.0, girls: true,
    war: 0.00, build: 0.40, court: 0.05,
    promise: 'a school and a road in every village',
  },
};

/** The order the reference iterates when it chooses a kind at random: dict insertion order, just to builder. */
export const KIND_ORDER: readonly string[] = ['just', 'greedy', 'weak', 'warlike', 'builder'];

/** The usurper's kind weights, in KIND_ORDER. Authored in the reference. */
export const USURPER_WEIGHTS: readonly number[] = [0.10, 0.30, 0.20, 0.30, 0.10];

export const NAMES: readonly string[] = [
  'Ahmose', 'Senusret', 'Khaemwaset', 'Neferhotep', 'Sobekhotep', 'Intef',
  'Mentuhotep', 'Siptah', 'Bakenrenef', 'Nakhtmin', 'Wahankh', 'Ptahshepses',
  'Iufaa', 'Horemheb', 'Ankhtifi', 'Sarenput', 'Rahotep', 'Nebiryraw',
];

/** One man on the throne. */
export interface Ruler {
  name: string;
  kind: string;
  promise: string;
  father: string;
  born_year: number;
}

/** What a reign is judged by: the row the economy last recorded, in plain numbers. */
export interface Metrics {
  year: number; population: number; median: number; poor: number; ordinary: number; middle: number;
  rich: number; gini: number; treasury: number; tech: number; land_owned: number; firms: number;
  food_price: number; urban: number;
}

/** One reign, as the reference logs it. */
export interface Reign {
  name: string; kind: string; promise: string; heir: string;
  start_year: number; end_year: number;
  start: Metrics; end: Metrics;
  d_pop: number; d_median: number; d_rich: number; d_poor: number; d_treasury: number; d_tech: number;
}

/** The narrow view of a kingdom the rulers need. Nothing else is reached for. */
export interface Ruled {
  year: number;
  cfg: { tax_rate: number; limits_enabled?: boolean; tech_frontier?: number };
  society: Society;
  w: { treasury: number; tech: number; fn: number; f_capital: Float64Array };
  history: Array<Record<string, any>>;
}

export function makeRuler(kind: string, rng: Pcg64, year = 0, father = ''): Ruler {
  const name = NAMES[integers(rng, 0, NAMES.length)];
  return { name, kind, promise: KINDS[kind].promise, father, born_year: year };
}

function metrics(kingdom: Ruled): Metrics {
  const row = kingdom.history.length ? kingdom.history[kingdom.history.length - 1] : {};
  const g = (...keys: string[]): number => {
    for (const k of keys) if (row[k] !== undefined && row[k] !== null) return Number(row[k]);
    return 0.0;
  };
  return {
    year: Math.trunc(kingdom.year),
    population: Math.trunc(g('pop', 'population')),
    median: g('median_ratio', 'median_income_ratio'),
    poor: g('share_poor'), ordinary: g('share_ordinary'), middle: g('share_middle'), rich: g('share_rich'),
    gini: g('gini_wealth'), treasury: g('treasury'), tech: g('tech'),
    land_owned: g('land_owned'), firms: g('firms'), food_price: g('food_price'), urban: g('urban_share'),
  };
}

/** numpy's Generator.choice(list, p=...): one uniform, then the cumulative sum. */
export function chooseWeighted(rng: Pcg64, weights: readonly number[]): number {
  const u = rng.nextDouble();
  let cum = 0;
  for (let i = 0; i < weights.length; i++) {
    cum += weights[i];
    if (u < cum) return i;
  }
  return weights.length - 1;
}

/**
 * One man on the throne at a time, a son or a usurper after him. Ported from rulers.RulerState; the draw order is the
 * reference's, so the same seed gives the same line of men.
 */
export class RulerState {
  readonly rng: Pcg64;
  readonly sons_share: number;
  ruler: Ruler;
  reign_started = 0;
  reign_length: number;
  log: Reign[] = [];
  start_metrics: Metrics | null = null;
  current: { start_year: number; metrics: Metrics | null };

  constructor(rng: Pcg64, first = 'just', sonsShare = 0.6) {
    this.rng = rng;
    this.sons_share = sonsShare;
    this.ruler = makeRuler(first, rng, 0);
    this.reign_started = 0;
    this.reign_length = integers(rng, 8, 34);
    this.current = { start_year: 0, metrics: null };
  }

  /** What a king does to the kingdom this year: he writes the seams, and nothing else. */
  apply(kingdom: Ruled): void {
    const k = KINDS[this.ruler.kind];
    const s = kingdom.society;
    if (!s || !s.authority || !s.freedom || !s.education) return;
    const base = kingdom.cfg.tax_rate;
    s.authority.tax_rate = base * k.tax;
    s.authority.relief_share = k.relief;
    s.authority.property_rights = k.property;
    s.authority.favouritism = k.favour;
    s.freedom.may_move = k.may_move;
    s.freedom.may_trade = k.may_trade;
    s.freedom.may_open_workshop = k.may_open;
    s.freedom.permit_cost = k.permit;
    s.education.paid_by = k.edu_paid;
    s.education.crown_share = k.edu_crown;
    s.education.girls_allowed = k.girls;
  }

  /** What he spends the purse on: war, building, the court. The reference's own three, in its own order. */
  spend(kingdom: Ruled): void {
    const k = KINDS[this.ruler.kind];
    const w = kingdom.w;
    if (w.treasury <= 0) return;
    if (k.war > 0) {
      const out = Math.min(w.treasury, k.war * w.treasury);
      w.treasury -= out;
      const fn = Math.trunc(w.fn ?? 0);
      if (fn) for (let i = 0; i < fn; i++) w.f_capital[i] *= (1.0 - 0.25 * k.war);
      w.tech *= (1.0 - 0.0015 * k.war);
    }
    if (k.build > 0) {
      const out = Math.min(w.treasury, k.build * w.treasury);
      w.treasury -= out;
      w.tech *= 1.0 + 0.010 * k.build;
    }
    // a king may reach the frontier sooner, never pass it: the building programme is the one route to technology that
    // does not go through the engine's own growth, so the limit is held here as well as there
    if (kingdom.cfg.limits_enabled) w.tech = Math.min(w.tech, kingdom.cfg.tech_frontier ?? w.tech);
    if (k.court > 0) w.treasury -= Math.min(w.treasury, k.court * w.treasury);
  }

  /** The clock and the succession, at the start of a year. */
  advance(kingdom: Ruled): void {
    if (this.start_metrics === null) {
      this.start_metrics = metrics(kingdom);
      this.current.metrics = this.start_metrics;
    }
    this.apply(kingdom);
    this.spend(kingdom);
    if (kingdom.year - this.reign_started >= this.reign_length) this.succeed(kingdom);
  }

  private succeed(kingdom: Ruled): void {
    const end = metrics(kingdom);
    const start = this.start_metrics as Metrics;
    const k = KINDS[this.ruler.kind];
    let risk = 0.0;
    if (k.property < 0.5) risk += 0.45;
    if (end.median < start.median - 0.02) risk += 0.25;
    if (end.treasury <= 0.0) risk += 0.20;
    if (k.war > 0.2) risk += 0.10;
    const heir = this.rng.nextDouble() < risk ? 'usurper' : 'son';
    let nxt: Ruler;
    if (heir === 'son') {
      const kind = this.rng.nextDouble() < 0.7 ? this.ruler.kind : KIND_ORDER[integers(this.rng, 0, KIND_ORDER.length)];
      nxt = makeRuler(kind, this.rng, kingdom.year, this.ruler.name);
    } else {
      const kind = KIND_ORDER[chooseWeighted(this.rng, USURPER_WEIGHTS)];
      nxt = makeRuler(kind, this.rng, kingdom.year);
    }
    this.log.push({
      name: this.ruler.name, kind: this.ruler.kind, promise: this.ruler.promise, heir,
      start_year: Math.trunc(this.reign_started), end_year: Math.trunc(kingdom.year),
      start, end,
      d_pop: end.population - start.population,
      d_median: end.median - start.median,
      d_rich: end.rich - start.rich,
      d_poor: end.poor - start.poor,
      d_treasury: end.treasury - start.treasury,
      d_tech: end.tech - start.tech,
    });
    this.ruler = nxt;
    this.reign_started = Math.trunc(kingdom.year);
    this.reign_length = integers(this.rng, 8, 34);
    this.start_metrics = metrics(kingdom);
    this.current = { start_year: Math.trunc(kingdom.year), metrics: this.start_metrics };
  }

  /** The last reign, closed at the end of a run. */
  close(kingdom: Ruled): Reign[] {
    const end = metrics(kingdom);
    const start = this.start_metrics as Metrics;
    this.log.push({
      name: this.ruler.name, kind: this.ruler.kind, promise: this.ruler.promise, heir: 'end',
      start_year: Math.trunc(this.reign_started), end_year: Math.trunc(kingdom.year),
      start, end,
      d_pop: end.population - start.population,
      d_median: end.median - start.median,
      d_rich: end.rich - start.rich,
      d_poor: end.poor - start.poor,
      d_treasury: end.treasury - start.treasury,
      d_tech: end.tech - start.tech,
    });
    return this.log;
  }
}
