/**
 * EconomyHouseholdBalanceSheet.ts - a household's wealth, kept apart from its cash. NEW FILE, not wired in the working copy.
 *
 * WHY THIS FILE EXISTS. The first of the six ranked candidates from the outside pass on the compiled analysis was: give
 * every household a proper balance sheet, and separate income, wealth, liquidity and consumption, because a farm can
 * have a harvest and no cash, a merchant stock and no cash, a pensioner savings and no income, and a tax should see the
 * difference. Its own test was: two kingdoms with the same total wealth but different distributions should behave
 * differently in believable ways, and if they do not, the balance sheet is adding nothing.
 *
 * MEASURED BEFORE THIS FILE WAS WRITTEN (five seeds, the measured relief line, live mode, the model's own mortality):
 *
 *   - households whose net wealth is more than three baskets' worth per adult but whose cash is under one basket:
 *     4.8% at year forty, 7.6% at year eighty, 10.2% at year a hundred and twenty. They are the merchant with stock and
 *     no cash, and they grow as the kingdom does;
 *   - households cash-rich and wealth-poor: none, at any of the three dates;
 *   - what the model's tax sees today, at its own rate on cash above two baskets: 0.6 coin at year forty, 3.6 at eighty,
 *     56.3 at a hundred and twenty;
 *   - what the same rate would see on net wealth above the same two-basket floor: 94.0, 451.1 and 1,862.3 coin;
 *   - households whose bill would move: 95%, 95% and 92%.
 *
 * So the distinction is not academic in this model: the tax sees about one percent of the wealth that is there, and one
 * household in ten at a hundred and twenty years holds wealth it cannot spend.
 *
 * WHAT THIS FILE DOES NOT DO. It sets no rate and collects nothing. A rate is a king's decision and stays a setting
 * (`tax_rate` in EconomyConfig); this file only measures what a household could be asked for. The same discipline as the
 * measured relief line: the mechanism is here, the number is not.
 *
 * WIRING - ONE LINE, not in the working copy (new files only):
 *
 *   in KingdomEconomy.ts, wherever a household's tax is computed (the `incomes()` tax loop), replace the cash-only base
 *   with the measured one:
 *
 *     const sheet = householdBalanceSheet(h, w.land_price, basket);   // once per year, before the tax loop
 *     ... const taxable = sheet.taxableCapacity[i];                   // in place of `Math.max(cashH[i], 0)`
 *
 *   The rate stays `c.tax_rate` and the threshold stays whatever the society sets. Nothing else changes.
 */

/** What one household holds, in the engine's own arrays. Any field may be absent; absent is read as zero. */
export interface BalanceSheetHouseholdList {
  m: number;
  ae: ArrayLike<number>;
  cash: ArrayLike<number>;
  land: ArrayLike<number>;
  cap: ArrayLike<number>;
  income: ArrayLike<number>;
  wealth: ArrayLike<number>;
}

export type HouseholdStanding =
  | 'absent'                 // nobody with an adult-equivalent in the house: no needs, no claim, no standing
  | 'secure'                 // cash covers its needs
  | 'illiquid_but_solvent'   // wealth covers its needs, cash does not: the merchant with stock and no cash
  | 'cash_rich_but_wealth_poor' // cash covers its needs, net wealth does not: a household living on borrowed money
  | 'insolvent';             // neither cash nor net wealth covers its needs

export interface HouseholdSheet {
  m: number;
  /** What the household holds in coin. */
  cash: Float64Array;
  /** What its ground is worth at the year's land price. */
  landValue: Float64Array;
  /** What its productive capital is worth. */
  capital: Float64Array;
  /** Cash, ground and capital, less what it owes. The engine's own wealth figure when it gives one. */
  netWealth: Float64Array;
  /** What the household needs for the year: adult-equivalents times the basket. */
  needs: Float64Array;
  /** Cash divided by needs: how long the household could eat from its purse alone. */
  liquidity: Float64Array;
  /** Net wealth divided by needs: whether it could eat at all if it sold what it has. */
  solvency: Float64Array;
  /** Each household's standing, on the four cases above. */
  standing: HouseholdStanding[];
  /** What the household could be asked for above a floor of `floorBaskets` baskets of wealth. A capacity, never a rate. */
  taxableCapacity: Float64Array;
  /** How many households are in each standing. */
  counts: Record<HouseholdStanding, number>;
}

const num = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

/**
 * Read every household's balance sheet from the engine's arrays.
 *
 * @param h              the one household list (the engine's `hhAgg()` shape)
 * @param landPrice      the year's land price, in coin per unit of ground
 * @param basket         what one adult-equivalent needs for the year, in coin
 * @param floorBaskets   how many baskets of net wealth are left out of taxable capacity (a floor, not a rate)
 */
export function householdBalanceSheet(
  h: BalanceSheetHouseholdList,
  landPrice: number,
  basket: number,
  floorBaskets = 2
): HouseholdSheet {
  const m = Math.max(0, Math.trunc(num(h.m)));
  const price = Math.max(0, num(landPrice));
  const need = Math.max(0, num(basket));
  const floor = Math.max(0, num(floorBaskets));

  const cash = new Float64Array(m);
  const landValue = new Float64Array(m);
  const capital = new Float64Array(m);
  const netWealth = new Float64Array(m);
  const needs = new Float64Array(m);
  const liquidity = new Float64Array(m);
  const solvency = new Float64Array(m);
  const taxableCapacity = new Float64Array(m);
  const standing: HouseholdStanding[] = new Array(m).fill('absent');
  const counts: Record<HouseholdStanding, number> = {
    absent: 0, secure: 0, illiquid_but_solvent: 0, cash_rich_but_wealth_poor: 0, insolvent: 0,
  };

  for (let i = 0; i < m; i++) {
    const c = Math.max(0, num(h.cash[i]));
    const lv = Math.max(0, num(h.land[i])) * price;
    const cp = Math.max(0, num(h.cap[i]));
    const w = num(h.wealth[i]);
    cash[i] = c;
    landValue[i] = lv;
    capital[i] = cp;
    netWealth[i] = Number.isFinite(w) && w !== 0 ? w : c + lv + cp;
    const ae = Math.max(0, num(h.ae[i]));
    needs[i] = ae * need;
    // A household with nobody in it has no needs and no standing to report: it is absent, not secure.
    if (!(ae > 0) || !(needs[i] > 0)) {
      liquidity[i] = Number.POSITIVE_INFINITY;
      solvency[i] = Number.POSITIVE_INFINITY;
      standing[i] = 'absent';
      counts.absent += 1;
      continue;
    }
    liquidity[i] = c / needs[i];
    solvency[i] = netWealth[i] / needs[i];
    const cashCovers = liquidity[i] >= 1;
    const wealthCovers = solvency[i] >= 1;
    standing[i] = cashCovers && wealthCovers ? 'secure'
      : !cashCovers && wealthCovers ? 'illiquid_but_solvent'
        : cashCovers && !wealthCovers ? 'cash_rich_but_wealth_poor'
          : 'insolvent';
    counts[standing[i]] += 1;
    taxableCapacity[i] = Math.max(0, netWealth[i] - floor * needs[i]);
  }

  return { m, cash, landValue, capital, netWealth, needs, liquidity, solvency, standing, taxableCapacity, counts };
}

/** The whole kingdom's taxable capacity under this reading, against what a cash-only base would see. */
export function taxableCapacityTotals(sheet: HouseholdSheet): { wealth: number; cash: number } {
  let wealth = 0;
  let cash = 0;
  for (let i = 0; i < sheet.m; i++) {
    wealth += sheet.taxableCapacity[i];
    cash += Math.max(0, sheet.cash[i] - sheet.needs[i] * 2);
  }
  return { wealth, cash };
}
