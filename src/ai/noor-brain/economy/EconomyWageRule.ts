/**
 * THE TOWN WAGE, AND THE YEAR WITH NO FIRMS IN IT. NEW FILE.
 *
 * The model's labour market updates the town wage from its own last value: `wage * (demand / supply) ^ adjust`, clamped
 * between a floor and a ceiling. That is a wage that answers a shortage, and it is correct for every year in which
 * somebody is hiring.
 *
 * It is wrong in a year with no firms. Demand is zero, the ratio is zero, and the wage is multiplied by zero. **Zero is
 * absorbing**: every later year multiplies zero by something, so a single year without a firm kills the wage for the
 * rest of the run. Measured before this file: the wage fell from 0.900 to 0.000 in year two of a kingdom whose first
 * firm had not yet opened, and stayed at zero for seventy-eight years, with twenty-four people matched to firms and
 * paid nothing. With the model's own floor of 0.35 baskets the clamp lifted it back to 0.2939 and it recovered, which is
 * why the defect had never been seen: the floor was hiding it.
 *
 * This is not a wage policy. It is the same rule with one condition added: **a year with nobody hiring leaves the wage
 * where it is**, because a year with no demand is not evidence about the price of labour. Nothing else about the rule is
 * changed, the floor and the ceiling are still the caller's, and no number here is a design choice.
 *
 * KNOWN LIMIT, stated rather than hidden: the update is still multiplicative from its own last value, so a wage that is
 * already zero and faces real demand stays zero. This file does not invent an anchor for that case. With the guard in
 * place the wage cannot reach zero through a year without firms, which is the only way it was reaching zero.
 */

export interface WageRuleInput {
  /** the wage the kingdom is paying now */
  wage: number;
  /** units of labour firms ask for this year */
  demand: number;
  /** adults available to be hired this year */
  supply: number;
  /** how fast the wage answers a shortage: the model's `wage_adjust` */
  adjust: number;
  /** the lowest the wage may be: the model's floor, in coin */
  floor: number;
  /** the highest the wage may be */
  ceiling: number;
  /** false restores the reference's arithmetic exactly, including its year with no demand. Default true. */
  guard?: boolean;
}

/**
 * The town wage for this year. A year with no demand or no supply leaves it exactly as it was; any other year moves it
 * by the shortage and clamps it to the floor and the ceiling.
 */
export function nextTownWage(input: WageRuleInput): number {
  const { wage, demand, supply, adjust, floor, ceiling } = input;
  const guard = input.guard !== false;
  const current = Number.isFinite(wage) ? wage : 0;
  // the reference leaves the wage alone when nobody could be hired at all
  if (!(supply > 0)) return current;
  // the deviation: a year with nobody hiring says nothing about the price of labour, and multiplying by zero ends the wage
  if (guard && !(demand > 0)) return current;
  const ratio = demand / supply;
  const moved = current * Math.pow(ratio, adjust);
  const value = Number.isFinite(moved) ? moved : current;
  return Math.min(Math.max(value, floor), ceiling);
}
