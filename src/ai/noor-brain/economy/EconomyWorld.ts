/**
 * EconomyWorld.ts - the kingdom's people, households and firms, held as arrays. NEW FILE.
 *
 * A faithful port of economy/kingdom_economy/state.py. The reference keeps numpy arrays with fixed dtypes; the same
 * dtypes are kept here (Float32Array for the float32 fields, Float64Array for the money fields, the small integers in
 * Int8/Int16/Int32), because the float32 rounding of a man's age, skill or thrift is part of the arithmetic the
 * reference produces. A field stored in the wrong width would give different numbers, not merely different precision.
 *
 * Ported as written: a person's whole holding sits with the head of the household; the other adults bring only their
 * labour. Household ids are never renumbered when people die; only person indices are compacted, and firm owners are
 * remapped with them.
 */

import type { EconomyConfig } from './EconomyConfig';
import { bincount, bincountCount, searchsorted, uniqueInt } from './EconomyMath';
import type { GoldCause, GoldLedger, GoldParty } from './EconomyGold';

/** One year's view of the households: what the engine's steps read. */
export interface Households {
  /** the distinct household ids, ascending */
  ids: number[];
  /** for each person, the index of their household in ids */
  inv: Int32Array;
  /** how many households */
  m: number;
  /** adult equivalents */
  ae: Float64Array;
  n_adults: Float64Array;
  n_children: Float64Array;
  wealth: Float64Array;
  income: Float64Array;
  cash: Float64Array;
  land: Float64Array;
  cap: Float64Array;
  /** the person index the household's money sits with: its eldest adult, lowest index on a tie */
  head: Int32Array;
  ability: Float64Array;
  skill: Float64Array;
}

export class World {
  cfg: EconomyConfig;
  year = 0;
  tech = 1.0;
  /** fertility of the ground, 1.0 at the start; only moves when the world's brakes are on */
  soil = 1.0;
  p_food: number;
  wage_town = 0.9;
  wage_farm = 0.7;
  land_price = 9.0;
  treasury = 0.0;

  n = 0;
  cap = 64;
  // ---- people, in the reference's dtypes
  age = new Float32Array(64);
  sex = new Int8Array(64);
  hh = new Int32Array(64);
  urban = new Int8Array(64);
  ability = new Float32Array(64);
  skill = new Float32Array(64);
  health = new Float32Array(64);
  thrift = new Float32Array(64);
  risk = new Float32Array(64);
  industry = new Float32Array(64);
  cash = new Float64Array(64);
  land = new Float64Array(64);
  cap_ = new Float64Array(64); // p["cap"]
  debt = new Float64Array(64);
  income = new Float64Array(64);
  inc_ema = new Float64Array(64);
  cls = new Int8Array(64);
  cls_prev = new Int8Array(64);
  born_class = new Int8Array(64);
  origin_ratio = new Float32Array(64);
  birth_year = new Int32Array(64);
  l_labor = new Float64Array(64);
  l_cap = new Float64Array(64);
  l_inh = new Float64Array(64);
  l_shock = new Float64Array(64);
  l_tax = new Float64Array(64);
  l_cons = new Float64Array(64);
  l_init = new Float64Array(64);
  /** school years behind each person: the education seam's own record of him, int8 as the reference keeps it */
  school_years = new Int8Array(64);
  /**
   * The model man each person is, or -1 when nobody has claimed him yet. Kept here, beside the person, so that the
   * same pass that compacts the people compacts the ids and an id can never slide onto another man. Not part of the
   * reference: the layer has no ids. It is written only by the bridge and read by Ties.
   */
  man = new Int32Array(64).fill(-1);
  /**
   * THE PARENT LINK, and it is a deliberate deviation from the reference, logged beside the wage guard.
   * The person he was born to, as an index into these same arrays, or -1 when he was not born in this kingdom.
   * Set once at birth and never rewritten: a man who marries into another household keeps the parents he was born
   * to, because the household is the thing that dissolves and the person is the thing that survives it. Read by
   * nothing in the model. It exists so the question "whose child moved" can be asked at all; without it a kingdom
   * can say who moved and never whose child did.
   */
  parent = new Int32Array(64).fill(-1);
  /**
   * A stable id for each person, so a track can follow him through a death that compacts the arrays. It is written
   * once at birth and travels with him in the same pass as the ids and the parent link. Not part of the reference.
   */
  stable = new Int32Array(64).fill(-1);
  private nextStable = 0;
  /** the gold door's ledger in live mode, null in parity mode: see EconomyGold.ts */
  gold: GoldLedger | null = null;

  fn = 0;
  fcap = 16;
  f_owner = new Int32Array(16);
  f_sector = new Int8Array(16);
  f_capital = new Float64Array(16);
  f_loss_streak = new Int16Array(16);
  f_age = new Int16Array(16);
  f_profit = new Float64Array(16);

  history: Record<string, unknown>[] = [];

  constructor(cfg: EconomyConfig) {
    this.cfg = cfg;
    this.p_food = cfg.food_price_init;
  }

  // ---------------- growth ----------------
  private grow(need: number): void {
    if (need <= this.cap) return;
    const size = Math.max(this.cap * 2, need);
    const copy = <T extends Float32Array | Float64Array | Int8Array | Int16Array | Int32Array>(a: T): T => {
      const b = new (a.constructor as new (n: number) => T)(size);
      b.set(a.subarray(0, this.n));
      return b;
    };
    this.age = copy(this.age); this.sex = copy(this.sex); this.hh = copy(this.hh); this.urban = copy(this.urban);
    this.ability = copy(this.ability); this.skill = copy(this.skill); this.health = copy(this.health);
    this.thrift = copy(this.thrift); this.risk = copy(this.risk); this.industry = copy(this.industry);
    this.cash = copy(this.cash); this.land = copy(this.land); this.cap_ = copy(this.cap_); this.debt = copy(this.debt);
    this.income = copy(this.income); this.inc_ema = copy(this.inc_ema);
    this.cls = copy(this.cls); this.cls_prev = copy(this.cls_prev); this.born_class = copy(this.born_class);
    this.origin_ratio = copy(this.origin_ratio); this.birth_year = copy(this.birth_year);
    this.l_labor = copy(this.l_labor); this.l_cap = copy(this.l_cap); this.l_inh = copy(this.l_inh);
    this.l_shock = copy(this.l_shock); this.l_tax = copy(this.l_tax); this.l_cons = copy(this.l_cons);
    this.l_init = copy(this.l_init);
    this.school_years = copy(this.school_years);
    this.man = copy(this.man);
    this.parent = copy(this.parent);
    this.stable = copy(this.stable);
    this.cap = size;
  }

  private growFirms(need: number): void {
    if (need <= this.fcap) return;
    const size = Math.max(this.fcap * 2, need);
    const copy = <T extends Float64Array | Int8Array | Int16Array | Int32Array>(a: T): T => {
      const b = new (a.constructor as new (n: number) => T)(size);
      b.set(a.subarray(0, this.fn));
      return b;
    };
    this.f_owner = copy(this.f_owner); this.f_sector = copy(this.f_sector); this.f_capital = copy(this.f_capital);
    this.f_loss_streak = copy(this.f_loss_streak); this.f_age = copy(this.f_age); this.f_profit = copy(this.f_profit);
    this.fcap = size;
  }

  // ---------------- people ----------------
  addPerson(p: {
    age: number; sex: number; hh: number; ability: number; skill: number; health: number; thrift: number;
    risk: number; industry: number; cash: number; land: number; cap: number; bornClass: number;
    originRatio: number; urban?: number; man?: number; schoolYears?: number; parent?: number;
  }): number {
    this.grow(this.n + 1);
    const i = this.n;
    this.age[i] = p.age;
    this.sex[i] = p.sex;
    this.hh[i] = p.hh;
    this.urban[i] = p.urban ?? 0;
    this.ability[i] = p.ability;
    this.skill[i] = p.skill;
    this.health[i] = p.health;
    this.thrift[i] = p.thrift;
    this.risk[i] = p.risk;
    this.industry[i] = p.industry;
    this.cash[i] = p.cash;
    this.land[i] = p.land;
    this.cap_[i] = p.cap;
    this.debt[i] = 0;
    this.income[i] = 0;
    this.inc_ema[i] = 0;
    this.cls[i] = 0;
    this.cls_prev[i] = 0;
    this.born_class[i] = p.bornClass;
    this.origin_ratio[i] = p.originRatio;
    // birth_year = this.year - int(age), int() truncating toward zero as Python does
    this.birth_year[i] = this.year - Math.trunc(p.age);
    this.l_init[i] = p.cash + p.land * this.land_price + p.cap;
    this.man[i] = p.man ?? -1;
    this.parent[i] = p.parent ?? -1;
    this.stable[i] = this.nextStable++;
    this.school_years[i] = p.schoolYears ?? 0;
    this.n += 1;
    return i;
  }

  addFirm(owner: number, sector: number, capital: number): number {
    this.growFirms(this.fn + 1);
    const i = this.fn;
    this.f_owner[i] = owner;
    this.f_sector[i] = sector;
    this.f_capital[i] = capital;
    this.f_loss_streak[i] = 0;
    this.f_age[i] = 0;
    this.f_profit[i] = 0;
    this.fn += 1;
    return i;
  }

  /** Drop the people where keep is false, and remap household membership is untouched while firm owners move with them. */
  compact(keep: Uint8Array): void {
    const oldN = this.n;
    const remap = new Int32Array(oldN).fill(-1);
    let kept = 0;
    for (let i = 0; i < oldN; i++) if (keep[i]) remap[i] = kept++;
    const moveInto = <T extends Float32Array | Float64Array | Int8Array | Int16Array | Int32Array>(a: T): void => {
      let w = 0;
      for (let i = 0; i < oldN; i++) if (keep[i]) a[w++] = a[i];
    };
    // the purse a dead man still held leaves the economy's books with him. Read BEFORE the arrays are shifted down,
    // because after that the slot holds somebody else's money.
    if (this.gold !== null) {
      for (let i = 0; i < oldN; i++) if (!keep[i] && this.cash[i] !== 0) this.gold.record(this.year, -1, this.man[i], -this.cash[i], 'died', 'world');
    }
    moveInto(this.age); moveInto(this.sex); moveInto(this.hh); moveInto(this.urban);
    moveInto(this.ability); moveInto(this.skill); moveInto(this.health); moveInto(this.thrift); moveInto(this.risk);
    moveInto(this.industry); moveInto(this.cash); moveInto(this.land); moveInto(this.cap_); moveInto(this.debt);
    moveInto(this.income); moveInto(this.inc_ema); moveInto(this.cls); moveInto(this.cls_prev);
    moveInto(this.born_class); moveInto(this.origin_ratio); moveInto(this.birth_year);
    moveInto(this.l_labor); moveInto(this.l_cap); moveInto(this.l_inh); moveInto(this.l_shock);
    moveInto(this.l_tax); moveInto(this.l_cons); moveInto(this.l_init); moveInto(this.school_years);
    // the ids travel in the same pass as the people, so they cannot drift apart; and in live mode the purse a dead man
    // still held is named in the ledger rather than dropped in silence
    moveInto(this.man);
    // the parent link travels with the person and is remapped through the same table, so a parent index can never
    // land on a stranger after a death; a parent who died reads -1 rather than pointing at whoever took his slot
    {
      const newParent = new Int32Array(this.parent.length).fill(-1);
      let pw = 0;
      for (let i = 0; i < oldN; i++) {
        if (!keep[i]) continue;
        const op = this.parent[i];
        newParent[pw++] = op >= 0 && op < oldN && remap[op] >= 0 ? remap[op] : -1;
      }
      this.parent = newParent;
    }
    this.n = kept;
    // firms whose owner is gone are wound up here, exactly as the reference does
    const oldOwners = Array.from(this.f_owner.subarray(0, this.fn));
    let fw = 0;
    for (let fi = 0; fi < this.fn; fi++) {
      const o = oldOwners[fi];
      if (o < 0) continue;
      if (remap[o] < 0) continue;
      this.f_owner[fw] = remap[o];
      this.f_sector[fw] = this.f_sector[fi];
      this.f_capital[fw] = this.f_capital[fi];
      this.f_loss_streak[fw] = this.f_loss_streak[fi];
      this.f_age[fw] = this.f_age[fi];
      this.f_profit[fw] = this.f_profit[fi];
      fw++;
    }
    this.fn = fw;
  }

  /**
   * Clears the people and the workshops without touching prices or the crown purse: what a loaded save needs, since the
   * arrays are then filled from the save.
   */
  resetAll(): void {
    this.n = 0;
    this.fn = 0;
  }

  /**
   * THE ONE DOOR A COIN LEAVES A PURSE THROUGH. Every money write in the engine goes through here: in parity mode it
   * writes the purse and records nothing, so the arithmetic is the layer's to the last bit; in live mode it also
   * records who paid, how much, why and to whom, and the game applies each movement through its own transfer.
   *
   * `delta` is signed: negative leaves the man's purse. `to` names the other side only when the other side is a man.
   */
  pay(i: number, delta: number, cause: GoldCause, party: GoldParty, to?: number, sink?: string): void {
    if (delta === 0) return;
    this.cash[i] += delta;
    if (this.gold !== null) this.gold.record(this.year, i, this.man[i], delta, cause, party, to, sink);
  }

  /** Every coin in every purse the economy holds, as one number. What the gold ledger is checked against. */
  purseTotal(): number {
    let s = 0;
    for (let i = 0; i < this.n; i++) s += this.cash[i];
    return s;
  }

  // ---------------- households ----------------
  /** state.py hh_agg: aggregate the people into households. */
  hhAgg(): Households {
    const n = this.n;
    const cfg = this.cfg;
    const ids = uniqueInt(this.hh, n);
    const m = ids.length;
    const inv = new Int32Array(n);
    for (let i = 0; i < n; i++) inv[i] = searchsorted(ids, this.hh[i]);

    const adult = new Uint8Array(n);
    const ae = new Float64Array(n);
    let adults = 0;
    for (let i = 0; i < n; i++) if (this.age[i] >= cfg.adult_age) { adult[i] = 1; adults++; }
    for (let i = 0; i < n; i++) if (adult[i]) ae[i] = cfg.eq_extra_adult;
    // the first adult of each household counts as one adult equivalent, the rest at the extra rate
    const firstSeen = new Int32Array(m).fill(-1);
    for (let i = 0; i < n; i++) if (adult[i] && firstSeen[inv[i]] < 0) firstSeen[inv[i]] = i;
    for (let h = 0; h < m; h++) if (firstSeen[h] >= 0) ae[firstSeen[h]] = 1.0;

    const nAdults = bincountCount(inv, adult, m, n);
    const child = new Uint8Array(n);
    for (let i = 0; i < n; i++) child[i] = adult[i] ? 0 : 1;
    const nChildren = bincountCount(inv, child, m, n);
    const nAe = bincount(inv, ae, m, n);

    const wealthP = new Float64Array(n);
    const abilityP = new Float64Array(n);
    const skillP = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      wealthP[i] = this.cash[i] + this.land[i] * this.land_price + this.cap_[i] - this.debt[i];
      abilityP[i] = this.ability[i] * adult[i];
      skillP[i] = this.skill[i] * adult[i];
    }
    const wealth = bincount(inv, wealthP, m, n);
    const income = bincount(inv, this.income, m, n);
    const cash = bincount(inv, this.cash, m, n);
    const land = bincount(inv, this.land, m, n);
    const cap = bincount(inv, this.cap_, m, n);
    const ability = bincount(inv, abilityP, m, n);
    const skill = bincount(inv, skillP, m, n);
    for (let h = 0; h < m; h++) {
      const d = Math.max(nAdults[h], 1);
      ability[h] = ability[h] / d;
      skill[h] = skill[h] / d;
    }

    // head: the eldest adult of the household, and the lowest person index among equals
    const headAge = new Float64Array(m).fill(-1.0);
    const head = new Int32Array(m).fill(n);
    for (let i = 0; i < n; i++) {
      const h = inv[i];
      if (this.age[i] > headAge[h]) { headAge[h] = this.age[i]; head[h] = i; }
    }
    return { ids, inv, m, ae: nAe, n_adults: nAdults, n_children: nChildren, wealth, income, cash, land, cap, head, ability, skill };
  }
}
