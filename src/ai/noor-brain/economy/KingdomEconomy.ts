/**
 * KingdomEconomy.ts - the yearly engine, ported line for line from the Python reference. NEW FILE.
 *
 * Source: economy/kingdom_economy/engine.py (release 93b32bad), with params.py, state.py, classes.py and society.py
 * beside it. One step is one year, and every citizen decides for himself: no rule here is applied to a class or a
 * village as a whole. The port keeps the reference's order of operations, its guards on the culture, authority and
 * freedom seams, and its arithmetic. Where the port cannot follow the reference exactly, it says so at that line and in
 * docs/NOOR-BRAIN-ECONOMY-PORT.md.
 *
 * Why it is a port and not a rewrite: the owner's instruction is that for the same seed and settings this must produce
 * the reference's numbers. That is only possible if the steps happen in the same order with the same arithmetic, so the
 * structure here is deliberately the reference's structure.
 */

import { collectFromBases } from './EconomyRulerTaxBases';
import { nextTownWage } from './EconomyWageRule';
import { makeConfig, type EconomyConfig } from './EconomyConfig';
import { effectiveTaxRate } from './EconomyTax';
import {
  Pcg64, choiceNoReplace, integers, normal, poisson, randomBoundedUint64, shuffle, uniform,
} from './NumpyRandom';
import { World, type Households } from './EconomyWorld';
import {
  POOR, ORDINARY, MIDDLE, RICH, CLASS_NAMES, assign, shares, transitionMatrix, gini, quantile, median, mean,
  pairwiseSum, clip, argsort,
} from './EconomyMath';
import {
  type Society, neutralSociety, sectorPull, anyNonNeutral,
} from './EconomySociety';
import { GoldLedger } from './EconomyGold';
import type { Settlement, StartingPerson } from './EconomyBridge';
import { educationFees, educationGain, educationHome, educationThreshold } from './EconomyEducation';
import type { RulerState, Ruled } from './EconomyRulers';
import { EmergenceState, type Emergence, type Emerging } from './EconomyEmergence';

export const SECTOR_CRAFT = 0, SECTOR_TRADE = 1, SECTOR_SERVICE = 2;

/** One household to start a kingdom from: plain numbers, no engine objects. api.py Household. */
export interface Household {
  adults?: number;
  children?: number;
  land?: number;
  cash?: number;
  capital?: number;
  urban?: boolean;
  ability?: number;
  thrift?: number;
  risk?: number;
  industry?: number;
  skill?: number;
  adult_age?: number;
}

/** One person as a game may see them. api.py Citizen. */
export interface Citizen {
  index: number;
  age: number;
  sex: 'male' | 'female';
  class_name: string;
  income: number;
  wealth: number;
  urban: boolean;
  skill: number;
  health: number;
  household: number;
  /** a bridge extension, not the layer's field: the model man's id, or -1 when nobody has claimed him yet */
  man?: number;
}

export interface Prices { food: number; land: number; wage_town: number; wage_farm: number; basket: number }

/** An immutable view of the economy at one year. api.py Snapshot. */
export interface Snapshot {
  year: number;
  population: number;
  households: number;
  classes: Record<string, number>;
  median_income_ratio: number;
  mean_income_ratio: number;
  gini_income: number;
  gini_wealth: number;
  prices: Prices;
  firms: number;
  unemployment: number;
  urban_share: number;
  treasury: number;
}

/** engine.py Kingdom: the world plus the year's working numbers. */
export class Kingdom {
  cfg: EconomyConfig;
  society: Society;
  rng: Pcg64;
  year = 0;
  history: Record<string, any>[] = [];
  w: World;
  /** the year's working numbers, the reference's self.cur */
  cur: Record<string, any> = {};
  land_owned = 0;
  /**
   * Live mode: the basket is the model's, not the layer's. Null in parity mode, where the basket is computed from the
   * config exactly as the layer computes it. Set by Economy before each year.
   */
  basketOverride: number | null = null;
  /** Live mode: the ledger every purse movement is written to. Null in parity mode, where nothing is recorded. */
  ledger: GoldLedger | null = null;
  /** Live mode: the coins settlers bring in from outside the kingdom this year. The one place money enters the world. */
  cash_from_outside = 0;
  /** what settlePeople made of the people it was handed, when the kingdom started from them */
  settlement: Settlement | null = null;
  /**
   * Who kills. `layer` is the reference's own mortality, and parity runs it because the comparison against the layer
   * needs it. `game` is live mode: nobody dies inside the economy, the game reports its deaths and the economy takes
   * each one as a removal with the man's purse settled through the transfer. One model, owned by the game.
   */
  mortality: 'layer' | 'game' = 'layer';
  /** the line of rulers, when the kingdom is run with kings; null means one policy for the whole run */
  ruler_state: RulerState | null = null;
  /** culture and schooling, when the kingdom is run with them appearing on their own; null means both stay at zero */
  emergence_state: EmergenceState | null = null;

  constructor(cfg?: EconomyConfig, initial?: Household[], live?: GoldLedger, people?: StartingPerson[]) {
    this.cfg = cfg ?? makeConfig();
    this.society = neutralSociety();
    this.rng = new Pcg64(this.cfg.seed);
    this.w = new World(this.cfg);
    if (live) { this.ledger = live; this.w.gold = live; }
    if (people && people.length) this.settlement = this.settlePeople(people);
    else if (initial && initial.length) this.settle(initial);
    else this.found();
    this.prime();
  }

  /**
   * engine.py _prime: a valid view at year zero, before a single year is worked. Public because live mode re-reads it
   * once the model's prices are in: the year-zero class reading is priced, so a price change must re-price it.
   * No income has been earned yet, so
   * class is read from what each household's holdings could produce at today's prices. That year-zero reading is an
   * authored estimate (the reference's INTERFACE.md says so), not a measured one.
   */
  prime(): void {
    const c = this.cfg, w = this.w;
    const h = w.hhAgg();
    const basket = this.basketNow();
    const m = h.m;
    const labor = new Float64Array(m);
    const crop = new Float64Array(m);
    const farmValue = new Float64Array(m);
    const wage = new Float64Array(m);
    const capitalValue = new Float64Array(m);
    const expected = new Float64Array(m);
    const ratio = new Float64Array(m);
    const cls = new Int8Array(m);
    for (let i = 0; i < m; i++) {
      labor[i] = Math.min(h.n_adults[i], h.land[i] * c.farm_labor_per_land);
      crop[i] = c.farm_scale * this.soilFactor() * Math.pow(w.tech, 0.25) * Math.pow(Math.max(h.land[i], 0), c.farm_land_elast)
        * Math.pow(Math.max(labor[i], 1e-6), c.farm_labor_elast);
      farmValue[i] = crop[i] * w.p_food;
      wage[i] = h.land[i] > 0 ? 0 : h.n_adults[i] * w.wage_farm;
      capitalValue[i] = h.cap[i] * 0.15;
      expected[i] = farmValue[i] + wage[i] + capitalValue[i];
      ratio[i] = expected[i] / Math.max(h.ae[i] * basket, 1e-9);
      cls[i] = assign(ratio[i], c.poor_below, c.ordinary_below, c.middle_below);
    }
    const zeros = (k: number) => new Float64Array(k);
    this.cur = {
      h, basket, ratio, cls, unemp: 0, births: 0, deaths: 0, marriages: 0, schooled: 0, illness: 0,
      hungry_hh: 0, distress_land: 0, land_bought: 0, homestead: 0, land_lost: 0,
      food_price: w.p_food, food_demand: 0, food_supply: 0, tech_growth: 0,
      labor_demand_firms: 0, firm_capital: 0, labor_demand_farm: 0, labor_supply_farm: 0, labor_supply_town: 0,
      migrated: 0, settlers: 0, demand_other: 0, cons_other: 0, cons_food: 0, illness_cost: 0, epidemic: false,
      firm_unsold: 0, firm_out: zeros(0), firm_lab: zeros(0), firm_wage: zeros(0), firm_rev: zeros(0),
      employed: new Uint8Array(w.n), wage_paid: zeros(w.n),
      fam_labor: zeros(m), hired: zeros(m), farm_y: zeros(m), farm_food: zeros(m), farm_other: zeros(m),
      farm_keep: zeros(m), farm_sold: zeros(m), harvest_fail: new Uint8Array(m),
      need_food: h.ae.map((x) => x * c.food_per_ae), essentials: h.ae.map((x) => x * basket),
      avail: Float64Array.from(h.cash), spend_other: zeros(m), shortfall: zeros(m), save_prop: zeros(m),
      ratio_last: ratio,
    };
  }

  /**
   * What a family's essentials cost this year. Parity: exactly the layer's expression, `basket_food_share * p_food +
   * basket_other_share`. Live: the model's own basket, because a man must not be judged poor by one basket and fed by
   * another. Set from Economy before each year in live mode.
   */
  basketNow(): number {
    return this.basketOverride ?? (this.cfg.basket_food_share * this.w.p_food + this.cfg.basket_other_share);
  }

  /** Every coin in every purse. Compared with the gold ledger after each live year. */
  purseTotal(): number { return this.w.purseTotal(); }

  /**
   * The gap between the coins that actually moved and the coins the ledger says moved, for the year just worked.
   * Zero means no write escaped the door. In live mode the coins settlers bring from outside are added back, because
   * the layer creates them out of nothing; that is the one leak and it is named here rather than hidden.
   */
  goldBalance(): number {
    if (!this.ledger) return 0;
    return (this.cur.purse_after as number) - (this.cur.purse_before as number)
      - (this.ledger.recorded - (this.cur.ledger_before as number)) - this.cash_from_outside;
  }

  /**
   * THE BRIDGE'S STARTING PATH: a kingdom that already exists, one record per person, each with the game's own id.
   * The layer's _settle takes household counts, which cannot carry an id; this takes the people themselves. Holdings
   * stay where the game has them: the game's own household head keeps the cash, the land and the capital, and the
   * other adults bring their labour, which is the same rule the layer applies to a household record.
   */
  settlePeople(people: StartingPerson[]): { people: number; households: number; land: number; householdMap: Map<number, number>; refused: number[] } {
    const c = this.cfg, w = this.w;
    let totalLand = 0;
    for (const p of people) totalLand += p.land ?? 0;
    if (totalLand > c.arable_total + 1e-6) {
      throw new Error(`the holdings ask for ${totalLand.toFixed(1)} ha but the kingdom has ${c.arable_total.toFixed(1)}`);
    }
    const householdMap = new Map<number, number>();
    const seen = new Set<number>();
    const refused: number[] = [];
    for (const p of people) {
      if (!Number.isInteger(p.manId) || p.manId < 0) throw new Error(`a man needs a whole, non-negative id: got ${p.manId}`);
      if (seen.has(p.manId)) { refused.push(p.manId); continue; }
      seen.add(p.manId);
      let hh = householdMap.get(p.household);
      if (hh === undefined) { hh = householdMap.size; householdMap.set(p.household, hh); }
      w.addPerson({
        age: p.age, sex: p.sex === 'female' ? 1 : 0, hh,
        ability: p.ability ?? c.founder_ability, skill: p.skill ?? 1.0, health: p.health ?? 1.0,
        thrift: p.thrift ?? c.founder_thrift, risk: p.risk ?? c.founder_risk,
        industry: p.industry ?? c.founder_industry,
        cash: p.cash ?? 0, land: p.land ?? 0, cap: p.capital ?? 0,
        bornClass: -1, originRatio: 0, urban: p.urban ? 1 : 0, man: p.manId,
      });
    }
    if (w.n === 0) throw new Error('a kingdom needs at least one person');
    this.land_owned = pairwiseSum(w.land.subarray(0, w.n));
    return { people: w.n, households: householdMap.size, land: this.land_owned, householdMap, refused };
  }

  /**
   * engine.py _settle: start from a kingdom that already has people, holdings and villages. The whole holding sits with
   * the head; the other adults bring their labour. Total land above the kingdom's arable is refused, naming the numbers.
   */
  private settle(households: Household[]): void {
    const c = this.cfg, w = this.w;
    let totalLand = 0;
    for (const hh of households) totalLand += hh.land ?? 0;
    if (totalLand > c.arable_total + 1e-6) {
      throw new Error(`the holdings ask for ${totalLand.toFixed(1)} ha but the kingdom has ${c.arable_total.toFixed(1)}`);
    }
    let hhId = 0;
    for (const hh of households) {
      const adults = Math.trunc(hh.adults ?? 2);
      const children = Math.trunc(hh.children ?? 0);
      if (adults < 1) throw new Error('every household needs at least one adult');
      const land = hh.land ?? 0, cash = hh.cash ?? 0, capital = hh.capital ?? 0;
      const urban = hh.urban ? 1 : 0;
      for (let j = 0; j < adults; j++) {
        w.addPerson({
          age: (hh.adult_age ?? 26) + 2 * j, sex: j % 2, hh: hhId,
          ability: hh.ability ?? c.founder_ability, skill: hh.skill ?? 1.0, health: 1.0,
          thrift: hh.thrift ?? c.founder_thrift, risk: hh.risk ?? c.founder_risk,
          industry: hh.industry ?? c.founder_industry,
          cash: j === 0 ? cash : 0, land: j === 0 ? land : 0, cap: j === 0 ? capital : 0,
          bornClass: -1, originRatio: 0, urban,
        });
      }
      for (let k = 0; k < children; k++) {
        w.addPerson({
          age: 2 + 3 * k, sex: k % 2, hh: hhId,
          ability: hh.ability ?? c.founder_ability, skill: 1.0, health: 1.0,
          thrift: hh.thrift ?? c.founder_thrift, risk: hh.risk ?? c.founder_risk,
          industry: hh.industry ?? c.founder_industry,
          cash: 0, land: 0, cap: 0, bornClass: -1, originRatio: 0, urban,
        });
      }
      hhId += 1;
    }
    this.land_owned = pairwiseSum(w.land.subarray(0, w.n));
  }

  /** engine.py _found: three identical founders, one household each. */
  private found(): void {
    const c = this.cfg, w = this.w;
    for (let i = 0; i < c.n_founders; i++) {
      w.addPerson({
        age: 26 + i, sex: i % 2, hh: i, ability: c.founder_ability, skill: 1.0, health: 1.0,
        thrift: c.founder_thrift, risk: c.founder_risk, industry: c.founder_industry,
        cash: c.founder_cash, land: c.founder_land, cap: 0, bornClass: -1, originRatio: 0,
      });
    }
    this.land_owned = pairwiseSum(w.land.subarray(0, w.n));
  }

  /**
   * engine.py _hold_tech: the frontier is a limit on what this world can do, whoever pays.
   *
   * No route to technology may cross it: not the slow growth of ideas, not a king's building programme, not anything
   * added later. A king who builds pushes toward the frontier faster, never through it. This is the one place the limit
   * is enforced for the engine's own growth; the rulers hold it themselves as well, because a building programme writes
   * to technology between two turns of this function.
   */
  private holdTech(): void {
    const c = this.cfg, w = this.w;
    if (c.limits_enabled && w.tech > c.tech_frontier) w.tech = c.tech_frontier;
  }

  /** engine.py _soil_factor: land gives less under continuous use, and resting it brings it back. Off unless switched on. */
  private soilFactor(): number {
    if (!this.cfg.limits_enabled) return 1.0;
    return Math.pow(this.w.soil, 0.5);
  }

  /** engine.py _till_soil: how much of the ground was cropped this year, and what that did to its fertility. */
  private tillSoil(h: Households): void {
    if (!this.cfg.limits_enabled) return;
    const c = this.cfg, w = this.w;
    const used = Math.min(1.0, pairwiseSum(w.land.subarray(0, w.n)) / Math.max(c.arable_total, 1.0));
    w.soil = clip(w.soil + c.soil_recovery * (1.0 - used) - c.soil_depletion * used, 0.05, 1.0);
  }

  /** Turn culture and schooling on. Every floor in the rules is authored; EconomyEmergence.ts says so at each use. */
  startEmergence(cfg?: Partial<Emergence>): EmergenceState {
    this.emergence_state = new EmergenceState(cfg);
    return this.emergence_state;
  }

  /** engine.py _tech_growth: know-how grows from living close together, from a learned people and from capital. */
  private techGrowth(): void {
    const c = this.cfg, w = this.w;
    if (w.n === 0) return;
    const pop = w.n;
    let urban = 0;
    for (let i = 0; i < pop; i++) urban += w.urban[i] === 1 ? 1 : 0;
    urban = urban / pop;
    let skillSum = 0;
    for (let i = 0; i < pop; i++) skillSum += w.skill[i];
    const skill = pop ? skillSum / pop : 1.0;
    let capSum = 0;
    for (let i = 0; i < pop; i++) capSum += w.cap_[i];
    let g = c.tech_base_growth + c.tech_urban_effect * urban
      + c.tech_skill_effect * Math.max(0, skill - 1.0)
      + c.tech_capital_effect * Math.log1p(capSum / pop);
    if (c.limits_enabled) {
      // the frontier: growth slows as know-how approaches what this world can do, and stops at it
      g *= Math.max(0.0, 1.0 - w.tech / Math.max(c.tech_frontier, 1e-9));
    }
    w.tech *= 1.0 + g;
    this.holdTech();
    this.cur.tech_growth = g;
  }

  /** engine.py _plan_consumption: households decide what they will spend, from their own purse. */
  private planConsumption(h: Households): void {
    const c = this.cfg, w = this.w;
    const basket = this.basketNow();
    const m = h.m, n = w.n;
    const needFood = new Float64Array(m), essentials = new Float64Array(m);
    const ratioLast = new Float64Array(m), avail = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      needFood[i] = h.ae[i] * c.food_per_ae;
      essentials[i] = needFood[i] * w.p_food + h.ae[i] * c.basket_other_share;
      ratioLast[i] = h.income[i] / Math.max(h.ae[i] * basket, 1e-9);
      avail[i] = h.cash[i] + Math.max(h.income[i], 0);
    }
    const thriftP = new Float64Array(n);
    for (let i = 0; i < n; i++) thriftP[i] = w.thrift[i] * this.society.culture.thrift_norm * (w.age[i] >= c.adult_age ? 1 : 0);
    const thrift = new Float64Array(m);
    for (let i = 0; i < n; i++) thrift[h.inv[i]] += thriftP[i];
    for (let i = 0; i < m; i++) thrift[i] = thrift[i] / Math.max(h.n_adults[i], 1);
    const spendOther = new Float64Array(m), shortfall = new Float64Array(m), saveProp = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      let s = c.save_share_low + (c.save_share_high - c.save_share_low)
        * (1.0 - Math.exp(-Math.max(ratioLast[i] - 1.0, 0) / c.save_income_scale));
      s = clip(s * (0.5 + 0.5 * thrift[i] / Math.max(c.founder_thrift, 1e-6)), 0, 0.75);
      const discretionary = Math.max(avail[i] - essentials[i], 0);
      spendOther[i] = discretionary * (1.0 - s);
      shortfall[i] = Math.max(essentials[i] - avail[i], 0);
      saveProp[i] = s;
    }
    Object.assign(this.cur, {
      basket, need_food: needFood, essentials, ratio_last: ratioLast, avail,
      spend_other: spendOther, shortfall, save_prop: saveProp,
    });
  }

  /** Python's round(): halves go to the even neighbour, unlike Math.round. */
  private static pyRound(x: number): number {
    const f = Math.floor(x);
    const d = x - f;
    if (d > 0.5) return f + 1;
    if (d < 0.5) return f;
    return f % 2 === 0 ? f : f + 1;
  }

  /**
   * engine.py _firm_decisions: two bad years close a workshop, owners put part of the profit back, and a man with
   * savings, skill and appetite tries his own trade. The entry rules are where the freedom seam bites: a permit costs
   * money and a forbidden trade cannot be entered at all.
   */
  private firmDecisions(h: Households): void {
    const c = this.cfg, w = this.w, n = w.n;
    // --- exit: two bad years in a row and a firm is wound up
    const dead: number[] = [];
    for (let fi = 0; fi < w.fn; fi++) if (w.f_loss_streak[fi] >= c.firm_exit_loss_years) dead.push(fi);
    for (const fi of dead) {
      const owner = w.f_owner[fi];
      if (owner >= 0 && owner < n) {
        const salvage = w.f_capital[fi] * c.firm_salvage;
        w.pay(owner, salvage, 'firm_windup', 'world');
        w.income[owner] += salvage - w.f_capital[fi];
        w.l_cap[owner] += salvage - w.f_capital[fi];
      }
      w.f_owner[fi] = -1;
    }
    if (dead.length) {
      let fw = 0;
      for (let fi = 0; fi < w.fn; fi++) {
        if (w.f_owner[fi] < 0) continue;
        w.f_owner[fw] = w.f_owner[fi]; w.f_sector[fw] = w.f_sector[fi]; w.f_capital[fw] = w.f_capital[fi];
        w.f_loss_streak[fw] = w.f_loss_streak[fi]; w.f_age[fw] = w.f_age[fi]; w.f_profit[fw] = w.f_profit[fi];
        fw++;
      }
      w.fn = fw;
    }
    // --- investment: owners put part of last year's profit back in
    for (let fi = 0; fi < w.fn; fi++) {
      const owner = w.f_owner[fi];
      if (!(owner >= 0 && owner < n)) continue;
      const prof = w.f_profit[fi];
      if (prof > 0) {
        const add = Math.min(prof * c.reinvest_share, Math.max(w.cash[owner], 0));
        if (add > 0) { w.f_capital[fi] += add; w.pay(owner, -add, 'reinvest', 'own_firm'); }
      }
    }
    // --- entry: a man with savings, skill and appetite tries his own trade
    const free = this.society.freedom;
    const cand: number[] = [];
    let urbanCount = 0;
    for (let i = 0; i < n; i++) {
      const isUrban = w.urban[i] === 1;
      if (isUrban) urbanCount++;
      const needYears = this.society.education.workshop_requires_years;
      if (w.age[i] >= c.adult_age && isUrban && w.cash[i] > c.entry_min_saving && w.skill[i] > 0.95
        && (needYears <= 0 || w.school_years[i] >= needYears)) cand.push(i);
    }
    if (!free.may_open_workshop) cand.length = 0;
    if (cand.length) {
      const trust = this.society.culture.trust_strangers;
      const take: number[] = [];
      for (const i of cand) if (this.rng.nextDouble() < w.risk[i] * 0.35 * trust) take.push(i);
      const capN = Math.trunc(Math.max(1, c.max_entry_share * Math.max(1, urbanCount)));
      let chosen = take;
      if (take.length > capN) {
        const idx = choiceNoReplace(this.rng, take.length, capN, true);
        chosen = idx.map((k) => take[k]);
      }
      for (const i of chosen) {
        const cash = w.cash[i];
        let invest = Math.max(c.entry_min_saving * 0.6, cash * 0.6);
        invest = Math.min(invest, cash - 0.5);
        if (invest < c.firm_min_capital) continue;
        const cul = this.society.culture;
        const pulls: Record<number, number> = {
          [SECTOR_CRAFT]: sectorPull(cul, 'craft'),
          [SECTOR_TRADE]: sectorPull(cul, 'trade'),
          [SECTOR_SERVICE]: sectorPull(cul, 'service'),
        };
        let sec: number;
        if (w.skill[i] > 1.15 && cash > 12.0 && w.school_years[i] >= this.society.education.trade_requires_years) sec = SECTOR_TRADE;
        else if (w.skill[i] < 1.05) sec = SECTOR_SERVICE;
        else sec = SECTOR_CRAFT;
        if (anyNonNeutral(pulls)) {
          let options = [SECTOR_TRADE, SECTOR_CRAFT, SECTOR_SERVICE].filter((x) => !free.forbidden_sectors.includes(x));
          if (options.length) {
            // max(options, key=lambda x: (pulls[x], -x)): the highest pull, and the lowest sector number on a tie
            let best = options[0];
            for (const x of options) {
              if (pulls[x] > pulls[best] || (pulls[x] === pulls[best] && -x > -best)) best = x;
            }
            sec = best;
          }
        } else if (free.forbidden_sectors.length) {
          const options = [SECTOR_TRADE, SECTOR_CRAFT, SECTOR_SERVICE].filter((x) => !free.forbidden_sectors.includes(x));
          if (options.length && !options.includes(sec)) sec = options[0];
        }
        const permit = free.permit_cost * (this.cur.basket ?? 1.0);
        if (permit > 0) {
          if (cash - permit < 0.5) continue;
          w.pay(i, -permit, 'permit', 'crown');
          w.treasury += permit;
        }
        w.addFirm(i, sec, invest);
        w.pay(i, -invest, 'firm_entry', 'own_firm');
        w.cap_[i] += invest;
      }
    }
    // --- labour demand
    for (let fi = 0; fi < w.fn; fi++) w.f_age[fi] += 1;
    const firmCap = pairwiseSum(w.f_capital.subarray(0, w.fn));
    this.cur.labor_demand_firms = firmCap * c.firm_labor_per_capital;
    this.cur.firm_capital = firmCap;
  }

  /**
   * engine.py _labor_market: the town wage answers a labour shortage, the hired hands are spread over the farms that
   * need them, and a landless family follows the better wage. Migration is the freedom seam: a kingdom that forbids it
   * sets room to -1 and nobody moves.
   */
  private laborMarket(h: Households): void {
    const c = this.cfg, w = this.w, n = w.n;
    const adult = new Uint8Array(n);
    const urban = new Uint8Array(n);
    let supplyT = 0;
    for (let i = 0; i < n; i++) {
      adult[i] = w.age[i] >= c.adult_age ? 1 : 0;
      urban[i] = w.urban[i] === 1 ? 1 : 0;
      if (adult[i] && urban[i]) supplyT++;
    }
    const demandT = this.cur.labor_demand_firms;
    const floorWage = c.wage_floor_baskets * this.basketNow() * 0.9;
    // THE ONE DELIBERATE DEVIATION FROM THE REFERENCE. The reference multiplies the wage by demand over supply, so a
    // year with no firms multiplies it by zero and it never recovers: measured, 0.900 to 0.000 in year two, then zero
    // for seventy-eight years. This leaves the wage where it is in such a year. See EconomyWageRule.ts and
    // docs/THE-GUARD-IS-BUILT-AND-IT-BREAKS-THE-PORT-SIX-WAYS.md. Set wage_zero_demand_guard false for the reference.
    w.wage_town = nextTownWage({
      wage: w.wage_town, demand: demandT, supply: supplyT, adjust: c.wage_adjust, floor: floorWage, ceiling: 6.0,
      guard: c.wage_zero_demand_guard,
    });
    // who works in town: skill and a little luck decide who is hired first
    const idxT: number[] = [];
    for (let i = 0; i < n; i++) if (adult[i] && urban[i]) idxT.push(i);
    const employed = new Uint8Array(n);
    const wagePaid = new Float64Array(n);
    if (idxT.length) {
      const k = Math.trunc(Math.min(idxT.length, Math.floor(demandT)));
      if (k > 0) {
        const pri = idxT.map((i) => w.skill[i] + normal(this.rng, 0, 0.12));
        const order = argsort(pri, true).slice(0, k);
        for (const j of order) {
          const i = idxT[j];
          employed[i] = 1;
          wagePaid[i] = w.wage_town * w.industry[i];
        }
      }
    }
    // countryside: family labour first, then hired hands on bigger farms
    const m = h.m;
    const need = new Float64Array(m), fam = new Float64Array(m), excess = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      need[i] = h.land[i] * c.farm_labor_per_land;
      fam[i] = Math.min(h.n_adults[i], need[i]);
      excess[i] = Math.max(need[i] - fam[i], 0);
    }
    const demandF = pairwiseSum(excess);
    const idxF: number[] = [];
    for (let i = 0; i < n; i++) if (adult[i] && !urban[i] && h.land[h.inv[i]] <= 0) idxF.push(i);
    const supplyF = idxF.length;
    const hired = new Float64Array(m);
    if (supplyF > 0 && demandF > 0) {
      const frac = Math.min(1, demandF / supplyF);
      w.wage_farm = clip(w.wage_town * 0.7 * Math.pow(demandF / supplyF, 0.2), c.wage_floor_baskets * 0.9, 4.0);
      const take = Kingdom.pyRound(frac * supplyF);
      if (take > 0) {
        const pickIdx = choiceNoReplace(this.rng, idxF.length, take, true);
        for (const j of pickIdx) { const i = idxF[j]; wagePaid[i] = w.wage_farm * w.industry[i]; }
        const hhWithNeed: number[] = [];
        for (let i = 0; i < m; i++) if (excess[i] > 0) hhWithNeed.push(i);
        const excessSum = pairwiseSum(excess);
        for (const i of hhWithNeed) hired[i] = Math.floor((excess[i] / excessSum) * take);
      }
    } else if (demandF > 0) {
      w.wage_farm = clip(w.wage_town * 0.7, 0.2, 4.0);
    }
    // migration: a landless family follows the better wage
    let room = demandT - supplyT;
    let moved = 0;
    if (!this.society.freedom.may_move) room = -1;
    if (room > 0 && w.wage_town > w.wage_farm * c.migrate_pull) {
      const landless: number[] = [];
      for (let i = 0; i < m; i++) if (h.land[i] <= 0 && h.n_adults[i] > 0) landless.push(i);
      shuffle(this.rng, landless);
      for (const hi of landless) {
        let first = -1;
        for (let i = 0; i < n; i++) if (h.inv[i] === hi) { first = i; break; }
        if (first < 0 || w.urban[first] !== 0) continue;
        if (moved + h.n_adults[hi] > room) break;
        for (let i = 0; i < n; i++) if (h.inv[i] === hi) w.urban[i] = 1;
        moved += h.n_adults[hi];
      }
    }
    this.cur.migrated = moved;
    let employedSum = 0;
    for (let i = 0; i < n; i++) employedSum += employed[i];
    let adultSum = 0;
    for (let i = 0; i < n; i++) adultSum += adult[i];
    Object.assign(this.cur, {
      employed, wage_paid: wagePaid, fam_labor: fam,
      unemp: Math.max(0, 1 - (employedSum + pairwiseSum(fam)) / Math.max(adultSum, 1)),
      hired, labor_demand_farm: demandF, labor_supply_farm: supplyF, labor_supply_town: supplyT,
    });
  }

  /**
   * engine.py _production: farms produce from land and labour, a harvest can fail, and a farm turns to other produce
   * when food does not pay. Workshops produce from capital and hired hands, and sell what the kingdom will buy.
   */
  private production(h: Households): void {
    const c = this.cfg, w = this.w;
    const m = h.m;
    const laborH = new Float64Array(m);
    for (let i = 0; i < m; i++) laborH[i] = this.cur.fam_labor[i] + this.cur.hired[i];
    const y = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      const abilityH = Math.max(h.ability[i], 0.6);
      y[i] = c.farm_scale * this.soilFactor() * Math.pow(w.tech, 0.25) * Math.pow(Math.max(h.land[i], 0), c.farm_land_elast)
        * Math.pow(Math.max(laborH[i], 1e-6), c.farm_labor_elast) * (0.75 + 0.25 * abilityH);
      if (h.land[i] <= 0) y[i] = 0;
    }
    const fail = new Uint8Array(m);
    for (let i = 0; i < m; i++) {
      const u = this.rng.nextDouble();
      if (u < c.harvest_fail_prob && y[i] > 0) { fail[i] = 1; y[i] *= 1.0 - c.harvest_fail_loss; }
    }
    const shareOther = new Float64Array(m), yFood = new Float64Array(m), yOther = new Float64Array(m);
    const keep = new Float64Array(m), soldFood = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      shareOther[i] = clip(1.2 * (1.0 - w.p_food / 1.05), 0, 0.85);
      yFood[i] = y[i] * (1.0 - shareOther[i]);
      yOther[i] = y[i] * shareOther[i] * 0.85;
      keep[i] = Math.min(yFood[i], this.cur.need_food[i]);
      soldFood[i] = Math.max(yFood[i] - keep[i], 0);
    }
    // ---- workshops
    const fn = w.fn;
    const demandOther = pairwiseSum(this.cur.spend_other);
    if (fn) {
      const lab = new Float64Array(fn);
      let labSum = 0;
      for (let fi = 0; fi < fn; fi++) { lab[fi] = w.f_capital[fi] * c.firm_labor_per_capital; labSum += lab[fi]; }
      const eff = Math.min(1, this.cur.labor_supply_town / Math.max(labSum, 1e-9));
      const out = new Float64Array(fn);
      for (let fi = 0; fi < fn; fi++) {
        lab[fi] = lab[fi] * eff;
        const owner = w.f_owner[fi];
        const ownerAb = owner >= 0 ? w.ability[Math.max(owner, 0)] : 1.0;
        out[fi] = Math.pow(w.tech, 0.3) * Math.pow(Math.max(w.f_capital[fi], 1e-9), c.firm_alpha)
          * Math.pow(Math.max(lab[fi], 1e-9), 1.0 - c.firm_alpha) * (0.8 + 0.2 * ownerAb);
      }
      const tot = pairwiseSum(out);
      const sold = new Float64Array(fn);
      if (tot > 0 && demandOther > 0) {
        for (let fi = 0; fi < fn; fi++) sold[fi] = Math.min(out[fi], out[fi] * (demandOther / tot));
      }
      const wageBill = new Float64Array(fn);
      let unsold = 0;
      for (let fi = 0; fi < fn; fi++) {
        wageBill[fi] = lab[fi] * w.wage_town;
        const profit = sold[fi] - wageBill[fi];
        w.f_profit[fi] = profit;
        w.f_loss_streak[fi] = profit < 0 ? w.f_loss_streak[fi] + 1 : 0;
        unsold += out[fi] - sold[fi];
      }
      Object.assign(this.cur, {
        firm_out: out, firm_lab: lab, firm_wage: wageBill, firm_rev: sold,
        firm_unsold: unsold, demand_other: demandOther,
      });
    } else {
      Object.assign(this.cur, {
        firm_out: new Float64Array(0), firm_lab: new Float64Array(0), firm_wage: new Float64Array(0),
        firm_rev: new Float64Array(0), firm_unsold: 0, demand_other: demandOther,
      });
    }
    Object.assign(this.cur, {
      farm_y: y, farm_food: yFood, farm_other: yOther, farm_keep: keep, farm_sold: soldFood, harvest_fail: fail,
    });
  }

  /** engine.py _prices: the food price answers the shortage, and only the shortage. */
  private prices(h: Households): void {
    const c = this.cfg, w = this.w;
    const m = h.m;
    const need = this.cur.need_food as Float64Array;
    const avail = this.cur.avail as Float64Array;
    const essentials = this.cur.essentials as Float64Array;
    let demand = 0;
    for (let i = 0; i < m; i++) {
      const afford = clip(avail[i] / Math.max(essentials[i], 1e-9), 0.25, 1.0);
      demand += need[i] * afford;
    }
    const supply = pairwiseSum(this.cur.farm_sold as Float64Array);
    if (supply > 1e-9) {
      w.p_food = clip(w.p_food * Math.pow(demand / supply, c.price_adjust), 0.3, 9.0);
    }
    this.cur.food_demand = demand;
    this.cur.food_supply = supply;
  }

  /** engine.py _incomes: what each household earned, the crown's tax, and the relief paid back out. */
  private incomes(h: Households): void {
    const c = this.cfg, w = this.w, n = w.n, m = h.m;
    const sold = this.cur.farm_sold as Float64Array;
    const keepV = this.cur.farm_keep as Float64Array;
    const otherV = this.cur.farm_other as Float64Array;
    const pf = w.p_food;
    const head = h.head;
    const farmIncome = new Float64Array(m), cashFarm = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      farmIncome[i] = keepV[i] * 1.0 + sold[i] * pf + otherV[i] * 1.0;
      cashFarm[i] = sold[i] * pf + otherV[i] * 1.0;
    }
    for (let i = 0; i < m; i++) {
      const hp = head[i];
      w.pay(hp, cashFarm[i], 'farm_sale', 'market');
      w.income[hp] += farmIncome[i];
      w.l_labor[hp] += farmIncome[i] * c.farm_labor_elast;
      w.l_cap[hp] += farmIncome[i] * c.farm_land_elast;
    }
    const wage = this.cur.wage_paid as Float64Array;
    for (let i = 0; i < n; i++) { w.pay(i, wage[i], 'wage', 'employers'); w.income[i] += wage[i]; w.l_labor[i] += wage[i]; }
    for (let fi = 0; fi < w.fn; fi++) {
      const o = w.f_owner[fi];
      if (o >= 0 && o < n) {
        const pr = w.f_profit[fi];
        w.pay(o, pr, 'profit', 'own_firm'); w.income[o] += pr; w.l_cap[o] += pr;
      }
    }
    const basket = this.basketNow();
    const incH = new Float64Array(m);
    for (let i = 0; i < n; i++) incH[h.inv[i]] += w.income[i];
    const auth = this.society.authority;
    const threshold = auth.tax_threshold === null ? c.tax_threshold : auth.tax_threshold;
    const rate = effectiveTaxRate(auth, c.tax_rate); // V3.129 single tax source
    const cashH = new Float64Array(m);
    for (let i = 0; i < n; i++) cashH[h.inv[i]] += w.cash[i];
    const rateH = new Float64Array(m).fill(rate);
    if (auth.favouritism > 0) {
      const q90 = quantile(h.income, 0.9);
      for (let i = 0; i < m; i++) if (h.income[i] > q90) rateH[i] = rate * (1.0 - auth.favouritism);
    }
    let taxSum = 0;
    for (let i = 0; i < m; i++) {
      const taxable = Math.max(incH[i] - threshold * basket * h.ae[i], 0);
      const tax = Math.min(rateH[i] * taxable, Math.max(cashH[i], 0));
      const hp = head[i];
      w.pay(hp, -tax, 'tax', 'crown');
      w.income[hp] -= tax;
      w.l_tax[hp] -= tax;
      taxSum += tax;
    }
    w.treasury += taxSum;
    // V3.201 DECISION FOR MUSE: the ruler's rate now reaches the bases that exist, not only income above the line. A
    // punitive rate on income alone can collect nothing when the income it taxes is the activity it suppresses; the
    // ground, the heads and the harvest are bases that exist whatever the wage does. Shares are in EconomyRulerTaxBases.
    {
      const bases = collectFromBases({ households: h, landPrice: w.land_price, basket, rate });
      for (let i = 0; i < m; i++) {
        const pay = bases.paid[i];
        if (!(pay > 0)) continue;
        const hp = head[i];
        w.pay(hp, -pay, 'tax', 'crown');
        w.income[hp] -= pay;
        w.l_tax[hp] -= pay;
      }
      w.treasury += bases.total;
    }
    const ratio = new Float64Array(m);
    const poor = new Uint8Array(m);
    let anyPoor = false;
    for (let i = 0; i < m; i++) {
      ratio[i] = incH[i] / Math.max(h.ae[i] * basket, 1e-9);
      if (ratio[i] < c.poor_below) { poor[i] = 1; anyPoor = true; }
    }
    if (c.relief_enabled && anyPoor && w.treasury > 0) {
      const reliefShare = auth.relief_share === null ? c.relief_treasury_share : auth.relief_share;
      let poorAeSum = 0;
      for (let i = 0; i < m; i++) if (poor[i]) poorAeSum += h.ae[i];
      const want = new Float64Array(m);
      for (let i = 0; i < m; i++) {
        want[i] = poor[i]
          ? (c.relief_per_poor_ae + reliefShare * w.treasury / Math.max(poorAeSum * basket, 1e-9)) * h.ae[i] * basket
          : 0;
      }
      const prot = auth.protected;
      if (anyNonNeutral(prot)) {
        const mult = [prot.poor ?? 1.0, prot.ordinary ?? 1.0, prot.middle ?? 1.0, prot.rich ?? 1.0];
        for (let i = 0; i < m; i++) {
          const clsH = assign(incH[i] / Math.max(h.ae[i] * basket, 1e-9), c.poor_below, c.ordinary_below, c.middle_below);
          want[i] = want[i] * mult[clsH];
        }
      }
      const tot = pairwiseSum(want);
      if (tot > 0) {
        const scale = Math.min(1.0, w.treasury / tot);
        let giveSum = 0;
        for (let i = 0; i < m; i++) {
          const give = want[i] * scale;
          const hp = head[i];
          w.pay(hp, give, 'relief', 'crown');
          w.income[hp] += give;
          w.l_tax[hp] += give;
          giveSum += give;
        }
        w.treasury -= giveSum;
      }
    }
    this.cur.basket = basket;
  }

  /**
   * engine.py _pay_consumption: a hungry family sells ground, a landless one claims a homestead from the crown, and a
   * family with spare coin buys land. Then the year's other spending is paid, and a family that still cannot cover its
   * essentials loses a little health.
   */
  private payConsumption(h: Households): void {
    const c = this.cfg, w = this.w, n = w.n, m = h.m;
    const head = h.head;
    const pf = w.p_food;
    const basket = this.cur.basket as number;
    const need = this.cur.need_food as Float64Array;
    const essentials = this.cur.essentials as Float64Array;
    const landPrice = () => Math.max(w.land_price, 1e-6);
    const cashH = (): Float64Array => {
      const out = new Float64Array(m);
      for (let i = 0; i < n; i++) out[h.inv[i]] += w.cash[i];
      return out;
    };
    // distress sales: a short household sells ground to eat
    const short0 = this.cur.shortfall as Float64Array;
    const canSell = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      canSell[i] = Math.min(h.land[i], Math.max(short0[i], 0) / landPrice());
      w.land[head[i]] -= canSell[i];
      w.pay(head[i], canSell[i] * w.land_price, 'distress_land', 'market');
    }
    this.cur.distress_land = pairwiseSum(canSell);
    // frontier: a family with no ground claims a homestead from the crown
    let landOwned = 0;
    for (let i = 0; i < n; i++) landOwned += w.land[i];
    let crownNow = Math.max(0, c.arable_total - landOwned);
    const needLand = new Float64Array(m), short = new Uint8Array(m);
    let shortCount = 0;
    for (let i = 0; i < m; i++) {
      needLand[i] = h.n_adults[i] / c.farm_labor_per_land;
      short[i] = (h.land[i] < needLand[i] * 1.1 && h.n_adults[i] > 0) ? 1 : 0;
      if (short[i]) shortCount++;
    }
    if (!this.society.freedom.may_own_land) { short.fill(0); shortCount = 0; }
    if (crownNow > 0 && shortCount > 0) {
      let given = 0;
      for (let i = 0; i < m; i++) {
        let give = Math.min(needLand[i] * 1.15 - h.land[i], crownNow / Math.max(shortCount, 1));
        give = Math.max(give, 0) * short[i];
        w.land[head[i]] += give;
        given += give;
      }
      this.cur.homestead = given;
    } else {
      this.cur.homestead = 0;
    }
    // a family with spare coin buys ground while the crown has any
    let cash1 = cashH();
    const want = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      const spare = cash1[i] - 1.0 * basket * h.ae[i] - essentials[i];
      want[i] = spare > 0 ? 0.5 * spare / landPrice() : 0;
    }
    landOwned = 0;
    for (let i = 0; i < n; i++) landOwned += w.land[i];
    const crown = Math.max(0, c.arable_total - landOwned);
    const totWant = pairwiseSum(want);
    const buy = new Float64Array(m);
    if (totWant > 0 && crown > 0) {
      const scale = Math.min(1, crown / totWant);
      for (let i = 0; i < m; i++) {
        buy[i] = want[i] * scale;
        w.land[head[i]] += buy[i];
        w.pay(head[i], -buy[i] * w.land_price, 'buy_land', 'crown');
      }
    }
    this.cur.land_bought = pairwiseSum(buy);
    const pr = this.society.authority.property_rights;
    if (pr < 1.0) {
      let lost = 0;
      for (let i = 0; i < m; i++) {
        const slip = h.land[i] * (1.0 - pr) * 0.05;
        w.land[head[i]] -= slip;
        w.l_shock[head[i]] -= slip * w.land_price;
        lost += slip;
      }
      this.cur.land_lost = lost;
    }
    cash1 = cashH();
    landOwned = 0;
    for (let i = 0; i < n; i++) landOwned += w.land[i];
    w.land_price = c.land_price_years * pf * Math.pow(w.tech, 0.5) * (1.0 + 2.0 * landOwned / c.arable_total);
    // the year's spending, then food for the landless, then what the farm kept
    const spendOther = this.cur.spend_other as Float64Array;
    const spend = new Float64Array(m), buyFood = new Float64Array(m), inkind = new Float64Array(m);
    for (let i = 0; i < m; i++) {
      spend[i] = Math.min(spendOther[i], Math.max(cash1[i], 0));
      w.pay(head[i], -spend[i], 'spend', 'market');
      w.l_cons[head[i]] -= spend[i];
      buyFood[i] = (h.land[i] > 0 ? 0 : need[i]) * pf;
      buyFood[i] = Math.min(buyFood[i], Math.max(cash1[i] - spend[i], 0));
      w.pay(head[i], -buyFood[i], 'food', 'farmers');
      w.l_cons[head[i]] -= buyFood[i];
      inkind[i] = (this.cur.farm_keep as Float64Array)[i] * pf;
      w.l_cons[head[i]] -= inkind[i];
    }
    this.cur.cons_other = pairwiseSum(spend);
    let foodSum = 0;
    for (let i = 0; i < m; i++) foodSum += buyFood[i] + inkind[i];
    this.cur.cons_food = foodSum;
    const cashAfter = cashH();
    const hungry = new Uint8Array(m);
    // how far short of a basket each household ended the year, as a share of what it needed: this is what the famine
    // reads. Stored every year, so a year nobody went short stores zeros rather than a stale figure.
    const shortfall = new Float64Array(m);
    let hungryCount = 0;
    for (let i = 0; i < m; i++) {
      const gap = Math.max(essentials[i] - (cashAfter[i] + buyFood[i] + inkind[i]), 0);
      shortfall[i] = clip(gap / Math.max(essentials[i], 1e-9), 0, 1);
      if (gap > 0.05 * basket * h.ae[i]) { hungry[i] = 1; hungryCount++; }
    }
    this.cur.shortfall = shortfall;
    if (hungryCount) {
      for (let i = 0; i < n; i++) if (hungry[h.inv[i]]) w.health[i] = w.health[i] * 0.97;
    }
    this.cur.hungry_hh = hungryCount;
  }

  /**
   * engine.py _shocks: illness, a fire in a workshop, a lost trading venture, an epidemic year. Each is a chance that
   * lands on one man or one workshop, never on a class.
   */
  private shocks(h: Households): void {
    const c = this.cfg, w = this.w, n = w.n;
    const basket = this.cur.basket as number;
    const sick = new Uint8Array(n);
    let illnessCount = 0;
    for (let i = 0; i < n; i++) {
      const prob = c.illness_prob * (w.age[i] > 55 ? 1.5 : 1.0) * (1.4 - 0.4 * w.health[i]);
      const u = this.rng.nextDouble();
      if (u < prob) { sick[i] = 1; illnessCount++; }
    }
    let paidSum = 0;
    for (let i = 0; i < n; i++) {
      const cost = sick[i] ? c.illness_cost * basket : 0;
      const pay = Math.min(cost, Math.max(w.cash[i], 0));
      w.pay(i, -pay, 'illness', 'world', undefined, 'healers');
      w.l_shock[i] -= pay;
      paidSum += pay;
      w.health[i] = clip(w.health[i] - (sick[i] ? c.illness_health_loss : 0) - (cost > pay ? 0.08 : 0), 0.05, 1.0);
    }
    this.cur.illness = illnessCount;
    this.cur.illness_cost = paidSum;
    for (let fi = 0; fi < w.fn; fi++) {
      const o = w.f_owner[fi];
      if (!(o >= 0 && o < n)) continue;
      const sec = w.f_sector[fi];
      const pr = sec !== SECTOR_TRADE ? c.fire_prob : c.fire_prob * 0.5;
      if (this.rng.nextDouble() < pr) {
        const loss = w.f_capital[fi] * c.fire_loss_share;
        w.f_capital[fi] -= loss;
        w.cap_[o] -= loss;
        w.l_shock[o] -= loss;
      }
      if (sec === SECTOR_TRADE && this.rng.nextDouble() < c.trade_loss_prob) {
        const loss = w.f_capital[fi] * c.trade_loss_share;
        w.f_capital[fi] -= loss;
        w.cap_[o] -= loss;
        w.l_shock[o] -= loss;
      }
    }
    this.cur.epidemic = this.rng.nextDouble() < c.epidemic_prob;
  }

  /**
   * The hunger response, in one function on purpose: who starves, and how likely.
   *
   * A household that cannot buy a basket loses people, and the chance rises with the square of how far short it fell,
   * weighted three times for the under-fives and two and a half for the over-sixties. The draw is separate from the
   * ordinary death draw and sits outside its 0.9 clip, which is the whole point: hunger can kill people the age and
   * health curve would have spared.
   *
   * This replaces the rule this port first carried, and the history matters because it is why the shape is what it is.
   * The old rule multiplied the death rate by a factor rising with the share of hungry households. The reference's own
   * author ran it: with the brakes on, the kingdom collapsed into hunger - soil at 0.05, food at its ceiling, nine in
   * ten people below a basket by year 400 - and the population went on growing, because a multiplier on a rate already
   * clipped at 0.9 has nowhere left to go. A famine that leaves the population rising is not a famine. The replacement
   * is the reference's (release v5), ported here unchanged: the shortfall is squared, the old and the young are
   * weighted, and the clip no longer applies.
   *
   * The authored number is `famine_kill` (0.55). It is a person's choice, not a measured result, and it is the only
   * number that sets how hard a famine bites. `famine_mortality` is still in the config because the reference keeps it;
   * nothing reads it any more.
   */
  private starvationRate(shortfall: number, age: number): number {
    const weight = age < 5 ? 3.0 : age > 60 ? 2.5 : 1.0;
    return clip(this.cfg.famine_kill * shortfall * shortfall * weight, 0.0, 0.95);
  }

  /**
   * engine.py _demography: who dies, what happens to an estate with nobody left, who goes to school, who is born, and
   * then a year older for everyone. Death is a chance per person from age, health and the household's living standard.
   */
  private demography(hIn: Households): void {
    const c = this.cfg, w = this.w;
    let n = w.n;
    let h = hIn;
    const basket = Math.max(this.cur.basket ?? 1.0, 1e-6);
    const m = h.m;
    const ratioH = new Float64Array(m);
    for (let i = 0; i < m; i++) ratioH[i] = h.income[i] / Math.max(h.ae[i] * basket, 1e-9);
    const q = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const age = w.age[i];
      let v = c.base_mortality * (1.0 + Math.exp((age - 68.0) / 9.0)) * (1.6 - 0.6 * w.health[i]);
      if (age < 1) v *= 1.0 + c.infant_mortality * 8.0;
      v *= clip(1.35 - 0.35 * Math.min(ratioH[h.inv[i]], 2.0), 0.7, 1.35);
      if (c.limits_enabled) {
        // crowding: the same water, the same air, the same market
        v = v * (1.0 + c.crowding_mortality * (n / Math.max(c.arable_total, 1.0)));
      }
      if (this.cur.epidemic) {
        let epi = c.epidemic_mortality * 10.0;
        // an epidemic spreads faster through a crowded kingdom
        if (c.limits_enabled) epi *= 1.0 + 4.0 * (n / Math.max(c.arable_total, 1.0));
        v = v * (1.0 + epi);
      }
      q[i] = v;
    }
    const dead = new Uint8Array(n);
    let deadCount = 0;
    if (this.mortality === 'layer') {
      for (let i = 0; i < n; i++) {
        if (this.rng.nextDouble() < clip(q[i], 0, 0.9)) { dead[i] = 1; deadCount++; }
      }
      if (c.limits_enabled) {
        // famine acts where it actually acts: a household that could not buy a basket loses people. The draw is made
        // for everybody, in order, whether or not the ordinary death draw already took them: that is the reference's
        // own stream and skipping a man would move every later draw.
        const sf = this.cur.shortfall as Float64Array | undefined;
        if (sf && sf.length) {
          const draw = new Float64Array(n);
          for (let i = 0; i < n; i++) draw[i] = this.rng.nextDouble();
          for (let i = 0; i < n; i++) {
            if (dead[i]) continue;
            if (draw[i] < this.starvationRate(sf[h.inv[i]], w.age[i])) { dead[i] = 1; deadCount++; }
          }
        }
      }
    } else {
      // live: the game owns death. Nobody dies here, and no draw is made, so a live run's random stream is NOT the
      // layer's: one draw per person per year is missing on purpose. That is the price of one death model, and it is
      // paid only in live mode. Parity stays exact.
      this.cur.deaths_from_layer = 0;
    }
    if (deadCount) {
      const aliveAfter = new Float64Array(m);
      for (let i = 0; i < n; i++) if (!dead[i]) aliveAfter[h.inv[i]] += 1;
      // every member of a household that did not survive, in one pass: the reference rewrote this in v7 because the
      // per-household search was the whole cost of a famine year. A famine that kills hundreds a year made it the
      // slowest thing in the model, and the arithmetic is the same arithmetic, only accumulated once.
      const gone: number[] = [];
      for (let hi = 0; hi < m; hi++) if (aliveAfter[hi] === 0) gone.push(hi);
      if (gone.length) {
        const byHh = new Float64Array(m);
        for (let i = 0; i < n; i++) byHh[h.inv[i]] += w.cash[i] + w.land[i] * w.land_price + w.cap_[i];
        w.treasury += pairwiseSum(gone.map((g) => byHh[g])) * c.crown_share;
        const isGone = new Uint8Array(m);
        for (const g of gone) isGone[g] = 1;
        for (let i = 0; i < n; i++) if (isGone[h.inv[i]]) { w.cash[i] = 0; w.land[i] = 0; w.cap_[i] = 0; }
      }
      for (let fi = 0; fi < w.fn; fi++) {
        const o = w.f_owner[fi];
        if (!(o >= 0 && o < n) || !dead[o]) continue;
        let best = -1, bestAge = -1;
        for (let i = 0; i < n; i++) {
          if (w.hh[i] !== w.hh[o] || dead[i] || w.age[i] < c.adult_age) continue;
          if (w.age[i] > bestAge) { bestAge = w.age[i]; best = i; }
        }
        w.f_owner[fi] = best;
      }
      w.compact(dead.map((d) => (d ? 0 : 1)));
      n = w.n;
      h = w.hhAgg();
      this.cur.deaths = deadCount;
    } else {
      this.cur.deaths = 0;
    }
    this.tillSoil(h);
    const head = h.head;
    // ---- schooling: what a child learns, who may learn, and who pays (the education seam, engine.py v3)
    const mm = h.m;
    const edu = this.society.education;
    const incH = new Float64Array(mm), cashH = new Float64Array(mm);
    for (let i = 0; i < n; i++) { incH[h.inv[i]] += w.income[i]; cashH[h.inv[i]] += w.cash[i]; }
    const ratio2 = new Float64Array(mm);
    for (let i = 0; i < mm; i++) ratio2[i] = incH[i] / Math.max(h.ae[i] * basket, 1e-9);
    const schoolMin = educationThreshold(edu, c) / Math.max(this.society.culture.schooling_norm, 1e-6);
    const fees = educationFees(edu, c, basket);
    const school = new Uint8Array(n);
    const endAge = Math.min(edu.end_age, c.adult_age);
    if (edu.enabled) {
      for (let i = 0; i < n; i++) {
        const a = w.age[i];
        if (a < edu.start_age || a >= endAge) continue;
        if (!edu.girls_allowed && w.sex[i] !== 0) continue;
        const hi = h.inv[i];
        if (ratio2[hi] <= schoolMin) continue;
        if (fees.household > 0 && !(cashH[hi] > fees.household)) continue;
        school[i] = 1;
      }
    }
    // a crown that pays can run out: the reference keeps the first children in index order and sends the rest home
    if (fees.crown > 0) {
      let nSchool = 0;
      for (let i = 0; i < n; i++) if (school[i]) nSchool++;
      const want = nSchool * fees.crown;
      if (want > w.treasury) {
        const keep = Math.min(1.0, w.treasury / Math.max(want, 1e-9));
        const idx: number[] = [];
        for (let i = 0; i < n; i++) if (school[i]) idx.push(i);
        const nKeep = Math.trunc(Kingdom.pyRound(keep * idx.length));
        school.fill(0);
        for (let k = 0; k < nKeep; k++) school[idx[k]] = 1;
      }
      let paid = 0;
      for (let i = 0; i < n; i++) if (school[i]) paid += fees.crown;
      w.treasury -= paid;
    }
    let schooled = 0;
    const gainSchool = educationGain(edu, c), gainHome = educationHome(edu, c);
    for (let i = 0; i < n; i++) {
      if (school[i]) {
        schooled++;
        w.skill[i] = clip(w.skill[i] + gainSchool, 0.4, 4.0);
        const yrs = w.school_years[i] + 1;
        w.school_years[i] = yrs > 120 ? 120 : yrs;
        if (edu.ability_gain > 0) w.ability[i] = clip(w.ability[i] + edu.ability_gain, 0.2, 3.0);
      } else {
        w.skill[i] = clip(w.skill[i] + gainHome, 0.4, 4.0);
      }
    }
    const feeH = new Float64Array(mm);
    for (let i = 0; i < n; i++) if (school[i]) feeH[h.inv[i]] += fees.household;
    for (let i = 0; i < mm; i++) {
      const fee = Math.min(feeH[i], Math.max(cashH[i], 0));
      w.pay(head[i], -fee, 'schooling', 'world');
      w.l_cons[head[i]] -= fee;
    }
    this.cur.schooled = schooled;
    // ---- births
    const women = new Uint8Array(n), men = new Uint8Array(n), hasMan = new Float64Array(mm);
    for (let i = 0; i < n; i++) {
      const a = w.age[i];
      if (w.sex[i] === 1 && a >= c.adult_age && a <= 45) women[i] = 1;
      if (w.sex[i] === 0 && a >= c.adult_age) { men[i] = 1; hasMan[h.inv[i]] += 1; }
    }
    const lam = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const hi = h.inv[i];
      const eligible = women[i] && hasMan[hi] > 0;
      let v = c.fertility_base
        * Math.exp(c.fertility_income_elasticity * Math.log(clip(ratio2[hi], 0.2, 8.0)))
        * Math.exp(c.fertility_skill_elasticity * Math.log(clip(w.skill[i], 0.5, 3.0)))
        * w.health[i] * (w.urban[i] === 1 ? 0.8 : 1.0);
      if (c.population_ceiling) {
        // a stand-in for the famine and epidemic this model does not carry: as the kingdom nears the ceiling, fewer
        // children are born. Off by default (0), and only ever on when somebody asks for it.
        const near = Math.pow(n / c.population_ceiling, 6);
        v = v * Math.max(0.0, 1.0 - near);
      }
      lam[i] = eligible ? clip(v, 0, 1.2) : 0;
    }
    let tot = 0;
    const births = new Int32Array(n);
    for (let i = 0; i < n; i++) { const b = poisson(this.rng, lam[i]); births[i] = b; tot += b; }
    this.cur.births = tot;
    if (tot) {
      const clsNow = new Int8Array(mm);
      for (let i = 0; i < mm; i++) clsNow[i] = assign(ratio2[i], c.poor_below, c.ordinary_below, c.middle_below);
      const mother: number[] = [];
      for (let i = 0; i < n; i++) for (let k = 0; k < births[i]; k++) mother.push(i);
      // father: the eldest adult man of the same household; equal ages are taken in the reference's order
      const maleIdx: number[] = [];
      for (let i = 0; i < n; i++) if (men[i]) maleIdx.push(i);
      const order = argsort(maleIdx.map((i) => w.age[i]), false).reverse();
      const seen = new Map<number, number>();
      for (const k of order) {
        const i = maleIdx[k];
        const hkey = h.inv[i];
        if (!seen.has(hkey)) seen.set(hkey, i);
      }
      for (const mo of mother) {
        const hi = h.inv[mo];
        const fa = seen.has(hi) ? (seen.get(hi) as number) : mo;
        let ab = 0.5 * (w.ability[mo] + w.ability[fa]) * Math.exp(normal(this.rng, 0, c.sd_log_ability));
        if (this.society.education.inherit_bonus > 0) {
          const parentSchool = Math.min(1.0, (w.school_years[mo] + w.school_years[fa]) / 16.0);
          ab *= 1.0 + this.society.education.inherit_bonus * parentSchool;
        }
        const th = 0.5 * (w.thrift[mo] + w.thrift[fa]) * Math.exp(normal(this.rng, 0, c.sd_log_thrift));
        const rk = 0.5 * (w.risk[mo] + w.risk[fa]) * Math.exp(normal(this.rng, 0, c.sd_log_risk));
        const ind = Math.exp(normal(this.rng, 0, c.sd_log_industry));
        const isGirl = this.rng.nextDouble() < 0.5 ? 1 : 0;
        w.addPerson({
          age: 0, sex: isGirl, hh: w.hh[mo], ability: ab, skill: 1.0, health: 1.0, thrift: th, risk: rk,
          industry: ind, cash: 0, land: 0, cap: 0, bornClass: clsNow[hi], originRatio: ratio2[hi],
          urban: w.urban[mo],
          // THE PARENT LINK (deliberate deviation, logged beside the wage guard): the person he was born to.
          parent: mo,
        });
      }
    }
    for (let i = 0; i < w.n; i++) {
      w.age[i] = w.age[i] + 1.0;
      w.health[i] = clip(w.health[i] + 0.02 * (w.health[i] < 1 ? 1 : 0), 0.05, 1.0);
    }
  }

  /**
   * THE GAME'S DEATH, TAKEN AS FACT. The game says this man is gone; the economy removes him and settles his purse
   * through the same door every other coin goes through: to an heir if his household still has an adult, otherwise to
   * the crown. His workshop passes to that heir, or is wound up if there is nobody.
   *
   * Called between years, never inside one: removing a man mid-year would change arithmetic the game has already been
   * told about. Returns what was settled, so the game can show it.
   */
  kill(manId: number): { removed: boolean; manId: number; purse: number; to: 'heirs' | 'crown' | 'none'; heir: number } {
    const c = this.cfg, w = this.w, n = w.n;
    let i = -1;
    for (let k = 0; k < n; k++) if (w.man[k] === manId) { i = k; break; }
    if (i < 0) return { removed: false, manId, purse: 0, to: 'none', heir: -1 };
    let heir = -1, bestAge = -1;
    for (let k = 0; k < n; k++) {
      if (k === i || w.hh[k] !== w.hh[i] || w.age[k] < c.adult_age) continue;
      if (w.age[k] > bestAge) { bestAge = w.age[k]; heir = k; }
    }
    const purse = w.cash[i];
    let to: 'heirs' | 'crown' | 'none' = 'none';
    if (purse !== 0) {
      if (heir >= 0) {
        // both sides through the door: the dead man's purse leaves him and arrives with his heir, and the two entries
        // net to nothing, which is what the yearly balance check wants to see
        w.pay(i, -purse, 'inheritance', 'other_man', heir);
        w.pay(heir, purse, 'inheritance', 'other_man', i);
        to = 'heirs';
      } else {
        w.pay(i, -purse, 'estate', 'crown');
        w.treasury += purse; // the crown's purse is one account, not a man's, exactly as the layer's estate rule has it
        to = 'crown';
      }
    }
    for (let fi = 0; fi < w.fn; fi++) if (w.f_owner[fi] === i) w.f_owner[fi] = heir >= 0 ? heir : -1;
    const keep = new Uint8Array(n).fill(1);
    keep[i] = 0;
    w.compact(keep);
    return { removed: true, manId, purse, to, heir };
  }

  /**
   * engine.py _marriage: single adults pair off by standing, with some noise, and a leaver takes a quarter of the
   * family estate. Partible inheritance, which is why the ledger nets inheritance to zero.
   */
  private marriage(): void {
    const c = this.cfg, w = this.w;
    const n = w.n;
    const h = w.hhAgg();
    const singles: number[] = [];
    for (let i = 0; i < n; i++) {
      if (w.age[i] >= c.adult_age && w.age[i] <= c.marriage_age_max && h.n_adults[h.inv[i]] === 1) singles.push(i);
    }
    if (singles.length < 2) return;
    const menAll = singles.filter((i) => w.sex[i] === 0);
    const womenAll = singles.filter((i) => w.sex[i] === 1);
    if (menAll.length === 0 || womenAll.length === 0) return;
    const k = Math.trunc(Math.min(menAll.length, womenAll.length) * c.marriage_rate + this.rng.nextDouble());
    if (k === 0) return;
    const wealth = new Float64Array(n);
    for (let i = 0; i < n; i++) wealth[i] = w.cash[i] + w.land[i] * w.land_price + w.cap_[i];
    const byStanding = (people: number[]): number[] => {
      const key = people.map((i) => wealth[i] + normal(this.rng, 0, 2.0));
      const order = argsort(key, false);
      return order.map((j) => people[j]).slice(0, k);
    };
    const men = byStanding(menAll);
    const women = byStanding(womenAll);
    let maxHh = -1;
    for (let i = 0; i < n; i++) if (w.hh[i] > maxHh) maxHh = w.hh[i];
    let nxt = maxHh + 1;
    for (let p = 0; p < men.length; p++) {
      const hhNew = nxt++;
      for (const who of [men[p], women[p]]) {
        const oldHh = w.hh[who];
        const mem: number[] = [];
        for (let i = 0; i < n; i++) if (w.hh[i] === oldHh) mem.push(i);
        let adultsOld = 0;
        for (const i of mem) if (w.age[i] >= c.adult_age) adultsOld++;
        if (adultsOld > 1) {
          let est = 0;
          for (const i of mem) est += w.cash[i] + w.land[i] * w.land_price + w.cap_[i];
          const share = 0.25 * est;
          w.pay(who, share * 0.5, 'inheritance', 'other_man', mem[0]);
          w.land[who] += share * 0.5 / Math.max(w.land_price, 1e-6);
          w.pay(mem[0], -share * 0.5, 'inheritance', 'other_man', who);
          w.land[mem[0]] -= share * 0.5 / Math.max(w.land_price, 1e-6);
          w.l_inh[who] += share;
          w.l_inh[mem[0]] -= share;
        }
        w.hh[who] = hhNew;
      }
    }
    this.cur.marriages = k;
  }

  /** engine.py _immigration: while the kingdom is small it is settled from outside, and the pull fades as it fills. */
  private immigration(): void {
    const c = this.cfg, w = this.w;
    const pop = w.n;
    if (pop === 0) return;
    const pull = 0.004 * (1.0 + 1.5 * Math.max(0, 1.0 - pop / 3000.0));
    let k = Math.trunc(poisson(this.rng, pull * pop));
    if (pop < 40) k = Math.max(k, 2);
    let maxHh = -1;
    for (let i = 0; i < pop; i++) if (w.hh[i] > maxHh) maxHh = w.hh[i];
    const nxt = maxHh + 1;
    for (let j = 0; j < k; j++) {
      const ab = Math.exp(normal(this.rng, 0, c.sd_log_ability));
      const th = c.founder_thrift * Math.exp(normal(this.rng, 0, c.sd_log_thrift));
      const rk = c.founder_risk * Math.exp(normal(this.rng, 0, c.sd_log_risk));
      const ind = Math.exp(normal(this.rng, 0, c.sd_log_industry));
      const age = integers(this.rng, 18, 33);
      const sex = this.rng.nextDouble() < 0.5 ? 1 : 0;
      const skill = clip(Math.exp(normal(this.rng, 0, 0.18)), 0.6, 1.8);
      const cash = uniform(this.rng, 1.5, 4.5);
      const urban = this.rng.nextDouble() < 0.25 ? 1 : 0;
      w.addPerson({
        age, sex, hh: nxt + j, ability: ab, skill, health: 1.0, thrift: th, risk: rk, industry: ind,
        cash, land: 0, cap: 0, bornClass: -1, originRatio: 0, urban,
      });
      this.cash_from_outside += cash;
    }
    this.cur.settlers = k;
  }

  /** engine.py _classify: class is read from a household's smoothed income, never assigned. */
  private classify(): void {
    const c = this.cfg, w = this.w;
    const n = w.n;
    const h = w.hhAgg();
    const basket = Math.max(this.cur.basket ?? 1.0, 1e-6);
    const ema = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const inc = w.income[i];
      ema[i] = w.inc_ema[i] > 0 ? 0.45 * inc + 0.55 * w.inc_ema[i] : inc;
      w.inc_ema[i] = ema[i];
    }
    const emaH = new Float64Array(h.m);
    for (let i = 0; i < n; i++) emaH[h.inv[i]] += ema[i];
    const ratio = new Float64Array(h.m);
    const cls = new Int8Array(h.m);
    for (let i = 0; i < h.m; i++) {
      ratio[i] = emaH[i] / Math.max(h.ae[i] * basket, 1e-9);
      cls[i] = assign(ratio[i], c.poor_below, c.ordinary_below, c.middle_below);
    }
    for (let i = 0; i < n; i++) {
      w.cls_prev[i] = w.cls[i];
      w.cls[i] = cls[h.inv[i]];
    }
    this.cur.ratio = ratio;
    this.cur.cls = cls;
    this.cur.h = h;
  }

  /** engine.py step: one year, in the reference's order. */
  step(): Record<string, any> {
    const w = this.w;
    if (this.ledger) { this.cur.purse_before = w.purseTotal(); this.cur.ledger_before = this.ledger.recorded; this.cash_from_outside = 0; }
    this.year += 1;
    const n = w.n;
    w.income.fill(0, 0, n);
    // the line of rulers acts before the households are read, so a new tax bites in the year it is set
    if (this.ruler_state) this.ruler_state.advance(this as unknown as Ruled);
    // culture and schooling read last year's households, so they move before this year's are read
    if (this.emergence_state) this.emergence_state.advance(this as unknown as Emerging);
    let h = w.hhAgg();
    this.techGrowth();
    this.planConsumption(h);
    this.firmDecisions(h);
    this.laborMarket(h);
    this.production(h);
    this.prices(h);
    this.incomes(h);
    this.payConsumption(h);
    this.shocks(h);
    this.demography(h);
    this.marriage();
    this.immigration();
    this.classify();
    this.record();
    if (this.ledger) this.cur.purse_after = w.purseTotal();
    return this.history[this.history.length - 1];
  }

  /** engine.py _record: the year's row, as the reference writes it. */
  private record(): void {
    const c = this.cfg, w = this.w;
    const n = w.n;
    const h = this.cur.h as Households;
    const basket = Math.max(this.cur.basket as number, 1e-6);
    const ratio = this.cur.ratio as Float64Array;
    const incAe = new Float64Array(h.m), wealthAe = new Float64Array(h.m);
    for (let i = 0; i < h.m; i++) {
      incAe[i] = h.income[i] / Math.max(h.ae[i], 1e-9);
      wealthAe[i] = h.wealth[i] / Math.max(h.ae[i], 1e-9);
    }
    let urban = 0;
    for (let i = 0; i < n; i++) if (w.urban[i] === 1) urban += 1;
    urban = n ? urban / n : 0;
    // the reference sums the employment vector it has, which is shorter than n in a year with births
    const employed = this.cur.employed as Uint8Array | undefined;
    let emp = 0;
    if (employed) for (let i = 0; i < Math.min(n, employed.length); i++) emp += employed[i];
    let adults = 0;
    for (let i = 0; i < n; i++) if (w.age[i] >= c.adult_age) adults += 1;
    let schoolSum = 0, withSchool = 0;
    for (let i = 0; i < n; i++) if (w.age[i] >= c.adult_age) { schoolSum += w.school_years[i]; if (w.school_years[i] > 0) withSchool++; }
    const meanSchoolYears = adults ? schoolSum / adults : 0;
    const shareSchooled = adults ? withSchool / adults : 0;
    const sortedWealth = Array.from(wealthAe).sort((a, b) => a - b);
    const top10 = wealthAe.length
      ? pairwiseSum(sortedWealth.slice(Math.trunc(0.9 * sortedWealth.length))) / Math.max(pairwiseSum(wealthAe), 1e-9)
      : 0;
    const cls = this.cur.cls as Int8Array;
    const shareMap = shares(cls, h.m);
    const row: Record<string, any> = {
      year: this.year, pop: n, adults, children: n - adults,
      births: this.cur.births ?? 0, deaths: this.cur.deaths ?? 0, marriages: this.cur.marriages ?? 0,
      tech: w.tech, food_price: w.p_food, basket, wage_town: w.wage_town, wage_farm: w.wage_farm,
      land_price: w.land_price, treasury: w.treasury, firms: w.fn,
      firm_capital: w.fn ? pairwiseSum(w.f_capital.subarray(0, w.fn)) : 0,
      urban_share: urban, employed: emp, unemployment: this.cur.unemp ?? 0,
      schooled: this.cur.schooled ?? 0,
      mean_school_years: meanSchoolYears, share_schooled: shareSchooled,
      ruler: this.ruler_state ? this.ruler_state.ruler.name : '',
      ruler_kind: this.ruler_state ? this.ruler_state.ruler.kind : '',
      norms: this.emergence_state ? this.emergence_state.norms : 0,
      schooling: this.emergence_state ? this.emergence_state.schooling : 0,
      illness: this.cur.illness ?? 0, hungry_hh: this.cur.hungry_hh ?? 0,
      distress_land: this.cur.distress_land ?? 0,
      land_owned: pairwiseSum(w.land.subarray(0, n)),
      mean_ratio: ratio.length ? mean(ratio) : 0,
      median_ratio: ratio.length ? median(ratio) : 0,
      p10: ratio.length ? quantile(ratio, 0.1) : 0,
      p90: ratio.length ? quantile(ratio, 0.9) : 0,
      gini_income: gini(incAe), gini_wealth: gini(wealthAe), top10_wealth: top10,
      share_poor: shareMap.poor, share_ordinary: shareMap.ordinary, share_middle: shareMap.middle, share_rich: shareMap.rich,
    };
    // mobility: only people who were already alive last year can have moved class
    const prev: number[] = [], now: number[] = [];
    for (let i = 0; i < n; i++) {
      if (w.birth_year[i] < this.year) { prev.push(w.cls_prev[i]); now.push(w.cls[i]); }
    }
    const tm = transitionMatrix(prev, now, prev.length);
    row.moves_up = sumTril(tm);
    row.moves_down = sumTriu(tm);
    row.stayed = sumTrace(tm);
    row.transition = tm;
    this.history.push(row);
  }
}

/** np.tril(m, -1).sum(): the people who moved up a class. */
function sumTril(m: number[][]): number {
  let s = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (j < i) s += m[i][j];
  return s;
}
/** np.triu(m, 1).sum(): the people who moved down. */
function sumTriu(m: number[][]): number {
  let s = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (j > i) s += m[i][j];
  return s;
}
/** np.trace(m): the people who stayed in their class. */
function sumTrace(m: number[][]): number {
  let s = 0;
  for (let i = 0; i < 4; i++) s += m[i][i];
  return s;
}
