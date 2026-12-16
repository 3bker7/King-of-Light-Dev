/**
 * EconomyTreasuryChoice.ts - the crown's purse as a choice, not a balance. NEW FILE.
 *
 * WHY. Measured on the economy layer in the pre-industrial band, the crown's relief takes the treasury from 195 gold to 11
 * in sixty years. That is not a fault in the relief rule; it is the absence of one. A crown that can pay every claim it
 * meets will always end with nothing, because the claims are unbounded and the revenue is not. A real pre-industrial crown
 * spends most of what it collects on war and its own court, and relief is a small share of the revenue that matters a great
 * deal in a bad year. That is a choice between claims, and this file is the arithmetic of that choice.
 *
 * WHAT IT DOES. It reads what the crown collects and from which base, and it divides what it can spend between three named
 * claims - war, works, relief - in that order of precedence, with relief as a share of the revenue rather than a number of
 * silver. A year the revenue does not cover the claims is a year relief is cut, and the cut is recorded, because a relief
 * that arrives late is not relief.
 *
 * WHAT IT IS NOT. It does not decide the shares. The shares are the caller's, and the measurements in
 * docs/NOOR-BRAIN-TREASURY-CHOICE-2026-12-16.md are taken at several of them, so the shape can be seen rather than a
 * number chosen to look good.
 */
import { collectFromBases, type TaxBaseHouseholds } from './EconomyRulerTaxBases';

export interface CrownRevenue {
  /** the ground */
  land: number;
  /** the heads */
  head: number;
  /** the harvest in store */
  store: number;
  /** income above the line */
  income: number;
  total: number;
}

export interface RevenueInput {
  households: TaxBaseHouseholds;
  landPrice: number;
  basket: number;
  rate: number;
  /** the line below which income is not taxed */
  threshold: number;
  /** household income for the year, per household */
  income: ArrayLike<number>;
  /** household coin, per household */
  cash: ArrayLike<number>;
}

/**
 * What the crown collects in a year, by base. The land, the heads and the store come from the layer's own `collectFromBases`;
 * the income term is the same expression the year already charges (`rate * max(0, income - threshold * basket * ae)`, never
 * more than the coin in the purse). Nothing here changes what is collected: it is a reading of the same two terms.
 */
export function crownRevenueOf(i: RevenueInput): CrownRevenue {
  const bases = collectFromBases({ households: i.households, landPrice: i.landPrice, basket: i.basket, rate: i.rate });
  const m = Math.max(0, Math.trunc(i.households.m));
  let income = 0;
  for (let k = 0; k < m; k++) {
    const ae = Number(i.households.ae[k]) || 0;
    if (!(ae > 0)) continue;
    const taxable = Math.max((Number(i.income[k]) || 0) - i.threshold * i.basket * ae, 0);
    income += Math.min(i.rate * taxable, Math.max(Number(i.cash[k]) || 0, 0));
  }
  return { land: bases.land, head: bases.head, store: bases.store, income, total: bases.total + income };
}

export interface Claims {
  /** the share of the revenue war takes, claimed first */
  war: number;
  /** the share the crown's own works take, claimed second */
  works: number;
  /** the share relief may take, claimed last and only from what is left */
  relief: number;
}

export interface BudgetYear {
  revenue: number;
  toWar: number;
  toWorks: number;
  /** what relief was allowed to spend this year: its share of the revenue, or less when the purse could not cover it */
  reliefBudget: number;
  /** what relief would have needed to lift every household under the line: the measure of whether the share was enough */
  reliefNeeded: number;
  /** true when the purse could not cover the claim: the year relief is cut short */
  cut: boolean;
  /** what is left in the purse after the three claims */
  left: number;
}

/**
 * One year's division of the purse. Relief is claimed last: war and works are taken first, and relief gets its share of the
 * revenue only if the purse can still pay it. A crown whose purse is empty cannot pay relief whatever the share says, and
 * that year is reported as a cut rather than quietly paid at zero.
 */
export function divideThePurse(revenue: number, purse: number, claims: Claims, reliefNeeded: number): BudgetYear {
  const toWar = Math.max(0, revenue * claims.war);
  const toWorks = Math.max(0, revenue * claims.works);
  const asked = Math.max(0, revenue * claims.relief);
  const spare = Math.max(0, purse - toWar - toWorks);
  const reliefBudget = Math.min(asked, spare);
  const cut = reliefBudget + 1e-9 < Math.min(asked, reliefNeeded);
  return { revenue, toWar, toWorks, reliefBudget, reliefNeeded, cut, left: Math.max(0, spare - reliefBudget) };
}

export interface PoorHousehold { ae: number; income: number }

/**
 * Pay a fixed budget to the households under the line, in proportion to their gaps, so that a budget too small to lift
 * everyone is shared rather than spent on the first houses in the list. Returns what each household was paid and what the
 * total was; the caller moves the coin.
 */
export function shareOutRelief(households: PoorHousehold[], basket: number, budget: number): { paid: Float64Array; total: number; lifted: number } {
  const m = households.length;
  const paid = new Float64Array(m);
  if (!(budget > 0)) return { paid, total: 0, lifted: 0 };
  const gaps = new Float64Array(m);
  let gapSum = 0;
  for (let i = 0; i < m; i++) {
    const need = Math.max(0, households[i]!.ae) * basket;
    const gap = need - households[i]!.income;
    if (gap > 0) { gaps[i] = gap; gapSum += gap; }
  }
  if (!(gapSum > 0)) return { paid, total: 0, lifted: 0 };
  const scale = Math.min(1, budget / gapSum);
  let total = 0, lifted = 0;
  for (let i = 0; i < m; i++) {
    if (!(gaps[i]! > 0)) continue;
    paid[i] = gaps[i]! * scale;
    total += paid[i]!;
    if (scale >= 1) lifted++;
  }
  return { paid, total, lifted };
}
