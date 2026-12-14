/**
 * THE RULER'S RATE, REACHING THE BASES THAT EXIST. NEW FILE.
 *
 * Measured in the game tree: a 15% wage tax collected 60 coin of wage tax and 21 of business tax over twelve months, and a
 * 45% wage tax collected nothing at all, because the private wages it taxes are the economy its own rate prevents. No
 * ruler's revenue falls to zero because the rate went up: a higher rate moves to whatever else can be taxed.
 *
 * This module gives the ruler's rate a second and third place to land, inside the Noor Brain's own tax step:
 *
 *   land    a share of the value of the ground each household holds
 *   head    a charge per adult, in fractions of an essentials basket
 *   store   a share of what the household's harvest is worth this year
 *
 * DECISIONS MADE HERE, logged for Muse:
 *   1. The ruler's rate is the rate on every base, not a share of a fixed total. A 45% rate is 45% on each base; nothing
 *      here renormalises it down to a budget.
 *   2. Each base carries its own weight (LAND_SHARE, HEAD_SHARE, STORE_SHARE), because a land tax at the full rate would
 *      take the ground itself and a head charge at the full rate would take a family's whole basket. These three weights
 *      are design choices, not measurements, and they are the numbers a ruler would argue about.
 *   3. A household pays no more than the coin it is holding. A base it cannot pay in coin stays unpaid and is reported,
 *      never netted against the land or the grain itself.
 *   4. The income tax the model already has is untouched and stays where it is; this is added beside it.
 */

/** Authored: what share of the ruler's rate the ground, a head and a harvest each carry. */
export const LAND_SHARE = 0.10;
export const HEAD_SHARE = 0.05;
export const STORE_SHARE = 0.05;

export interface TaxBaseHouseholds {
  m: number;
  /** adult equivalents */
  ae: ArrayLike<number>;
  /** adults who could be counted */
  n_adults: ArrayLike<number>;
  /** land held */
  land: ArrayLike<number>;
  /** coin in the purse */
  cash: ArrayLike<number>;
  /** the household's head person index */
  head: ArrayLike<number>;
  /** what the household harvested this year, in kind, valued at this year's food price */
  harvestValue?: ArrayLike<number>;
}

export interface TaxBaseInput {
  households: TaxBaseHouseholds;
  landPrice: number;
  basket: number;
  /** the ruler's rate, 0 to 1 */
  rate: number;
}

export interface TaxBaseResult {
  land: number;
  head: number;
  store: number;
  total: number;
  /** what each household paid, in the list's order */
  paid: Float64Array;
  /** what could not be collected because the household held no coin */
  unpaid: number;
}

const num = (x: number) => (Number.isFinite(x) ? x : 0);

/** What the ruler's rate raises on the ground, the heads and the harvest, never more than the coin in the purse. */
export function collectFromBases(input: TaxBaseInput): TaxBaseResult {
  const h = input.households;
  const m = Math.max(0, Math.trunc(num(h.m)));
  const rate = Math.min(1, Math.max(0, num(input.rate)));
  const landPrice = Math.max(0, num(input.landPrice));
  const basket = Math.max(0, num(input.basket));
  const paid = new Float64Array(m);
  let land = 0, head = 0, store = 0, unpaid = 0;
  for (let i = 0; i < m; i++) {
    const ae = num(Number(h.ae[i]));
    if (!(ae > 0)) continue;
    const landWanted = rate * LAND_SHARE * Math.max(0, num(Number(h.land[i]))) * landPrice;
    const headWanted = rate * HEAD_SHARE * Math.max(0, num(Number(h.n_adults[i]))) * basket;
    const harvest = h.harvestValue ? Math.max(0, num(Number(h.harvestValue[i]))) : 0;
    const storeWanted = rate * STORE_SHARE * harvest;
    const wanted = landWanted + headWanted + storeWanted;
    if (!(wanted > 0)) continue;
    const coin = Math.max(0, num(Number(h.cash[i])));
    const pays = Math.min(wanted, coin);
    const scale = wanted > 0 ? pays / wanted : 0;
    land += landWanted * scale;
    head += headWanted * scale;
    store += storeWanted * scale;
    paid[i] = pays;
    unpaid += wanted - pays;
  }
  return { land, head, store, total: land + head + store, paid, unpaid };
}
