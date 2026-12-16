/**
 * EconomyCrownTiming.ts - when the crown is paid, not only how much. NEW FILE.
 *
 * THE FAULT THIS ANSWERS, MEASURED. In the pre-industrial band the crown's head tax and store tax collect almost nothing:
 * 0.08 and 0.00 gold a year against 2.10 from the ground. The bases are not missing - every household farms and every
 * household has heads. The timing is wrong. The tax is asked for in coin at a moment when the household holds almost no
 * coin, because the harvest has not been sold yet, and `collectFromBases` never takes more than the purse holds. So the
 * crown is paid on the one base that is always there, the ground, and on nothing else.
 *
 * WHAT A STATE ACTUALLY DID, for thousands of years, and what is implemented here:
 *
 *   1. THE HARVEST IS TAKEN IN KIND, at the harvest. The crown takes its share of the crop itself, in food, into a granary,
 *      and sells it later at whatever the market pays. No coin is needed at the moment of collection, which is the whole
 *      point: the crop exists before the coin does.
 *   2. THE HEAD TAX IS ASKED FOR WHEN THE COIN EXISTS - after the sale, not before it.
 *   3. A SURPLUS IS SPENT. A crown sitting on a hundred and ninety-five gold and spending none of it is not thrifty, it is
 *      a crown that will lose the gold one way or another. The surplus above a reserve goes out as wages on works, which is
 *      money into households, which is demand in the following year.
 *
 * Nothing here creates coin: the granary is food, the sale moves coin from buyers to the crown, the works move coin from
 * the crown to households.
 */

export interface Granary {
  /** food held, in the same units the harvest is in */
  food: number;
  /** silver taken so far from selling it */
  silver: number;
}

export const newGranary = (): Granary => ({ food: 0, silver: 0 });

export interface InKindInput {
  /** the harvest of each household, in food, for the year */
  farmFood: ArrayLike<number>;
  households: number;
  /** the ruler's rate, 0 to 1 */
  rate: number;
  /** the share of the harvest the crown's store tax claims, before the rate is applied */
  storeShare: number;
}

export interface InKindResult {
  /** food taken into the granary this year */
  food: number;
  /** what that food would fetch at this year's price */
  worth: number;
  /** per household, in food */
  taken: Float64Array;
}

/** The store tax, taken in kind at the harvest. */
export function harvestInKind(i: InKindInput, foodPrice: number): InKindResult {
  const m = Math.max(0, Math.trunc(i.households));
  const rate = Math.min(1, Math.max(0, i.rate));
  const share = Math.max(0, i.storeShare);
  const taken = new Float64Array(m);
  let food = 0;
  for (let k = 0; k < m; k++) {
    const crop = Math.max(0, Number(i.farmFood[k]) || 0);
    if (!(crop > 0)) continue;
    const t = crop * share * rate;
    taken[k] = t; food += t;
  }
  return { food, worth: food * Math.max(0, foodPrice), taken };
}

/**
 * The crown sells part of the granary. It sells what it needs to cover a bill, at this year's price, and keeps the rest -
 * which is what a granary is for, and what makes a bad year survivable.
 */
export function sellFromGranary(g: Granary, foodNeeded: number, foodPrice: number): { food: number; silver: number; left: number } {
  const price = Math.max(0, foodPrice);
  const food = Math.min(Math.max(0, g.food), Math.max(0, foodNeeded));
  const silver = food * price;
  g.food -= food; g.silver += silver;
  return { food, silver, left: g.food };
}

export interface HeadTaxInput {
  households: number;
  /** adults who could be counted */
  nAdults: ArrayLike<number>;
  /** coin in the purse at the moment the tax is asked for */
  cash: ArrayLike<number>;
  rate: number;
  headShare: number;
  basket: number;
}

/**
 * The head tax asked for when the coin exists. Same rate and same share as the layer's own head tax; the difference is the
 * moment, and the moment is the whole finding.
 */
export function headTaxAfterSale(i: HeadTaxInput): { silver: number; wanted: number; unpaid: number } {
  const m = Math.max(0, Math.trunc(i.households));
  const rate = Math.min(1, Math.max(0, i.rate));
  let silver = 0, wanted = 0;
  for (let k = 0; k < m; k++) {
    const adults = Math.max(0, Number(i.nAdults[k]) || 0);
    if (!(adults > 0)) continue;
    const ask = rate * Math.max(0, i.headShare) * adults * Math.max(0, i.basket);
    wanted += ask;
    silver += Math.min(ask, Math.max(0, Number(i.cash[k]) || 0));
  }
  return { silver, wanted, unpaid: wanted - silver };
}

export interface SurplusPlan { spent: number; left: number; because: string }

/**
 * A surplus is spent, not stored. Above a reserve of so many years' revenue, the rest goes out as wages on the crown's
 * works, paid to the households that are under the line - the men who would dig the canal. Below the reserve, nothing is
 * spent: a crown with one bad year's worth of coin is not a crown with a surplus.
 */
export function spendSurplus(purse: number, revenue: number, reserveYears: number): SurplusPlan {
  const reserve = Math.max(0, revenue) * Math.max(0, reserveYears);
  const spent = Math.max(0, purse - reserve);
  return {
    spent, left: purse - spent,
    because: spent > 0 ? `${spent.toFixed(2)} gold above a reserve of ${reserve.toFixed(2)} goes out as wages on works` : 'no surplus above the reserve',
  };
}
