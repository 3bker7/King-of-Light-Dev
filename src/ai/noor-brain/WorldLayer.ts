/**
 * World layer: the kingdoms as separate places, connected.
 *
 * NEW FILE, imports nothing. Every player is king of their own kingdom, so the
 * game is a SET of kingdoms, not one kingdom and a map decoration. This file
 * is the world between them, and it is deliberately small: four things travel
 * and nothing else.
 *
 *   1. GOODS   a surplus in one kingdom meets a deficit in another at a price
 *              between the two, so both sides gain or the trade does not happen.
 *   2. GOLD    the buyer pays the seller. Money is never created here: every
 *              gold unit that leaves one treasury arrives in another, and the
 *              adapter applies it through the game's own transferGold.
 *   3. PEOPLE  families move toward the kingdom that looks better to them,
 *              seeing it only as well as they know it, and the destination
 *              gets crowded and dear as it fills.
 *   4. NEWS    what a kingdom is like travels with the goods and the people,
 *              fades if contact stops, and reaches third kingdoms second hand.
 *
 * WHY THIS KEEPS A LONG GAME FROM DRIFTING: a kingdom that taxes too hard or
 * lets its market rot does not need a scripted punishment. Its people hear
 * about a better-run neighbour, some leave, its reputation travels, and the
 * ruler's own subjects compare. All of it is measured in the same variables
 * the single-kingdom simulation already has.
 *
 * BALANCE, on purpose (docs section G explains each one):
 *   - diminishing returns: trade is capped by the smaller side's surplus, then
 *     by a share of the smaller kingdom's whole output, so one big neighbour
 *     cannot swallow a small one through the market alone.
 *   - size-scaled cost: the cost of settling newcomers and of moving goods
 *     rises with the flow relative to the kingdom, not with a flat number.
 *   - two-way migration: the flow is computed in both directions and netted,
 *     so a kingdom cannot empty itself in one month or fill in one month.
 *   - capped mutual gain: the price is the midpoint, so both sides gain and
 *     neither side's gain can be negative. If it would be, no trade.
 *   - symmetry: NOTHING here reads a "player" or "npc" flag. A kingdom is a
 *     kingdom. The same functions run for the player's neighbours, so the
 *     player is never quietly favoured and never quietly cheated.
 *
 * DETERMINISM: pure functions of the input. No rng, no clock, no Math.random.
 */

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const clamp01 = (n: number) => (Number.isFinite(n) ? clamp(n, 0, 1) : 0);

/** Everything the world layer needs to know about one kingdom, all measured by the game itself. */
export interface KingdomSummary {
  id: string;
  nameEn: string;
  /** adults who could work or leave */
  population: number;
  /** people this place can hold at its current housing and food */
  capacity: number;
  /** treasury gold */
  gold: number;
  /** staple units available this month */
  goodsSupply: number;
  /** staple units the population needs this month */
  goodsNeed: number;
  /** going wage, in gold per month */
  wage: number;
  /** 0..1 share of adults with work */
  employment: number;
  /** 0..1 mean satisfaction with the ruler */
  approval: number;
  /** 0..100 how this kingdom is spoken of */
  reputation: number;
  /** total private wealth */
  wealth: number;
  /** 0..1 friction of moving goods and people across the border (distance, roads, tolls) */
  borderCost: number;
  /** the culture the place carries; only dims and spends are read here */
  culture: { dims: Record<string, number>; spends?: Record<string, number> };
}

/** A movement the adapter turns into game actions. Nothing is applied here. */
export interface TradeRecord {
  from: string;
  to: string;
  goods: number; // shipped
  delivered: number; // arrived, after spoilage on the road
  gold: number; // paid by `to` to `from`
  price: number; // per unit, between the two kingdoms' own prices
  gainSeller: number; // gold received minus the goods valued at home price, never negative
  gainBuyer: number; // goods valued at home price minus gold paid, never negative
}

export interface MoveRecord {
  from: string;
  to: string;
  people: number;
  /** gold the destination spends settling them (paid to those households, so money is conserved) */
  settlingCost: number;
}

export interface WorldStepResult {
  kingdoms: KingdomSummary[];
  trades: TradeRecord[];
  moves: MoveRecord[];
  knownness: Knownness;
  /** 0..1 per kingdom: how attractive the best kingdom it has heard of looks against its own (feeds c_defect) */
  rivalAttraction: Record<string, number>;
  /** what each kingdom's people think the best rival's reputation is, 0..100 */
  reputationSeen: Record<string, number>;
  notes: string[];
}

/** knownness[a][b] = how well people in a know what life in b is like, 0..1. */
export type Knownness = Record<string, Record<string, number>>;

export const TRADE_SHARE = 0.5; // of the smaller side's surplus, per pair, per month
export const PAIR_OUTPUT_CAP = 0.25; // of the smaller kingdom's whole supply
export const SPOILAGE = 0.6; // share of a shipped lot lost at borderCost 1
export const PRICE_NUDGE_MAX = 0.05; // the world may not move a local price more than 5% in a month
export const MIGRATION_RATE = 0.004; // of the origin's population, per month, at full attraction gap
export const MIGRATION_CAP = 0.005; // hard cap per pair, per month
export const SETTLING_GOLD_PER_HEAD = 0.5;
export const INFO_GROWTH = 0.06;
export const INFO_DECAY = 0.02;
export const GOSSIP = 0.05;

/** The price a kingdom's own scarcity implies, 1 = normal. Capped so a shortage cannot price itself to infinity. */
export function impliedPrice(k: KingdomSummary): number {
  const supply = Math.max(1e-6, k.goodsSupply);
  // scarcity, not plenty: a kingdom short of staples has the high price
  return clamp(k.goodsNeed / supply, 0.5, 2);
}

/** 0..1 how good life looks here to an outsider, in the terms a migrant actually weighs. */
export function attractiveness(k: KingdomSummary, worldMeanWage: number): number {
  const wageScore = clamp01(k.wage / Math.max(1e-6, worldMeanWage) / 2);
  const priceScore = clamp01(2 - impliedPrice(k)) / 1; // cheap staples are good
  const room = 1 / (1 + Math.pow(k.population / Math.max(1, k.capacity), 3)); // crowding penalty
  return clamp01(0.35 * wageScore + 0.25 * clamp01(k.approval) + 0.2 * clamp01(priceScore) + 0.2 * clamp01(k.employment)) * (0.6 + 0.4 * room);
}

const meanWage = (ks: readonly KingdomSummary[]) => {
  const alive = ks.filter((k) => k.population > 0);
  if (!alive.length) return 1;
  return alive.reduce((s, k) => s + k.wage, 0) / alive.length;
};

/**
 * Goods and gold between every pair that can trade. For each ordered pair the
 * seller's surplus meets the buyer's deficit; the price is the midpoint of the
 * two implied prices, so the seller does better than at home and the buyer
 * better than at home, and neither gain can come out negative. Border cost is
 * paid twice: as spoilage on the road and as a smaller lot.
 */
export function tradeStep(ks: readonly KingdomSummary[], known: Knownness): { trades: TradeRecord[]; kingdoms: KingdomSummary[] } {
  const out = ks.map((k) => ({ ...k, goodsSupply: k.goodsSupply, gold: k.gold }));
  const byId = new Map(out.map((k) => [k.id, k]));
  const trades: TradeRecord[] = [];
  for (const a of out) {
    for (const b of out) {
      if (a.id === b.id) continue;
      const seller = byId.get(a.id) as KingdomSummary;
      const buyer = byId.get(b.id) as KingdomSummary;
      const surplus = seller.goodsSupply - seller.goodsNeed;
      const deficit = buyer.goodsNeed - buyer.goodsSupply;
      if (surplus <= 0 || deficit <= 0) continue;
      const knows = clamp01(known[a.id]?.[b.id] ?? 0);
      if (knows < 0.05) continue; // nobody trades with a place they know nothing about
      const friction = clamp01(seller.borderCost * 0.5 + buyer.borderCost * 0.5);
      const raw = Math.min(surplus, deficit) * TRADE_SHARE * (1 - friction) * knows;
      const cap = PAIR_OUTPUT_CAP * Math.min(seller.goodsSupply, buyer.goodsNeed);
      const goods = Math.max(0, Math.min(raw, cap));
      if (goods <= 1e-6) continue;
      const pSeller = impliedPrice(seller);
      const pBuyer = impliedPrice(buyer);
      const mid = (pSeller + pBuyer) / 2; // always between the two, so both gain
      const delivered = goods * (1 - SPOILAGE * friction);
      const gold = goods * mid;
      if (gold > buyer.gold) continue; // no credit across a border yet (see docs: needs a money path)
      const gainSeller = gold - goods * pSeller;
      const gainBuyer = delivered * pBuyer - gold;
      if (gainSeller < 0 || gainBuyer < 0) continue; // capped mutual gain, or nothing
      seller.goodsSupply -= goods;
      seller.gold += gold;
      buyer.goodsSupply += delivered;
      buyer.gold -= gold;
      trades.push({ from: seller.id, to: buyer.id, goods, delivered, gold, price: mid, gainSeller, gainBuyer });
    }
  }
  return { trades, kingdoms: out };
}

/**
 * People moving toward the kingdom that looks better, seeing it only as well
 * as they know it. Two directions are computed and netted, so no kingdom
 * empties or fills in one month. `adminScale` makes settling dearer for a
 * small kingdom taking a large flow (size-scaled cost).
 */
export function migrationStep(ks: readonly KingdomSummary[], known: Knownness, adminScale = 1): { moves: MoveRecord[]; kingdoms: KingdomSummary[] } {
  const out = ks.map((k) => ({ ...k }));
  const byId = new Map(out.map((k) => [k.id, k]));
  const wMean = meanWage(out);
  const flows = new Map<string, number>(); // "from>to" -> people
  for (const a of out) {
    for (const b of out) {
      if (a.id === b.id) continue;
      const knows = clamp01(known[a.id]?.[b.id] ?? 0);
      if (knows < 0.1) continue;
      const own = attractiveness(a, wMean);
      const theirs = attractiveness(b, wMean);
      const seen = own + (theirs - own) * knows; // you only move on what you heard
      const diff = seen - own;
      if (diff <= 0.02) continue;
      const home = clamp01(a.culture.dims.homeAttachment ?? 0.5);
      const friction = clamp01((a.borderCost + b.borderCost) / 2);
      const flow = a.population * MIGRATION_RATE * diff * (1 - 0.6 * home) * (1 - friction);
      const capped = Math.min(flow, a.population * MIGRATION_CAP);
      if (capped <= 0) continue;
      flows.set(`${a.id}>${b.id}`, capped);
    }
  }
  // net the two directions of each pair
  const moves: MoveRecord[] = [];
  const seen = new Set<string>();
  for (const key of [...flows.keys()].sort()) {
    const [from, to] = key.split('>');
    const pairKey = [from, to].sort().join('|');
    if (seen.has(pairKey)) continue;
    seen.add(pairKey);
    const forward = flows.get(`${from}>${to}`) ?? 0;
    const back = flows.get(`${to}>${from}`) ?? 0;
    const net = forward - back;
    if (Math.abs(net) < 1e-6) continue;
    const src = net > 0 ? from : to;
    const dst = net > 0 ? to : from;
    const people = Math.abs(net);
    const dest = byId.get(dst) as KingdomSummary;
    const origin = byId.get(src) as KingdomSummary;
    const take = Math.min(people, origin.population * 0.99);
    const room = Math.max(0, dest.capacity - dest.population);
    const settles = Math.min(take, room * 0.5); // the place can only absorb so many
    if (settles <= 1e-6) continue;
    const cost = settles * SETTLING_GOLD_PER_HEAD * adminScale * (1 + dest.population / Math.max(1, dest.capacity));
    const paid = Math.min(cost, dest.gold);
    origin.population -= settles;
    dest.population += settles;
    dest.gold -= paid; // paid to the arriving households as settling support
    dest.wealth += paid; // so it lands in private hands, and total gold is still conserved
    moves.push({ from: src, to: dst, people: settles, settlingCost: paid });
  }
  return { moves, kingdoms: out };
}

/**
 * News. What a kingdom is like travels with trade and with people; it fades
 * when contact stops; and it reaches third kingdoms second hand (gossip), which
 * is why a distant kingdom can be admired without ever being visited.
 */
export function informationStep(ks: readonly KingdomSummary[], known: Knownness, trades: readonly TradeRecord[], moves: readonly MoveRecord[]): Knownness {
  const next: Knownness = {};
  for (const a of ks) next[a.id] = { ...(known[a.id] ?? {}) };
  const bump = (a: string, b: string, amount: number) => {
    if (a === b) return;
    next[a] = next[a] ?? {};
    next[a][b] = clamp01((next[a][b] ?? 0) + amount);
  };
  for (const k of ks) {
    for (const other of ks) {
      if (other.id === k.id) continue;
      const prev = next[k.id]?.[other.id] ?? 0;
      next[k.id][other.id] = Math.max(0, prev - INFO_DECAY);
    }
  }
  for (const t of trades) {
    const weight = clamp01(t.goods / Math.max(1e-6, Math.min(1e9, t.goods + t.delivered)));
    bump(t.from, t.to, INFO_GROWTH * (0.5 + weight));
    bump(t.to, t.from, INFO_GROWTH * (0.5 + weight));
  }
  for (const m of moves) {
    bump(m.to, m.from, INFO_GROWTH * 0.8);
    bump(m.from, m.to, INFO_GROWTH * 0.4);
  }
  // gossip: what a knows about b, b's own neighbours may hear from a
  for (const a of ks) {
    for (const b of ks) {
      if (a.id === b.id) continue;
      for (const c of ks) {
        if (c.id === a.id || c.id === b.id) continue;
        const viaA = Math.min(next[a.id]?.[b.id] ?? 0, next[c.id]?.[a.id] ?? 0);
        if (viaA > 0) bump(c.id, b.id, GOSSIP * viaA);
      }
    }
  }
  return next;
}

/**
 * One month of the world. Order matters and is fixed: goods move, then people,
 * then news about both, then every kingdom's reading of its neighbours. Nothing
 * here touches a player's own decisions.
 */
export function stepWorld(ks: readonly KingdomSummary[], known: Knownness, opts: { adminScale?: number } = {}): WorldStepResult {
  const start = ks.map((k) => ({ ...k }));
  const afterTrade = tradeStep(start, known);
  const afterMoves = migrationStep(afterTrade.kingdoms, known, opts.adminScale ?? 1);
  const knownness = informationStep(afterMoves.kingdoms, known, afterTrade.trades, afterMoves.moves);
  const wMean = meanWage(afterMoves.kingdoms);
  const rivalAttraction: Record<string, number> = {};
  const reputationSeen: Record<string, number> = {};
  for (const k of afterMoves.kingdoms) {
    const own = attractiveness(k, wMean);
    let best = own;
    let bestRep = k.reputation;
    for (const other of afterMoves.kingdoms) {
      if (other.id === k.id) continue;
      const knows = clamp01(knownness[k.id]?.[other.id] ?? 0);
      const seen = own + (attractiveness(other, wMean) - own) * knows;
      const rep = 50 + (other.reputation - 50) * knows; // reputation is only ever as good as the news
      if (seen > best) {
        best = seen;
        bestRep = rep;
      }
    }
    rivalAttraction[k.id] = clamp01((best - own) * 2);
    reputationSeen[k.id] = clamp(bestRep, 0, 100);
  }
  const notes: string[] = [];
  if (afterTrade.trades.length) notes.push(`${afterTrade.trades.length} trades between kingdoms`);
  if (afterMoves.moves.length) notes.push(`${afterMoves.moves.length} population movements`);
  return { kingdoms: afterMoves.kingdoms, trades: afterTrade.trades, moves: afterMoves.moves, knownness, rivalAttraction, reputationSeen, notes };
}

/**
 * Apply the world's price effect to a kingdom's own staple price, within the
 * hard nudge cap: the world layer may bend a local price, never set it. Returns
 * the multiplier the pricing code should apply this month.
 */
export function priceMultiplier(k: KingdomSummary, worldLevelPrice: number): number {
  const local = impliedPrice(k);
  const target = local * 0.6 + worldLevelPrice * 0.4;
  const nudge = clamp(target - local, -PRICE_NUDGE_MAX, PRICE_NUDGE_MAX);
  return 1 + nudge;
}

/** Money conservation check for tests and for the adapter's own guard. */
export function goldTotal(ks: readonly KingdomSummary[]): number {
  return ks.reduce((s, k) => s + k.gold, 0);
}
