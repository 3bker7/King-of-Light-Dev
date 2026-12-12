// V3.55 — NPC investment grant: an intending citizen computes
// land + project + grant ask (his deficit) + extra reserve (a plot
// price or half, by ambition; V3.62 decoupled from class band). The advisor
// shows who / how much / why / breakdown; approve moves real treasury
// gold to him and starts his project plot; reject is recorded.
// Run: bun tests/v355-npc-investment-grant-test.ts
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { computeInvestmentPlan, resolveLandRequest } from '../src/game/privateLand';
import { deriveClassFromInputs, CLASS_RANK } from '../src/game/classes';
import { derivedBuildCost } from '../src/game/pricing';
import { getCubePurchasePrice } from '../src/game/production';
let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fresh = createFreshGameState(3);
const TM = 200;
const citizen = (wealth: number, ambition: string) => ({
  ...fresh.citizens[0], id: 777, name: 'مستثمر', wealth, wageSilver: 0,
  birthMonth: TM - 360, spouseId: null, jobCubeId: null, jobThemeId: null, employerId: null,
  memories: [], traits: { ...fresh.citizens[0].traits, ambition },
});

// Plan arithmetic from real game numbers (land price + derived build).
{
  const cube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId) ?? fresh.cubes[0];
  const crownPlot = getCubePurchasePrice(fresh.cubes, cube);
  const landPrice = Math.ceil(0.25 * crownPlot);
  const plan: any = computeInvestmentPlan({ citizen: citizen(80, 'driven') as any, landPrice, crownPlotPrice: crownPlot, themeId: 'shop' });
  check('plan: project >= derived build cost', plan.projectCost >= derivedBuildCost('shop'), JSON.stringify(plan));
  check('plan: reserve >= full plot price for driven', plan.reserveGold >= crownPlot, JSON.stringify(plan));
  check('plan: total = land + project + working capital + reserve (V3.69)', plan.planTotal === landPrice + plan.projectCost + plan.workingCapitalGold + plan.reserveGold);
  check('plan: grant ask = deficit (total - own wealth)', plan.grantAsk === Math.max(0, plan.planTotal - 80), JSON.stringify(plan));
  const half: any = computeInvestmentPlan({ citizen: citizen(80, 'ambitious') as any, landPrice, crownPlotPrice: crownPlot, themeId: 'shop' });
  check('plan: ambitious reserve <= driven reserve', half.reserveGold <= plan.reserveGold);
  const rich: any = computeInvestmentPlan({ citizen: citizen(100000, 'driven') as any, landPrice, crownPlotPrice: crownPlot, themeId: 'shop' });
  check('plan: self-funded citizen asks grant 0', rich.grantAsk === 0);
  // V3.62: reserve is half-to-one plot (owner rule), decoupled from
  // the investor band — elite status is earned, not grant-made.
  check('plan: reserve <= one plot price', plan.reserveGold <= crownPlot, JSON.stringify(plan));
  const cls = deriveClassFromInputs({ wealth: plan.reserveGold, monthlyIncome: 12, employed: true, ownedBusinesses: 1, outfitBand: null, score: plan.reserveGold + 36 + 60 }, null);
  check('post-investment class honest (not manufactured elite)', CLASS_RANK[cls] < CLASS_RANK.investor, cls);
}

// Approve: treasury pays grant, citizen pays land, plot is his with
// intended theme; gold conserved (treasury -grant +land).
{
  const state = createFreshGameState(3);
  const target = state.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.privateOwnerId == null && !c.isRocky);
  check('fixture: empty owned plot exists', !!target);
  if (target) {
    const cit = citizen(80, 'driven');
    const crownPlot = getCubePurchasePrice(state.cubes, target);
    const landPrice = Math.ceil(0.25 * crownPlot);
    const plan: any = computeInvestmentPlan({ citizen: cit as any, landPrice, crownPlotPrice: crownPlot, themeId: 'shop' });
    const req: any = { id: 'lreq-test', citizenId: cit.id, cubeId: target.id, price: landPrice, month: TM, businessThemeId: 'shop', signal: 'work', source: 'unemployment', reasonAr: 'بطالة تحتاج مشروعاً', selfContribution: 80, totalCost: landPrice + plan.projectCost, crewNeeded: 2, grantAsk: plan.grantAsk, reserveGold: plan.reserveGold, projectCost: plan.projectCost, planTotal: plan.planTotal };
    const citizens = [cit as any, ...state.citizens.slice(1)];
    const gold0 = 5000;
    const res: any = resolveLandRequest({ cubes: state.cubes, citizens, landRequests: [req], policeRecords: [], gold: gold0, totalMonths: TM, requestId: req.id, approve: true });
    check('approve: resolved+approved', res.resolved && res.approved, JSON.stringify({ r: res.resolved, a: res.approved, b: res.blockedReasonAr }));
    check('approve: treasury = gold - grant + land', res.gold === gold0 - plan.grantAsk + landPrice, `${res.gold} vs ${gold0 - plan.grantAsk + landPrice}`);
    const after = res.citizens.find((c: any) => c.id === cit.id);
    check('approve: citizen keeps project+reserve after land', after.wealth === 80 + plan.grantAsk - landPrice, String(after.wealth));
    const plot = res.cubes[target.id];
    check('approve: plot private with intended theme (project starts)', plot.privateOwnerId === cit.id && plot.privateIntendedTheme === 'shop');
    check('approve: grant recorded in citizen memory', after.memories.some((m: any) => m.kind === 'investment_grant' && m.amount === plan.grantAsk), JSON.stringify(after.memories));
    check('approve: request consumed', res.landRequests.length === 0);
    // Treasury too poor: honest block, request stays, no gold moves.
    const poor: any = resolveLandRequest({ cubes: state.cubes, citizens, landRequests: [req], policeRecords: [], gold: plan.grantAsk - 1, totalMonths: TM, requestId: req.id, approve: true });
    check('poor treasury: blocked with reason, request kept', !poor.approved && poor.landRequests.length === 1 && typeof poor.blockedReasonAr === 'string' && poor.blockedReasonAr.length > 0, JSON.stringify(poor.blockedReasonAr));
    // Reject: recorded with cooldown, no gold moves.
    const rej: any = resolveLandRequest({ cubes: state.cubes, citizens, landRequests: [req], policeRecords: [], gold: gold0, totalMonths: TM, requestId: req.id, approve: false, rejectReason: 'not_needed' });
    const rc = rej.citizens.find((c: any) => c.id === cit.id);
    check('reject: recorded + cooldown + gold untouched', rej.resolved && !rej.approved && rej.gold === gold0 && rc.deniedLandMonth === TM && rc.memories.some((m: any) => m.kind === 'land_denied'));
  }
}
// Advisor UI: breakdown + real approve/reject wiring; generation asks.
{
  const adv = read('src/components/AdvisorOverlay.tsx');
  check('advisor shows grant breakdown', adv.includes('grantAsk') && adv.includes('reserveGold') && adv.includes('onResolveLandRequest'));
  const pl = read('src/game/privateLand.ts');
  check('generation computes investment plan + grant ask', pl.includes('computeInvestmentPlan') && pl.includes('grantAsk'));
  const app = read('src/App.tsx');
  check('app wires advisor resolve to reducer', /AdvisorOverlay[\s\S]{0,2000}onResolveLandRequest/.test(app));
}
check('version is V3.55 or later', /V3\.(5[5-9]|[6-9][0-9])/.test(read('src/game/updateGuard.ts')));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
