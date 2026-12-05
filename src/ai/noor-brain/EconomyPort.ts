/**
 * EconomyPort.ts - the game-side contract for the kingdom economy layer. NEW FILE, imports nothing.
 *
 * The economy layer (economy/kingdom_economy/, Python, documented in its INTERFACE.md) is the only thing that computes prices, classes and
 * incomes for a kingdom. This file is the TypeScript mirror of its public contract: the same plain data, a reader that refuses malformed
 * data, and the port a game-side caller would hold. It does NOT run the economy and it does not change any existing behaviour.
 *
 * Contract mirrored from api.py: advance(years) returns a Snapshot; snapshot() reads the current year; citizens() lists people; classOf()
 * classes an income on the declared bands; setSociety() changes the culture, authority and freedom seams. One Economy per kingdom, one
 * advance(1) per game year. The game imports this file and nothing from the layer's engine.
 *
 * Status: STACK-ONLY. Nothing in the game calls it. The layer is Python and the game runs in the browser, so some process outside the
 * browser has to host it; that is a decision for the owner of the game, set out in docs/NOOR-BRAIN-ECONOMY-WIRING.md.
 */
export type EconomyClass = 'poor' | 'ordinary' | 'middle' | 'rich';
export const ECONOMY_CLASSES: readonly EconomyClass[] = ['poor', 'ordinary', 'middle', 'rich'];

export interface EconomyPrices { food: number; land: number; wage_town: number; wage_farm: number; basket: number }
export interface EconomySnapshot {
  year: number; population: number; households: number; classes: Record<EconomyClass, number>;
  median_income_ratio: number; mean_income_ratio: number; gini_income: number; gini_wealth: number;
  prices: EconomyPrices; firms: number; unemployment: number; urban_share: number; treasury: number;
}
export interface EconomyCitizen { index: number; age: number; sex: string; class_name: EconomyClass; income: number; wealth: number; urban: boolean; skill: number; health: number; household: number }

/** the seams, as the layer's INTERFACE.md lists them. Defaults reproduce the plain economy (a Python test checks it). Fields the layer marks "reserved" are not read by its engine yet. */
export interface EconomySociety {
  culture: { thrift_norm: number; schooling_norm: number; trust_strangers: number; trade_respect: Record<string, number> };
  authority: { tax_rate?: number; tax_threshold?: number; relief_share?: number; protected: Record<EconomyClass, number>; property_rights: number; favouritism: number };
  freedom: { may_move: boolean; may_own_land: boolean; may_open_workshop: boolean; permit_cost: number; forbidden_sectors: string[] };
}

/** what a game-side caller holds. Whatever hosts the layer (a service, a worker) must offer exactly this. */
export interface EconomyPort {
  advance(years: number): Promise<EconomySnapshot>;
  snapshot(): Promise<EconomySnapshot>;
  citizens(limit?: number, offset?: number): Promise<EconomyCitizen[]>;
  classOf(incomePerAdultEquivalent: number, basketCost?: number): Promise<EconomyClass>;
  setSociety(society: EconomySociety): Promise<void>;
}

const num = (x: unknown, name: string): number => { if (typeof x !== 'number' || !Number.isFinite(x)) throw new Error(`economy snapshot: ${name} is not a finite number`); return x; };
/** Reads what the layer's `to_json()` wrote. Refuses a missing field, a non-number, or class shares that do not sum to one. */
export function readSnapshot(raw: unknown): EconomySnapshot {
  if (!raw || typeof raw !== 'object') throw new Error('economy snapshot: not an object');
  const r = raw as Record<string, any>;
  const classes = {} as Record<EconomyClass, number>; let total = 0;
  for (const c of ECONOMY_CLASSES) { classes[c] = num(r.classes?.[c], `classes.${c}`); total += classes[c]; }
  if (Math.abs(total - 1) > 1e-6) throw new Error(`economy snapshot: class shares sum to ${total}, not 1`);
  const p = r.prices ?? {};
  return {
    year: num(r.year, 'year'), population: num(r.population, 'population'), households: num(r.households, 'households'), classes,
    median_income_ratio: num(r.median_income_ratio, 'median_income_ratio'), mean_income_ratio: num(r.mean_income_ratio, 'mean_income_ratio'),
    gini_income: num(r.gini_income, 'gini_income'), gini_wealth: num(r.gini_wealth, 'gini_wealth'),
    prices: { food: num(p.food, 'prices.food'), land: num(p.land, 'prices.land'), wage_town: num(p.wage_town, 'prices.wage_town'), wage_farm: num(p.wage_farm, 'prices.wage_farm'), basket: num(p.basket, 'prices.basket') },
    firms: num(r.firms, 'firms'), unemployment: num(r.unemployment, 'unemployment'), urban_share: num(r.urban_share, 'urban_share'), treasury: num(r.treasury, 'treasury'),
  };
}
export function readCitizen(raw: unknown): EconomyCitizen {
  const r = raw as Record<string, any>;
  if (!r || !ECONOMY_CLASSES.includes(r.class_name)) throw new Error('economy citizen: unknown class');
  return { index: num(r.index, 'index'), age: num(r.age, 'age'), sex: String(r.sex), class_name: r.class_name, income: num(r.income, 'income'), wealth: num(r.wealth, 'wealth'), urban: !!r.urban, skill: num(r.skill, 'skill'), health: num(r.health, 'health'), household: num(r.household, 'household') };
}
