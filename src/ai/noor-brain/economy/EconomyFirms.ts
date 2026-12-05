// firms.py, ported: five hundred firms over a thousand years, in the kingdom of Noor Al-Shaab.
//
// The firms are an overlay on the kingdom's own world (see EconomyWorldTape.ts): they read its prices, wages,
// technology, ruler, hunger and epidemics each year and never write back. Founders are townsmen the engine itself
// produced; leaders are made by EconomyTraits.ts out of the same world. Nothing in a decision is random: every choice is
// a score, a sum of trait pulls and the situation, and the log keeps the terms. Luck exists (fire, lost cargo, death, a
// caught tax cheat, a son existing) but it is keyed by (firm, year, kind), so two firms given the same key meet the
// same luck. That is how the checks put two men in one seat.
//
// Nothing here writes into the kingdom: the layer reads a tape of years and keeps its own books.
import {
  Origin, Traits, form, unit, selectionScore, perceivedAbility, managementEffect, type TraitScores,
} from './EconomyTraits';
import * as P from './EconomyFirmParams';
import { compete } from './EconomyFirmCompetition';

export const SECTORS: Record<number, string> = { 0: 'craft', 1: 'trade', 2: 'service' };
export const KIND_NAME: Record<number, string> = { 0: 'workshop', 1: 'trading house', 2: 'service house' };
export const FEMALE_NAMES = ['Nefertari', 'Meritamun', 'Tiye', 'Henutmire', 'Isetnofret', 'Bintanath', 'Satiah',
  'Mutnodjmet', 'Ahhotep', 'Neferu', 'Sitamun', 'Baketaten', 'Khenemetneferhedjet'];
export const MALE_NAMES = ['Ahmose', 'Senusret', 'Khaemwaset', 'Neferhotep', 'Sobekhotep', 'Intef', 'Mentuhotep',
  'Siptah', 'Bakenrenef', 'Nakhtmin', 'Wahankh', 'Ptahshepses', 'Iufaa', 'Horemheb',
  'Ankhtifi', 'Sarenput', 'Rahotep', 'Nebiryraw', 'Amenemhat', 'Djehuty', 'Hori', 'Pashed'];

export const clip = (x: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, x));
/** Four places, as the reference rounds the yearly books it keeps. */
export const r4 = (x: number): number => Math.round(x * 1e4) / 1e4;
/** Three places, as the reference rounds the founding record. */
export const r3 = (x: number): number => Math.round(x * 1e3) / 1e3;

/** One year of the world as the firms meet it. */
export interface TapeRow {
  year: number; pop: number; tech: number; frontier: number; wage_town: number; food_price: number; basket: number;
  sold_frac: number; epidemic: boolean; hungry_share: number; median_ratio: number; norms: number; schooling: number;
  mean_school_years: number; ruler: string; ruler_kind: string; favour: number; war: number; build: number;
  property_rights: number; tax_rate: number; tax_threshold: number; permit_cost: number; may_open: boolean;
  trust_strangers: number; engine_firms: number; engine_firm_capital: number; treasury: number; world_index: number;
  urban_share: number; employed: number;
}

/** A townsman the engine produced, as the tape sampled him. */
export interface Candidate {
  key: string; age: number; birth_year: number; female: boolean; school_years: number; born_class: number;
  origin_ratio: number; ability: number; thrift: number; risk: number; industry: number; skill: number;
  cash: number; wealth: number; inherited: number;
}

/** The engine's own numbers the firm layer reads rather than sets. */
export interface TapeEngine {
  entry_min_saving: number; firm_entry_cost: number; firm_alpha: number; labor_per_capital: number;
  firm_exit_loss_years: number; firm_salvage: number; reinvest_share: number; fire_prob: number;
  fire_loss_share: number; trade_loss_prob: number; trade_loss_share: number; base_mortality: number;
  mortality_age_slope: number; epidemic_mortality: number; adult_age: number; marriage_rate: number;
}

/** A recorded world: one thousand years, and the townsmen who could have opened a workshop in each of them. */
export interface Tape {
  seed: number; years: number; rows: TapeRow[]; pools: Candidate[][]; engine: TapeEngine;
}

/** A score's terms, as the log prints them. */
export type Terms = [string, number][];

/** The reason, from the score's own terms: the largest few, with signs. */
export function explain(terms: Terms, n = 3): string {
  const top = [...terms].sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, n);
  return top.filter((t) => Math.abs(t[1]) >= 0.005).map((t) => `${t[0]} ${t[1] >= 0 ? '+' : ''}${t[1].toFixed(2)}`)
    .join(', ') || 'no term moved it';
}

/** A person's name: a fixed draw from the pool, plus a house mark that keeps two men of one name apart. */
export function personName(key: string, female: boolean): string {
  const pool = female ? FEMALE_NAMES : MALE_NAMES;
  const first = pool[Math.floor(unit('name', key) * pool.length)];
  return first + ' ' + Math.floor(unit('nm2', key) * 4096).toString(16).padStart(3, '0');
}

/** One recorded act: who, why, what, and the numbers that came of it. */
export interface FirmEvent {
  year: number; type: string; who: string; why: string; what: string;
  result?: Record<string, unknown>; traits?: [string, number][]; [k: string]: unknown;
}

/** A firm-year of the books. */
export interface FirmRow {
  year: number; K: number; R: number; know: number; revenue: number; profit_before_tax: number; net: number;
  workers: number; tax: number; leader: string; export: number; patron: string | null; ruler: string; ruler_kind: string;
  crowded_out?: number;
}

/** What a leader did and what it came to. */
export interface LeaderLedger { adopt: [number, number]; connect: [number, number]; export: [number, number]; evade: [number, number]; tithe: [number, number] }

/** The man at the head of a firm. */
export class Leader {
  name: string;
  traits: Traits;
  born: number;
  since: number;
  how: string;
  female: boolean;
  until: number | null = null;
  end = '';
  /** (year, return on equity, sector, equity at the start of the year) */
  rows: [number, number, number, number][] = [];
  led: LeaderLedger = { adopt: [0, 0], connect: [0, 0], export: [0, 0], evade: [0, 0], tithe: [0, 0] };
  peak_capital = 0.0;
  selection: number | null = null;
  perceived: number | null = null;

  constructor(name: string, traits: Traits, born: number, since: number, how: string, female = false) {
    this.name = name; this.traits = traits; this.born = born; this.since = since; this.how = how; this.female = female;
  }

  age(y: number): number { return y - this.born; }
  z(y: number): TraitScores { return this.traits.at(this.age(y)); }
}

/** One firm, its books and its file. */
export class Firm {
  id: number;
  name: string;
  sector: number;
  founded: number;
  origin: Record<string, unknown>;
  stake: number;
  K: number;
  R: number;
  know: number;
  know0: number;
  leader: Leader;
  shock_key: string;
  leaders: Leader[];
  events: FirmEvent[] = [];
  rows: FirmRow[] = [];
  alive = true;
  closed: number | null = null;
  close_why = '';
  export = 0.0;
  patron: string | null = null;
  fall_until = -1;
  streak = 0;
  last_roc = 0.0;
  last_rev = 0.0;
  last_profit = 0.0;
  last_connect_review = -99;
  last_export_review = -99;
  last_adopt_review = -99;
  last_adopt_log = -99;
  stance = 'honest';
  flows = { pi: 0.0, draw: 0.0, loss: 0.0, levy: 0.0, adopt: 0.0, payout: 0.0, writeoff: 0.0 };
  totals = { workers_years: 0.0, wages: 0.0, tax: 0.0, tithe: 0.0, fines: 0.0, extort: 0.0, connect: 0.0 };
  peak_K = 0.0;
  K_at_first_leader_end: number | null = null;
  first_leader_peak = 0.0;

  constructor(id: number, name: string, sector: number, founded: number, origin: Record<string, unknown>,
    stake: number, K: number, R: number, know: number, know0: number, leader: Leader, shock_key: string) {
    this.id = id; this.name = name; this.sector = sector; this.founded = founded; this.origin = origin;
    this.stake = stake; this.K = K; this.R = R; this.know = know; this.know0 = know0;
    this.leader = leader; this.shock_key = shock_key; this.leaders = [leader];
  }
}

/** Options the reference's sweeps and tests use. */
export interface LayerOptions {
  seed?: number;
  neutral?: boolean;
  pull?: number;
  max_firms?: number;
  max_new?: number;
  endow_scale?: number;
  no_world_market?: boolean;
  labour_choice?: boolean;
  /** The share of the kingdom's firm capital the tracked firms may hold. 0 turns the ceiling off, which is the
   *  measurement the analysis asked for: what does competition do when a share restriction is not doing its work. */
  ceiling_share?: number;
  /** Share the market out by efficiency (EconomyFirmCompetition) instead of holding the cohort to a share of the
   *  kingdom's firm capital. Off by default: the ceiling is still what the measured runs use. */
  competition?: boolean;
}

/** The firm layer: founding, the yearly books, decisions, succession, closing. */
export class Layer {
  labour_choice: boolean;
  tape: Tape;
  rows: TapeRow[];
  pools: Candidate[][];
  E: TapeEngine;
  seed: number;
  neutral: boolean;
  pull: number;
  max_firms: number;
  max_new: number;
  endow_scale: number;
  firms: Firm[] = [];
  used = new Set<string>();
  no_world_market: boolean;
  ceiling_share: number;
  competition: boolean;
  competition_years = 0;
  h_mean: number;
  h_sd: number;
  log_counts: Record<string, number> = {};
  crowd_years = 0;

  constructor(tape: Tape, opts: LayerOptions = {}) {
    this.labour_choice = opts.labour_choice ?? false;
    this.tape = tape;
    this.rows = tape.rows;
    this.pools = tape.pools;
    this.E = tape.engine;
    this.seed = opts.seed ?? tape.seed;
    this.neutral = opts.neutral ?? false;
    this.pull = opts.pull ?? P.PULL;
    this.max_firms = opts.max_firms ?? P.MAX_FIRMS;
    this.max_new = opts.max_new ?? P.MAX_NEW_PER_YEAR;
    this.endow_scale = opts.endow_scale ?? 1.0;
    this.no_world_market = opts.no_world_market ?? false;
    this.ceiling_share = opts.ceiling_share ?? P.COHORT_SHARE;
    this.competition = opts.competition ?? false;
    const hs = this.rows.map((r) => r.hungry_share);
    this.h_mean = hs.reduce((a, b) => a + b, 0) / hs.length;
    const v = hs.reduce((a, b) => a + (b - this.h_mean) ** 2, 0) / hs.length;
    this.h_sd = Math.sqrt(v) || 1.0;
  }

  // ------------------------------------------------------------------ luck, keyed not drawn
  u(key: string, y: number, tag: string): number { return unit('luck', this.seed, key, y, tag); }

  row(y: number): TapeRow { return this.rows[Math.max(0, Math.min(this.rows.length - 1, y - 1))]; }

  /** How hungry the first sixteen years were, as a z-score against the run. */
  hardship(birth_year: number): number {
    const lo = Math.max(1, birth_year + 1), hi = birth_year + 16;
    if (hi < 1) return 0.0;
    const hs: number[] = [];
    for (let y = lo; y <= hi; y++) if (y >= 1 && y <= this.rows.length) hs.push(this.row(y).hungry_share);
    if (!hs.length) return 0.0;
    return ((hs.reduce((a, b) => a + b, 0) / hs.length) - this.h_mean) / this.h_sd;
  }

  makeTraits(origin: Origin): Traits {
    return form(origin, { endow_scale: this.endow_scale, neutral: this.neutral });
  }

  // ------------------------------------------------------------------ events
  log(f: Firm, y: number, kind: string, who: string, why: string, what: string,
    extra: Record<string, unknown> = {}): void {
    const e: FirmEvent = { year: y, type: kind, who, why, what, ...extra };
    f.events.push(e);
    this.log_counts[kind] = (this.log_counts[kind] ?? 0) + 1;
  }

  // ------------------------------------------------------------------ founding
  found(y: number): void {
    const W = this.row(y);
    const pool = this.pools[y - 1];
    if (!pool || !pool.length || this.firms.length >= this.max_firms || !W.may_open) return;
    const scored: { score: number; c: Candidate; o: Origin; tr: Traits; z: TraitScores; stake: number;
      permit: number; terms: Terms; windfall: boolean }[] = [];
    for (const c of pool) {
      if (this.used.has(c.key)) continue;
      const by = Math.round(y - c.age);
      const o: Origin = {
        key: c.key, birth_year: by, female: c.female, urban: true, school_years: c.school_years,
        born_class: c.born_class, family_wealth_ratio: c.origin_ratio, hardship: this.hardship(by),
        norms: this.row(clip(by + 16, 1, this.rows.length)).norms,
        ability: c.ability, thrift: c.thrift, risk: c.risk, industry: c.industry,
      };
      const tr = this.makeTraits(o);
      const z = tr.at(c.age);
      const stake = Math.min(Math.max(this.E.entry_min_saving * 0.6, c.cash * 0.6), c.cash - 0.5);
      const permit = W.permit_cost * W.basket;
      if (stake < 1.0 || c.cash - stake - permit < 0) continue;
      const pl = this.pull;
      const terms: Terms = [['risk', pl * 1.0 * z.risk], ['achievement', pl * 0.8 * z.achievement],
        ['openness', pl * 0.7 * z.openness], ['locus', pl * 0.5 * z.locus],
        ['extraversion', pl * 0.4 * z.extraversion], ['patience', pl * 0.3 * z.patience],
        ['own stake', 0.5 * clip(stake / this.E.firm_entry_cost - 1.0, -1.0, 1.5)],
        ['market', 0.3 * clip(W.median_ratio - 1.0, -1.0, 1.0)]];
      const windfall = c.inherited >= P.WINDFALL_TRIGGER * this.E.firm_entry_cost;
      if (windfall) terms.push(['family windfall', Math.log(P.WINDFALL_ODDS)]);
      const score = terms.reduce((a, t) => a + t[1], 0);
      if (score > P.FOUND_THRESHOLD) scored.push({ score, c, o, tr, z, stake, permit, terms, windfall });
    }
    scored.sort((a, b) => (b.score - a.score) || (a.c.key < b.c.key ? -1 : a.c.key > b.c.key ? 1 : 0));
    for (const s of scored.slice(0, this.max_new)) {
      if (this.firms.length >= this.max_firms) break;
      this.open(y, W, s.c, s.o, s.tr, s.z, s.stake, s.permit, s.terms, s.score, s.windfall);
    }
  }

  private open(y: number, W: TapeRow, c: Candidate, o: Origin, tr: Traits, z: TraitScores, stake: number,
    permit: number, terms: Terms, score: number, windfall: boolean): void {
    const pl = this.pull;
    // The reference builds situation terms for each kind of venture and then filters the situational ones out, leaving
    // the trait sum and the engine's own rule: a townsman with skill and cash opens a trading house, one with little
    // skill a service house, everyone else a workshop. Reproduced as it stands, including that the filtered terms never
    // reach the score.
    const eng = (c.skill > 1.15 && c.cash > 12.0) ? 1 : (c.skill < 1.05 ? 2 : 0);
    const sTerms: Record<number, Terms> = {
      1: [['openness', pl * z.openness], ['trust', pl * z.trust], ['extraversion', pl * 0.6 * z.extraversion]],
      0: [['conscientiousness', pl * z.conscientiousness]],
      2: [['caution', -pl * 0.5 * z.risk]],
    };
    sTerms[eng].push(["the engine's own rule for this man", 0.8]);
    const sc: Record<number, number> = {};
    for (const k of [0, 1, 2]) sc[k] = sTerms[k].reduce((a, t) => a + t[1], 0);
    let sector = 0;
    for (const k of [0, 1, 2]) if (sc[k] > sc[sector]) sector = k;
    const fid = this.firms.length + 1;
    const familyMoney = (o.born_class ?? 0) >= 2 || c.inherited >= P.FAMILY_MONEY_SHARE * stake;
    const name = personName(c.key, c.female);
    const know0 = Math.min(W.tech * Math.min(1.0, P.KNOW_BASE + P.KNOW_PER_SCHOOL_YEAR * Math.min(o.school_years ?? 0, 5.0)), W.tech);
    const ld = new Leader(name, tr, o.birth_year, y, 'founder', c.female);
    const origin: Record<string, unknown> = {
      family_money: familyMoney, born_class: o.born_class, inherited: r3(c.inherited), stake: r3(stake),
      school_years: o.school_years,
      founder_age: Math.round(c.age * 10) / 10, hardship_z: Math.round((o.hardship ?? 0) * 100) / 100,
      family_trade: 'none recorded: the engine keeps no parentage for the men it makes',
    };
    const f = new Firm(fid, `House of ${name}`, sector, y, origin, stake, stake, 0.0, know0, know0, ld, `F${fid}`);
    ld.peak_capital = stake;
    f.peak_K = stake;
    f.first_leader_peak = stake;
    this.firms.push(f);
    this.used.add(c.key);
    this.log(f, y, 'founding', name,
      `score ${score >= 0 ? '+' : ''}${score.toFixed(2)} from ${explain(terms)}; sector chosen by ${explain(sTerms[sector])}`,
      `opened a ${KIND_NAME[sector]} (${SECTORS[sector]}) in town with ${stake.toFixed(2)} of capital`
      + (permit > 0 ? ` and paid a permit of ${permit.toFixed(2)}` : ''),
      { result: { started_with: familyMoney ? 'family money' : 'from nothing', born_class: o.born_class,
        inherited_wealth: r3(c.inherited), windfall_rule_applied: windfall,
        know_vs_kingdom: r3(know0 / W.tech) },
      traits: ld.traits.top(c.age) });
  }

  // ------------------------------------------------------------------ one firm, one year
  step(f: Firm, y: number, W: TapeRow): void {
    let L = f.leader;
    let z = L.z(y);
    let age = L.age(y);
    const pl = this.pull;
    const E = this.E;
    const key = f.shock_key;
    let who = L.name;
    // ---- the crown's own acts on a firm
    if (f.patron !== null && f.patron !== W.ruler) {
      this.log(f, y, 'state', W.ruler, 'the king who favoured him is gone', `${who} lost his patron ${f.patron}`,
        { result: { output_lost_for_years: 3, share: P.PATRON_FALL } });
      f.patron = null;
      f.fall_until = y + 3;
      f.last_connect_review = -99;
    }
    if (W.war > 0 && W.treasury > 0) {
      const lv = f.K * 0.25 * W.war;
      f.K -= lv;
      f.flows.levy += lv;
      this.log(f, y, 'state', W.ruler, `a warlike king spends from the purse (war share ${W.war.toFixed(2)})`,
        `men and stores were drawn off: capital fell by ${lv.toFixed(3)}`, { result: { capital_after: r3(f.K) } });
    }
    // ---- leader's life
    const hz = E.base_mortality + E.mortality_age_slope * Math.max(age - 20.0, 0.0)
      + (W.epidemic ? P.MORT_EPIDEMIC : 0.0) + P.MORT_HUNGER * W.hungry_share;
    if (this.u(key, y, 'death') < hz) {
      this.succeed(f, y, W, 'death', `${who} died at ${age.toFixed(0)}`);
      if (!f.alive) return;
      L = f.leader; z = L.z(y); who = L.name; age = L.age(y);
    } else {
      const retireAt = P.RETIRE_BASE + P.RETIRE_PER_SD * z.power;
      if (age >= retireAt) {
        this.succeed(f, y, W, 'retire', `${who} gave up the firm at ${age.toFixed(0)} (his hunger for power set the age at ${retireAt.toFixed(0)})`);
        if (!f.alive) return;
        L = f.leader; z = L.z(y); who = L.name; age = L.age(y);
      }
    }
    // ---- decisions at the start of the year, from last year's facts
    const tech = W.tech;
    f.know = Math.min(f.know, tech);
    if (f.know < 0.97 * tech && y - f.last_adopt_review >= P.ADOPT_REVIEW) {
      f.last_adopt_review = y;
      const gap = tech - f.know;
      const cost = P.ADOPT_COST * f.K;
      const rate = P.TECH_EXPONENT * gap / f.know * P.ADOPT_CATCHUP;
      const baseRev = Math.max(f.last_rev, 0.45 * f.K);
      const value = rate * baseRev * P.ADOPT_HORIZON;
      const situ = 0.5 * clip((value - cost) / Math.max(cost, 1e-9), -1.0, 1.0);
      const terms: Terms = [['openness', pl * 1.2 * z.openness], ['risk', pl * 0.8 * z.risk],
        ['schooling', pl * 0.5 * Math.min(L.traits.origin?.school_years ?? 0, 5.0) / 5.0],
        ['expected gain over cost', situ]];
      const score = terms.reduce((a, t) => a + t[1], 0);
      if (score > 0 && f.R >= cost) {
        f.R -= cost;
        f.flows.adopt += cost;
        L.led.adopt[0] += cost;
        const before = f.know;
        f.know = f.know + P.ADOPT_CATCHUP * gap;
        this.log(f, y, 'decision', who, `adopt: score ${score >= 0 ? '+' : ''}${score.toFixed(2)} from ${explain(terms)}`,
          `took up a better method at a cost of ${cost.toFixed(3)}`,
          { result: { know_vs_kingdom_before: r3(before / tech), know_vs_kingdom_after: r3(f.know / tech), cost: r3(cost) } });
      } else if (y - f.last_adopt_log >= 5) {
        f.last_adopt_log = y;
        const why = score <= 0
          ? `score ${score >= 0 ? '+' : ''}${score.toFixed(2)} from ${explain(terms)}`
          : `score ${score >= 0 ? '+' : ''}${score.toFixed(2)} but reserve ${f.R.toFixed(3)} was under the cost ${cost.toFixed(3)}`;
        this.log(f, y, 'decision', who, 'decline to adopt: ' + why,
          `kept to the old method (${(f.know / tech).toFixed(2)} of the kingdom's know-how)`,
          { result: { know_vs_kingdom: r3(f.know / tech) } });
      }
    }
    // a patron
    if (f.patron === null && (y - f.last_connect_review >= P.CONNECT_REVIEW)) {
      f.last_connect_review = y;
      const terms: Terms = [['power', pl * 1.0 * z.power], ['greed', pl * 0.7 * z.greed],
        ['extraversion', pl * 0.6 * z.extraversion], ['piety', -pl * 0.5 * z.piety],
        ['the king sells favour', 2.0 * W.favour - 0.4]];
      const score = terms.reduce((a, t) => a + t[1], 0);
      if (score > 0 && W.favour > 0.0 && f.last_profit > 0) {
        f.patron = W.ruler;
        this.log(f, y, 'decision', who, `seek a patron: score ${score >= 0 ? '+' : ''}${score.toFixed(2)} from ${explain(terms)}`,
          `bought the favour of ${W.ruler} (${W.ruler_kind} king, favouritism ${W.favour.toFixed(2)})`,
          { result: { yearly_cost_share_of_profit: P.CONNECT_COST, tax_cut: W.favour } });
      }
    }
    // the world market
    if ((f.sector === 0 || f.sector === 1) && y - f.last_export_review >= P.EXPORT_REVIEW && !this.no_world_market) {
      f.last_export_review = y;
      const recent = [1, 2, 3].map((i) => this.row(Math.max(1, y - i)).world_index);
      const idx = recent.reduce((a, b) => a + b, 0) / recent.length;
      const terms: Terms = [['openness', pl * z.openness], ['trust', pl * 0.8 * z.trust], ['risk', pl * 0.6 * z.risk],
        ['extraversion', pl * 0.4 * z.extraversion], ['demand abroad', 1.5 * (idx - 1.0)],
        ['market norms', 0.4 * (W.norms - 0.3)], ['trust in strangers rule', 0.5 * (W.trust_strangers - 1.0)],
        ['reluctance', -0.1]];
      const score = terms.reduce((a, t) => a + t[1], 0);
      const next = score > 0 ? P.EXPORT_SHARE : 0.0;
      if (next !== f.export) {
        this.log(f, y, 'decision', who,
          `${next ? 'export' : 'stop exporting'}: score ${score >= 0 ? '+' : ''}${score.toFixed(2)} from ${explain(terms)}`,
          `${next ? 'began selling' : 'withdrew from'} the world market (${(next * 100).toFixed(0)}% of output; demand abroad index ${idx.toFixed(2)})`,
          { result: { export_share: next } });
      }
      f.export = next;
    }
    // ---- production
    const K = f.K;
    let lab = K * E.labor_per_capital;
    const ab = Math.exp(0.22 * z.ability);
    const mgmt = managementEffect(z);
    if (this.labour_choice) {
      // check only: the firm hires where the last worker pays his wage (Cobb-Douglas first-order condition), bounded
      // to 0.05K..0.6K workers. Not the engine's rule (a fixed 0.3 workers per unit of capital).
      const A = (f.know ** P.TECH_EXPONENT) * (0.8 + 0.2 * ab) * mgmt;
      const pe = P.SECTOR_PRICE[f.sector] * (W.sold_frac * (1 - f.export) + f.export * P.EXPORT_PREMIUM * W.world_index);
      const ratio = (((1 - E.firm_alpha) * A * pe) / Math.max(W.wage_town, 1e-6)) ** (1.0 / E.firm_alpha);
      lab = K * clip(ratio, 0.05, 0.6);
    }
    const connected = f.patron !== null;
    const fall = y <= f.fall_until ? (1.0 - P.PATRON_FALL) : 1.0;
    const epi = W.epidemic ? (1.0 - P.EPIDEMIC_OUTPUT) : 1.0;
    const out = (f.know ** P.TECH_EXPONENT) * (Math.max(K, 1e-9) ** E.firm_alpha) * (Math.max(lab, 1e-9) ** (1 - E.firm_alpha))
      * (0.8 + 0.2 * ab) * mgmt * (connected ? (1 + P.CONNECT_GAIN) : 1.0) * fall * epi;
    const price = P.SECTOR_PRICE[f.sector];
    const e = f.export;
    const homeRev = out * (1 - e) * W.sold_frac * price;
    const expRev = out * e * P.EXPORT_PREMIUM * W.world_index * price;
    const rev = homeRev + expRev;
    const wages = lab * W.wage_town;
    const gross = rev - wages;
    // luck, keyed
    let loss = 0.0;
    const pf = E.fire_prob * (f.sector === 1 ? 0.5 : 1.0);
    if (this.u(key, y, 'fire') < pf) {
      const ls = f.K * E.fire_loss_share;
      loss += ls;
      this.log(f, y, 'shock', 'fate', "a fire (the engine's own chance)", `a fire took ${ls.toFixed(3)} of capital`,
        { result: { loss: r3(ls) } });
    }
    const ptl = E.trade_loss_prob * ((f.sector === 1 ? 1.0 : 0.0) + e * P.EXPORT_LOSS_MULT);
    if (ptl > 0 && this.u(key, y, 'cargo') < Math.min(ptl, 0.5)) {
      const ls = f.K * E.trade_loss_share;
      loss += ls;
      this.log(f, y, 'shock', 'fate', "a cargo lost (the engine's chance, doubled for goods sent abroad)",
        `a lost venture took ${ls.toFixed(3)} of capital`, { result: { loss: r3(ls) } });
    }
    // tax: honest or hidden
    const dueFull = W.tax_rate * Math.max(gross - W.tax_threshold * W.basket, 0.0) * (connected ? (1 - W.favour) : 1.0);
    let tax = dueFull;
    let fine = 0.0;
    if (dueFull > 0.0) {
      const enf = P.ENFORCE[W.ruler_kind] ?? 0.7;
      const terms: Terms = [['greed', pl * 0.9 * z.greed], ['piety', -pl * 1.0 * z.piety],
        ['agreeableness', -pl * 0.6 * z.agreeableness], ['risk', pl * 0.4 * z.risk],
        ['chance of being caught', -(1.0 - 0.5) * enf * 1.5 + 0.3]];
      const score = terms.reduce((a, t) => a + t[1], 0);
      const stance = score > 0 ? 'hide' : 'honest';
      if (stance === 'hide') {
        const hidden = 0.5 * dueFull;
        tax = dueFull - hidden;
        L.led.evade[1] += hidden;
        if (this.u(key, y, 'audit') < enf) {
          fine = P.EVADE_FINE * hidden;
          L.led.evade[0] += fine;
          this.log(f, y, 'decision', who, `hid half the tax: score ${score >= 0 ? '+' : ''}${score.toFixed(2)} from ${explain(terms)}`,
            `was caught under a ${W.ruler_kind} king and paid ${fine.toFixed(3)} in fines on ${hidden.toFixed(3)} hidden`,
            { result: { hidden: r3(hidden), fine: r3(fine), net: r3(hidden - fine) } });
        } else if (f.stance !== 'hide') {
          this.log(f, y, 'decision', who, `hide tax: score ${score >= 0 ? '+' : ''}${score.toFixed(2)} from ${explain(terms)}`,
            `began hiding half his tax; saved ${hidden.toFixed(3)} this year`, { result: { saved: r3(hidden) } });
        }
      } else if (f.stance !== 'honest') {
        this.log(f, y, 'decision', who, `pay honestly: score ${score >= 0 ? '+' : ''}${score.toFixed(2)} from ${explain(terms)}`,
          'stopped hiding tax');
      }
      f.stance = stance;
    }
    let extort = 0.0;
    if (W.property_rights < 0.99 && gross > 0 && !connected) {
      extort = gross * P.EXTORT_SCALE * (1.0 - W.property_rights);
    }
    const conn = connected ? (P.CONNECT_COST * Math.max(gross, 0.0)) : 0.0;
    const tithe = Math.max(gross, 0.0) * Math.max(0.0, P.TITHE_BASE + P.TITHE_PER_SD * z.piety);
    L.led.tithe[0] += tithe;
    if (connected) {
      const saved = (W.tax_rate * Math.max(gross - W.tax_threshold * W.basket, 0.0)) * W.favour;
      L.led.connect[0] += conn;
      L.led.connect[1] += saved + rev * P.CONNECT_GAIN / (1 + P.CONNECT_GAIN);
    }
    if (f.know > f.know0) L.led.adopt[1] += rev * (1.0 - (f.know0 / f.know) ** P.TECH_EXPONENT);
    if (e > 0) L.led.export[1] += expRev - out * e * W.sold_frac * price;
    const pi = gross - tax - fine - extort - conn - tithe;
    // ---- allocation
    const E0 = f.K + f.R;
    let draw = 0.0;
    const KBefore = f.K;
    f.K -= loss;
    f.flows.loss += loss;
    if (pi > 0) {
      const rShare = clip(E.reinvest_share * (1.0 + 0.15 * z.patience) + 0.4 * pl * (z.achievement - z.greed), 0.05, 0.95);
      const put = rShare * pi;
      const rest = pi - put;
      const g = clip(0.5 + 0.5 * pl * z.greed - 0.25 * pl * z.patience, 0.1, 0.9);
      draw = g * rest;
      f.K += put;
      f.R += rest - draw;
      if (f.streak && pi > 0) f.streak = 0;
    } else {
      f.R += pi;
      if (f.R < 0) {
        f.K += f.R;
        f.R = 0.0;
      }
      f.streak += 1;
    }
    f.flows.pi += pi;
    f.flows.draw += draw;
    // expansion out of reserve
    const buf = f.K * Math.max(0.05, P.BUFFER_BASE + 0.05 * (z.neuroticism - z.risk));
    const roc = pi / Math.max(KBefore, 1e-9);
    f.last_roc = roc;
    if (f.R > buf && roc * (1.0 + pl * z.achievement) > P.HURDLE) {
      const add = f.R - buf;
      f.K += add;
      f.R -= add;
    }
    f.last_rev = rev;
    f.last_profit = gross;
    f.peak_K = Math.max(f.peak_K, f.K);
    L.peak_capital = Math.max(L.peak_capital, f.K);
    if (f.leaders.length === 1) f.first_leader_peak = Math.max(f.first_leader_peak, f.K);
    L.rows.push([y, E0 > 0.05 ? pi / E0 : 0.0, f.sector, E0]);
    f.totals.workers_years += lab;
    f.totals.wages += wages;
    f.totals.tax += tax + fine;
    f.totals.tithe += tithe;
    f.totals.fines += fine;
    f.totals.extort += extort;
    f.totals.connect += conn;
    f.rows.push({ year: y, K: r4(f.K), R: r4(f.R), know: r3(f.know / tech), revenue: r4(rev),
      profit_before_tax: r4(gross), net: r4(pi), workers: r3(lab), tax: r4(tax + fine), leader: who, export: e,
      patron: f.patron, ruler: W.ruler, ruler_kind: W.ruler_kind });
    // ---- the persistence decision and the end
    const zp = (z.patience + z.locus - z.neuroticism) / Math.sqrt(3.0);
    const tol = Math.trunc(clip(E.firm_exit_loss_years + Math.round(zp), 1, 5));
    if (f.K < 0.3) {
      this.close(f, y, who, 'insolvent: capital under 0.3');
    } else if (f.streak >= tol) {
      this.close(f, y, who, `${f.streak} losing years against a tolerance of ${tol} (patience ${z.patience >= 0 ? '+' : ''}${z.patience.toFixed(2)}, `
        + `locus ${z.locus >= 0 ? '+' : ''}${z.locus.toFixed(2)}, neuroticism ${z.neuroticism >= 0 ? '+' : ''}${z.neuroticism.toFixed(2)})`);
    }
  }

  /** The tracked firms cannot hold more capital than a set share of all the kingdom's firms. What the market cannot
   *  absorb stays as cash in the firm; equity is unchanged. */
  crowd(y: number, W: TapeRow): void {
    if (this.ceiling_share <= 0) return;
    const cap = this.ceiling_share * W.engine_firm_capital;
    const live = this.firms.filter((f) => f.alive);
    const tot = live.reduce((a, f) => a + f.K, 0);
    if (tot > cap && tot > 0) {
      const ratio = Math.max(cap, 0.0) / tot;
      for (const f of live) {
        const moved = f.K * (1 - ratio);
        f.K -= moved;
        f.R += moved;
        if (f.rows.length) {
          const last = f.rows[f.rows.length - 1];
          last.crowded_out = r4(moved);
          last.K = r4(f.K);
          last.R = r4(f.R);
        }
      }
      this.crowd_years += 1;
    }
  }

  close(f: Firm, y: number, who: string, why: string): void {
    const sal = this.E.firm_salvage;
    const pay = sal * f.K + f.R;
    const writtenOff = (1 - sal) * f.K;
    f.flows.payout += pay;
    f.flows.writeoff += writtenOff;
    f.alive = false;
    f.closed = y;
    f.close_why = why;
    f.leader.until = y;
    f.leader.end = 'firm closed';
    this.log(f, y, 'closing', who, why, `wound up the firm; the owner took ${pay.toFixed(3)}, ${writtenOff.toFixed(3)} was lost`,
      { result: { capital_at_close: r3(f.K), paid_out: r3(pay), lost: r3(writtenOff), years_open: y - f.founded + 1 } });
    f.K = 0.0;
    f.R = 0.0;
  }

  // ------------------------------------------------------------------ succession
  private heirOrigin(f: Firm, y: number, key: string, sonsBorn: number, father: Traits | null, role: string): Origin {
    const b = sonsBorn;
    const row = this.row(clip(b + 10, 1, this.rows.length));
    const school = role === 'son'
      ? Math.min(6.0, P.OWNER_SON_SCHOOL * row.mean_school_years)
      : Math.min(6.0, row.mean_school_years);
    const inc = f.last_profit / Math.max(this.row(y).basket, 1e-6);
    return {
      key, birth_year: b, female: false, urban: true, school_years: school,
      born_class: (role === 'son' && f.K >= 3 * this.E.firm_entry_cost) ? 2 : 1,
      family_wealth_ratio: role === 'son' ? clip(inc, 0.3, 8.0) : 1.0,
      hardship: this.hardship(b), norms: this.row(clip(b + 16, 1, this.rows.length)).norms,
      family_trade: role === 'son' ? f.sector : -1, father,
    };
  }

  succeed(f: Firm, y: number, W: TapeRow, cause: string, whyEnd: string): void {
    const old = f.leader;
    old.until = y;
    old.end = cause === 'death' ? 'died' : 'retired';
    const agesOk = old.age(y) - P.SON_GAP >= 18;
    const hasSon = this.u(f.shock_key, y, 'son') < P.HEIR_PROB && agesOk;
    let son: { st: Traits; so: Origin } | null = null;
    if (hasSon) {
      const sBirth = y - (old.age(y) - P.SON_GAP);
      const so = this.heirOrigin(f, y, `${f.shock_key}-son-${y}`, Math.trunc(sBirth), old.traits, 'son');
      son = { st: this.makeTraits(so), so };
    }
    // outside pool
    const mgrs: { sel: number; tr: Traits; o: Origin }[] = [];
    for (let i = 0; i < P.MANAGER_POOL; i++) {
      const mb = y - P.MANAGER_AGE;
      const mo = this.heirOrigin(f, y, `${f.shock_key}-mgr-${y}-${i}`, mb, null, 'manager');
      const mt = this.makeTraits(mo);
      mgrs.push({ sel: selectionScore(mt.at(P.MANAGER_AGE)), tr: mt, o: mo });
    }
    mgrs.sort((a, b) => (b.sel - a.sel) || (a.o.key < b.o.key ? -1 : a.o.key > b.o.key ? 1 : 0));
    const bestOut = mgrs[0];
    const zo = old.z(y);
    let chooseSon = false;
    let why = '';
    let selSon = 0;
    if (son !== null) {
      const zs = son.st.at(y - son.so.birth_year);
      selSon = selectionScore(zs);
      if (cause === 'death') {
        chooseSon = true;
        why = `no choice of his: the firm passed to his grown son (son's selection score ${selSon >= 0 ? '+' : ''}${selSon.toFixed(2)}, `
          + `best outsider ${bestOut.sel >= 0 ? '+' : ''}${bestOut.sel.toFixed(2)})`;
      } else {
        const terms: Terms = [['piety', this.pull * 1.0 * zo.piety], ['agreeableness', this.pull * 0.6 * zo.agreeableness],
          ['power', this.pull * 0.6 * zo.power], ['son against best outsider', 0.5 * clip(selSon - bestOut.sel, -1.0, 1.0)]];
        const sc = terms.reduce((a, t) => a + t[1], 0);
        chooseSon = sc > 0;
        why = `${chooseSon ? 'son' : 'outside manager'}: score ${sc >= 0 ? '+' : ''}${sc.toFixed(2)} from ${explain(terms)}`;
      }
    } else {
      why = cause === 'death' || !hasSon ? 'no grown son' : 'no son';
    }
    let nl: Leader;
    let how: string;
    if (chooseSon && son) {
      const { st, so } = son;
      nl = new Leader(personName(so.key, false), st, so.birth_year, y, 'son');
      nl.selection = selSon;
      nl.perceived = perceivedAbility(son.st.at(y - so.birth_year));
      how = 'his son';
    } else {
      nl = new Leader(personName(bestOut.o.key, false), bestOut.tr, bestOut.o.birth_year, y, 'manager');
      nl.selection = bestOut.sel;
      nl.perceived = perceivedAbility(bestOut.tr.at(P.MANAGER_AGE));
      how = 'a hired manager';
    }
    nl.peak_capital = f.K;
    if (f.leaders.length === 1) f.K_at_first_leader_end = f.K;
    f.leader = nl;
    f.leaders.push(nl);
    const a = nl.traits.at(nl.age(y));
    this.log(f, y, 'succession', old.name, `${whyEnd}; ${why}`,
      `the firm passed to ${how}, ${nl.name}, aged ${nl.age(y).toFixed(0)}`,
      { result: { selection_score: Math.round((nl.selection ?? 0) * 100) / 100,
        perceived: Math.round((nl.perceived ?? 0) * 100) / 100,
        actual_ability_z: Math.round(a.ability * 100) / 100, outsiders_weighed: P.MANAGER_POOL,
        capital_handed_over: r3(f.K) },
      traits: nl.traits.top(nl.age(y)) });
  }

  // ------------------------------------------------------------------ the run
  run(): this {
    const n = this.rows.length;
    for (let y = 1; y <= n; y++) {
      const W = this.row(y);
      this.found(y);
      for (const f of this.firms) if (f.alive) this.step(f, y, W);
      if (this.competition) {
        if (compete(this.firms, y) > 0) this.competition_years += 1;
      } else this.crowd(y, W);
    }
    // close the books for the living
    for (const f of this.firms) {
      if (f.alive) {
        f.leader.until = n;
        f.leader.end = 'alive at the end';
      }
    }
    return this;
  }
}
