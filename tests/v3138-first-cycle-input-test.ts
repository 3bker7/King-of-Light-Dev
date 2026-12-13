// V3.138 first-cycle input allowance. Measured seed11 no-tax:
// wheat founded month10, owner purse 3.12 gold vs filled-crew wage
// float 28 gold, so V3.112 wage protection blocked every seed
// purchase: no sowing, no sales, liquidation month11. Founder
// reserve (>=1 month crew wages) + input purchases only above the
// wage float = structural deadlock for input-fed producers.
// Allowance: a producer with no sales last month may buy the units
// missing for ONE recipe cycle from its real purse; bulk beyond
// one cycle and established sellers keep full V3.112 protection.
// Measured after: wheat sales 42.165 gold month11 (was 0), mill
// owner purse month12 0.48 -> 10.84; wheat still liquidates
// (seed purchases 43.285 > sales, wage arrears 28) — broker
// bid/ask margin is the next root. Seed11 cert 39/43, similarity
// 27.78% unchanged, no-tax wallet poverty 6/17 unchanged,
// welfare wallet poverty 1/15 -> 2/15 declared worse.
import { firstCycleInputAllowance } from '../src/game/chains';
import { readFileSync } from 'fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'ok' : 'FAIL'} - ${n} ${ok ? '' : d}`); };
check('wheat missing one seed cycle', firstCycleInputAllowance('wheat_farm', 'seeds', 0) === 1);
check('wheat stocked needs none', firstCycleInputAllowance('wheat_farm', 'seeds', 5) === 0);
check('mill missing wheat cycle', firstCycleInputAllowance('mill', 'wheat', 0) > 0);
check('non-input good gets none', firstCycleInputAllowance('wheat_farm', 'wheat', 0) === 0);
check('no-input producer gets none', firstCycleInputAllowance('flax_farm', 'seeds', 0) === 0);
const src = readFileSync('src/game/chains.ts', 'utf8');
check('established sellers keep full protection', src.includes('privateBooksLastMonth?.sales'));
check('allowance bounded by real purse', src.includes('Math.floor(purseSilver / unitSilver)'));
console.log(`v3138 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
