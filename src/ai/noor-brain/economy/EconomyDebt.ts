/**
 * THE DEBT RECORD. A man who cannot cover a payment borrows the difference instead of spending coin he does not have,
 * and the borrowing is written down as a number that can be read, collected and inherited.
 *
 * WHY IT EXISTS. Measured on the model as it stands: 113 and 197 people held purses below zero at year 120, and no
 * person in either kingdom had any debt recorded. The overdraft is not small change. In year 120 alone, 56,242 coin on
 * seed 5 and 53,035 on seed 13 left purses that did not hold them, in 322 and 567 payments, against a kingdom whose
 * whole coin stock that year was 3,545 and 6,769. Over 120 years the payments that overdrew purses came to 1,017,272
 * and 737,725 coin, from four causes: market spending, buying land from the crown, schooling, and tax. All four pay a
 * sink rather than a person, so the coin is destroyed rather than handed on; the purse simply goes into the red and the
 * deficit is never recorded anywhere. That is the shape this module replaces: the sink takes only the coin the man
 * actually has, and the rest becomes a debt he owes.
 *
 * WHAT IT DOES NOT DO. It creates no coin and destroys none. Interest is capitalised into the debt, not paid out of
 * anywhere, so the ledger stays closed. It does not decide who the debt is owed to: the model's payments name a sink
 * (crown, market, world), so the debt is owed to that same authority by name of the cause, and collection adds the coin
 * to the crown.
 *
 * WHERE IT IS CALLED (two lines, both in existing files, which is why this file exists separately):
 *   1. EconomyWorld.pay, at the door every coin movement already goes through. For a negative delta, before the purse is
 *      written:
 *          if (delta < 0 && this.cash[i] + delta < 0) {
 *            const c = chargeOrBorrow(this, i, -delta, DEBT_DEFAULTS);
 *            if (this.gold !== null) this.gold.record(this.year, i, this.man[i], -c.paid, cause, party, to, sink);
 *            return;
 *          }
 *   2. KingdomEconomy.step, as the first thing after `this.year += 1;` and before `w.income.fill(0, 0, n)` (the
 *      settlement reads last year's income, which that fill erases):
 *          const settled = settleYear(w, DEBT_DEFAULTS);
 *          this.treasury += settled.collected;
 *
 * A DEBT AT DEATH. The model removes a dead man's purse (EconomyWorld around line 211, cause 'died'). A debt has to
 * follow the same path or be written off out loud; this module reports what is outstanding so the write-off can be
 * counted rather than absorbed.
 */

/** How hard a debt bites. A design choice, not a measured result. */
export interface DebtRule {
  /** Added to the balance each year. Capitalised, so no coin is created by it. */
  interest_rate: number;
  /** The share of a year's income taken from the purse to pay the balance down, when the purse holds it. */
  repay_share_of_income: number;
}

export const DEBT_DEFAULTS: DebtRule = {
  // No interest by default. Charging interest is a design choice with no source behind it, and it is the one part of
  // this rule that can run away: measured at 10% a year, the stock of debt at year 120 was 21,693 against 13,592 with
  // no interest on seed 5, and 50,649 against 12,085 on seed 13, and in a kingdom where nobody dies it reached 3.5
  // million coin for 117 people, because a balance that can never be collected compounds with nothing to collect it
  // from. A number that has to be capped to stay sane is not yet a mechanism.
  interest_rate: 0,
  repay_share_of_income: 0.25,
};

/** The only part of the world this module touches. Kept structural so the module needs no import of the world. */
export interface DebtWorld {
  n: number;
  year: number;
  cash: Float64Array;
  debt: Float64Array;
  income: Float64Array;
}

export interface ChargeResult {
  /** What the purse actually paid. This is what the sink may take; never more than the purse held. */
  paid: number;
  /** What the man now owes because he could not cover the rest. */
  borrowed: number;
}

/**
 * Pay what the purse holds and record the rest as debt. Replaces `cash[i] += -amount` for every payment the purse
 * cannot cover, so a purse never goes below zero and nothing is spent that does not exist.
 */
export function chargeOrBorrow(w: DebtWorld, i: number, amount: number, rule: DebtRule = DEBT_DEFAULTS): ChargeResult {
  const want = Math.max(0, amount);
  if (want === 0) return { paid: 0, borrowed: 0 };
  const purse = Math.max(0, Number(w.cash[i]));
  if (want <= purse) {
    w.cash[i] = purse - want;
    return { paid: want, borrowed: 0 };
  }
  w.cash[i] = 0;
  const borrowed = want - purse;
  w.debt[i] = Number(w.debt[i]) + borrowed;
  void rule;
  return { paid: purse, borrowed };
}

export interface Settlement {
  /** Added to balances this year. Capitalised: no coin moves for it. */
  interest_added: number;
  /** Coin taken from purses and handed to the caller (the crown) to pay balances down. */
  collected: number;
  /** People still owing after the year's collection. */
  people_in_debt: number;
  /** What they owe between them, after interest and collection. */
  total_debt: number;
  /** The deepest single balance, after interest and collection. */
  deepest: number;
}

/**
 * Once a year, before the year's income is cleared: charge interest, then take the repayment out of the purse. Reads
 * last year's income, so it must run before the income array is zeroed.
 */
export function settleYear(w: DebtWorld, rule: DebtRule = DEBT_DEFAULTS): Settlement {
  let interest_added = 0;
  let collected = 0;
  let people_in_debt = 0;
  let total_debt = 0;
  let deepest = 0;
  for (let i = 0; i < w.n; i++) {
    let d = Number(w.debt[i]);
    if (!(d > 0)) continue;
    const add = d * rule.interest_rate;
    d += add;
    interest_added += add;
    const income = Math.max(0, Number(w.income[i]));
    const purse = Math.max(0, Number(w.cash[i]));
    const take = Math.min(income * rule.repay_share_of_income, purse, d);
    if (take > 0) {
      w.cash[i] = purse - take;
      d -= take;
      collected += take;
    }
    w.debt[i] = d;
    if (d > 0) {
      people_in_debt++;
      total_debt += d;
      if (d > deepest) deepest = d;
    }
  }
  return { interest_added, collected, people_in_debt, total_debt, deepest };
}

/** Who owes what right now, without changing anything. */
export function debtReport(w: DebtWorld): Settlement {
  let people_in_debt = 0;
  let total_debt = 0;
  let deepest = 0;
  for (let i = 0; i < w.n; i++) {
    const d = Number(w.debt[i]);
    if (!(d > 0)) continue;
    people_in_debt++;
    total_debt += d;
    if (d > deepest) deepest = d;
  }
  return { interest_added: 0, collected: 0, people_in_debt, total_debt, deepest };
}
