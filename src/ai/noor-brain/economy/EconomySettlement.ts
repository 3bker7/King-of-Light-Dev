/**
 * THE FORCED SALE THAT READS THE PURSE. When a man's purse is below zero, he sells ground until the purse is level
 * again. This is the rule the model is missing: the distress sale it has today looks at the household's food bill, not at
 * the purse, so a man a thousand coin in the red who is eating fine sells nothing.
 *
 * WHY IT EXISTS. Measured with the model's own mortality on, at year 120: 30 and 39 purses below zero owing 595 and
 * 1,157 coin, against 3 and 16 units of ground sold to eat in the same year. The overdraft is not paid down by anything.
 *
 * WHAT IT COSTS THE MAN. A forced sale does not fetch the market price. The discount is a design choice, not a measured
 * result: a quarter below the price a willing seller gets.
 *
 * WHAT IT CREATES. In this model the buyer of last resort for ground is the market, and the market is a coin source, so
 * every unit sold this way puts new coin into the kingdom. That is not a side effect to be waved away: it is the size of
 * the rule. The settlement returns the coin it raised so the caller can report it against the ledger.
 *
 * WHERE IT IS CALLED (one line, in an existing file):
 *   KingdomEconomy.step, immediately after `this.payConsumption(h);`
 *       const settled = settlePurses(w, SETTLEMENT_DEFAULTS);
 *       this.cur.forced_land = settled.land_sold;
 *       this.cur.forced_coin = settled.coin_raised;
 */

/** How much of the market price a forced sale loses. A design choice, not a measured result. */
export interface SettlementRule {
  forced_sale_discount: number;
}

export const SETTLEMENT_DEFAULTS: SettlementRule = {
  forced_sale_discount: 0.25,
};

/** The only part of the world this module touches. */
export interface PurseWorld {
  n: number;
  cash: Float64Array;
  land: Float64Array;
  land_price: number;
}

export interface SettlementResult {
  /** People whose purse was below zero when the rule ran. */
  people_in_the_red: number;
  /** Ground they sold between them. */
  land_sold: number;
  /** Coin the sale put into their purses, which is coin the kingdom did not have before. */
  coin_raised: number;
  /** People still below zero after selling every unit of ground they held. */
  still_short_with_no_land: number;
  /** What they still owe between them. */
  still_short: number;
}

/**
 * Sell ground until every purse is level, at the market price less the discount, and never sell more ground than the man
 * holds. A man with no ground stays in the red and is reported, not quietly left.
 */
export function settlePurses(w: PurseWorld, rule: SettlementRule = SETTLEMENT_DEFAULTS): SettlementResult {
  const price = Math.max(w.land_price, 1e-6) * (1 - rule.forced_sale_discount);
  let people_in_the_red = 0;
  let land_sold = 0;
  let coin_raised = 0;
  let still_short_with_no_land = 0;
  let still_short = 0;
  for (let i = 0; i < w.n; i++) {
    const purse = Number(w.cash[i]);
    if (!(purse < 0)) continue;
    people_in_the_red++;
    const need = -purse;
    const held = Math.max(0, Number(w.land[i]));
    const units = Math.min(held, need / price);
    if (units > 0) {
      w.land[i] = held - units;
      const coin = units * price;
      w.cash[i] = purse + coin;
      land_sold += units;
      coin_raised += coin;
    }
    const after = Number(w.cash[i]);
    if (after < 0) {
      still_short_with_no_land++;
      still_short += -after;
    }
  }
  return { people_in_the_red, land_sold, coin_raised, still_short_with_no_land, still_short };
}
