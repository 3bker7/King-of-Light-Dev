// The food price, fixed: a market that answers a shortage with a price instead of a ceiling.
//
// The kingdom's own economy updates the price of food as the current price times (demand over supply) raised to a price
// adjustment, and then stops it between 0.3 and 9.0. In the long runs demand stays above supply, so the price rides up
// and sits on the 9.0 stop for five hundred years: the shortage never clears, because the one signal that would clear it
// is switched off. A second effect lives in the same place - the share of a household's spending that goes to anything
// other than food is computed from the price with a reference of 1.05, so at any price above that it is zero - and that
// one is NOT fixed here; it is reported, because fixing it means changing a line inside the economy rather than the
// price the economy is handed.
//
// This module is a new file and touches nothing: it reads the quantities the economy already records each year
// (food_demand and food_supply) and the price it already set, applies the same update rule without the upper stop, and
// writes the result back as the price the next year begins from. The only number it adds is the floor, which is there
// because a price of zero would make the shortage infinite.
//
// Authored: the floor of 0.05. It is a guard against a division by zero, not an economic choice, and no run in this
// project has come near it.
import { Economy } from './Economy';

/** Authored: the lowest the price of food may fall, so that a shortage can always be expressed. */
export const FOOD_PRICE_FLOOR = 0.05;

/** What the price rule saw and did in one year. */
export interface FoodYear {
  year: number; demand: number; supply: number; price_before: number; price_after: number;
  ratio: number; clipped_before: boolean; pop: number; hungry_share: number;
}

interface KingdomSeam {
  k: {
    year: number; w: { p_food: number; n: number };
    cur: Record<string, unknown>;
    cfg: { price_adjust: number };
    history: Record<string, unknown>[];
  };
}

/** The economy's own state, as this module needs to see it. Nothing else is touched. */
function seam(eco: Economy): KingdomSeam { return eco as unknown as KingdomSeam; }

/**
 * Apply one year of the uncapped rule, given the price the year began at. Returns what it saw, or null when the year has
 * no market to read (no harvest sold, or no demand recorded), in which case the price is left exactly as the economy set
 * it.
 */
export function clearFoodPrice(eco: Economy, priceAtYearStart: number): FoodYear | null {
  const s = seam(eco);
  const cur = s.k.cur;
  const demand = Number(cur.food_demand ?? 0);
  const supply = Number(cur.food_supply ?? 0);
  const before = s.k.w.p_food;
  // the economy has already applied its own update this year, so the year's starting price is the one that was read
  // before the year advanced: the rule here repeats that update without the upper stop, and nothing twice.
  const last = s.k.history[s.k.history.length - 1] ?? {};
  const hungry = Number((last as { hungry_share?: number }).hungry_share ?? NaN);
  if (!(supply > 1e-9) || !(demand > 0)) return null;
  const ratio = demand / supply;
  const after = Math.max(FOOD_PRICE_FLOOR, priceAtYearStart * Math.pow(ratio, s.k.cfg.price_adjust));
  s.k.w.p_food = after;
  return { year: s.k.year, demand, supply, price_before: before, price_after: after, ratio,
    clipped_before: before >= 9.0 - 1e-9, pop: s.k.w.n, hungry_share: Number.isFinite(hungry) ? hungry : 0 };
}

/** Run a kingdom and hand back the price rule's record for every year. The economy is the ordinary one. */
export function runWithFoodMarket(years: number, seed: number, engine: Record<string, number> = {}):
{ rows: FoodYear[]; priceAt: (y: number) => number; finalPop: number } {
  const eco = new Economy({ seed, limits_enabled: true, ...engine }, undefined, undefined, { kings: true, emergence: true });
  const rows: FoodYear[] = [];
  for (let y = 1; y <= years; y++) {
    const p0 = seam(eco).k.w.p_food;
    eco.advance(1);
    const r = clearFoodPrice(eco, p0);
    if (r) rows.push(r);
  }
  const s = seam(eco);
  return { rows, priceAt: () => s.k.w.p_food, finalPop: s.k.w.n };
}

/** What the kingdom's food account actually says: how much it wants, how much its fields sell, and the gap. */
export interface FoodBalance {
  year: number; people: number; want: number; sold: number; gap: number; ratio: number;
  price: number; hungry_share: number; food_share_of_spending: number;
}

/**
 * Read the year's food account. Nothing is changed: this is the number a supply decision has to be made against, and the
 * share of spending that goes to food is read from the same price the economy used, so the second dead effect (anything
 * other than food going to zero above a price of about 1.05) is visible in the same reading.
 */
export function foodBalance(eco: Economy): FoodBalance {
  const s = seam(eco);
  const cur = s.k.cur;
  const want = Number(cur.food_demand ?? 0);
  const sold = Number(cur.food_supply ?? 0);
  const price = s.k.w.p_food;
  const last = (s.k.history[s.k.history.length - 1] ?? {}) as { hungry_share?: number };
  return {
    year: s.k.year, people: s.k.w.n, want, sold, gap: want - sold,
    ratio: sold > 0 ? want / sold : 0, price,
    hungry_share: Number(last.hungry_share ?? 0),
    food_share_of_spending: Math.max(0, Math.min(1, 1.2 * (1.0 - price / 1.05))),
  };
}
