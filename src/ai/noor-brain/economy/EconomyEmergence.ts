/**
 * EconomyEmergence.ts - culture and education appearing on their own, out of the state of the world. NEW FILE.
 *
 * A faithful port of economy/kingdom_economy/emergence.py (release v3). Nothing here fires on a calendar year. Each of
 * the two is a stock that grows when the world makes it possible and shrinks when it does not:
 *
 *   market norms  need strangers. They grow with the share of people living in towns and with how much trading is
 *                 going on, and they fade without contact.
 *   schooling     needs a town big enough to keep a teacher, a household income high enough to spare a child, and a
 *                 crown with something to spend.
 *
 * Both are reported with the year they appeared and the state of the world just before, so the appearance can be
 * checked rather than assumed.
 *
 * EVERY NUMBER IN `Emergence` IS AUTHORED. The floors, the contact rate, the decay, the growth rates, the cost and
 * threshold bands, the crown's share: all hand-set in the reference, none of them found by measurement. They are a
 * person's guess at how a market culture and a habit of schooling come about, carried here unchanged so the port
 * behaves like the reference and so that anybody reading this file sees what kind of number they are looking at. If
 * they are ever replaced by something measured, that replacement is a finding and this paragraph must go with them.
 */

import { median } from './EconomyMath';
import type { Society } from './EconomySociety';

/** The authored rules for how the two appear. Every number here is authored, not a measured result. */
export interface Emergence {
  culture_enabled: boolean;
  school_enabled: boolean;
  /** market norms: a population and a town share before strangers can teach anything */
  culture_pop_floor: number;
  culture_urban_floor: number;
  culture_contact_rate: number;
  culture_decay: number;
  /** schooling: a town big enough for a teacher, and a household rich enough to spare a child */
  school_pop_floor: number;
  school_urban_floor: number;
  school_income_floor: number;
  school_growth: number;
  school_seed: number;
  school_cost_high: number;
  school_cost_low: number;
  school_threshold_high: number;
  school_threshold_low: number;
  school_gain_low: number;
  school_gain_high: number;
  school_crown_share: number;
}

/** Emergence(): the reference's own defaults, every one of them authored. */
export function defaultEmergence(): Emergence {
  return {
    culture_enabled: true,
    school_enabled: true,
    culture_pop_floor: 150,
    culture_urban_floor: 0.05,
    culture_contact_rate: 0.45,
    culture_decay: 0.03,
    school_pop_floor: 300,
    school_urban_floor: 0.06,
    school_income_floor: 1.5,
    school_growth: 0.30,
    school_seed: 0.03,
    school_cost_high: 0.30,
    school_cost_low: 0.10,
    school_threshold_high: 3.2,
    school_threshold_low: 0.8,
    school_gain_low: 0.035,
    school_gain_high: 0.075,
    school_crown_share: 0.55,
  };
}

/** The state of the world an appearance is judged against, in plain numbers. */
export interface EmergenceConditions {
  pop: number;
  urban: number;
  median_ratio: number;
  firms_per_adult: number;
  treasury: number;
}

/** One row of the trail: what the world looked like, and what the two stocks were. */
export interface EmergenceTrailRow extends EmergenceConditions { year: number; norms: number; schooling: number }

/** What appeared, and the world just before it did. */
export interface Appearance { year: number; value: number; before: EmergenceTrailRow[]; at: EmergenceConditions }

/** The narrow view of a kingdom the emergence needs. */
export interface Emerging {
  year: number;
  cfg: { adult_age: number };
  society: Society;
  w: { n: number; urban: Int8Array; age: Float64Array; fn: number; treasury: number };
  cur: Record<string, any>;
}

const clip01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const round4 = (x: number): number => Math.round(x * 1e4) / 1e4;

/** EmergenceState: the two stocks, the trail, and what appeared when. */
export class EmergenceState {
  cfg: Emergence;
  norms = 0.0;
  schooling = 0.0;
  appeared: Record<string, Appearance> = {};
  trail: EmergenceTrailRow[] = [];

  constructor(cfg?: Partial<Emergence>) { this.cfg = { ...defaultEmergence(), ...(cfg ?? {}) }; }

  /** What the world looks like this year: the numbers an appearance is judged against. */
  conditions(k: Emerging): EmergenceConditions {
    const n = Math.max(k.w.n, 1);
    let urban = 0;
    for (let i = 0; i < k.w.n; i++) if (k.w.urban[i] === 1) urban += 1;
    urban = k.w.n ? urban / n : 0;
    const h = k.cur.h as { income: Float64Array; ae: Float64Array } | undefined;
    const basket = (k.cur.basket as number | undefined) ?? 1.0;
    let med = 1.0;
    if (h) {
      const ratio = new Float64Array(h.ae.length);
      for (let i = 0; i < h.ae.length; i++) ratio[i] = h.income[i] / Math.max(h.ae[i] * basket, 1e-9);
      med = median(ratio);
    }
    let adults = 0;
    for (let i = 0; i < k.w.n; i++) if (k.w.age[i] >= k.cfg.adult_age) adults += 1;
    const adultCount = Math.max(adults, 1.0);
    return { pop: k.w.n, urban, median_ratio: med, firms_per_adult: k.w.fn / adultCount, treasury: k.w.treasury };
  }

  /** One year: the trail, then each stock, then what appeared, then the seams. */
  advance(k: Emerging): EmergenceConditions {
    const c = this.cfg;
    const st = this.conditions(k);
    this.trail.push({ year: k.year, norms: round4(this.norms), schooling: round4(this.schooling), ...st });
    if (c.culture_enabled) {
      let contact = Math.max(0.0, st.urban - c.culture_urban_floor) / Math.max(1e-9, 1.0 - c.culture_urban_floor);
      if (st.pop < c.culture_pop_floor) contact = 0.0;
      const exchange = Math.min(1.0, st.firms_per_adult * 25.0);
      const drive = c.culture_contact_rate * contact * (0.4 + 0.6 * exchange);
      this.norms = clip01(this.norms + drive * (1.0 - this.norms) - c.culture_decay * this.norms);
    }
    if (c.school_enabled) {
      const ready = st.pop >= c.school_pop_floor && st.urban >= c.school_urban_floor && st.median_ratio >= c.school_income_floor;
      if (ready) {
        if (this.schooling <= 0.0) this.schooling = c.school_seed;
        this.schooling = clip01(this.schooling + c.school_growth * this.schooling * (1.0 - this.schooling));
      } else {
        this.schooling = Math.max(0.0, this.schooling - 0.05 * this.schooling);
      }
    }
    const gates: Array<[string, number, number]> = [['culture', this.norms, 0.05], ['education', this.schooling, 0.02]];
    for (const [name, val, gate] of gates) {
      if (this.appeared[name] === undefined && val >= gate) {
        this.appeared[name] = {
          year: k.year, value: val,
          before: this.trail.slice(Math.max(0, this.trail.length - 6), Math.max(0, this.trail.length - 1)),
          at: st,
        };
      }
    }
    this.apply(k);
    return st;
  }

  /** Write the two stocks into the seams the engine reads. Nothing else is touched. */
  apply(k: Emerging): void {
    const soc = k.society;
    const n = this.norms;
    soc.culture.thrift_norm = 1.0 + 0.55 * n;
    soc.culture.trust_strangers = 0.45 + 0.55 * n;
    soc.culture.schooling_norm = 1.0 + 1.3 * n;
    soc.culture.trade_respect = { trade: 0.55 + 0.45 * n, craft: 1.0, service: 1.0 };
    const c = this.cfg, s = this.schooling, edu = soc.education;
    edu.enabled = s > 0.01;
    if (s > 0.01) {
      edu.min_income_ratio = c.school_threshold_high + (c.school_threshold_low - c.school_threshold_high) * s;
      edu.cost_per_child_year = c.school_cost_high + (c.school_cost_low - c.school_cost_high) * s;
      edu.skill_gain_schooled = c.school_gain_low + (c.school_gain_high - c.school_gain_low) * s;
      edu.paid_by = 'shared';
      edu.crown_share = c.school_crown_share * s;
    }
  }
}
