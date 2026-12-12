/**
 * EconomyMeasuredRelief.ts - the relief line that took the model's poverty to zero. NEW FILE, not wired in the working copy.
 *
 * WHY THIS FILE EXISTS. The model's relief line had three faults, each measured before this file was written:
 *
 *   1. TWO LISTS. The payment was made against the household reading taken at the start of the income step, and the
 *      poverty statistic was read from a fresh reading at the end of the year. A household formed during the year was
 *      therefore counted as poor and paid nothing in its first year. Measured: in one kingdom the line paid one poor
 *      household 3.29 coin and left three with no land, one adult, no income and a 0.84 basket unpaid, while the crown
 *      held 21.50 coin.
 *   2. A COUNT IT CANNOT PAY. A household with nobody in it has a basket of zero and an income of zero, and the test's
 *      floor of a thousandth of a coin turned that zero into a basket which zero income is below, so empty households
 *      joined the poor list and could never be paid. Measured: nine of twenty-four poor households in one long run were
 *      empty ones, worth about six points of the reported rate.
 *   3. THE WRONG AMOUNT. The line paid a quarter of a basket per adult-equivalent plus thirty-five percent of the purse,
 *      which is a formula about the crown's money rather than about the household's need. Measured: one kingdom's
 *      landless were paid four and a half times their whole shortfall, another's were paid nothing, and the median
 *      kingdom's poverty rate did not move.
 *
 * WHAT THIS FILE DOES. One list, read once. Every household with an adult-equivalent in it is measured, paid and left
 * with its income updated in the same call, so the caller reports on the same list it paid. Every household with no
 * adult-equivalent is excluded from the count and from the payment. The amount is the household's real gap, and the
 * whole line is capped at a share of the crown's purse.
 *
 * THE TAX RATE IS NOT HERE. It is a setting (`tax_rate` in EconomyConfig) and a king's decision. This file reads only
 * the purse it is handed and the cap share it is handed; it never writes, reads or assumes a tax rate.
 *
 * WIRING - EXACTLY TWO LINES, neither in the working copy (new files only):
 *
 *   1. THE PAYMENT, in KingdomEconomy.ts `classify()`, immediately after `const h = w.hhAgg();` and BEFORE the ratio and
 *      class arrays are built, with `const h` changed to `let h`:
 *
 *        const relief = measureAndPayRelief({
 *          households: h,
 *          basket,
 *          treasury: w.treasury,
 *          capShare: c.relief_treasury_share,
 *          pay: (head, amount) => { w.pay(head, amount, 'relief', 'crown'); w.income[head] += amount; },
 *        });
 *        h = w.hhAgg(); // re-read once, so the reported income includes the payment in the same year step
 *
 *      This replaces the existing relief block inside `incomes()` (which pays against the earlier reading). The call
 *      site is `classify()` on purpose: it is the last place in the year where the households are read, so the list it
 *      pays is the list the year's statistic is built from.
 *
 *   2. THE CAP, the same call's `capShare` argument: `c.relief_treasury_share`, which is the setting the game already
 *      has (0.15 today). Nothing else in this file touches the purse, the cap or the tax.
 */

/** The one household list. `m` households, adult-equivalents, income and each household's head person index. */
export interface ReliefHouseholdList {
  m: number;
  ae: ArrayLike<number>;
  income: ArrayLike<number>;
  head: ArrayLike<number>;
}

export interface MeasuredReliefInput {
  /** THE one list: measured, paid and reported from this array and no other. */
  households: ReliefHouseholdList;
  /** What one adult-equivalent needs for the year, in coin. */
  basket: number;
  /** The crown's purse as it stands at this moment, in coin. */
  treasury: number;
  /** The share of the purse this line may spend. A setting, never a constant in this file. */
  capShare: number;
  /** Called once per household that is paid, with the head person's index and the amount. */
  pay?: (head: number, amount: number) => void;
}

export interface MeasuredReliefResult {
  /** What each household was paid, in the list's order. Zero for a household that was not paid. */
  paid: Float64Array;
  /** The same list's income with the payment added: the figure the year's statistic must read. */
  incomeAfter: Float64Array;
  /** The whole line's payment. Never more than `cap`. */
  total: number;
  /** The most this line was allowed to pay: `capShare` of `treasury`, never negative. */
  cap: number;
  /** True when the households' whole gap exceeded the cap and every payment was scaled down to fit. */
  capped: boolean;
  /** Households counted as poor: an adult-equivalent in the house, and an income below its basket. */
  poorCount: number;
  /** The kingdom's whole shortfall before the cap. */
  gapTotal: number;
  /** Households left out of both the count and the payment because nobody with an adult-equivalent is in them. */
  excludedEmpty: number;
}

const finite = (x: number, fallback = 0): number => (Number.isFinite(x) ? x : fallback);

/**
 * Measure, pay and report on one household list.
 *
 * The rules, in order:
 *   - a household with no adult-equivalent is excluded from the count and the payment (it has no basket and no claim);
 *   - a household whose income already covers its basket is not poor and is paid nothing;
 *   - a poor household's want is exactly its gap: the basket for its adult-equivalents minus its income, no base, no
 *     share of the purse;
 *   - the whole line is capped at `capShare` of `treasury`, and if the gaps exceed the cap every payment is scaled to
 *     fit, so the total can never exceed the cap and no household is paid more than its own gap.
 */
export function measureAndPayRelief(input: MeasuredReliefInput): MeasuredReliefResult {
  const h = input.households;
  const m = Math.max(0, Math.trunc(finite(h.m, 0)));
  const basket = Math.max(0, finite(input.basket, 0));
  const treasury = Math.max(0, finite(input.treasury, 0));
  const share = Math.min(1, Math.max(0, finite(input.capShare, 0)));
  const cap = share * treasury;

  const paid = new Float64Array(m);
  const incomeAfter = new Float64Array(m);
  const want = new Float64Array(m);
  let gapTotal = 0;
  let poorCount = 0;
  let excludedEmpty = 0;

  if (basket > 0) {
    for (let i = 0; i < m; i++) {
      const income = finite(Number(h.income[i]), 0);
      incomeAfter[i] = income;
      const ae = finite(Number(h.ae[i]), 0);
      if (!(ae > 0)) { excludedEmpty += 1; continue; }
      const gap = ae * basket - income;
      if (gap <= 0) continue;
      poorCount += 1;
      want[i] = gap;
      gapTotal += gap;
    }
  } else {
    for (let i = 0; i < m; i++) incomeAfter[i] = finite(Number(h.income[i]), 0);
  }

  const capped = gapTotal > cap;
  const scale = capped && gapTotal > 0 ? cap / gapTotal : 1;
  let total = 0;
  for (let i = 0; i < m; i++) {
    if (want[i] <= 0) continue;
    const amount = want[i] * scale;
    if (!(amount > 0)) continue;
    paid[i] = amount;
    incomeAfter[i] += amount;
    total += amount;
    if (input.pay) input.pay(finite(Number(h.head[i]), -1), amount);
  }

  return { paid, incomeAfter, total, cap, capped, poorCount, gapTotal, excludedEmpty };
}
