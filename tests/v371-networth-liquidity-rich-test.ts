// V3.71 — rich defined by net worth AND liquidity (ChatGPT summary):
// paper wealth tied in a project with empty pockets is not rich
// standing. Score stays net-worth based (cash + real capital +
// income), but the rich/investor bands also require a liquidity
// floor — cash at least the half-plot reserve scale for rich, a
// full plot scale for investor. A cash-rich non-owner is unaffected.
// Run: bun tests/v371-networth-liquidity-rich-test.ts
import { buildClassContext, classInputsFor, deriveClassFromInputs } from '../src/game/classes';
import { createFreshGameState } from '../src/game/gameState';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const base = { monthlyIncome: 12, employed: true, outfitBand: null } as any;
check('net worth high but pockets empty -> not rich',
  deriveClassFromInputs({ ...base, wealth: 5, ownedBusinesses: 1, capitalGold: 500, score: 541 }, null) !== 'rich' &&
  deriveClassFromInputs({ ...base, wealth: 5, ownedBusinesses: 1, capitalGold: 500, score: 541 }, null) !== 'investor');
check('net worth high with liquidity -> investor',
  deriveClassFromInputs({ ...base, wealth: 200, ownedBusinesses: 1, capitalGold: 350, score: 586 }, null) === 'investor');
check('cash-rich non-owner still rich (liquidity is his wealth)',
  deriveClassFromInputs({ ...base, wealth: 450, ownedBusinesses: 0, capitalGold: 0, score: 486 }, null) === 'rich');
{
  const s: any = createFreshGameState(1000000);
  const citizen = { ...s.citizens[0], wealth: 100 };
  const ctx = buildClassContext([citizen, ...s.citizens.slice(1)], s.cubes);
  const inputs: any = classInputsFor(citizen, ctx);
  check('inputs expose net worth and liquidity separately',
    inputs.netWorthGold === inputs.wealth + inputs.capitalGold && inputs.liquidityGold === inputs.wealth,
    JSON.stringify(inputs));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
