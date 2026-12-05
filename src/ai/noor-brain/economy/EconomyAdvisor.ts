// The simulation inside the model: what the kingdom's own numbers say to the man on the throne.
//
// The economy, the traits, the firms and the diagnostics were built as separate pieces and checked on their own. This is
// the seam that puts them to work inside the game: given a live kingdom, it records the world the firms meet, runs the
// five hundred firms over it, reads the diagnostics, and hands back an advice sheet - the state of the kingdom, the
// pressures that are actually binding, and the options with what each would cost.
//
// The king is the player. Nothing here decides anything: every entry is a reading and an option, never an instruction,
// and every number in an advice sheet is one the model produced, not a figure typed in.
import { Economy } from './Economy';
import { yearRecord, worldIndex } from './EconomyWorldTape';
import { Layer, type Tape, type TapeRow, type Candidate, type TapeEngine } from './EconomyFirms';
import { closingAccounts, ceilingAccount, priceRegime, populationAccounting } from './EconomyFirmDiagnostics';
import { foodBalance } from './EconomyFoodMarket';

/** One pressure the kingdom is under, with the number that shows it and where the number came from. */
export interface Pressure { what: string; value: number; reading: string; }

/** One thing the king could do, with the reason and what it would cost. */
export interface Option { what: string; why: string; cost: string; }

/** What the model says to the player this year. */
export interface Advice {
  year: number;
  people: number;
  headline: string;
  pressures: Pressure[];
  options: Option[];
  firms: Record<string, number>;
}

interface Seam {
  k: {
    year: number; w: { p_food: number; n: number; tech: number; treasury: number; wage_town: number };
    cur: Record<string, unknown>; cfg: Record<string, number>; history: Record<string, unknown>[];
    ruler_state: { ruler: { name: string; kind: string } } | null;
  };
}
const seam = (eco: Economy): Seam => eco as unknown as Seam;

/** The world the firms meet, recorded from a live kingdom as it runs. The tape is what the firm layer reads. */
export function recordLive(eco: Economy, years: number, seed: number): Tape {
  const s = seam(eco);
  const k = s.k as unknown as Parameters<typeof yearRecord>[0];
  const widx = worldIndex(seed, years + s.k.year);
  const rows: TapeRow[] = [];
  const pools: Candidate[][] = [];
  for (let i = 0; i < years; i++) {
    eco.advance(1);
    const { row, pool } = yearRecord(k, s.k.year, widx, seed);
    rows.push(row); pools.push(pool);
  }
  const cfg = s.k.cfg;
  const engine: TapeEngine = {
    entry_min_saving: cfg.entry_min_saving, firm_entry_cost: cfg.firm_entry_cost, firm_alpha: cfg.firm_alpha,
    labor_per_capital: cfg.firm_labor_per_capital, firm_exit_loss_years: cfg.firm_exit_loss_years,
    firm_salvage: cfg.firm_salvage, reinvest_share: cfg.reinvest_share, fire_prob: cfg.fire_prob,
    fire_loss_share: cfg.fire_loss_share, trade_loss_prob: cfg.trade_loss_prob, trade_loss_share: cfg.trade_loss_share,
    base_mortality: cfg.base_mortality, mortality_age_slope: cfg.mortality_age_slope,
    epidemic_mortality: cfg.epidemic_mortality, adult_age: cfg.adult_age, marriage_rate: cfg.marriage_rate,
  };
  return { seed, years: rows.length, rows, pools, engine };
}

/** What the firm layer says about a world, in the few numbers a king can act on. */
export function firmReading(tape: Tape): Record<string, number> {
  if (!tape.rows.length) return {};
  const L = new Layer(tape).run();
  const accts = closingAccounts(L);
  const ceil = ceilingAccount(L);
  const alive = L.firms.filter((f) => f.alive).length;
  return {
    firms: L.firms.length,
    alive,
    closed_insolvent: accts.filter((a) => a.cause === 'insolvent').length,
    closed_out_of_patience: accts.filter((a) => a.cause === 'patience').length,
    capital_taken_by_the_ceiling: Math.round(ceil.capital_moved),
    years_the_ceiling_bound: ceil.years_bound,
    biggest_house: Math.round(Math.max(0, ...L.firms.map((f) => f.peak_K))),
  };
}

/** The advice sheet: the state, the pressures, and the options, all read from the model's own record. */
export function advise(eco: Economy, tape: Tape | null = null): Advice {
  const s = seam(eco);
  const cur = s.k.cur;
  const rows = tape?.rows ?? [];
  const demand = Number(cur.food_demand ?? 0), supply = Number(cur.food_supply ?? 0);
  const ratio = supply > 0 ? demand / supply : 0;
  const last = (s.k.history[s.k.history.length - 1] ?? {}) as { hungry_share?: number; median_ratio?: number };
  const hungry = Number(last.hungry_share ?? 0);
  const price = s.k.w.p_food;
  const pr = rows.length ? priceRegime(rows) : null;
  const pop = rows.length ? populationAccounting(rows) : null;

  const pressures: Pressure[] = [];
  pressures.push({ what: 'food', value: ratio, reading: ratio > 1.05
    ? `the kingdom wants ${(ratio).toFixed(2)} times the food its fields sell: the shortage is real, not a price`
    : `the fields sell ${(1 / Math.max(ratio, 1e-9)).toFixed(2)} times what the kingdom wants` });
  pressures.push({ what: 'hungry share', value: hungry, reading: `${(hungry * 100).toFixed(1)} in a hundred households are under a basket` });
  pressures.push({ what: 'food price', value: price, reading: price >= 9.0 - 1e-9
    ? 'the price is sitting on its stop: the shortage cannot be answered through the market'
    : `the price is ${price.toFixed(2)}, free to move` });
  if (pr && pr.plateau_start !== null && pr.plateau_years > 20) {
    pressures.push({ what: 'price stop', value: pr.plateau_years,
      reading: `the price has not moved for ${pr.plateau_years} years, since year ${pr.plateau_start}` });
  }
  if (pop && pop.decline_share > 0.05) {
    pressures.push({ what: 'people', value: pop.decline_share,
      reading: `the kingdom is ${(pop.decline_share * 100).toFixed(1)} per cent below its peak of ${pop.peak} in year ${pop.peak_year}` });
  }

  const options: Option[] = [];
  if (ratio > 1.05) {
    options.push({ what: 'clear new land for food', why: 'the shortage is land and yield, not allocation: every field that can grow food already does',
      cost: 'silver now, and the new ground tires' });
    options.push({ what: 'buy food from outside the kingdom', why: 'imports answer a shortage in the year it happens, where clearing land answers it a decade later',
      cost: 'the treasury, and a dependence that lasts as long as the shortage' });
  }
  if (price >= 9.0 - 1e-9) {
    options.push({ what: 'let the price of food rise', why: 'a stopped price hides the shortage and pays no one to fix it',
      cost: 'the poor eat worse this year, and the kingdom sees the truth' });
  }
  const bal = foodBalance(eco);
  if (bal.ratio > 1.05) {
    options.push({ what: 'the food account, in numbers',
      why: `the kingdom wants ${bal.want.toFixed(0)} baskets and its fields sell ${bal.sold.toFixed(0)}: a gap of ${bal.gap.toFixed(0)}, `
        + `${bal.ratio.toFixed(2)} times what it grows, with ${bal.people} people to feed`,
      cost: 'nothing to read; it is the size of the problem a supply decision has to answer' });
  }
  if (bal.food_share_of_spending <= 0.0) {
    pressures.push({ what: 'other goods', value: bal.food_share_of_spending,
      reading: `at a food price of ${bal.price.toFixed(2)} the share of spending left for anything else is zero: the kingdom buys nothing but food` });
  }
  const firms = tape ? firmReading(tape) : {};
  if ((firms.years_the_ceiling_bound ?? 0) > 0) {
    options.push({ what: 'stop holding the great houses to a share of the kingdom\'s capital',
      why: `${firms.capital_taken_by_the_ceiling} of their capital was moved out of their hands in ${firms.years_the_ceiling_bound} years`,
      cost: 'the biggest house grows without limit, and the small ones face it' });
  }

  const headline = ratio > 1.05
    ? `Year ${s.k.year}: the kingdom is short of food, ${(hungry * 100).toFixed(0)} in a hundred under a basket, price ${price.toFixed(2)}.`
    : `Year ${s.k.year}: the kingdom is fed, price ${price.toFixed(2)}, ${(hungry * 100).toFixed(0)} in a hundred under a basket.`;
  return { year: s.k.year, people: s.k.w.n, headline, pressures, options, firms };
}
