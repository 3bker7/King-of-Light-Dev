/**
 * EconomyMarket.ts - one price system: live, the economy reads the model's prices instead of carrying its own. NEW FILE.
 *
 * THE RULE, from the owner: one unit of money, and the economy reads the model's prices. It does not run a second
 * price system for the same man. So in live mode, before each year is worked, the economy's five prices are set from
 * the model: the food price, the land price, the town wage, the farm wage, and what a family's essentials cost. The
 * layer's own price formation still runs inside the year (it is part of the engine's arithmetic and cannot be removed
 * without ceasing to be the layer), and its answer is then overwritten: the prices that drive the next year are the
 * model's. What that costs is written below and measured in the modes test.
 *
 * PARITY MODE IS THE OTHER HALF. The layer's own prices stay reachable, unchanged, because the port is checked against
 * the layer by the numbers it produces. A port that reads the game's prices cannot be compared to a layer that never
 * heard of them, so parity keeps the layer's prices and nothing here is applied.
 *
 * WHAT THE MODEL MAY NOT HAVE. The game may have no land price, or no farm wage, or no basket. A field the model does
 * not give is left at the layer's own value for that year, and `priceReport` names it: that field is then a second
 * price system in live mode, which is the thing the owner ruled out, so it is reported every year rather than assumed
 * away. On the game as it stands the likely gaps are the land price and the farm wage; the report is what says so, not
 * this comment.
 *
 * COST OF THE JOIN, stated plainly: the layer's food price rises when the harvest is short and falls when it is
 * plentiful, and that feedback is one of the reasons its kingdoms swing. In live mode that feedback is gone unless the
 * model itself carries it, because the model's price wins at the end of the year. A model whose food price is a
 * constant therefore flattens a mechanism the layer had. That is a real cost of one price system, not a defect of the
 * port, and the modes test measures what it does to a forty-year run.
 */

/** The model's prices, in the model's own terms. Any field may be absent; a missing field is reported, never invented. */
export interface ModelPrices {
  /** coin per unit of staple food */
  food?: number;
  /** coin per hectare */
  land?: number;
  /** coin per unit of town labour */
  wageTown?: number;
  /** coin per unit of farm labour */
  wageFarm?: number;
  /** what one adult needs for essentials in a year, in coin */
  essentials?: number;
}

/** Where the game's prices come from, asked once per year. Pure: the same year must give the same prices. */
export type PriceJoin = (year: number) => ModelPrices;

/** What the join did, in words a report can print. */
export interface PriceReport {
  mapped: string[];
  missing: string[];
  /** field -> what was used instead, for every field the model did not give */
  usedInstead: Record<string, string>;
}

const FIELD_NAMES: Array<[keyof ModelPrices, string]> = [
  ['food', 'food price'],
  ['land', 'land price'],
  ['wageTown', 'town wage'],
  ['wageFarm', 'farm wage'],
  ['essentials', 'essentials basket'],
];

/** Which of the model's prices were found, and what stands in for the ones that were not. */
export function priceReport(p: ModelPrices): PriceReport {
  const mapped: string[] = [], missing: string[] = [], usedInstead: Record<string, string> = {};
  for (const [key, name] of FIELD_NAMES) {
    const v = p[key];
    if (typeof v === 'number' && Number.isFinite(v) && v > 0) mapped.push(name);
    else { missing.push(name); usedInstead[name] = "the layer's own value for that year"; }
  }
  return { mapped, missing, usedInstead };
}

/** A price join that never changes anything: the layer's prices are already in the economy. Used by parity mode. */
export const noPrices: PriceJoin = () => ({});

/** A price join over a fixed set of prices, for tests and for a game that sets them by hand. */
export function fixedPrices(p: ModelPrices): PriceJoin {
  const copy: ModelPrices = { ...p };
  return () => copy;
}

/** A price join that reads one field per year from a table, so a test can move one price and watch what happens. */
export function tablePrices(rows: ModelPrices[]): PriceJoin {
  return (year: number) => rows[Math.max(0, Math.min(rows.length - 1, year))];
}
