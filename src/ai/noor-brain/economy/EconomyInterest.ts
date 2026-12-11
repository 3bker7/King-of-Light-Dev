/**
 * A REASON TO HOLD COIN. Every purse above zero is paid a year's interest by the crown, so a man who saves has an
 * alternative to putting every spare coin into ground.
 *
 * WHY IT EXISTS. Measured on the model as it stands: ground pays four and a half to six and a half percent and coin pays
 * nothing, so a household with spare coin buys ground every year and a landowner who is not in debt never sells at any
 * price. That is why the land market in the earlier note has no stable price: there is no reason to want coin.
 *
 * WHAT IT COSTS. The crown pays, out of the coin it has. If the crown's purse cannot cover the year's interest it pays
 * what it has and the shortfall is reported, not hidden. No coin is created: this moves coin from the crown to the
 * saver.
 *
 * WHERE IT IS CALLED (one line, in an existing file):
 *   KingdomEconomy.step, after the crown has collected its tax and relief has been paid, so the crown has the coin:
 *       const paid = payInterestOnSavings(w, this.treasury, INTEREST_DEFAULTS);
 *       this.treasury -= paid.paid;
 *       this.cur.interest_paid = paid.paid;
 *       this.cur.interest_short = paid.short;
 *   The movements are recorded with the existing crown-to-household cause until the ledger gains an interest cause of
 *   its own.
 */

export interface InterestRule {
  /** The yearly rate on a positive purse. A design choice, not a measured result. */
  rate: number;
}

export const INTEREST_DEFAULTS: InterestRule = { rate: 0.04 };

export interface InterestWorld {
  n: number;
  cash: Float64Array;
}

export interface InterestResult {
  /** Coin the crown paid out. */
  paid: number;
  /** Interest owed but not paid, because the crown's purse ran out. */
  short: number;
  /** How many purses earned something. */
  savers: number;
  /** What each purse earned, so the caller can write the movements through the coin door. */
  per_person: Float64Array;
}

/** Work out the year's interest and take it out of the crown's purse. Nothing is written to a purse here. */
export function payInterestOnSavings(w: InterestWorld, treasury: number, rule: InterestRule = INTEREST_DEFAULTS): InterestResult {
  const per_person = new Float64Array(w.n);
  let owed = 0;
  let savers = 0;
  for (let i = 0; i < w.n; i++) {
    const purse = Number(w.cash[i]);
    if (!(purse > 0)) continue;
    const amount = purse * rule.rate;
    per_person[i] = amount;
    owed += amount;
    savers++;
  }
  const paid = Math.min(owed, Math.max(treasury, 0));
  if (paid < owed && owed > 0) {
    const scale = paid / owed;
    for (let i = 0; i < w.n; i++) per_person[i] *= scale;
  }
  return { paid, short: owed - paid, savers, per_person };
}
