/**
 * A LAND MARKET BETWEEN HOUSEHOLDS. A man who owes coin and holds ground sells the ground to a man who has coin and
 * wants ground, at one price that clears, and coin moves from the second purse to the first. No coin is created and no
 * ground leaves the kingdom.
 *
 * WHY IT EXISTS. Measured on the model as it stands, at year 120: 30 and 39 purses below zero, every one of them held by
 * somebody with ground, owing 595 and 1,157 against ground worth 2,713 and 3,388 at the crown's price. A fifth and a third
 * of what they hold would clear the debt. The model sold 0.24 and 0.23 units that year, because its only sale rule looks
 * at the food bill rather than the purse, and there is no other door: the ledger's list of causes has exactly one land
 * sale in it. So the missing thing is not an asset, it is a market.
 *
 * WHAT SETS THE PRICE. Not the crown's price. The crown holds more than ninety nine percent of the map and sells at a
 * price of its own; a market among the people can only clear at the price the coin in their purses can pay, and that is
 * the number this module reports. Whether that is a fair price is the question the measurement answers, not a setting.
 *
 * WHERE IT IS CALLED (one line, in an existing file):
 *   KingdomEconomy.step, immediately after the consumption step and before the shocks:
 *       const cleared = clearLandMarket(w, LAND_MARKET_DEFAULTS);
 *       this.cur.market_price = cleared.price;
 *       this.cur.market_units = cleared.units;
 *       this.cur.market_coin = cleared.coin;
 */

export interface LandMarketRule {
  /** The share of a buyer's purse he will put into ground. The model's own buying rule uses a half. */
  buyer_share_of_purse: number;
  /** How many rounds of bisection to find the clearing price. Fifty is exact to a part in a million million. */
  rounds: number;
  /**
   * The price at which a landowner who owes nothing will sell anyway, as a share of his holding. Zero means he never
   * sells: with no interest on coin, ground paying six percent is better than any alternative, so only a man in debt
   * has a reason to sell. The caller sets this from the harvest the ground actually returns.
   */
  reservation_price: number;
  /** The share of his holding a willing seller offers when the price reaches his reservation. */
  willing_seller_share: number;
  /**
   * A willing seller must also be short of coin: his purse below this figure. Zero means every holder sells whenever the
   * price is good enough, which offers a quarter of the whole map every year and churns the kingdom for no reason.
   */
  liquidity_floor: number;
}

export const LAND_MARKET_DEFAULTS: LandMarketRule = {
  buyer_share_of_purse: 0.5,
  rounds: 60,
  reservation_price: 0,
  willing_seller_share: 0.25,
  liquidity_floor: 0,
};

export interface MarketWorld {
  n: number;
  cash: Float64Array;
  land: Float64Array;
  land_price: number;
}

export interface MarketResult {
  /** The price a unit cleared at, or zero when nothing could clear. */
  price: number;
  /** Units of ground that changed hands. */
  units: number;
  /** Coin that moved from buyer to seller. */
  coin: number;
  /** Purses still below zero afterwards. */
  still_in_the_red: number;
  /** What they still owe between them afterwards. */
  still_owed: number;
  /** The crown's price, for comparison. */
  crown_price: number;
}

/**
 * Clear the market once. Sellers offer just enough ground to level their purse at the price on offer; buyers offer a
 * share of their purse. The price is the one where the two sides want the same number of units.
 */
export function clearLandMarket(w: MarketWorld, rule: LandMarketRule = LAND_MARKET_DEFAULTS): MarketResult {
  const n = w.n;
  const crown = Math.max(w.land_price, 1e-6);
  const buyers: number[] = [];
  const sellers: number[] = [];
  for (let i = 0; i < n; i++) {
    const cash = Number(w.cash[i]);
    const land = Number(w.land[i]);
    if (cash > 0 && rule.buyer_share_of_purse > 0) buyers.push(i);
    if (cash < 0 && land > 0) sellers.push(i);
  }
  if (!buyers.length || !sellers.length) {
    let red = 0, owed = 0;
    for (let i = 0; i < n; i++) { const c = Number(w.cash[i]); if (c < 0) { red++; owed += -c; } }
    return { price: 0, units: 0, coin: 0, still_in_the_red: red, still_owed: owed, crown_price: crown };
  }
  const demand = (p: number): number => {
    if (!(p > 0)) return Infinity;
    let d = 0;
    for (const i of buyers) d += (Number(w.cash[i]) * rule.buyer_share_of_purse) / p;
    return d;
  };
  const supply = (p: number): number => {
    if (!(p > 0)) return 0;
    let s = 0;
    for (const i of sellers) s += Math.min(Number(w.land[i]), -Number(w.cash[i]) / p);
    if (rule.reservation_price > 0 && p >= rule.reservation_price) {
      // a man who owes nothing still sells if the price beats what the ground earns him
      for (let i = 0; i < n; i++) {
        if (Number(w.cash[i]) < 0) continue;
        if (rule.liquidity_floor > 0 && Number(w.cash[i]) >= rule.liquidity_floor) continue;
        s += Number(w.land[i]) * rule.willing_seller_share;
      }
    }
    return s;
  };
  // the excess demand falls as the price rises: bisect on it
  // the crown's price is not a ceiling: a market with few sellers and many buyers clears above it, and capping the
  // search at the crown's price would report the cap instead of the price. Ten times the crown's price is the search
  // bound, not a rule.
  let lo = crown * 1e-9;
  let hi = crown * 10;
  for (let r = 0; r < rule.rounds; r++) {
    const mid = 0.5 * (lo + hi);
    if (demand(mid) > supply(mid)) lo = mid; else hi = mid;
  }
  const price = 0.5 * (lo + hi);
  const units = Math.min(demand(price), supply(price));
  if (!(units > 0) || !isFinite(units)) {
    let red = 0, owed = 0;
    for (let i = 0; i < n; i++) { const c = Number(w.cash[i]); if (c < 0) { red++; owed += -c; } }
    return { price: 0, units: 0, coin: 0, still_in_the_red: red, still_owed: owed, crown_price: crown };
  }
  const coin = units * price;
  // who is offering, and how much
  const offers: { i: number; units: number }[] = [];
  for (const i of sellers) offers.push({ i, units: Math.min(Number(w.land[i]), -Number(w.cash[i]) / price) });
  if (rule.reservation_price > 0 && price >= rule.reservation_price) {
    for (let i = 0; i < n; i++) {
      if (Number(w.cash[i]) < 0) continue;
      if (rule.liquidity_floor > 0 && Number(w.cash[i]) >= rule.liquidity_floor) continue;
      const offer = Number(w.land[i]) * rule.willing_seller_share;
      if (offer > 0) offers.push({ i, units: offer });
    }
  }
  const offerTotal = offers.reduce((t, o) => t + o.units, 0);
  for (const o of offers) {
    const sold = offerTotal > 0 ? units * (o.units / offerTotal) : 0;
    w.land[o.i] = Number(w.land[o.i]) - sold;
    w.cash[o.i] = Number(w.cash[o.i]) + sold * price;
  }
  // buyers pay in proportion to what they asked for
  const wantTotal = demand(price);
  for (const i of buyers) {
    const want = (Number(w.cash[i]) * rule.buyer_share_of_purse) / price;
    const share = wantTotal > 0 ? units * (want / wantTotal) : 0;
    w.cash[i] = Number(w.cash[i]) - share * price;
    w.land[i] = Number(w.land[i]) + share;
  }
  let still_in_the_red = 0, still_owed = 0;
  for (let i = 0; i < n; i++) { const c = Number(w.cash[i]); if (c < 0) { still_in_the_red++; still_owed += -c; } }
  return { price, units, coin, still_in_the_red, still_owed, crown_price: crown };
}
