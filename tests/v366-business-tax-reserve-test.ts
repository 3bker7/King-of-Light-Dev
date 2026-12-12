// V3.66 — business tax only above the owner's reserve (measured
// V3.62: the flat project tax drained owners to zero every month —
// citizen wealth collapsed and rich read 2.3%; a tax that eats the
// operating reserve prevents the accumulation it taxes). Law: the
// project tax is payable only from wealth ABOVE the owner's reserve
// (half a crown plot price — the investment plan's own reserve);
// below the reserve nothing is taken and the shortfall is reported
// uncollected, never minted or forced.
// Run: bun tests/v366-business-tax-reserve-test.ts
import { readFileSync } from 'node:fs';
import { businessTaxPayable, ownerReserveGold } from '../src/game/privateLand';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice } from '../src/game/production';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

check('owner at/below reserve pays nothing',
  businessTaxPayable({ dueTax: 12, ownerWealth: 20, reserveGold: 20, compliance: 1 }) === 0 &&
  businessTaxPayable({ dueTax: 12, ownerWealth: 5, reserveGold: 20, compliance: 1 }) === 0);
check('owner above reserve pays only from the excess',
  businessTaxPayable({ dueTax: 12, ownerWealth: 27, reserveGold: 20, compliance: 1 }) === 7);
check('wealthy owner pays full compliant due',
  businessTaxPayable({ dueTax: 12, ownerWealth: 500, reserveGold: 20, compliance: 1 }) === 12 &&
  businessTaxPayable({ dueTax: 12, ownerWealth: 500, reserveGold: 20, compliance: 0.5 }) === 6);
check('forged inputs never mint or go negative',
  businessTaxPayable({ dueTax: Number.NaN, ownerWealth: -10, reserveGold: Number.NaN, compliance: 9 }) === 0);

// Reserve is the plan's own half-plot reserve, read live from the plot.
{
  const s: any = createFreshGameState(3);
  const cube = s.cubes.find((c: any) => c.owner === 'player' && !c.themeId) ?? s.cubes[0];
  const plot = getCubePurchasePrice(s.cubes, cube);
  check('owner reserve = half the crown plot price',
    ownerReserveGold(s.cubes, cube) === Math.ceil(plot / 2),
    `reserve=${ownerReserveGold(s.cubes, cube)} plot=${plot}`);
}
// Wiring: the monthly processor settles through the reserve law.
{
  const mp = readFileSync(new URL('../src/game/monthlyProcessor.ts', import.meta.url), 'utf8');
  check('monthly processor taxes above reserve only',
    mp.includes('businessTaxPayable') && mp.includes('ownerReserveGold'));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
