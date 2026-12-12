// V3.77 — grant separation (ChatGPT HOLD): financing may fund the
// productive asset and the working capital, NEVER the founder's
// reserve. The reserve (half-to-one plot) is the founder's own money;
// if he cannot hold it, the honest outcome is no financing — not a
// grant that manufactures his safety cushion. Approval recomputes the
// plan from live state (wealth, land price, 65% self share, wage-cover
// cap) instead of trusting the stored ask.
// Run: bun tests/v377-grant-separation-test.ts
import { createFreshGameState } from '../src/game/gameState';
import {
  computeInvestmentPlan, grantCapGold, resolveLandRequest,
} from '../src/game/privateLand';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const s: any = createFreshGameState(3);
const citizen = (wealth: number) => ({
  ...s.citizens[0], wealth, traits: { ...s.citizens[0].traits, ambition: 'ambitious' },
});

// Wealth covers reserve (half plot = 20 at crown 40) + part of asset.
{
  const plan: any = computeInvestmentPlan({
    citizen: citizen(100), landPrice: 60, crownPlotPrice: 40, themeId: 'bakery',
  } as any);
  check('plan separates asset / working capital / reserve',
    plan.assetCostGold === plan.landPrice + plan.projectCost &&
    plan.reserveSelfGold === Math.min(100, plan.reserveGold) &&
    plan.reserveShortfallGold === 0, JSON.stringify(plan));
  check('financing ask excludes the reserve entirely',
    plan.grantAsk === plan.assetFinancingGold + plan.workingCapitalFinancingGold &&
    plan.grantAsk === Math.max(0,
      plan.assetCostGold + plan.workingCapitalGold - (100 - plan.reserveGold)),
    JSON.stringify(plan));
}
// Wealth below the reserve: shortfall named, ask still excludes reserve.
{
  const plan: any = computeInvestmentPlan({
    citizen: citizen(5), landPrice: 60, crownPlotPrice: 40, themeId: 'bakery',
  } as any);
  check('reserve shortfall is named, never financed',
    plan.reserveShortfallGold === plan.reserveGold - 5 &&
    plan.grantAsk === plan.assetCostGold + plan.workingCapitalGold,
    JSON.stringify(plan));
}
// Approval recompute: stored ask is stale (citizen got richer / price
// moved). The financed amount must be the LIVE recomputed ask.
{
  const st: any = createFreshGameState(3);
  const cube = st.cubes.find((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.privateOwnerId == null && !c.isRocky)
    ?? st.cubes[20];
  const founder = { ...st.citizens[0], wealth: 400 };
  const citizens = [founder, ...st.citizens.slice(1)];
  const req: any = {
    id: 'lreq-test', citizenId: founder.id, cubeId: cube.id, price: 60,
    month: 0, businessThemeId: 'bakery', signal: 'food', source: 'legacy',
    reasonAr: 'test', selfContribution: 10, totalCost: 200, crewNeeded: 2,
    grantAsk: 500, reserveGold: 20, workingCapitalGold: 50,
    projectCost: 140, planTotal: 270,
  };
  const res: any = resolveLandRequest({
    cubes: st.cubes, citizens, landRequests: [req], policeRecords: [],
    gold: 5000, totalMonths: 0, requestId: 'lreq-test', approve: true,
    prices: st.prices, payrollDueGold: 100,
  } as any);
  check('approval recomputes: rich founder finances 0, not stored 500',
    res.approved === true && res.grantPaid === 0 && res.contract === null,
    JSON.stringify({ approved: res.approved, grantPaid: res.grantPaid, blocked: res.blockedReasonAr }));
}
// Approval wage-cover cap: financing above grantCapGold stays pending.
{
  const st: any = createFreshGameState(3);
  const cube = st.cubes.find((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.privateOwnerId == null && !c.isRocky)
    ?? st.cubes[20];
  const founder = { ...st.citizens[0], wealth: 130 };
  const citizens = [founder, ...st.citizens.slice(1)];
  const req: any = {
    id: 'lreq-cap', citizenId: founder.id, cubeId: cube.id, price: 60,
    month: 0, businessThemeId: 'bakery', signal: 'food', source: 'legacy',
    reasonAr: 'test', selfContribution: 130, totalCost: 200, crewNeeded: 2,
    grantAsk: 100, reserveGold: 20, workingCapitalGold: 50,
    projectCost: 140, planTotal: 270,
  };
  const cap = grantCapGold({ treasuryGold: 400, payrollDueGold: 100 });
  const res: any = resolveLandRequest({
    cubes: st.cubes, citizens, landRequests: [req], policeRecords: [],
    gold: 400, totalMonths: 0, requestId: 'lreq-cap', approve: true,
    prices: st.prices, payrollDueGold: 100,
  } as any);
  check('approval enforces wage-cover cap (cap ' + cap + ')',
    cap === 25 && res.approved === false && res.resolved === false &&
    typeof res.blockedReasonAr === 'string',
    JSON.stringify({ approved: res.approved, resolved: res.resolved, blocked: res.blockedReasonAr }));
}
console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
