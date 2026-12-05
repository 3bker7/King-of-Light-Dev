// When the kingdom is short of food, where does more food come from? Three answers, each a rule, each measured.
//
// Removing the price stop made a structural deficit visible: demand stays three and a half times what the fields sell,
// and the price climbs without ever clearing it. A price cannot create food. This module adds the three ways a kingdom
// can, each as its own rule, so the choice can be made by looking at what each does rather than by argument:
//
//   land     new ground is cleared while food is dear, and it takes years to come into production
//   imports  the crown buys food abroad in the year of the shortage, at a premium, paid from the treasury
//   yield    know-how raises what the same ground grows, so supply follows the kingdom's own learning
//
// Every number in it is authored and says so, and each names the measurement that would settle it. Nothing here touches
// the kingdom's own files: the rule reads the year's food account and the treasury, and reports what it did.
import { Economy } from './Economy';
import { FOOD_PRICE_FLOOR } from './EconomyFoodMarket';

/** Authored: what each answer to a shortage costs and how fast it works. */
export const SUPPLY = {
  trigger_ratio: 1.05,
  land_rate: 0.04,
  land_lag_years: 2,
  import_share: 0.60,
  import_premium: 1.50,
  yield_gain: 0.10,
  note: 'authored: four speeds and one premium. The measurement that would settle them is which one clears the shortage '
    + 'without emptying the treasury, on the kingdom\'s own thousand years',
};

export type SupplyRule = 'none' | 'land' | 'imports' | 'yield';

export interface SupplyYear {
  year: number; rule: SupplyRule; ratio: number; extra: number; price: number; treasury: number; people: number; spent: number;
}

interface Seam {
  k: {
    year: number; w: { p_food: number; n: number; tech: number; treasury: number };
    cur: Record<string, unknown>; cfg: { price_adjust: number }; history: Record<string, unknown>[];
  };
}
const seam = (eco: Economy): Seam => eco as unknown as Seam;

/** Run a kingdom with the price answering the shortage and one supply rule in place. */
export function runWithSupply(years: number, seed: number, rule: SupplyRule, engine: Record<string, number> = {},
  onYear?: (row: SupplyYear) => void):
{ rows: SupplyYear[] } {
  const eco = new Economy({ seed, limits_enabled: true, ...engine }, undefined, undefined, { kings: true, emergence: true });
  const s = seam(eco);
  const rows: SupplyYear[] = [];
  const tech0 = s.k.w.tech;
  let shortageYears = 0;
  for (let y = 1; y <= years; y++) {
    const priceBefore = s.k.w.p_food;
    eco.advance(1);
    const want = Number(s.k.cur.food_demand ?? 0);
    const sold = Number(s.k.cur.food_supply ?? 0);
    if (!(sold > 1e-9) || !(want > 0)) continue;
    const ratio = want / sold;
    let extra = 0.0, spent = 0.0;
    if (ratio > SUPPLY.trigger_ratio) {
      shortageYears += 1;
      if (rule === 'land' && shortageYears > SUPPLY.land_lag_years) extra = sold * SUPPLY.land_rate * (shortageYears - SUPPLY.land_lag_years);
      if (rule === 'imports') {
        const gap = want - sold;
        const buy = gap * SUPPLY.import_share;
        const cost = buy * priceBefore * SUPPLY.import_premium;
        if (cost <= s.k.w.treasury) { extra = buy; spent = cost; s.k.w.treasury -= cost; }
        else if (s.k.w.treasury > 0) { extra = s.k.w.treasury / (priceBefore * SUPPLY.import_premium); spent = s.k.w.treasury; s.k.w.treasury = 0; }
      }
      if (rule === 'yield') extra = sold * SUPPLY.yield_gain * Math.max(0, s.k.w.tech - tech0);
    } else shortageYears = 0;
    const effective = sold + extra;
    const price = Math.max(FOOD_PRICE_FLOOR, priceBefore * Math.pow(want / effective, s.k.cfg.price_adjust));
    s.k.w.p_food = price;
    const row: SupplyYear = { year: s.k.year, rule, ratio, extra, price, treasury: s.k.w.treasury, people: s.k.w.n, spent };
    rows.push(row);
    if (onYear) onYear(row);
  }
  return { rows };
}
