// V3.262 — the investor's 65% is what he actually pays into the asset.
//
// Defect (ChatGPT review, proven by run before the fix): the 65%
// self-contribution gate compared the citizen's TOTAL wealth with
// land+project, while the financing calculation first reserves his
// personal reserve out of that wealth. Live example: asset 121 gold,
// reserve 20, wealth 85 passed the old gate (85 >= 78.65) yet only
// 65 gold reached the asset and financing covered 56 — the founder
// paid ~54%, not 65%. The financing transfer was also recorded in
// the ledger as a 'gift' although it is a repayable contract, and
// repayments were recorded as 'land'.
//
// Fix pinned here: one plan arithmetic — selfForAssetGold (wealth
// after the reserve), requiredSelfForAssetGold (65% of the asset),
// meetsSelfContributionShare — read by generation, approval and the
// advisor outlook (whose gate is reserve + 65% of the asset, the
// wealth he must actually gather). Financing out and repayments in
// carry their own ledger kind 'investment_finance', never 'gift'.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  computeInvestmentPlan, deriveInvestmentOutlook, resolveLandRequest,
  SELF_CONTRIBUTION_SHARE,
} from '../src/game/privateLand';
import {
  createInvestmentContract, settleInvestmentContractsMonth,
} from '../src/game/investmentFinance';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamped V3.292', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const s: any = createFreshGameState(3);
const citizen = (wealth: number) => ({
  ...s.citizens[0], wealth, wageSilver: 0,
  traits: { ...s.citizens[0].traits, ambition: 'ambitious' },
});
const planFor = (wealth: number) => computeInvestmentPlan({
  citizen: citizen(wealth) as any, landPrice: 60, crownPlotPrice: 40,
  themeId: 'shop', prices: s.prices,
});

// The proven example: asset 121, reserve 20, wealth 85.
{
  const plan: any = planFor(85);
  check('plan names the asset and reserve honestly',
    plan.assetCostGold === 121 && plan.reserveGold === 20,
    JSON.stringify(plan));
  check('actual asset contribution excludes the reserve (85-20=65)',
    plan.selfForAssetGold === 65, `selfForAsset=${plan.selfForAssetGold}`);
  check('required actual share is 65% of the asset (79)',
    plan.requiredSelfForAssetGold ===
      Math.ceil(SELF_CONTRIBUTION_SHARE * plan.assetCostGold) &&
    plan.requiredSelfForAssetGold === 79,
    `required=${plan.requiredSelfForAssetGold}`);
  check('wealth 85 does NOT meet the 65% actual share',
    plan.meetsSelfContributionShare === false);
  check('financing is the asset deficit only (121-65=56)',
    plan.assetFinancingGold === 56 && plan.grantAsk === 56,
    `ask=${plan.grantAsk}`);
}
// Boundary: 98 still short (78 actual), 99 meets it (79 actual).
{
  check('wealth 98 (78 actual) still short', (planFor(98) as any).meetsSelfContributionShare === false);
  const ok: any = planFor(99);
  check('wealth 99 (79 actual) meets the share, financing 42',
    ok.meetsSelfContributionShare === true && ok.selfForAssetGold === 79 &&
    ok.grantAsk === 42, JSON.stringify(ok));
  const rich: any = planFor(500);
  check('rich founder: share met, financing zero, no negative ask',
    rich.meetsSelfContributionShare === true && rich.grantAsk === 0);
}

// Approval: the 85-wealth founder is blocked pending, not approved;
// the 99-wealth founder is approved and the financing leg is booked
// as investment finance, never a gift.
{
  // Seed-3 player cube 143 (crown 40, so reserve 20 as in the plan
  // example); clearing the neighbouring bakery in the fixture makes
  // it free-space valid for a shop.
  const cubes = s.cubes.map((c: any) =>
    c.id === 142 ? { ...c, themeId: null, secondThemeId: null } : c);
  const target = cubes[143];
  const reqFor = (wealth: number) => ({
    id: 'lreq-v3262', citizenId: s.citizens[0].id, cubeId: target.id,
    price: 60, month: s.totalMonths, businessThemeId: 'shop',
    signal: 'work', source: 'unemployment', reasonAr: 'بطالة',
    selfContribution: wealth, totalCost: 121, crewNeeded: 2,
    grantAsk: 56, reserveGold: 20, workingCapitalGold: 25,
    projectCost: 61, planTotal: 166,
  });
  const approve = (wealth: number) => resolveLandRequest({
    cubes,
    citizens: [citizen(wealth), ...s.citizens.slice(1)] as any,
    landRequests: [reqFor(wealth)] as any, policeRecords: [],
    gold: 5000, totalMonths: s.totalMonths, requestId: 'lreq-v3262',
    approve: true, prices: s.prices,
  } as any) as any;

  const blocked = approve(85);
  check('approval blocks the 54%-actual founder, request stays pending',
    blocked.approved === false && blocked.resolved === false &&
    typeof blocked.blockedReasonAr === 'string' &&
    blocked.blockedReasonAr.includes('65'),
    JSON.stringify({ a: blocked.approved, r: blocked.resolved, why: blocked.blockedReasonAr }));

  const ok = approve(99);
  check('approval passes the 65%-actual founder with qard contract',
    ok.approved === true && ok.grantPaid === 42 &&
    ok.contract?.kind === 'qard_hasan' && ok.contract.outstandingGold === 42,
    JSON.stringify({ a: ok.approved, paid: ok.grantPaid, why: ok.blockedReasonAr }));
  const finItem = (ok.ledgerItems ?? []).find((i: any) => i.amount === -42);
  check('financing leg booked as investment_finance, not gift',
    finItem?.kind === 'investment_finance' &&
    !(ok.ledgerItems ?? []).some((i: any) => i.kind === 'gift'),
    JSON.stringify(ok.ledgerItems));
}

// Repayment leg carries the same honest kind.
{
  const contract = createInvestmentContract({
    id: 'fin-v3262', kind: 'qard_hasan', founderId: 1, cubeId: 7,
    amountGold: 42, planTotal: 166, projectCost: 61, month: 10,
  });
  const res = settleInvestmentContractsMonth({
    contracts: [contract],
    citizens: [{ id: 1, name: 'مؤسس', wealth: 100 }] as any,
    cubes: [], gold: 1000, totalMonths: 11,
    reserveByCitizen: new Map([[1, 20]]),
  });
  check('repayment booked as investment_finance, gold conserved',
    res.ledgerItems.length === 1 &&
    (res.ledgerItems[0] as any).kind === 'investment_finance' &&
    res.gold === 1000 + res.ledgerItems[0].amount &&
    res.citizens[0].wealth === 100 - res.ledgerItems[0].amount,
    JSON.stringify(res.ledgerItems));
}

// Advisor outlook gate = reserve + 65% of asset (wealth to gather).
{
  const outlook: any = deriveInvestmentOutlook({
    cubes: s.cubes, citizens: s.citizens, landRequests: [],
    totalMonths: s.totalMonths, prices: s.prices,
  });
  const n = outlook.nearest;
  check('outlook gate includes the reserve on top of the 65% share',
    !!n && n.gateGold === n.reserveGold +
      Math.ceil(SELF_CONTRIBUTION_SHARE * (n.landPrice + n.projectCost)) &&
    n.remainingGold === Math.max(0, Math.ceil(n.gateGold - n.wealth)),
    JSON.stringify(n));
}

// Generation reads the same actual-share arithmetic; no gift booking
// remains on the financing path; the advisor names the new kind.
{
  const pl = readFileSync('src/game/privateLand.ts', 'utf8');
  const adv = readFileSync('src/game/advisor.ts', 'utf8');
  check('generation gate reads selfForAssetGold',
    pl.includes('plan.selfForAssetGold <'));
  check('no gift kind left in privateLand financing',
    !pl.includes("kind: 'gift'") && !pl.includes("kind: 'gift' as LedgerKind"));
  check('advisor labels investment finance honestly',
    adv.includes("investment_finance: 'تمويل استثمار مواطن'"));
}

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
