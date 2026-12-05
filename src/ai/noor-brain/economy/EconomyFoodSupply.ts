// When the kingdom is short of food, where does more food come from? Three answers, each a rule, each measured.
//
// Removing the price stop made a structural deficit visible: demand stays several times what the fields sell, and the price
// climbs without ever clearing it. A price cannot create food. This module adds the three ways a kingdom can, each as its
// own rule, so the choice can be made by looking at what each does rather than by argument:
//
//   land     new ground is cleared while food is dear, and it takes years to come into production
//   imports  the crown buys food abroad in the year of the shortage, at a premium, paid from the treasury
//   yield    know-how raises what the same ground grows, so supply follows the kingdom's own learning
//
// Every number in it is authored and says so, and each names the measurement that would settle it. Nothing here touches
// the kingdom's own files: the rule reads the year's food account and the treasury, and reports what it did. The work is
// split into one step that answers a single year, so a long run can be stopped and taken up again at the same year.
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

/** What the rule must remember from one year to the next, so a run can be cut and resumed. */
export interface SupplyCarry { shortage_years: number; tech0: number }

interface Seam {
  k: {
    year: number; w: { p_food: number; n: number; tech: number; treasury: number };
    cur: Record<string, unknown>; cfg: { price_adjust: number }; history: Record<string, unknown>[];
  };
}
const seam = (eco: Economy): Seam => eco as unknown as Seam;

/**
 * One year of the rule: the price answers the shortage without a stop, and the rule brings whatever food it can.
 * Called after the year has advanced, so the year's food account is the one just closed. Returns null for a year the
 * kingdom did not farm, and leaves the price alone in that case.
 */
export function supplyStep(eco: Economy, rule: SupplyRule, carry: SupplyCarry, priceAtYearStart: number):
{ row: SupplyYear | null; carry: SupplyCarry } {
  const s = seam(eco);
  const want = Number(s.k.cur.food_demand ?? 0);
  const sold = Number(s.k.cur.food_supply ?? 0);
  if (!(sold > 1e-9) || !(want > 0)) return { row: null, carry };
  const ratio = want / sold;
  let extra = 0.0, spent = 0.0;
  let shortageYears = carry.shortage_years;
  if (ratio > SUPPLY.trigger_ratio) {
    shortageYears += 1;
    if (rule === 'land' && shortageYears > SUPPLY.land_lag_years) extra = sold * SUPPLY.land_rate * (shortageYears - SUPPLY.land_lag_years);
    if (rule === 'imports') {
      const gap = want - sold;
      const buy = gap * SUPPLY.import_share;
      const cost = buy * priceAtYearStart * SUPPLY.import_premium;
      if (cost <= s.k.w.treasury) { extra = buy; spent = cost; s.k.w.treasury -= cost; }
      else if (s.k.w.treasury > 0) { extra = s.k.w.treasury / (priceAtYearStart * SUPPLY.import_premium); spent = s.k.w.treasury; s.k.w.treasury = 0; }
    }
    if (rule === 'yield') extra = sold * SUPPLY.yield_gain * Math.max(0, s.k.w.tech - carry.tech0);
  } else shortageYears = 0;
  const effective = sold + extra;
  const price = Math.max(FOOD_PRICE_FLOOR, priceAtYearStart * Math.pow(want / effective, s.k.cfg.price_adjust));
  s.k.w.p_food = price;
  return { carry: { shortage_years: shortageYears, tech0: carry.tech0 },
    row: { year: s.k.year, rule, ratio, extra, price, treasury: s.k.w.treasury, people: s.k.w.n, spent } };
}

/** Run a kingdom with the price answering the shortage and one supply rule in place. */
export function runWithSupply(years: number, seed: number, rule: SupplyRule, engine: Record<string, number> = {},
  onYear?: (row: SupplyYear) => void): { rows: SupplyYear[] } {
  const eco = new Economy({ seed, limits_enabled: true, ...engine }, undefined, undefined, { kings: true, emergence: true });
  let carry: SupplyCarry = { shortage_years: 0, tech0: seam(eco).k.w.tech };
  const rows: SupplyYear[] = [];
  for (let y = 1; y <= years; y++) {
    const priceBefore = seam(eco).k.w.p_food;
    eco.advance(1);
    const out = supplyStep(eco, rule, carry, priceBefore);
    carry = out.carry;
    if (!out.row) continue;
    rows.push(out.row);
    if (onYear) onYear(out.row);
  }
  return { rows };
}

/** The carry a fresh kingdom starts with: no shortage years behind it, and today's learning as the baseline. */
export function initialCarry(eco: Economy): SupplyCarry { return { shortage_years: 0, tech0: seam(eco).k.w.tech }; }

/** The price a year started at, to be read before the year advances. */
export function priceAtYearStart(eco: Economy): number { return seam(eco).k.w.p_food; }

/** The year the kingdom has reached. */
export function yearOf(eco: Economy): number { return seam(eco).k.year; }
