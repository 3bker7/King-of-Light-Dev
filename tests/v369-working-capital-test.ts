// V3.69 — working capital separate from the half-plot reserve
// (ChatGPT summary): the investment plan names THREE distinct sums —
// land+project, working capital (crew wages + first input stock, the
// money the project burns before its first sales), and the owner's
// half-to-one-plot reserve (his safety, not the project's float).
// The reserve rule is unchanged; working capital is its own line in
// the plan, the request and the advisor outlook.
// Run: bun tests/v369-working-capital-test.ts
import { computeInvestmentPlan } from '../src/game/privateLand';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice } from '../src/game/production';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const s: any = createFreshGameState(3);
const cube = s.cubes.find((c: any) => c.owner === 'player' && !c.themeId) ?? s.cubes[0];
const crownPlot = getCubePurchasePrice(s.cubes, cube);
const cit = { ...s.citizens[0], wealth: 80, traits: { ...s.citizens[0].traits, ambition: 'ambitious' } };
const plan: any = computeInvestmentPlan({
  citizen: cit, landPrice: Math.ceil(0.25 * crownPlot),
  crownPlotPrice: crownPlot, themeId: 'mill',
});
check('plan names working capital as its own line',
  typeof plan.workingCapitalGold === 'number' && plan.workingCapitalGold > 0,
  JSON.stringify(plan));
check('reserve stays half-to-one plot, untouched by working capital',
  plan.reserveGold >= Math.ceil(crownPlot / 2) && plan.reserveGold <= crownPlot,
  `reserve=${plan.reserveGold} plot=${crownPlot}`);
check('plan total = land + project + working capital + reserve',
  plan.planTotal === plan.landPrice + plan.projectCost + plan.workingCapitalGold + plan.reserveGold,
  JSON.stringify(plan));
check('grant ask = plan total - self contribution',
  plan.grantAsk === Math.max(0, plan.planTotal - plan.selfContribution));
{
  // A bigger crew needs more working capital (wages before sales).
  const shop: any = computeInvestmentPlan({
    citizen: cit, landPrice: Math.ceil(0.25 * crownPlot),
    crownPlotPrice: crownPlot, themeId: 'wheat_farm',
  });
  check('working capital scales with the project (mill != wheat farm)',
    plan.workingCapitalGold !== shop.workingCapitalGold,
    `mill=${plan.workingCapitalGold} farm=${shop.workingCapitalGold}`);
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
