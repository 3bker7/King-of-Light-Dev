/**
 * Economy.ts - the economy the game carries: one call per year, one snapshot per call. NEW FILE.
 *
 * A faithful port of economy/kingdom_economy/api.py. This is the only door the game should use: it hands out plain
 * data, never an array or an internal object. One Economy per kingdom, one advance(1) per game year, and the game keeps
 * the clock. Nothing here imports the game.
 *
 * TWO DECLARED MODES, from the owner:
 *
 *   parity  the layer's prices, the layer's direct purse writes, nothing recorded. This is what the port is checked
 *           against, seed by seed and year by year, and it must stay byte for byte the layer's arithmetic.
 *   live    the model's prices (EconomyMarket.ts), the gold door with a ledger (EconomyGold.ts), and ids on every man
 *           (EconomyBridge.ts). This is what the game runs.
 *
 * The mode is a constructor option, declared once, never inferred. A run is one or the other from its first year to
 * its last: switching mid-run would mix two arithmetic histories and produce numbers that belong to neither.
 */

import { makeConfig, type EconomyConfig } from './EconomyConfig';
import { Kingdom, type Citizen, type Household, type Snapshot } from './KingdomEconomy';
import { type Society, neutralSociety, readSociety } from './EconomySociety';
import { assign, gini, median, mean, CLASS_NAMES } from './EconomyMath';
import type { Households } from './EconomyWorld';
import { Pcg64, type Pcg64State } from './NumpyRandom';
import { RulerState, type Reign, type Ruler } from './EconomyRulers';
import { GoldLedger, type GoldMovement } from './EconomyGold';
import { Ties, type StartingPerson, type UntiedPerson, type Settlement } from './EconomyBridge';
import { noPrices, priceReport, type ModelPrices, type PriceJoin, type PriceReport } from './EconomyMarket';
import { EmergenceState, type Emergence, type Appearance } from './EconomyEmergence';

export type { Citizen, Household, Snapshot, Prices } from './KingdomEconomy';
export type { StartingPerson, UntiedPerson, Settlement } from './EconomyBridge';
export type { ModelPrices, PriceJoin, PriceReport } from './EconomyMarket';
export type { GoldMovement, GoldCause, GoldParty } from './EconomyGold';
export type { Ruler, Reign, Metrics, RulerKind } from './EconomyRulers';
export { KINDS as RULER_KINDS, NAMES as RULER_NAMES } from './EconomyRulers';

/** The two declared modes. */
export type EconomyMode = 'parity' | 'live';

/** How a kingdom is set up: which mode, where its prices come from, and the people it already has. */
export interface EconomyOptions {
  mode?: EconomyMode;
  /** live only: asked for the model's prices each year. Absent means the model has none, which the report names. */
  prices?: PriceJoin;
  /** the kingdom's own people, with the game's ids. Present means the economy starts from them, not from founders. */
  people?: StartingPerson[];
  /**
   * Who kills. Live defaults to `game` (the owner's rule: one death model, and the game owns it). `layer` is the
   * reference's own mortality and exists so that a test can isolate one change at a time: with mortality held equal,
   * the gold door and the ledger can be shown to move no number. Parity always kills by the layer.
   */
  mortality?: 'layer' | 'game';
  /**
   * Run the kingdom with a line of rulers: one man on the throne at a time, each with his own authored character, and a
   * son or a usurper after him. The rulers draw from their own generator, seeded `seed + 7717` as the reference does,
   * so a kingdom with kings and a kingdom without are otherwise the same run.
   */
  kings?: boolean;
  /**
   * Run the kingdom with culture and schooling appearing on their own, out of the state of the world: a market culture
   * where strangers meet, and a habit of schooling where a town can keep a teacher and a family can spare a child.
   * Every floor and rate behind it is authored (EconomyEmergence.ts says so at each one). Absent means both stay at zero.
   */
  emergence?: boolean | Partial<Emergence>;
}
export { AUTHORED, authoredReport, DEFAULT_CONFIG, makeConfig } from './EconomyConfig';
export { neutralSociety, neutralCulture, neutralAuthority, neutralFreedom, readSociety } from './EconomySociety';
export type { Society, Culture, Authority, Freedom } from './EconomySociety';

/** The economy the game carries. */
export class Economy {
  private k: Kingdom;
  private soc: Society;
  private mode_: EconomyMode;
  private ledger: GoldLedger | null;
  private prices: PriceJoin;
  private lastPrices: PriceReport;

  constructor(config?: Partial<EconomyConfig>, society?: Society, initial?: Household[], options?: EconomyOptions) {
    this.mode_ = options?.mode ?? 'parity';
    this.ledger = this.mode_ === 'live' ? new GoldLedger() : null;
    this.prices = options?.prices ?? noPrices;
    this.lastPrices = priceReport({});
    this.k = new Kingdom(config ? makeConfig(config) : undefined, initial, this.ledger ?? undefined, options?.people);
    this.soc = society ?? neutralSociety();
    this.k.society = this.soc;
    if (options?.kings) this.k.ruler_state = new RulerState(new Pcg64(this.k.cfg.seed + 7717));
    if (options?.emergence) this.k.startEmergence(options.emergence === true ? undefined : options.emergence);
    if (this.mode_ === 'live') {
      this.k.mortality = options?.mortality ?? 'game'; // one death model, and the game owns it
      this.applyPrices();
      this.k.prime(); // the year-zero class reading is priced, so it is re-read once the model's prices are in
    }
  }

  /** Which mode this kingdom was declared in. */
  get mode(): EconomyMode { return this.mode_; }

  /**
   * Live mode: take the model's prices, and leave the layer's own for whatever the model does not have. Parity mode:
   * nothing, so the layer's arithmetic stands.
   */
  private applyPrices(): void {
    const p: ModelPrices = this.prices(this.k.year);
    this.lastPrices = priceReport(p);
    const w = this.k.w;
    const ok = (x: number | undefined): x is number => typeof x === 'number' && Number.isFinite(x) && x > 0;
    if (ok(p.food)) w.p_food = p.food;
    if (ok(p.land)) w.land_price = p.land;
    if (ok(p.wageTown)) w.wage_town = p.wageTown;
    if (ok(p.wageFarm)) w.wage_farm = p.wageFarm;
    this.k.basketOverride = ok(p.essentials) ? p.essentials : null;
  }

  /** What the price join did last year: which model prices were used, and which fell back to the layer's. */
  priceReport(): PriceReport { return this.lastPrices; }

  /** The line of rulers: who sits on the throne now, and what each reign did. */
  kings(close = false): { now: { name: string; kind: string; promise: string }; reigns: Reign[]; current: { start_year: number; metrics: unknown } } | null {
    const st = this.k.ruler_state;
    if (!st) return null;
    if (close) st.close(this.k);
    return {
      now: { name: st.ruler.name, kind: st.ruler.kind, promise: st.ruler.promise },
      reigns: st.log,
      current: { start_year: st.current.start_year, metrics: st.current.metrics },
    };
  }

  /** The culture and schooling stocks, and the year each appeared; null when the kingdom runs without them. */
  emergence(): { norms: number; schooling: number; appeared: Record<string, Appearance> } | null {
    const st = this.k.emergence_state;
    if (!st) return null;
    return { norms: st.norms, schooling: st.schooling, appeared: st.appeared };
  }

  /** Fertility of the ground: 1.0 unless the world's brakes are on and the land has been worked hard. */
  soil(): number { return this.k.w.soil; }

  /** The kingdom's total ground, the denominator a land share is read against. */
  arableTotal(): number { return this.k.cfg.arable_total; }

  /** Who sits on the throne this year, or null when the kingdom runs with one policy. */
  get ruler(): Ruler | null { return this.k.ruler_state ? this.k.ruler_state.ruler : null; }

  /** The id book: who is tied to a man, who is waiting for an id, who is doubled. */
  ties(): Ties { return new Ties(this.k.w); }

  /** The people the economy made that the game has not named yet. The game owes each of them an id. */
  untied(): UntiedPerson[] { return this.ties().untied(); }

  /** Give one person the game's id for him. Refuses an id another man already holds, rather than merging two men. */
  adopt(index: number, manId: number): void {
    if (!Number.isInteger(manId) || manId < 0) throw new Error(`a man needs a whole, non-negative id: got ${manId}`);
    const held = this.ties().indexOf(manId);
    if (held >= 0 && held !== index) throw new Error(`man ${manId} is already held at position ${held}`);
    if (index < 0 || index >= this.k.w.n) throw new Error(`no person at position ${index}`);
    this.k.w.man[index] = manId;
  }

  /** Adopt every untied person at once, letting the game name them. Returns how many were named. */
  adoptAll(name: (p: UntiedPerson) => number): number {
    let n = 0;
    for (const p of this.untied()) {
      const id = name(p);
      if (Number.isInteger(id) && id >= 0) { this.adopt(p.index, id); n++; }
    }
    return n;
  }

  /**
   * Live mode: a man the game says has died. The economy removes him and settles his purse through the transfer, to an
   * heir if his household still has an adult and otherwise to the crown. Parity mode refuses this: the layer's own
   * mortality runs there, and a removal on top would be the second death model that was ruled out.
   */
  kill(manId: number): { removed: boolean; manId: number; purse: number; to: 'heirs' | 'crown' | 'none'; heir: number } {
    if (this.mode_ !== 'live') throw new Error("parity mode kills by the layer's own mortality; a removal here would be a second death model");
    return this.k.kill(manId);
  }

  /** Live mode: how much money has left the kingdom's own books, and towards which named sink. */
  leftTheKingdom(): { total: number; bySink: Record<string, number> } {
    return this.ledger ? this.ledger.leftTheKingdom() : { total: 0, bySink: {} };
  }

  /** Live mode: the movements since the game last settled them, as the game applies them through its one transfer. */
  movements(): readonly GoldMovement[] { return this.ledger ? this.ledger.peek() : []; }

  /** Live mode: hand each movement to the game's transfer, once, and empty the ledger. Returns how many moved. */
  settleMovements(apply: (m: GoldMovement) => void): number {
    if (!this.ledger) return 0;
    const out = this.ledger.take();
    for (const m of out) apply(m);
    return out.length;
  }

  /** One line for a report: mode, ids, gold, prices. */
  status(): {
    mode: EconomyMode; year: number; people: number; tied: number; untied: number; doubled: number;
    movements: number; goldBalance: number; leftTheKingdom: number; prices: PriceReport;
  } {
    const t = this.ties().report();
    return {
      mode: this.mode_, year: this.k.year, people: t.people, tied: t.tied, untied: t.untied, doubled: t.doubled,
      movements: this.ledger ? this.ledger.peek().length : 0,
      goldBalance: this.k.goldBalance(), leftTheKingdom: this.ledger ? this.ledger.leftTheKingdom().total : 0,
      prices: this.lastPrices,
    };
  }

  get year(): number { return this.k.year; }
  get population(): number { return this.k.w.n; }
  get society(): Society { return this.soc; }

  /** set_society: attach culture, authority and freedom. The defaults leave the numbers untouched. */
  setSociety(society: Society): void {
    this.soc = readSociety(society);
    this.k.society = this.soc;
  }

  /**
   * advance(years): one year per call; the game keeps the clock. In live mode the model's prices are taken for the year
   * about to be worked, and again after it so the view shows the year just ended rather than the layer's own guess.
   */
  advance(years = 1): Snapshot {
    for (let i = 0; i < Math.trunc(years); i++) {
      if (this.mode_ === 'live') this.applyPrices();
      this.k.step();
      if (this.mode_ === 'live') this.applyPrices();
    }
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
        man: w.man[i], // a bridge extension, not the layer's field: -1 when nobody has claimed him yet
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
      mode: this.mode_,
      society: this.soc,
      year: k.year,
      tech: w.tech, food_price: w.p_food, wage_town: w.wage_town, wage_farm: w.wage_farm,
      land_price: w.land_price, treasury: w.treasury,
      // the ground's fertility and the two emergent stocks travel too: a save that dropped them would silently
      // restart a braked kingdom on fresh land and a run with emergence as if nobody had ever met a stranger
      soil: w.soil,
      emergence: this.k.emergence_state
        ? { cfg: this.k.emergence_state.cfg, norms: this.k.emergence_state.norms,
            schooling: this.k.emergence_state.schooling,
            appeared: this.k.emergence_state.appeared, trail: this.k.emergence_state.trail }
        : null,
      people: {
        age: arr(w.age), sex: arr(w.sex), hh: arr(w.hh), urban: arr(w.urban), ability: arr(w.ability),
        skill: arr(w.skill), health: arr(w.health), thrift: arr(w.thrift), risk: arr(w.risk),
        industry: arr(w.industry), cash: arr(w.cash), land: arr(w.land), cap: arr(w.cap_), debt: arr(w.debt),
        income: arr(w.income), inc_ema: arr(w.inc_ema), cls: arr(w.cls), cls_prev: arr(w.cls_prev),
        born_class: arr(w.born_class), origin_ratio: arr(w.origin_ratio), birth_year: arr(w.birth_year),
        l_labor: arr(w.l_labor), l_cap: arr(w.l_cap), l_inh: arr(w.l_inh), l_shock: arr(w.l_shock),
        l_tax: arr(w.l_tax), l_cons: arr(w.l_cons), l_init: arr(w.l_init),
        // the bridge's ids travel with the people: a save that lost them would untie every man in the kingdom
        man: arr(w.man), school_years: arr(w.school_years),
      },
      firms: {
        owner: farr(w.f_owner), sector: farr(w.f_sector), capital: farr(w.f_capital),
        loss_streak: farr(w.f_loss_streak), age: farr(w.f_age), profit: farr(w.f_profit),
      },
      history: k.history,
      // the line of rulers travels too, with its own generator: a save that dropped it would resume the kingdom with a
      // different king and a different succession, and a thousand-year run is resumed from snapshots
      rulers: this.k.ruler_state ? {
        ruler: this.k.ruler_state.ruler,
        reign_started: this.k.ruler_state.reign_started,
        reign_length: this.k.ruler_state.reign_length,
        start_metrics: this.k.ruler_state.start_metrics,
        current: this.k.ruler_state.current,
        log: this.k.ruler_state.log,
        rng: {
          state: this.k.ruler_state.rng.getState().state.toString(), inc: this.k.ruler_state.rng.getState().inc.toString(),
          hasUint32: this.k.ruler_state.rng.getState().hasUint32, uinteger: this.k.ruler_state.rng.getState().uinteger,
        },
      } : null,
      // the random state is 128-bit, so it travels as decimal text: a JSON number would lose the low bits
      rng: {
        state: k.rng.getState().state.toString(), inc: k.rng.getState().inc.toString(),
        hasUint32: k.rng.getState().hasUint32, uinteger: k.rng.getState().uinteger,
      },
    };
  }

  /** Continues from exportState(): the same year, the same people, the same random state. */
  static fromState(state: Record<string, any>, options: Omit<EconomyOptions, 'people'> = {}): Economy {
    const eco = new Economy(state.config, readSociety(state.society), undefined, {
      ...options, mode: options.mode ?? (state.mode as EconomyMode | undefined) ?? 'parity',
    });
    const k = eco.k, w = k.w;
    w.resetAll(); // the save carries every person, so the founders the constructor made are cleared
    k.year = state.year;
    w.tech = state.tech; w.p_food = state.food_price; w.wage_town = state.wage_town;
    w.wage_farm = state.wage_farm; w.land_price = state.land_price; w.treasury = state.treasury;
    // the ground's fertility and the two emergent stocks, read back where exportState() wrote them. They were written
    // and not read for one afternoon: every resumed chunk came back on fresh land with no culture and no schooling, so
    // a thousand-year table chained through snapshots was a different kingdom after its first resume. A save is only a
    // save if what it wrote is what comes back.
    w.soil = typeof state.soil === 'number' ? state.soil : 1.0;
    if (state.emergence) {
      const es = k.startEmergence(state.emergence.cfg);
      es.norms = state.emergence.norms ?? 0;
      es.schooling = state.emergence.schooling ?? 0;
      es.appeared = state.emergence.appeared ?? {};
      es.trail = state.emergence.trail ?? [];
    }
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
    if (p.man) put(w.man, p.man);
    if (p.school_years) put(w.school_years, p.school_years);
    const fn = state.firms.owner.length;
    for (let i = 0; i < fn; i++) w.addFirm(0, 0, 0);
    put(w.f_owner, state.firms.owner); put(w.f_sector, state.firms.sector); put(w.f_capital, state.firms.capital);
    put(w.f_loss_streak, state.firms.loss_streak); put(w.f_age, state.firms.age); put(w.f_profit, state.firms.profit);
    k.history = state.history ?? [];
    const rng = state.rng as { state: string | number; inc: string | number; hasUint32: boolean; uinteger: number };
    k.rng.setState({
      state: BigInt(rng.state), inc: BigInt(rng.inc), hasUint32: rng.hasUint32, uinteger: rng.uinteger,
    } as Pcg64State);
    if (state.rulers) {
      const rs = state.rulers;
      const st = new RulerState(new Pcg64(0));
      st.ruler = rs.ruler;
      st.reign_started = rs.reign_started;
      st.reign_length = rs.reign_length;
      st.start_metrics = rs.start_metrics;
      st.current = rs.current;
      st.log = rs.log ?? [];
      st.rng.setState({
        state: BigInt(rs.rng.state), inc: BigInt(rs.rng.inc), hasUint32: rs.rng.hasUint32, uinteger: rs.rng.uinteger,
      } as Pcg64State);
      k.ruler_state = st;
    }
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

/**
 * from_men(): start from the kingdom's own people, one record per man, each carrying the game's id. This is the path
 * the game uses in live mode: the layer's household counts cannot carry an id, so a kingdom that already exists is
 * handed in as the people themselves.
 */
export function fromMen(
  people: StartingPerson[], seed = 20261205, society?: Society,
  overrides: Partial<EconomyConfig> = {}, options: Omit<EconomyOptions, 'people'> = {},
): Economy {
  return new Economy({ ...overrides, seed }, society, undefined, { ...options, people });
}
