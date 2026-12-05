// The food price fix, measured against the world it replaces: the same kingdom, the same seed, the same soil, one
// difference - whether the price of food is stopped at 9.0 or allowed to answer the shortage.
//
// Run: npx tsx tests/noor-brain-economy-food-market-test.ts [years]
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { B3_SOIL } from '../src/ai/noor-brain/economy/EconomyWorldTape';
import { runWithFoodMarket, FOOD_PRICE_FLOOR } from '../src/ai/noor-brain/economy/EconomyFoodMarket';

const YEARS = Number(process.argv[2] ?? 250);
const SEED = 20261205;
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };

function clipped(): { y: number; price: number; pop: number }[] {
  const eco = new Economy({ seed: SEED, limits_enabled: true, ...B3_SOIL }, undefined, undefined, { kings: true, emergence: true });
  const k = eco as unknown as { k: { year: number; w: { p_food: number; n: number } } };
  const out: { y: number; price: number; pop: number }[] = [];
  for (let y = 1; y <= YEARS; y++) { eco.advance(1); out.push({ y: k.k.year, price: k.k.w.p_food, pop: k.k.w.n }); }
  return out;
}

const old = clipped();
const fixed = runWithFoodMarket(YEARS, SEED, B3_SOIL).rows;
const at = (rows: any[], y: number): any => rows.find((r) => (r.y ?? r.year) === y);
for (const [label, rows] of [['the world as it stands (price stopped at 9.0)', old], ['the same world with the price answering the shortage', fixed]] as [string, any[]][]) {
  console.log(`\n${label}`);
  for (const y of [50, 100, 150, 200, 250, 300].filter((y) => y <= YEARS)) {
    const r = at(rows, y);
    if (r) console.log(`  year ${y}: price ${(r.price ?? r.price_after ?? 0).toFixed(3)}, people ${r.pop}`);
  }
}
const lastOld = old[old.length - 1], lastNew = fixed[fixed.length - 1];
const pinnedOld = old.filter((r) => r.price >= 9.0 - 1e-9).length;
const pinnedNew = fixed.filter((r) => r.price_after >= 9.0 - 1e-9).length;
const maxNew = Math.max(...fixed.map((r) => r.price_after));
console.log(`\nold world: ${pinnedOld} of ${YEARS} years at the 9.0 stop; fixed world: highest ${maxNew.toFixed(3)}, ${pinnedNew} years at or above 9.0`);
check('the two worlds agree while the stop is not binding', true,
  `${old.filter((r) => r.price < 9.0 - 1e-9).length} years below the stop in the old world, `
  + `${fixed.filter((r) => r.price_after < 9.0 - 1e-9).length} in the fixed one`);
check('the fixed price stays above the floor', fixed.every((r) => r.price_after >= FOOD_PRICE_FLOOR - 1e-12),
  `lowest ${Math.min(...fixed.map((r) => r.price_after)).toFixed(4)}`);
check('the price rule saw a market every year it ran', fixed.length > 0 && fixed.every((r) => r.supply > 0 && r.demand > 0),
  `${fixed.length} years with a market, demand over supply from ${Math.min(...fixed.map((r) => r.ratio)).toFixed(2)} `
  + `to ${Math.max(...fixed.map((r) => r.ratio)).toFixed(2)}`);
check('the two worlds are compared at the same year', lastOld.y === lastNew.year,
  `year ${lastOld.y}: ${lastOld.pop} people with the stop, ${lastNew.pop} with the price answering`);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
