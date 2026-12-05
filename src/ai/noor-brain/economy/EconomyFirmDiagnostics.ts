// Making the firm layer answerable: why a firm lived, why it grew, why it died, and what its leader changed.
//
// The analysis of this model asked for one thing above all: not more behaviour, but observability. A run can already say
// that a firm closed; these functions say what closed it, how much of its capital the kingdom's ceiling took from it
// before it closed, and what the same firm would have decided with an average man in the seat. They read a finished run
// and never write to it, so every number here is reproducible from the run that produced it.
//
// The one authored number this file relies on is none: the counterfactual uses the traits module's own zero vector (the
// average man on every trait) and the layer's own rules.
import { Layer, Firm, Leader, type FirmRow, type TapeRow } from './EconomyFirms';
import { Traits, zeroTraits } from './EconomyTraits';

/** What closed a firm, and what it looked like on the way down. */
export interface ClosingAccount {
  id: number; name: string; founded: number; closed: number; years_open: number;
  cause: 'insolvent' | 'patience'; why: string;
  capital_at_close: number; paid_out: number; lost: number;
  losing_years: number; crowded_years: number; crowded_total: number;
  leader: string; leaders: number;
  last_rows: FirmRow[];
}

/** Every closing in a run, attributed to exactly one rule. */
export function closingAccounts(layer: Layer): ClosingAccount[] {
  const out: ClosingAccount[] = [];
  for (const f of layer.firms) {
    if (f.alive || f.closed === null) continue;
    const ev = f.events.filter((e) => e.type === 'closing');
    const res = (ev[ev.length - 1]?.result ?? {}) as Record<string, number>;
    const crowded = f.rows.filter((r) => (r.crowded_out ?? 0) > 0);
    out.push({
      id: f.id, name: f.name, founded: f.founded, closed: f.closed, years_open: f.closed - f.founded + 1,
      cause: f.close_why.startsWith('insolvent') ? 'insolvent' : 'patience',
      why: f.close_why,
      capital_at_close: res.capital_at_close ?? 0, paid_out: res.paid_out ?? 0, lost: res.lost ?? 0,
      losing_years: f.rows.filter((r) => r.net < 0).length,
      crowded_years: crowded.length, crowded_total: crowded.reduce((a, r) => a + (r.crowded_out ?? 0), 0),
      leader: f.leader.name, leaders: f.leaders.length,
      last_rows: f.rows.slice(-3),
    });
  }
  return out;
}

/** What the kingdom's capital ceiling actually did: how often it bound, and how much capital it took out of the firms. */
export function ceilingAccount(layer: Layer): {
  years_bound: number; firm_years_cut: number; capital_moved: number; capital_gross: number; share_moved: number;
  worst_year: [number, number];
} {
  let firmYears = 0, moved = 0, gross = 0;
  let worst: [number, number] = [0, 0];
  for (const f of layer.firms) {
    for (const r of f.rows) {
      const c = r.crowded_out ?? 0;
      if (c > 0) { firmYears += 1; moved += c; }
      gross += r.K + c;
      if (c > worst[1]) worst = [r.year, c];
    }
  }
  return { years_bound: layer.crowd_years, firm_years_cut: firmYears, capital_moved: moved, capital_gross: gross,
    share_moved: gross > 0 ? moved / gross : 0, worst_year: worst };
}

/** The food price's own record: where it stops moving, and by how much it moved before that. */
export function priceRegime(rows: TapeRow[]): {
  first: number; last: number; min: number; max: number; biggest_jump: [number, number];
  plateau_start: number | null; plateau_value: number; plateau_years: number; plateau_exact: boolean;
} {
  const ps = rows.map((r) => r.food_price);
  let min = ps[0], max = ps[0], jump: [number, number] = [0, 0];
  for (let i = 1; i < ps.length; i++) {
    min = Math.min(min, ps[i]); max = Math.max(max, ps[i]);
    const d = ps[i] - ps[i - 1];
    if (Math.abs(d) > Math.abs(jump[1])) jump = [rows[i].year, d];
  }
  // the plateau: the last run of years in which the price does not change at all
  let start: number | null = null;
  for (let i = ps.length - 1; i > 0; i--) {
    if (ps[i] === ps[i - 1]) start = rows[i - 1].year; else break;
  }
  const plateauYears = start === null ? 0 : rows[rows.length - 1].year - start + 1;
  const plateauValue = start === null ? ps[ps.length - 1] : ps[rows.length - 1];
  return { first: ps[0], last: ps[ps.length - 1], min, max, biggest_jump: jump, plateau_start: start,
    plateau_value: plateauValue, plateau_years: plateauYears,
    plateau_exact: start !== null && ps.slice(-plateauYears).every((p) => p === plateauValue) };
}

/** What the kingdom's people did: when they peaked, how far they fell, and what the fall looked like year by year. */
export function populationAccounting(rows: TapeRow[]): {
  peak_year: number; peak: number; end_year: number; end: number; decline_share: number;
  years_falling: number; worst_year: [number, number]; mean_food_while_falling: number; mean_hungry_while_falling: number;
} {
  let peakYear = rows[0].year, peak = rows[0].pop;
  for (const r of rows) if (r.pop > peak) { peak = r.pop; peakYear = r.year; }
  const after = rows.filter((r) => r.year > peakYear);
  let falling = 0, worst: [number, number] = [0, 0];
  let food = 0, hungry = 0;
  for (const r of after) {
    const prev = rows[r.year - 2];
    const d = r.pop - prev.pop;
    if (d < 0) { falling += 1; food += r.food_price; hungry += r.hungry_share; }
    if (d < worst[1]) worst = [r.year, d];
  }
  const last = rows[rows.length - 1];
  return { peak_year: peakYear, peak, end_year: last.year, end: last.pop,
    decline_share: peak > 0 ? (peak - last.pop) / peak : 0, years_falling: falling, worst_year: worst,
    mean_food_while_falling: falling ? food / falling : 0, mean_hungry_while_falling: falling ? hungry / falling : 0 };
}

/** The same firm, the same world, an average man in the seat: which decisions his character changed. */
export function leaderCounterfactual(layer: Layer, firm: Firm): {
  decisions: number; changed: number; changed_what: string[]; capital_real: number; capital_average: number;
} {
  const key = firm.shock_key;
  const L2 = new Layer(layer.tape, { neutral: true });
  const origin = (firm.origin ?? {}) as { birth_year?: number; school_years?: number; key?: string };
  const birth = origin.birth_year ?? firm.founded - 35;
  const school = origin.school_years ?? 2.0;
  const z = zeroTraits();
  const ld = new Leader('Average', new Traits(z, { key: key + '-avg', birth_year: birth, school_years: school }), birth, firm.founded, 'founder');
  const know0 = firm.know0;
  const f2 = new Firm(firm.id, firm.name, firm.sector, firm.founded, firm.origin, firm.stake, firm.stake, 2.0, know0, know0, ld, key);
  L2.firms.push(f2);
  const end = Math.min(firm.closed ?? layer.rows.length, layer.rows.length);
  for (let y = firm.founded; y <= end; y++) if (f2.alive) L2.step(f2, y, L2.row(y));
  const dec = (f: Firm): string[] => f.events.filter((e) => e.type === 'decision')
    .map((e) => `${e.year}:${String(e.what)}`);
  const a = dec(firm), b = dec(f2);
  const changed = a.filter((x) => !b.includes(x));
  return { decisions: a.length, changed: changed.length, changed_what: changed.slice(0, 8),
    capital_real: firm.rows.length ? firm.rows[firm.rows.length - 1].K : firm.K,
    capital_average: f2.rows.length ? f2.rows[f2.rows.length - 1].K : f2.K };
}
