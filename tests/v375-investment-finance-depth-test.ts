// V3.75 — investment / rich / finance depth. The deficit a founder
// cannot self-fund is no longer free money by default: the advisor
// offers qard hasan (principal only, ever), musharaka (profit-share
// from the project's real books, loss borne by capital), istisna'
// (declared sale margin on the commissioned project part) and a rich
// citizen partner who puts his own liquidity to work. Repayment comes
// only from cash above the owner's reserve; a thin month defers with
// no increase. Net worth reads assets minus outstanding financing;
// liquidity stays cash. Gold is conserved in every leg.
// Run: bun tests/v375-investment-finance-depth-test.ts
import { readFileSync } from 'node:fs';
import {
  computeFinancingAlternatives,
  createInvestmentContract,
  settleInvestmentContractsMonth,
  sanitizeInvestmentContractsOnHydrate,
  citizenFinanceView,
} from '../src/game/investmentFinance';
import { resolveLandRequest } from '../src/game/privateLand';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice } from '../src/game/production';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`); };

const plan = {
  landPrice: 10, projectCost: 90, workingCapitalGold: 30,
  reserveGold: 20, planTotal: 150, selfContribution: 100, grantAsk: 50,
};
const founder: any = { id: 1, name: 'مؤسس', wealth: 100, wealthClass: 'middle' };
const rich: any = { id: 2, name: 'غني', wealth: 400, wealthClass: 'rich' };
const poorRich: any = { id: 3, name: 'شبه غني', wealth: 60, wealthClass: 'rich' };

const alts = computeFinancingAlternatives({
  plan, treasuryGold: 500, citizens: [founder, rich, poorRich],
  founderId: 1, reserveGold: 20,
});
const byKind = Object.fromEntries(alts.map((a: any) => [a.kind, a]));
check('advisor alternatives: qard + musharaka + istisna + rich partner',
  ['qard_hasan', 'musharaka', 'istisna', 'rich_musharaka'].every((k) => byKind[k]),
  JSON.stringify(alts.map((a: any) => a.kind)));
check('qard hasan: repayable is principal exactly, no increase',
  byKind.qard_hasan.amountGold === 50 && byKind.qard_hasan.totalRepayableGold === 50 &&
  byKind.qard_hasan.marginGold === 0);
check('istisna: declared margin only on commissioned project part',
  byKind.istisna.marginGold > 0 &&
  byKind.istisna.totalRepayableGold === 50 + byKind.istisna.marginGold &&
  byKind.istisna.istisnaPartGold === Math.min(50, plan.projectCost));
check('musharaka: share = capital / plan total, no fixed repayable',
  Math.abs(byKind.musharaka.sharePct - (50 / 150) * 100) < 0.01 &&
  byKind.musharaka.totalRepayableGold === 0);
check('rich partner: richest liquid citizen above his reserve, king pays 0',
  byKind.rich_musharaka.partnerCitizenId === 2 &&
  byKind.rich_musharaka.treasuryCostGold === 0 && byKind.rich_musharaka.eligible);
check('every alternative names cost and risk in Arabic',
  alts.every((a: any) => a.costAr.length > 5 && a.riskAr.length > 5 && a.labelAr.length > 2));
check('treasury too thin -> crown alternatives blocked honestly, rich still open',
  (() => {
    const a2 = computeFinancingAlternatives({
      plan, treasuryGold: 10, citizens: [founder, rich], founderId: 1, reserveGold: 20,
    });
    const m = Object.fromEntries(a2.map((a: any) => [a.kind, a]));
    return !m.qard_hasan.eligible && m.qard_hasan.blockedAr.length > 0 && m.rich_musharaka.eligible;
  })());

// Contract + monthly settlement: qard installment only above reserve.
{
  const contract = createInvestmentContract({
    id: 'fin-1', kind: 'qard_hasan', founderId: 1, cubeId: 7,
    amountGold: 50, planTotal: 150, projectCost: 90, month: 10,
  });
  check('qard contract outstanding = principal', contract.outstandingGold === 50);
  const citizens: any[] = [
    { id: 1, name: 'مؤسس', wealth: 24 }, // reserve 20 -> only 4 payable
  ];
  const res = settleInvestmentContractsMonth({
    contracts: [contract], citizens, cubes: [], gold: 100, totalMonths: 11,
    reserveByCitizen: new Map([[1, 20]]),
  });
  check('installment capped at cash above reserve, gold conserved',
    res.gold === 104 && res.citizens[0].wealth === 20 &&
    res.contracts[0].outstandingGold === 46 && res.contracts[0].status === 'active',
    JSON.stringify(res));
  const thin = settleInvestmentContractsMonth({
    contracts: res.contracts, citizens: res.citizens, cubes: [], gold: res.gold,
    totalMonths: 12, reserveByCitizen: new Map([[1, 20]]),
  });
  check('thin month defers with NO increase (no interest, no penalty)',
    thin.gold === 104 && thin.contracts[0].outstandingGold === 46 &&
    thin.contracts[0].deferredMonths === 1);
}

// Musharaka: distribution only from real positive book profit.
{
  const contract = createInvestmentContract({
    id: 'fin-2', kind: 'rich_musharaka', founderId: 1, partnerCitizenId: 2,
    cubeId: 7, amountGold: 50, planTotal: 150, projectCost: 90, month: 10,
  });
  const cubes: any[] = [{
    id: 7, privateOwnerId: 1,
    privateBooksLastMonth: { sales: 90, purchases: 30, wages: 20, upkeep: 10, tax: 0 },
  }];
  const citizens: any[] = [
    { id: 1, name: 'مؤسس', wealth: 100 },
    { id: 2, name: 'غني', wealth: 350 },
  ];
  const res = settleInvestmentContractsMonth({
    contracts: [contract], citizens, cubes, gold: 100, totalMonths: 11,
    reserveByCitizen: new Map([[1, 20]]),
  });
  // net profit 30, share 1/3 -> 10 to partner, treasury untouched.
  check('musharaka pays share of real profit to rich partner, treasury untouched',
    res.gold === 100 && res.citizens[1].wealth === 360 && res.citizens[0].wealth === 90 &&
    res.contracts[0].paidGold === 10, JSON.stringify(res.citizens));
  const lossCubes: any[] = [{
    id: 7, privateOwnerId: 1,
    privateBooksLastMonth: { sales: 10, purchases: 30, wages: 20, upkeep: 10, tax: 0 },
  }];
  const loss = settleInvestmentContractsMonth({
    contracts: res.contracts, citizens: res.citizens, cubes: lossCubes, gold: 100,
    totalMonths: 12, reserveByCitizen: new Map([[1, 20]]),
  });
  check('loss month: no distribution, capital bears the risk',
    loss.citizens[1].wealth === 360 && loss.contracts[0].paidGold === 10);
}

// Net worth / liquidity view: debt subtracts, cash stays cash.
{
  const contract = createInvestmentContract({
    id: 'fin-3', kind: 'qard_hasan', founderId: 1, cubeId: 7,
    amountGold: 50, planTotal: 150, projectCost: 90, month: 10,
  });
  const view = citizenFinanceView({
    citizenId: 1, liquidityGold: 100, capitalGold: 120, contracts: [contract],
  });
  check('net worth = liquidity + capital - outstanding; liquidity separate',
    view.netWorthGold === 170 && view.liquidityGold === 100 &&
    view.outstandingGold === 50, JSON.stringify(view));
}

// Hydrate sanitize: forged contracts dropped, amounts clamped.
{
  const clean = sanitizeInvestmentContractsOnHydrate([
    { id: 'x', kind: 'qard_hasan', founderId: 1, cubeId: 7, amountGold: 50,
      outstandingGold: 9999, paidGold: -5, sharePct: 0, marginGold: 0,
      startMonth: 3, status: 'active', deferredMonths: 0 },
    { id: 'y', kind: 'riba', founderId: 1, cubeId: 7, amountGold: 50 },
    null, 'junk',
  ], new Set([1]));
  check('hydrate: forged kind dropped, outstanding clamped to amount',
    clean.length === 1 && clean[0].outstandingGold === 50 && clean[0].paidGold === 0,
    JSON.stringify(clean));
}

// End-to-end resolve: default approval is qard hasan, not free money;
// rich-partner approval moves rich gold, treasury only gains land price.
{
  const s: any = createFreshGameState(3);
  const target = s.cubes.find((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.privateOwnerId == null && !c.isRocky);
  const crownPlot = getCubePurchasePrice(s.cubes, target);
  const landPrice = Math.ceil(0.25 * crownPlot);
  const cit = { ...s.citizens[0], wealth: 100 };
  const partner = { ...s.citizens[1], wealth: 400, wealthClass: 'rich' };
  const citizens = [cit, partner, ...s.citizens.slice(2)];
  const req: any = {
    id: 'lreq-fin', citizenId: cit.id, cubeId: target.id, price: landPrice,
    month: s.totalMonths, businessThemeId: 'shop', signal: 'work',
    source: 'unemployment', reasonAr: 'بطالة', selfContribution: 100,
    totalCost: landPrice + 90, crewNeeded: 2, grantAsk: 50,
    reserveGold: 20, workingCapitalGold: 30, projectCost: 90, planTotal: 150,
  };
  const gold0 = 500;
  const res: any = resolveLandRequest({
    cubes: s.cubes, citizens, landRequests: [req], policeRecords: [],
    gold: gold0, totalMonths: s.totalMonths, requestId: req.id, approve: true,
  });
  check('default approval creates a repayable qard contract (no free money)',
    res.approved && res.contract?.kind === 'qard_hasan' &&
    res.contract.outstandingGold === res.grantPaid && res.grantPaid > 0 &&
    res.gold === gold0 - res.grantPaid + landPrice, JSON.stringify(res.contract));
  const res2: any = resolveLandRequest({
    cubes: s.cubes, citizens, landRequests: [req], policeRecords: [],
    gold: gold0, totalMonths: s.totalMonths, requestId: req.id, approve: true,
    financeKind: 'rich_musharaka', partnerCitizenId: partner.id,
  } as any);
  const partnerAfter = res2.citizens.find((c: any) => c.id === partner.id);
  check('rich partner funds deficit from his own wealth; treasury gains land only',
    res2.approved && res2.contract?.kind === 'rich_musharaka' &&
    partnerAfter.wealth === 400 - res2.grantPaid && res2.gold === gold0 + landPrice,
    `partner=${partnerAfter?.wealth} gold=${res2.gold}`);
}

// Wiring: monthly settlement + advisor alternatives + save persistence.
{
  const mp = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
  const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
  const save = readFileSync('src/game/save.ts', 'utf8');
  check('monthly processor settles investment contracts',
    mp.includes('settleInvestmentContractsMonth'));
  check('advisor shows financing alternatives with cost/risk + working capital',
    adv.includes('computeFinancingAlternatives') && adv.includes('workingCapitalGold') &&
    adv.includes('riskAr'));
  check('contracts persist through save/hydrate',
    save.includes('investmentContracts'));
}

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
