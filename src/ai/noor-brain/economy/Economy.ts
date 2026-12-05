/**
 * Economy.ts - the economy the game carries: one call per year, one snapshot per call. NEW FILE.
 *
 * A faithful port of economy/kingdom_economy/api.py. This is the only door the game should use: it hands out plain
 * data, never an array or an internal object. One Economy per kingdom, one advance(1) per game year, and the game keeps
 * the clock. Nothing here imports the game.
 */

import { makeConfig, type EconomyConfig } from './EconomyConfig';
import { Kingdom, type Citizen, type Household, type Snapshot } from './KingdomEconomy';
import { type Society, neutralSociety, readSociety } from './EconomySociety';
import { assign, gini, median, mean, CLASS_NAMES } from './EconomyMath';
import type { Households } from './EconomyWorld';
import type { Pcg64State } from './NumpyRandom';

export type { Citizen, Household, Snapshot, Prices } from './KingdomEconomy';
export { AUTHORED, authoredReport, DEFAULT_CONFIG, makeConfig } from './EconomyConfig';
export { neutralSociety, neutralCulture, neutralAuthority, neutralFreedom, readSociety } from './EconomySociety';
export type { Society, Culture, Authority, Freedom } from './EconomySociety';

/** The economy the game carries. */
export class Economy {
  private k: Kingdom;
  private soc: Society;

  constructor(config?: Partial<EconomyConfig>, society?: Society, initial?: Household[]) {
    this.k = new Kingdom(config ? makeConfig(config) : undefined, initial);
    this.soc = society ?? neutralSociety();
    this.k.society = this.soc;
  }

  get year(): number { return this.k.year; }
  get population(): number { return this.k.w.n; }
  get society(): Society { return this.soc; }

  /** set_society: attach culture, authority and freedom. The defaults leave the numbers untouched. */
  setSociety(society: Society): void {
    this.soc = readSociety(society);
    this.k.society = this.soc;
  }

  /** advance(years): one year per call; the game keeps the clock. */
  advance(years = 1): Snapshot {
    for (let i = 0; i < Math.trunc(years); i++) this.k.step();
    return this.snapshot();
  }

  runToPopulation(target: number, maxYears = 500): Snapshot {
    while (this.population < target && this.year < maxYears) this.k.step();
    return this.snapshot();
  }

  /**
   * snapshot(): the current year, without advancing. Valid at year zero: before a single year is worked there is no
   * income to read, so the class split comes from what each household's holdings could produce at today's prices. That
   * year-zero reading is an authored estimate, not a measured one.
   */
  snapshot(): Snapshot {
    const k = this.k, w = k.w;
    const n = w.n;
    const h = k.cur.h as Households;
    const cls = k.cur.cls as Int8Array;
    const classes: Record<string, number> = { poor: 0, ordinary: 0, middle: 0, rich: 0 };
    if (h.m > 0) {
      const counts = [0, 0, 0, 0];
      for (let i = 0; i < h.m; i++) counts[cls[i]]++;
      for (let i = 0; i < 4; i++) classes[CLASS_NAMES[i]] = counts[i] / h.m;
    }
    const incAe = new Float64Array(h.m), wealthAe = new Float64Array(h.m);
    for (let i = 0; i < h.m; i++) {
      incAe[i] = h.income[i] / Math.max(h.ae[i], 1e-9);
      wealthAe[i] = h.wealth[i] / Math.max(h.ae[i], 1e-9);
    }
    let urban = 0;
    for (let i = 0; i < n; i++) if (w.urban[i] === 1) urban += 1;
    return {
      year: k.year,
      population: n,
      households: h.m,
      classes,
      median_income_ratio: median(k.cur.ratio as Float64Array),
      mean_income_ratio: mean(k.cur.ratio as Float64Array),
      gini_income: gini(incAe),
      gini_wealth: gini(wealthAe),
      prices: {
        food: w.p_food, land: w.land_price, wage_town: w.wage_town, wage_farm: w.wage_farm,
        basket: k.cur.basket as number,
      },
      firms: w.fn,
      unemployment: (k.cur.unemp ?? 0) as number,
      urban_share: n ? urban / n : 0,
      treasury: w.treasury,
    };
  }

  /** class_of: classify any income the game already computed, on the same declared bands. */
  classOf(incomePerAdultEquivalent: number, basketCost?: number): string {
    const basket = basketCost === undefined ? ((this.k.cur.basket ?? 1.0) as number) : basketCost;
    const r = incomePerAdultEquivalent / Math.max(basket, 1e-9);
    const c = this.k.cfg;
    return CLASS_NAMES[assign(r, c.poor_below, c.ordinary_below, c.middle_below)];
  }

  /** citizens(): the people as the game may see them. No internal state leaks through. */
  citizens(limit?: number, offset = 0): Citizen[] {
    const k = this.k, w = k.w;
    const n = w.n;
    const hi = limit === undefined ? n : Math.min(n, offset + limit);
    const out: Citizen[] = [];
    for (let i = offset; i < hi; i++) {
      out.push({
        index: i,
        age: w.age[i],
        sex: w.sex[i] === 1 ? 'female' : 'male',
        class_name: CLASS_NAMES[w.cls[i]],
        income: w.income[i],
        wealth: w.cash[i] + w.land[i] * w.land_price + w.cap_[i],
        urban: w.urban[i] === 1,
        skill: w.skill[i],
        health: w.health[i],
        household: w.hh[i],
      });
    }
    return out;
  }

  /** history(): one row per year already run, the columns the game shows. */
  history(): Record<string, unknown>[] {
    const keys = ['year', 'pop', 'share_rich', 'share_middle', 'share_ordinary', 'share_poor',
      'median_ratio', 'gini_income', 'gini_wealth', 'food_price', 'firms', 'unemployment', 'land_owned'];
    return this.k.history.map((r) => Object.fromEntries(keys.map((k) => [k, r[k]])));
  }

  /** Every year's full row, as the reference records it: for parity checks and for a game's own ledger. */
  fullHistory(): Record<string, any>[] { return this.k.history; }

  /**
   * exportState(): everything needed to continue this kingdom exactly. The random state travels with it, so a save
   * continues identically - the same promise the reference's save() makes.
   */
  exportState(): Record<string, unknown> {
    const k = this.k, w = k.w, n = w.n, fn = w.fn;
    const arr = (a: ArrayLike<number>) => Array.from({ length: n }, (_, i) => a[i]);
    const farr = (a: ArrayLike<number>) => Array.from({ length: fn }, (_, i) => a[i]);
    return {
      config: { ...k.cfg },
      society: this.soc,
      year: k.year,
      tech: w.tech, food_price: w.p_food, wage_town: w.wage_town, wage_farm: w.wage_farm,
      land_price: w.land_price, treasury: w.treasury,
      people: {
        age: arr(w.age), sex: arr(w.sex), hh: arr(w.hh), urban: arr(w.urban), ability: arr(w.ability),
        skill: arr(w.skill), health: arr(w.health), thrift: arr(w.thrift), risk: arr(w.risk),
        industry: arr(w.industry), cash: arr(w.cash), land: arr(w.land), cap: arr(w.cap_), debt: arr(w.debt),
        income: arr(w.income), inc_ema: arr(w.inc_ema), cls: arr(w.cls), cls_prev: arr(w.cls_prev),
        born_class: arr(w.born_class), origin_ratio: arr(w.origin_ratio), birth_year: arr(w.birth_year),
        l_labor: arr(w.l_labor), l_cap: arr(w.l_cap), l_inh: arr(w.l_inh), l_shock: arr(w.l_shock),
        l_tax: arr(w.l_tax), l_cons: arr(w.l_cons), l_init: arr(w.l_init),
      },
      firms: {
        owner: farr(w.f_owner), sector: farr(w.f_sector), capital: farr(w.f_capital),
        loss_streak: farr(w.f_loss_streak), age: farr(w.f_age), profit: farr(w.f_profit),
      },
      history: k.history,
      // the random state is 128-bit, so it travels as decimal text: a JSON number would lose the low bits
      rng: {
        state: k.rng.getState().state.toString(), inc: k.rng.getState().inc.toString(),
        hasUint32: k.rng.getState().hasUint32, uinteger: k.rng.getState().uinteger,
      },
    };
  }

  /** Continues from exportState(): the same year, the same people, the same random state. */
  static fromState(state: Record<string, any>): Economy {
    const eco = new Economy(state.config, readSociety(state.society));
    const k = eco.k, w = k.w;
    w.resetAll(); // the save carries every person, so the founders the constructor made are cleared
    k.year = state.year;
    w.tech = state.tech; w.p_food = state.food_price; w.wage_town = state.wage_town;
    w.wage_farm = state.wage_farm; w.land_price = state.land_price; w.treasury = state.treasury;
    const p = state.people;
    const n = p.age.length;
    const put = <T extends Float32Array | Float64Array | Int8Array | Int16Array | Int32Array>(a: T, vals: number[]): void => {
      for (let i = 0; i < vals.length; i++) a[i] = vals[i];
    };
    for (let i = 0; i < n; i++) w.addPerson({
      age: 0, sex: 0, hh: 0, ability: 0, skill: 0, health: 0, thrift: 0, risk: 0, industry: 0,
      cash: 0, land: 0, cap: 0, bornClass: 0, originRatio: 0,
    });
    put(w.age, p.age); put(w.sex, p.sex); put(w.hh, p.hh); put(w.urban, p.urban); put(w.ability, p.ability);
    put(w.skill, p.skill); put(w.health, p.health); put(w.thrift, p.thrift); put(w.risk, p.risk);
    put(w.industry, p.industry); put(w.cash, p.cash); put(w.land, p.land); put(w.cap_, p.cap); put(w.debt, p.debt);
    put(w.income, p.income); put(w.inc_ema, p.inc_ema); put(w.cls, p.cls); put(w.cls_prev, p.cls_prev);
    put(w.born_class, p.born_class); put(w.origin_ratio, p.origin_ratio); put(w.birth_year, p.birth_year);
    put(w.l_labor, p.l_labor); put(w.l_cap, p.l_cap); put(w.l_inh, p.l_inh); put(w.l_shock, p.l_shock);
    put(w.l_tax, p.l_tax); put(w.l_cons, p.l_cons); put(w.l_init, p.l_init);
    const fn = state.firms.owner.length;
    for (let i = 0; i < fn; i++) w.addFirm(0, 0, 0);
    put(w.f_owner, state.firms.owner); put(w.f_sector, state.firms.sector); put(w.f_capital, state.firms.capital);
    put(w.f_loss_streak, state.firms.loss_streak); put(w.f_age, state.firms.age); put(w.f_profit, state.firms.profit);
    k.history = state.history ?? [];
    const rng = state.rng as { state: string | number; inc: string | number; hasUint32: boolean; uinteger: number };
    k.rng.setState({
      state: BigInt(rng.state), inc: BigInt(rng.inc), hasUint32: rng.hasUint32, uinteger: rng.uinteger,
    } as Pcg64State);
    const h = w.hhAgg();
    const basket = k.cfg.basket_food_share * w.p_food + k.cfg.basket_other_share;
    const ratio = new Float64Array(h.m);
    const cls = new Int8Array(h.m);
    for (let i = 0; i < h.m; i++) {
      ratio[i] = h.income[i] / Math.max(h.ae[i] * basket, 1e-9);
      cls[i] = assign(ratio[i], k.cfg.poor_below, k.cfg.ordinary_below, k.cfg.middle_below);
    }
    k.cur.h = h;
    k.cur.basket = basket;
    k.cur.ratio = ratio;
    k.cur.cls = cls;
    if (k.cur.unemp === undefined) k.cur.unemp = 0;
    return eco;
  }
}

/** simulate(years, seed): one-liner for a caller that just wants a number: build, run, return the view. */
export function simulate(years = 50, seed = 20261205, overrides: Partial<EconomyConfig> = {}): Snapshot {
  const eco = new Economy({ ...overrides, seed });
  return eco.advance(years);
}

/** from_households(): start from a kingdom that already has people and holdings, not from three founders. */
export function fromHouseholds(households: Household[], seed = 20261205, society?: Society, overrides: Partial<EconomyConfig> = {}): Economy {
  return new Economy({ ...overrides, seed }, society, households);
}
