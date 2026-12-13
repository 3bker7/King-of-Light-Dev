// world_tape.py, ported: record the kingdom's thousand years as a tape the firms can read.
//
// The firm layer is an overlay: it reads the world each year and never writes back into it. So the world can be run
// once, recorded, and every firm run (the real one, the placebo, the sweeps) replays the same tape. The tape holds, per
// year, the things a firm meets: prices, wages, tech, the ruler and his rules, hunger, epidemic, the demand firms found
// for their goods, and a trait-blind sample of the townsmen who could open a workshop that year.
//
// The world-market index is NOT in the kingdom engine. It is authored here and marked as authored (EconomyFirmParams:
// WORLD_MARKET).
//
// The kingdom is reached through its own economy object. That is a reading seam, and the only one in this file: nothing
// here writes to the kingdom.
import { Economy } from './Economy';
import { effectiveTaxRate } from './EconomyTax';
import { KINDS } from './EconomyRulers';
import { unit, normPpf } from './EconomyTraits';
import { Pcg64, choiceNoReplace } from './NumpyRandom';
import * as P from './EconomyFirmParams';
import type { Tape, TapeRow, Candidate, TapeEngine } from './EconomyFirms';

/** Townsmen sampled per year as possible founders. */
export const POOL = 40;

/** The kingdom as this file reads it: the reference's own `eco._k`. */
interface KingdomView {
  year: number;
  cfg: {
    adult_age: number; tech_frontier: number; entry_min_saving: number; firm_entry_cost: number;
    firm_alpha: number; firm_labor_per_capital: number; firm_exit_loss_years: number; firm_salvage: number;
    reinvest_share: number; fire_prob: number; fire_loss_share: number; trade_loss_prob: number;
    trade_loss_share: number; base_mortality: number; mortality_age_slope: number; epidemic_mortality: number;
    marriage_rate: number; tax_rate: number; tax_threshold: number;
  };
  w: {
    n: number; tech: number; p_food: number; wage_town: number; treasury: number; fn: number;
    land_price: number; age: Float32Array; urban: Int8Array; sex: Int8Array; cash: Float64Array;
    skill: Float32Array; school_years: Float32Array; born_class: Int8Array; origin_ratio: Float32Array;
    ability: Float32Array; thrift: Float32Array; risk: Float32Array; industry: Float32Array;
    birth_year: Int32Array; land: Float64Array; cap_: Float64Array; l_inh: Float64Array; f_capital: Float64Array;
  };
  cur: Record<string, any>;
  history: Record<string, any>[];
  ruler_state: { ruler: { name: string; kind: string } } | null;
  emergence_state: { norms: number; schooling: number } | null;
  society: {
    authority: { tax_rate: number | null; tax_threshold: number | null; property_rights: number };
    freedom: { permit_cost: number; may_open_workshop: boolean };
    culture: { trust_strangers: number };
  };
}

/** Authored world-market demand index, mean about 1: an AR(1) in logs from hashed normals. */
export function worldIndex(seed: number, years: number): number[] {
  const out: number[] = [];
  let x = 0.0;
  for (let y = 1; y <= years; y++) {
    const eps = normPpf(unit('world-market', seed, y));
    x = P.WORLD_MARKET.persistence * x + P.WORLD_MARKET.sd * eps;
    out.push(Math.exp(x));
  }
  return out;
}

/**
 * One year of the tape: what a firm meets this year, and the townsmen who could have opened a workshop. Called by
 * record(), and by the chunked recorder a long run needs (a thousand years does not fit in one sitting).
 */
export function yearRecord(k: KingdomView, y: number, widx: number[], seed: number): { row: TapeRow; pool: Candidate[] } {
    const w = k.w, cur = k.cur;
    const n = w.n;
    const s = k.society;
    const cfg = k.cfg;
    const rs = k.ruler_state!.ruler;
    const outArr = cur.firm_out as Float64Array | undefined;
    const outTot = outArr && outArr.length ? outArr.reduce((a, b) => a + b, 0) : 0;
    const soldFrac = outTot > 0 ? 1.0 - ((cur.firm_unsold as number) / outTot) : 1.0;
    const m = (cur.h as { m: number }).m;
    const em = k.emergence_state;
    const last = k.history[k.history.length - 1];
    let urbanCount = 0;
    for (let i = 0; i < n; i++) if (w.urban[i] === 1) urbanCount += 1;
    const row: TapeRow = {
      year: y, pop: n, tech: w.tech, frontier: cfg.tech_frontier,
      wage_town: w.wage_town, food_price: w.p_food, basket: cur.basket as number,
      sold_frac: Math.min(1.0, Math.max(0.0, soldFrac)), epidemic: Boolean(cur.epidemic),
      hungry_share: ((cur.hungry_hh as number) ?? 0) / Math.max(m, 1),
      median_ratio: last.median_ratio as number,
      norms: em ? em.norms : 0.0, schooling: em ? em.schooling : 0.0,
      mean_school_years: last.mean_school_years as number,
      ruler: rs.name, ruler_kind: rs.kind, favour: KINDS[rs.kind].favour,
      war: KINDS[rs.kind].war, build: KINDS[rs.kind].build,
      property_rights: s.authority.property_rights,
      tax_rate: effectiveTaxRate(s.authority, cfg.tax_rate), // V3.129 effective, concession included
      tax_threshold: s.authority.tax_threshold ?? cfg.tax_threshold,
      permit_cost: s.freedom.permit_cost, may_open: s.freedom.may_open_workshop,
      trust_strangers: s.culture.trust_strangers,
      engine_firms: w.fn,
      engine_firm_capital: w.fn ? w.f_capital.subarray(0, w.fn).reduce((a, b) => a + b, 0) : 0.0,
      treasury: w.treasury, world_index: widx[y - 1],
      urban_share: n ? urbanCount / n : 0.0,
      employed: cur.employed ? (cur.employed as Uint8Array).subarray(0, n).reduce((a, b) => a + b, 0) : 0.0,
    };
    // trait-blind sample of townsmen who could open a workshop
    const cand: number[] = [];
    if (s.freedom.may_open_workshop) {
      for (let i = 0; i < n; i++) {
        if (w.age[i] >= cfg.adult_age && w.urban[i] === 1 && w.cash[i] > cfg.entry_min_saving
          && w.skill[i] > 0.95 && w.age[i] < 56) cand.push(i);
      }
    }
    const g = new Pcg64(BigInt(seed * 1009 + y));
    const picked = cand.length > POOL ? choiceNoReplace(g, cand.length, POOL).map((j) => cand[j]) : cand;
    const pool: Candidate[] = picked.map((i) => ({
      key: `${Math.trunc(w.birth_year[i])}-${w.ability[i].toFixed(5)}-${w.risk[i].toFixed(5)}-${w.thrift[i].toFixed(5)}`,
      age: w.age[i], birth_year: Math.trunc(w.birth_year[i]), female: w.sex[i] === 1,
      school_years: w.school_years[i], born_class: w.born_class[i], origin_ratio: w.origin_ratio[i],
      ability: w.ability[i], thrift: w.thrift[i], risk: w.risk[i], industry: w.industry[i],
      skill: w.skill[i], cash: w.cash[i],
      wealth: w.cash[i] + w.land[i] * w.land_price + w.cap_[i], inherited: w.l_inh[i],
    }));
    return { row, pool };
}

/** Record a run of the kingdom as a tape. Engine overrides are passed straight to the economy, e.g. the B3 soil
 *  settings (soil_depletion 0.03, soil_recovery 0.005) that the thousand-year table was produced on. */
export function record(years = 1000, seed = 20261205, engine: Record<string, number> = {}): Tape {
  const eco = new Economy({ seed, limits_enabled: true, ...engine }, undefined, undefined,
    { kings: true, emergence: true });
  const k = (eco as unknown as { k: KingdomView }).k;
  const cfg = k.cfg;
  const widx = worldIndex(seed, years);
  const rows: TapeRow[] = [];
  const pools: Candidate[][] = [];
  for (let y = 1; y <= years; y++) {
    eco.advance(1);
    const { row, pool } = yearRecord(k, y, widx, seed);
    rows.push(row);
    pools.push(pool);
  }
  const engineOut: TapeEngine = {
    entry_min_saving: cfg.entry_min_saving, firm_entry_cost: cfg.firm_entry_cost, firm_alpha: cfg.firm_alpha,
    labor_per_capital: cfg.firm_labor_per_capital, firm_exit_loss_years: cfg.firm_exit_loss_years,
    firm_salvage: cfg.firm_salvage, reinvest_share: cfg.reinvest_share, fire_prob: cfg.fire_prob,
    fire_loss_share: cfg.fire_loss_share, trade_loss_prob: cfg.trade_loss_prob,
    trade_loss_share: cfg.trade_loss_share, base_mortality: cfg.base_mortality,
    mortality_age_slope: cfg.mortality_age_slope, epidemic_mortality: cfg.epidemic_mortality,
    adult_age: cfg.adult_age, marriage_rate: cfg.marriage_rate,
  };
  return { seed, years, rows, pools, engine: engineOut };
}

/** The B3 soil settings: the world the thousand-year table was produced on. */
export const B3_SOIL = { soil_depletion: 0.03, soil_recovery: 0.005 };
