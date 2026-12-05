// A scorecard the model produces about itself: the numbers behind the verdict, computed rather than claimed.
//
// The verdict document beside this file says what is strong and what is weak in the simulation. Every figure it quotes
// comes from here, so the document can be checked by running one file instead of trusting its author.
import { Layer, type Tape } from './EconomyFirms';
import { benchmarks, varianceShares, survival } from './EconomyFirmReport';
import { closingAccounts, ceilingAccount, priceRegime, populationAccounting } from './EconomyFirmDiagnostics';

export interface Scorecard {
  seeds: number[];
  survival_10y: [number, number];
  survival_25y: [number, number];
  firm_share: [number, number];
  leader_beyond: [number, number];
  biggest_house: [number, number];
  last_founding: number[];
  closings_insolvent: [number, number];
  closings_patience: [number, number];
  ceiling_years: [number, number];
  ceiling_capital_moved: number;
  price_plateau_year: number | null;
  price_plateau_years: number;
  population_peak_year: number;
  population_decline_share: number;
  hungry_while_falling: number;
}

const range = (v: number[]): [number, number] => [Math.min(...v), Math.max(...v)];

/** Run the same world on several seeds and report the range of every number the verdict relies on. */
export function scorecard(tape: Tape, seeds: number[] = [20261205, 1]): Scorecard {
  const s10: number[] = [], s25: number[] = [], fs: number[] = [], lb: number[] = [], big: number[] = [];
  const last: number[] = [], ins: number[] = [], pat: number[] = [], cy: number[] = [];
  let moved = 0;
  for (const seed of seeds) {
    const L = new Layer(tape, { seed }).run();
    const sv = survival(L, tape.years);
    const vs = varianceShares(L, benchmarks(L));
    const accts = closingAccounts(L);
    const ce = ceilingAccount(L);
    s10.push(sv[10][0] ?? 0); s25.push(sv[25][0] ?? 0);
    fs.push(vs.firm_adj ?? 0); lb.push(vs.leader_beyond_firm_adj ?? 0);
    big.push(Math.max(0, ...L.firms.map((f) => f.peak_K)));
    last.push(Math.max(...L.firms.map((f) => f.founded)));
    ins.push(accts.filter((a) => a.cause === 'insolvent').length);
    pat.push(accts.filter((a) => a.cause === 'patience').length);
    cy.push(L.crowd_years);
    if (seed === seeds[0]) moved = ce.capital_moved;
  }
  const pr = priceRegime(tape.rows);
  const pop = populationAccounting(tape.rows);
  return {
    seeds, survival_10y: range(s10), survival_25y: range(s25), firm_share: range(fs), leader_beyond: range(lb),
    biggest_house: range(big), last_founding: last, closings_insolvent: range(ins), closings_patience: range(pat),
    ceiling_years: range(cy), ceiling_capital_moved: moved,
    price_plateau_year: pr.plateau_start, price_plateau_years: pr.plateau_years,
    population_peak_year: pop.peak_year, population_decline_share: pop.decline_share,
    hungry_while_falling: pop.mean_hungry_while_falling,
  };
}
