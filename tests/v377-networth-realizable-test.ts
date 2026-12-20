// V3.77 — net worth HOLD: class score is realizable assets minus
// debts, liquidity separate. Three months of future income and the
// outfit on his back are not assets and no longer inflate the score.
// The class explanation reads the same contracts the derivation does.
// Run: bun tests/v377-networth-realizable-test.ts
import {
  buildClassContext, classInputsFor, deriveClassFromInputs, explainClassAr,
} from '../src/game/classes';
import { createFreshGameState } from '../src/game/gameState';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const s: any = createFreshGameState(3);
// Wage earner: wealth 150 + income 15x3 + outfit would cross rich 180
// under the old score; net worth 150 must not (V3.204 bands).
{
  const cit = { ...s.citizens[0], wealth: 150, wageSilver: 0, jobCubeId: s.cubes[10].id, jobThemeId: 'sea', employerId: null };
  const ctx = buildClassContext([cit, ...s.citizens.slice(1)], s.cubes);
  const inputs: any = classInputsFor(cit, ctx);
  check('score = net worth, no future income / outfit inflation',
    inputs.score === inputs.netWorthGold && inputs.netWorthGold === 150,
    JSON.stringify(inputs));
  check('150 net worth is not rich', deriveClassFromInputs(inputs, null) !== 'rich');
}
// Debt subtracts, partner receivable adds, silver purse is liquidity.
{
  const cit = { ...s.citizens[0], wealth: 100, wageSilver: 250, jobCubeId: null, jobThemeId: null, employerId: null };
  const contracts: any = [
    { id: 'a', kind: 'qard_hasan', founderId: cit.id, partnerCitizenId: null, cubeId: 1, amountGold: 80, outstandingGold: 80, paidGold: 0, sharePct: 0, marginGold: 0, startMonth: 0, deferredMonths: 0, status: 'active' },
    { id: 'b', kind: 'rich_musharaka', founderId: 999, partnerCitizenId: cit.id, cubeId: 2, amountGold: 60, outstandingGold: 60, paidGold: 0, sharePct: 10, marginGold: 0, startMonth: 0, deferredMonths: 0, status: 'active' },
  ];
  const ctx = buildClassContext([cit, ...s.citizens.slice(1)], s.cubes, undefined, contracts);
  const inputs: any = classInputsFor(cit, ctx);
  // V3.1606: wageSilver is the fraction purse (cap 99.5), so a
  // forged 250 reads 100 gold + 99.5 silver, never +2 gold.
  check('net worth = liquidity(100.995) + receivable(60) - debt(80) = 80.995',
    Math.abs(inputs.liquidityGold - 100.995) < 1e-9 &&
    Math.abs(inputs.netWorthGold - 80.995) < 1e-9 &&
    inputs.debtGold === 80 && inputs.partnerCapitalGold === 60,
    JSON.stringify(inputs));
  const ex: any = explainClassAr(cit, [cit, ...s.citizens.slice(1)], s.cubes, 36, undefined, contracts);
  check('explanation matches contracts (debt named)',
    ex.reasonsAr.some((r: string) => r.includes('80')), JSON.stringify(ex.reasonsAr));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
