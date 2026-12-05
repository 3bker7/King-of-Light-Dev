// A farm cannot be bigger than the hands that work it.
//
// The corrected world showed the fault: the kingdom's fields grew faster than its adult labour, every farm was worked at
// about half the hands it needed, production per field fell, and the share the farms sold collapsed. Nothing in the
// kingdom shrank a farm down to the hands it had. This module is that missing rule, and nothing else: each year, ground a
// household cannot work is let to households that have the hands and no ground, in proportion to their hands.
//
// It moves no number and invents no strength. The one authored thing in it is that tenancy is allowed at all, and the
// measurement that settles it is whether the kingdom stops falling when the rule is on and falls when it is off.
import { Economy } from './Economy';
import { FOOD_PRICE_FLOOR } from './EconomyFoodMarket';

interface Hh { m: number; land: Float64Array; n_adults: Float64Array }
interface Seam {
  k: {
    year: number; w: { p_food: number; n: number }; cur: Record<string, unknown>;
    cfg: { price_adjust: number; farm_labor_per_land: number };
  };
}
const seam = (eco: Economy): Seam => eco as unknown as Seam;

export interface TenancyYear { year: number; moved: number; over_worked: number; landless_hands: number; people: number; price: number }

/** Let the ground a household cannot work out to households that can. Returns what moved and who had it. */
export function letUnworkedLand(eco: Economy): TenancyYear | null {
  const s = seam(eco);
  const h = s.k.cur.h as Hh | undefined;
  if (!h || !h.land || !h.n_adults) return null;
  const perHand = s.k.cfg.farm_labor_per_land;
  if (!(perHand > 0)) return null;
  let overWorked = 0, landlessHands = 0;
  const spare: number[] = [], takers: number[] = [];
  for (let i = 0; i < h.m; i++) {
    const workable = h.n_adults[i] * perHand;
    if (h.land[i] > workable + 1e-9) { overWorked += 1; spare.push(i); }
    else if (h.land[i] <= 0 && h.n_adults[i] > 0) { landlessHands += h.n_adults[i]; takers.push(i); }
  }
  if (!spare.length || !takers.length) return { year: s.k.year, moved: 0, over_worked: overWorked, landless_hands: landlessHands, people: s.k.w.n, price: s.k.w.p_food };
  let pool = 0;
  for (const i of spare) pool += h.land[i] - h.n_adults[i] * perHand;
  const hands = takers.reduce((a, i) => a + h.n_adults[i], 0);
  let moved = 0;
  for (const i of takers) {
    const give = Math.min(pool - moved, (h.n_adults[i] / hands) * pool);
    if (give > 0) { h.land[i] += give; moved += give; }
  }
  // take it from those who cannot work it, in proportion to what they cannot work
  let taken = 0;
  for (const i of spare) {
    const excess = h.land[i] - h.n_adults[i] * perHand;
    const cut = Math.min(excess, (excess / pool) * moved);
    h.land[i] -= cut; taken += cut;
  }
  if (taken < moved) {
    // rounding left the books short: put the remainder back on the smallest holder rather than invent ground
    h.land[spare[0]] += moved - taken;
    moved = taken;
  }
  return { year: s.k.year, moved, over_worked: overWorked, landless_hands: landlessHands, people: s.k.w.n, price: s.k.w.p_food };
}

/** The year's price rule with no stop, so the tenancy rule is measured on the corrected world. */
export function answerPrice(eco: Economy, priceAtYearStart: number): number | null {
  const s = seam(eco);
  const demand = Number(s.k.cur.food_demand ?? 0);
  const supply = Number(s.k.cur.food_supply ?? 0);
  if (!(supply > 1e-9) || !(demand > 0)) return null;
  const price = Math.max(FOOD_PRICE_FLOOR, priceAtYearStart * Math.pow(demand / supply, s.k.cfg.price_adjust));
  s.k.w.p_food = price;
  return price;
}
