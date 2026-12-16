/**
 * HOW MANY TRADES A VILLAGE HAS TO CARRY BEFORE ITS MEN CAN KEEP A HOUSEHOLD.
 *
 * The chain of measurements ended here: a man needs twenty-four silver a month to have a reason for a household, his pay
 * is cut by crowding, crowding is what a village of five men does, and every man under the line would clear it if his trade
 * were not full. So the question a settlement has to answer is not "how many people" but "how many trades".
 *
 * THE RULE THIS MODULE PROPOSES, AND WHY. A village should carry at least four trades, and one more for every three
 * working men above that, up to the trades its ground suits. Four is the floor because the crowding term
 * `1/(1 + 2 x share)` only leaves a tradesman his line once the largest trade holds a quarter of the men or less; two
 * trades in a village of five still halves his pay, which was measured and is why the first version of this rule - one
 * trade per four men - was too thin. This is an authored rule, not a measured one; what is measured is what it would do,
 * and the module is built so that can be asked before anybody changes the model.
 *
 * IT DOES NOTHING TO THE TOWN. It reads a village and answers two things: the trades it would need, and what a man's month
 * would be if his village carried them. Turning that answer into a change in how a town assigns trades is a separate step,
 * and it belongs in the model's own files with its own measurement.
 */

export interface VillageReading {
  villageId: string;
  /** Working men in it. */
  men: number;
  /** Distinct trades carried now. */
  tradesCarried: number;
  /** The share of its men in the largest trade. */
  largestShare: number;
  /** Trades the rule would give it, bounded by what its ground can carry. */
  tradesWanted: number;
  /** The crowding term now, and the one the rule would give. */
  crowdTermNow: number;
  crowdTermWanted: number;
}

export interface CapacityOptions {
  /** One trade for every this many working men, above the floor. */
  menPerTrade: number;
  /** The fewest trades a village should carry at all: below four, the largest trade holds a quarter or more of its men. */
  minTrades: number;
}

export const CAPACITY: CapacityOptions = { menPerTrade: 3, minTrades: 4 };

const clip01 = (x: number): number => (Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);
export const crowdTerm = (share: number): number => 1 / (1 + 2 * clip01(share));

export function readVillage(
  villageId: string,
  men: number,
  tradeCounts: number[],
  tradesItsGroundSuits: number,
  o: CapacityOptions = CAPACITY,
): VillageReading {
  const carried = tradeCounts.filter((n) => n > 0).length;
  const largest = tradeCounts.length ? Math.max(...tradeCounts) : 0;
  const largestShare = men > 0 ? largest / men : 0;
  const wanted = Math.max(carried, Math.min(tradesItsGroundSuits, Math.max(o.minTrades, Math.ceil(men / Math.max(1, o.menPerTrade)))));
  return {
    villageId,
    men,
    tradesCarried: carried,
    largestShare,
    tradesWanted: wanted,
    crowdTermNow: crowdTerm(largestShare),
    // a village that carries the trades it should would spread its men evenly enough that the largest holds one in `wanted`
    crowdTermWanted: crowdTerm(wanted > 0 ? 1 / wanted : 0),
  };
}

export interface CapacityEffect {
  men: number;
  /** What his month would be if his village carried the trades it should, holding skill, fit and strength as they are. */
  monthlyIfSpread: number;
  clearsLineIfSpread: boolean;
}

/** What one man's month would be if his village carried the trades the rule asks for. */
export function spreadEffect(pay: number, skill: number, fit: number, strength: number, largestShareNow: number, reading: VillageReading, line: number): CapacityEffect {
  const now = Math.round(pay * (0.35 + 0.65 * clip01(skill)) * Math.max(0, fit) * (0.55 + 0.45 * clip01(strength)) * crowdTerm(largestShareNow));
  const spread = Math.round(pay * (0.35 + 0.65 * clip01(skill)) * Math.max(0, fit) * (0.55 + 0.45 * clip01(strength)) * reading.crowdTermWanted);
  return { men: 1, monthlyIfSpread: spread, clearsLineIfSpread: spread >= line && now < line };
}
