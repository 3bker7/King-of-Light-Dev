/**
 * EconomyGold.ts - the one door a coin leaves a man's purse through, and the ledger behind it. NEW FILE.
 *
 * WHY THIS FILE EXISTS. The layer moves money by writing a purse directly, in about twenty places: a farm's sale, a
 * wage, a workshop's profit, the tax, the relief paid back, a purchase, a food bill, a distress land sale, a land
 * purchase, a fee, an illness, a workshop wound up, an inheritance, an estate taken by the crown. That is fine for a
 * model that owns everything and answers to nobody. The game has one rule for money: it moves through its single gold
 * transfer. So every one of those writes now goes through one door, `World.pay`, and the door has two declared modes:
 *
 *   parity  the door writes the purse and records nothing. Bit for bit the layer's arithmetic, which is exactly what
 *           the port is checked against.
 *   live    the door writes the purse and records a GoldMovement: which man paid, how much, why, and to whom. The game
 *           applies each movement through its own transfer, so the game's silver and the economy's purse are the same
 *           coin moving once, not two balances drifting apart.
 *
 * THE LEDGER IS ALSO THE PROOF. After every year, the sum of that year's movements, plus the coins settlers bring in
 * from outside the kingdom, must equal the change in every purse the economy holds. `Kingdom.goldBalance()` reports
 * the gap and the test asserts it is zero year after year. A write that escapes the door shows up as a gap instead of
 * as a quiet disagreement between two systems.
 *
 * WHO PAID. The layer leaves the payer implicit: a farm's income simply appears, it is not taken from a named man. The
 * ledger names the nearest party the layer implies, per cause, and says so. Where the layer's money leaves the economy
 * altogether - an illness paid to nobody, a purse dropped when a man dies - the party is `world`: in live mode that is
 * a sink the game has to name, not a transfer between two men. Those are the two places live mode cannot avoid a
 * one-sided movement, and they are named rather than hidden.
 *
 * Research named: the causes are read off engine.py's money writes (release 93b32bad, engine.py lines as ported in
 * KingdomEconomy.ts); the party for each is a design choice, not a measured result.
 */

/** Why a coin moved. One per kind of purse write the layer makes, so the ledger can be read as an account book. */
export type GoldCause =
  | 'farm_sale'      // a farm's crop sold for coin
  | 'wage'           // a wage paid to a worker
  | 'profit'         // a workshop's profit to its owner
  | 'tax'            // the crown's tax
  | 'relief'         // the crown's relief to a poor household
  | 'distress_land'  // a short household selling ground to eat
  | 'buy_land'       // a household buying ground from the crown
  | 'spend'          // a household's other spending
  | 'food'           // a landless household buying food
  | 'illness'        // paid to a healer; the layer gives the coin to nobody
  | 'schooling'      // a child's fee
  | 'permit'         // a permit to open a trade
  | 'firm_entry'     // a man's savings becoming his workshop's capital
  | 'reinvest'       // profit put back into the man's own workshop
  | 'firm_windup'    // what is left of a closed workshop, back to its owner
  | 'estate'         // an estate with nobody left, taken by the crown
  | 'inheritance'    // a leaver's share of the family estate
  | 'died';          // a purse dropped with a man who died

/** Who the coin went to, as near as the layer lets us say. A design choice per cause, not a measured result. */
export type GoldParty =
  | 'crown'      // the ruler's purse
  | 'world'      // outside the economy's books: a healer, a teacher, a sink. Live mode must name it.
  | 'own_firm'   // the man's own workshop
  | 'employers'  // whoever paid the wage
  | 'market'     // buyers and sellers in the town, unnamed in the layer
  | 'farmers'    // the farms that sold the food
  | 'other_man'; // one named man (an inheritance share)

/** One coin movement, as the game applies it through its transfer. */
export interface GoldMovement {
  year: number;
  /** the economy's own position, for the bridge to resolve; -1 once the man has left the books */
  index: number;
  /** the model man's id, or -1 when nobody has claimed him yet */
  man: number;
  /** signed: negative leaves the man's purse, positive enters it */
  delta: number;
  cause: GoldCause;
  party: GoldParty;
  /** for `other_man`, the economy position of the man on the other side */
  to?: number;
  /**
   * for a payment to somebody the kingdom does not model: the named sink it went to. `healers` is the healer the layer
   * never modelled; the game maps the name to a person or a place if it has one, and to its own "the money left the
   * kingdom" account otherwise. Never left blank: a coin that leaves must leave towards a name.
   */
  sink?: string;
}

/** The year's movements, and the sums the game and the tests read. */
export class GoldLedger {
  private log: GoldMovement[] = [];
  private closed = 0;
  private running = 0;
  private partySums: Record<string, number> = {};
  private sinkSums: Record<string, number> = {};

  record(year: number, index: number, man: number, delta: number, cause: GoldCause, party: GoldParty, to?: number, sink?: string): void {
    const m: GoldMovement = { year, index, man, delta, cause, party };
    if (to !== undefined) m.to = to;
    if (sink !== undefined) m.sink = sink;
    this.log.push(m);
    this.running += delta;
    this.partySums[party] = (this.partySums[party] ?? 0) + delta;
    if (sink !== undefined) this.sinkSums[sink] = (this.sinkSums[sink] ?? 0) + delta;
  }

  /**
   * The money that has left the kingdom's own books, in total and by sink, since the ledger began. This is the yearly
   * report's answer to "how much went out, and where to": a lifetime sum, so it survives the game taking the movements
   * away to apply them.
   */
  leftTheKingdom(): { total: number; bySink: Record<string, number> } {
    let total = 0;
    for (const k of Object.keys(this.sinkSums)) total += this.sinkSums[k];
    return { total, bySink: { ...this.sinkSums } };
  }

  /** Every party's running total: the crown, the market, the employers, the workshops, the farmers, other men, world. */
  parties(): Record<string, number> { return { ...this.partySums }; }

  /**
   * The sum of every movement ever recorded, whether or not the game has applied it yet. This is what the year's
   * purse change is checked against: `total()` is only the part still waiting to be applied, and comparing that with a
   * year's change would count last year's coins again.
   */
  get recorded(): number { return this.running; }

  /** Every movement since the last take(), and empties the ledger. The game applies what this returns. */
  take(): GoldMovement[] {
    const out = this.log;
    this.log = [];
    this.closed += out.length;
    return out;
  }

  /** Every movement since the last take(), without emptying it. */
  peek(): readonly GoldMovement[] { return this.log; }

  /** Sum of the movements still in the ledger. */
  total(): number {
    let s = 0;
    for (const m of this.log) s += m.delta;
    return s;
  }

  /** How many movements have been taken and applied so far. */
  get applied(): number { return this.closed; }

  /** The year's money, grouped by cause, for a game that wants to show where it went. */
  byCause(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const m of this.log) out[m.cause] = (out[m.cause] ?? 0) + m.delta;
    return out;
  }

  /** Movements whose man nobody has claimed yet: the game owes these men an id before it can move their coin. */
  untied(): GoldMovement[] { return this.log.filter((m) => m.man < 0); }
}
