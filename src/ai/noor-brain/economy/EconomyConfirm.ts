/**
 * EconomyConfirm.ts - the claim check: does each rule actually move the economy the way it is supposed to? NEW FILE.
 *
 * A faithful port of economy/kingdom_economy/confirm.py (release v4). For every claim it runs the same kingdom twice,
 * once with the rule set low and once high, on the same two seeds, and measures one number. A claim is called
 * confirmed only when the effect has the expected sign on every seed and is at least five per cent. Anything else is
 * reported as weak, contradicted, or untestable, and nothing is tuned: a claim that fails is a fact about the model,
 * not a number to adjust.
 *
 * The two seeds and the 150-year horizon are the reference's. The reference's own results are in the fixture this is
 * checked against (tests/fixtures/kingdom-confirm.json), including the ten claims it could not confirm.
 *
 * Nothing here is a design choice of the port. The metrics, the claims, the threshold and the verdict rules are the
 * reference's, carried over so that a claim check can be run from this repo instead of only from the Python side.
 */

import { Kingdom } from './KingdomEconomy';
import { makeConfig, type EconomyConfig } from './EconomyConfig';
import {
  neutralSociety, neutralCulture, neutralAuthority, neutralFreedom, type Society,
} from './EconomySociety';
import { neutralEducation, type Education } from './EconomyEducation';
import { POOR, ORDINARY, MIDDLE, RICH, gini, mean, pairwiseSum } from './EconomyMath';
import type { Households } from './EconomyWorld';

export const SEEDS: readonly number[] = [20261205, 7];
export const HORIZON = 150;
/** Below this relative move, a claim is called weak rather than confirmed. The reference's threshold, not a finding. */
export const MIN_EFFECT = 0.05;

export type Metric = (k: Kingdom) => number;

const adultsOf = (k: Kingdom): Uint8Array => {
  const out = new Uint8Array(k.w.n);
  for (let i = 0; i < k.w.n; i++) out[i] = k.w.age[i] >= k.cfg.adult_age ? 1 : 0;
  return out;
};

const hh = (k: Kingdom): Households => k.cur.h as Households;

/** confirm.py m_wealth: cash, ground at today's price, and workshop capital, per head. */
const mWealth: Metric = (k) => {
  const w = k.w, n = w.n;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += w.cash[i] + w.land[i] * w.land_price + w.cap_[i];
  return sum / Math.max(n, 1);
};

/** m_income: income per adult-equivalent. */
const mIncome: Metric = (k) => {
  const h = hh(k);
  let inc = 0, ae = 0;
  for (let i = 0; i < h.m; i++) { inc += h.income[i]; ae += h.ae[i]; }
  return inc / Math.max(ae, 1e-9);
};

const ratioOverAe = (k: Kingdom, values: Float64Array): Float64Array => {
  const h = hh(k);
  const out = new Float64Array(h.m);
  for (let i = 0; i < h.m; i++) out[i] = values[i] / Math.max(h.ae[i], 1e-9);
  return out;
};

const mGiniIncome: Metric = (k) => gini(ratioOverAe(k, hh(k).income));
const mGiniWealth: Metric = (k) => gini(ratioOverAe(k, hh(k).wealth));

/** m_top10: the share of all household wealth held by the richest tenth, per adult-equivalent. */
const mTop10: Metric = (k) => {
  const w = ratioOverAe(k, hh(k).wealth);
  const sorted = Array.from(w).sort((a, b) => a - b);
  const total = pairwiseSum(sorted);
  const top = pairwiseSum(sorted.slice(Math.trunc(0.9 * sorted.length)));
  return top / Math.max(total, 1e-9);
};

const mShare = (name: 'poor' | 'ordinary' | 'middle' | 'rich'): Metric => (k) => {
  const want = { poor: POOR, ordinary: ORDINARY, middle: MIDDLE, rich: RICH }[name];
  const cls = k.cur.cls as Int8Array;
  let hit = 0;
  for (let i = 0; i < cls.length; i++) if (cls[i] === want) hit += 1;
  return cls.length ? hit / cls.length : 0;
};

const mFirmsPer1000: Metric = (k) => {
  const adults = adultsOf(k);
  let a = 0;
  for (let i = 0; i < adults.length; i++) a += adults[i];
  return (k.w.fn / Math.max(a, 1.0)) * 1000.0;
};

const mUrban: Metric = (k) => {
  let urban = 0;
  for (let i = 0; i < k.w.n; i++) if (k.w.urban[i] === 1) urban += 1;
  return k.w.n ? urban / k.w.n : 0;
};

const mLandPerHh: Metric = (k) => mean(hh(k).land);

const mLandless: Metric = (k) => {
  const h = hh(k);
  let none = 0;
  for (let i = 0; i < h.m; i++) if (h.land[i] <= 0) none += 1;
  return h.m ? none / h.m : 0;
};

const mSkill: Metric = (k) => {
  const adults = adultsOf(k);
  let sum = 0, count = 0;
  for (let i = 0; i < adults.length; i++) if (adults[i]) { sum += k.w.skill[i]; count++; }
  return count ? sum / count : 0;
};

const mSchoolShare: Metric = (k) => {
  const adults = adultsOf(k);
  let hit = 0, count = 0;
  for (let i = 0; i < adults.length; i++) if (adults[i]) { if (k.w.school_years[i] > 0) hit++; count++; }
  return count ? hit / count : 0;
};

const mSchoolYears: Metric = (k) => {
  const adults = adultsOf(k);
  let sum = 0, count = 0;
  for (let i = 0; i < adults.length; i++) if (adults[i]) { sum += k.w.school_years[i]; count++; }
  return count ? sum / count : 0;
};

/** m_traders: the share of workshops that trade, 0 when there are none. */
const mTraders: Metric = (k) => {
  if (!k.w.fn) return 0;
  let trade = 0;
  for (let i = 0; i < k.w.fn; i++) if (k.w.f_sector[i] === 1) trade += 1;
  return trade / k.w.fn;
};

/** Who was born into a class and is now an adult: the base for both mobility measures. */
const bornKnown = (k: Kingdom): { born: number[]; now: number[] } => {
  const born: number[] = [], now: number[] = [];
  for (let i = 0; i < k.w.n; i++) {
    if (k.w.born_class[i] >= 0 && k.w.age[i] >= k.cfg.adult_age) { born.push(k.w.born_class[i]); now.push(k.w.cls[i]); }
  }
  return { born, now };
};

const mUpRate: Metric = (k) => {
  const { born, now } = bornKnown(k);
  if (!born.length) return 0;
  let up = 0;
  for (let i = 0; i < born.length; i++) if (now[i] > born[i]) up += 1;
  return up / born.length;
};

/** m_persistence: how tightly a man's class now tracks the class he was born into. Pearson, and 0 under ten people. */
const mPersistence: Metric = (k) => {
  const { born, now } = bornKnown(k);
  if (born.length < 10) return 0;
  const n = born.length;
  let mb = 0, mn = 0;
  for (let i = 0; i < n; i++) { mb += born[i]; mn += now[i]; }
  mb /= n; mn /= n;
  let cov = 0, vb = 0, vn = 0;
  for (let i = 0; i < n; i++) {
    const db = born[i] - mb, dn = now[i] - mn;
    cov += db * dn; vb += db * db; vn += dn * dn;
  }
  if (vb <= 0 || vn <= 0) return NaN; // numpy's corrcoef gives nan for a constant column; so does this
  return cov / Math.sqrt(vb * vn);
};

/** One claim: the rule, the two settings, the number, and which way it is supposed to move. */
export interface Claim {
  id: number;
  seam: string;
  low: Partial<Society>;
  high: Partial<Society>;
  metric: Metric;
  expect: 'up' | 'down';
  note: string;
}

const culture = (o: Partial<ReturnType<typeof neutralCulture>>) => ({ culture: { ...neutralCulture(), ...o } });
const authority = (o: Partial<ReturnType<typeof neutralAuthority>>) => ({ authority: { ...neutralAuthority(), ...o } });
const freedom = (o: Partial<ReturnType<typeof neutralFreedom>>) => ({ freedom: { ...neutralFreedom(), ...o } });
const education = (o: Partial<Education>) => ({ education: { ...neutralEducation(), ...o } });

const claim = (
  id: number, seam: string, low: Partial<Society>, high: Partial<Society>, metric: Metric,
  expect: 'up' | 'down', note: string,
): Claim => ({ id, seam, low, high, metric, expect, note });

/** confirm.py CLAIMS: the nineteen, in the reference's order and wording. */
export const CLAIMS: readonly Claim[] = [
  claim(1, 'culture.thrift_norm', culture({ thrift_norm: 1.0 }), culture({ thrift_norm: 1.6 }), mWealth, 'up',
    'a thriftier culture leaves the kingdom richer'),
  claim(2, 'culture.trust_strangers', culture({ trust_strangers: 1.0 }), culture({ trust_strangers: 0.35 }), mFirmsPer1000, 'down',
    'men who do not trust strangers open fewer workshops'),
  claim(3, 'culture.trade_respect(trade)', culture({ trade_respect: { trade: 1.0 } }), culture({ trade_respect: { trade: 0.2 } }), mTraders, 'down',
    'a trade held in low regard attracts fewer men'),
  claim(4, 'culture.schooling_norm', culture({ schooling_norm: 1.0 }), culture({ schooling_norm: 2.5 }), mSchoolShare, 'up',
    'a culture that values learning schools more children'),
  claim(5, 'authority.tax_rate', authority({ tax_rate: 0.06 }), authority({ tax_rate: 0.25 }), mGiniIncome, 'down',
    'a heavier tax narrows the income spread'),
  claim(6, 'authority.relief_share', authority({ relief_share: 0.2 }), authority({ relief_share: 0.8 }), mShare('poor'), 'down',
    'more relief means fewer poor'),
  claim(7, 'authority.protected(poor)', authority({ protected: { poor: 1.0 } }), authority({ protected: { poor: 3.0 } }), mShare('poor'), 'down',
    'a law that protects the poor keeps more of them out of want'),
  claim(8, 'authority.favouritism', authority({ favouritism: 0.0 }), authority({ favouritism: 0.7 }), mTop10, 'up',
    'favouritism concentrates wealth at the top'),
  claim(9, 'authority.property_rights', authority({ property_rights: 1.0 }), authority({ property_rights: 0.5 }), mWealth, 'down',
    'weak tenure makes the kingdom poorer'),
  claim(10, 'freedom.may_move', freedom({ may_move: false }), freedom({ may_move: true }), mUrban, 'up',
    'the freedom to move fills the towns'),
  claim(11, 'freedom.may_own_land', freedom({ may_own_land: false }), freedom({ may_own_land: true }), mLandless, 'down',
    'the right to hold ground leaves fewer landless'),
  claim(12, 'freedom.permit_cost', freedom({ permit_cost: 0.0 }), freedom({ permit_cost: 0.9 }), mFirmsPer1000, 'down',
    'a permit dear enough keeps workshops from opening'),
  claim(13, 'freedom.forbidden_sectors', freedom({}), freedom({ forbidden_sectors: [1] }), mTraders, 'down',
    'forbidding a trade empties it'),
  claim(14, 'education.paid_by', education({ paid_by: 'household' }), education({ paid_by: 'crown' }), mSchoolShare, 'up',
    'a crown that pays schools more children'),
  claim(15, 'education.girls_allowed', education({ girls_allowed: false }), education({ girls_allowed: true }), mSchoolShare, 'up',
    'letting girls learn raises the schooled share'),
  claim(16, 'education.skill_gain_schooled', education({ skill_gain_schooled: 0.055 }), education({ skill_gain_schooled: 0.12 }), mSkill, 'up',
    'more learned in a school year leaves a more skilled people'),
  claim(17, 'education.trade_requires_years', education({ trade_requires_years: 0.0 }), education({ trade_requires_years: 5.0 }), mTraders, 'down',
    'requiring school years to trade shrinks the trading class'),
  claim(18, 'education.inherit_bonus', education({ inherit_bonus: 0.0 }), education({ inherit_bonus: 0.6 }), mPersistence, 'up',
    'schooled parents pass an advantage that keeps a family in its class'),
  claim(19, 'education.cost_per_child_year', education({ cost_per_child_year: 0.08 }), education({ cost_per_child_year: 0.45 }), mSchoolShare, 'down',
    'a dearer school year means fewer children schooled'),
];

/** confirm.py run_one: one plain kingdom on one seed with one society, run to the horizon. No kings, no emergence. */
export function runOne(seed: number, over: Partial<Society>, years = HORIZON, overrides: Partial<EconomyConfig> = {}): Kingdom {
  const k = new Kingdom(makeConfig({ ...overrides, seed }));
  const soc: Society = { ...neutralSociety(), ...over };
  k.society = { ...soc, culture: { ...neutralSociety().culture, ...(over.culture ?? {}) } };
  for (let y = 0; y < Math.trunc(years); y++) k.step();
  return k;
}

export type Verdict = 'confirmed' | 'weak' | 'contradicted' | 'untestable';

export interface ClaimResult {
  id: number;
  seam: string;
  claim: string;
  expect: 'up' | 'down';
  low: number[];
  high: number[];
  effects: number[];
  mean_effect: number;
  seeds_agreeing: number;
  seeds: number;
  verdict: string;
}

/** confirm.py evaluate: the two runs per seed, the effect, and the verdict rule, unchanged. */
export function evaluate(c: Claim, seeds: readonly number[] = SEEDS, horizon = HORIZON): ClaimResult {
  const lows: number[] = [], highs: number[] = [];
  for (const s of seeds) {
    lows.push(c.metric(runOne(s, c.low, horizon)));
    highs.push(c.metric(runOne(s, c.high, horizon)));
  }
  const effects: number[] = [];
  for (let i = 0; i < seeds.length; i++) {
    const lo = lows[i], hi = highs[i];
    effects.push(Math.abs(lo) < 1e-9 ? NaN : (hi - lo) / Math.abs(lo));
  }
  const finite = effects.filter((e) => Number.isFinite(e));
  const agree = finite.filter((e) => (e > 0) === (c.expect === 'up')).length;
  const meanEffect = finite.length ? finite.reduce((a, b) => a + b, 0) / finite.length : NaN;
  let verdict: string;
  if (!finite.length) verdict = 'untestable (baseline is zero)';
  else if (agree < seeds.length) verdict = 'contradicted';
  else if (Math.abs(meanEffect) < MIN_EFFECT) verdict = 'weak (under 5%)';
  else verdict = 'confirmed';
  return {
    id: c.id, seam: c.seam, claim: c.note, expect: c.expect, low: lows, high: highs, effects,
    mean_effect: meanEffect, seeds_agreeing: agree, seeds: seeds.length, verdict,
  };
}

/** Run the claims asked for (all of them by default), in the reference's order. */
export function runAll(only?: readonly number[]): ClaimResult[] {
  return CLAIMS.filter((c) => !only || only.includes(c.id)).map((c) => evaluate(c));
}

/** One line per claim, the way the reference prints them. */
export function formatConfirm(rows: readonly ClaimResult[]): string {
  const out: string[] = [];
  for (const r of rows) {
    const eff = Number.isFinite(r.mean_effect) ? r.mean_effect.toFixed(3) : '   nan';
    out.push(`${String(r.id).padStart(2)} ${r.verdict.padEnd(26)} effect ${eff} (${r.seeds_agreeing}/${r.seeds})  ${r.seam}`);
  }
  const counts: Record<string, number> = {};
  for (const r of rows) counts[r.verdict] = (counts[r.verdict] ?? 0) + 1;
  out.push('');
  out.push(`${rows.length} claims: ` + Object.entries(counts).map(([v, n]) => `${n} ${v}`).join(', '));
  return out.join('\n');
}
