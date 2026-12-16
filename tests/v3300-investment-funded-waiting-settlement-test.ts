// V3.300 — citizen investment: funded now vs waiting, honestly,
// and settlement proven from request to operating project.
//
// Team review: the founder's actual 65% is real, but working
// capital is not prefunded and partnership/istisna' settlement was
// untested end to end. The plan total (land + project + working
// capital + reserve) could imply all of it moves at approval.
// Pinned here: one funding view splits asset funded now / reserve
// held by the founder / working capital waiting on monthly sales;
// the advisor and inspector read it; standing contracts show paid,
// outstanding, deferrals and the exact next settlement; and all
// four finance kinds settle after a real approval + construction,
// with loss and thin-cash months deferring at zero increase.
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import {
  computeInvestmentPlan, processPrivateConstruction, resolveLandRequest,
} from '../src/game/privateLand';
import {
  investmentContractView, investmentFundingView,
  settleInvestmentContractsMonth,
} from '../src/game/investmentFinance';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'ok' : 'FAIL'} - ${n}${c ? '' : ' ' + d}`);
};

check('version stamp V3.300', /^V3\.\d+$/.test(GAME_VERSION), GAME_VERSION);

const s: any = createFreshGameState(3);
const founder = {
  ...s.citizens[0], wealth: 99, wageSilver: 0,
  traits: { ...s.citizens[0].traits, ambition: 'ambitious' },
};
const plan: any = computeInvestmentPlan({
  citizen: founder as any, landPrice: 60, crownPlotPrice: 40,
  themeId: 'shop', prices: s.prices,
});

// Funded vs waiting: asset 121 funded now (79 founder + 42 finance),
// reserve 20 held by the founder, working capital waits on sales.
{
  const view = investmentFundingView(plan);
  check('asset funded now is land+project only',
    view.assetGold === 121 && view.founderAssetGold === 79 &&
    view.financingGold === 42, JSON.stringify(view));
  check('reserve and working capital are not funded now',
    view.reserveGold === 20 && view.workingCapitalGold === plan.workingCapitalGold &&
    view.workingCapitalGold > 0 &&
    view.assetGold + view.reserveGold + view.workingCapitalGold === view.planTotal,
    JSON.stringify(view));
  check('line names funded, reserve and waiting working capital',
    view.lineAr.includes('المموّل الآن للأرض والمشروع 121') &&
    view.lineAr.includes('احتياطيه 20') &&
    view.lineAr.includes('مش مموّل مقدمًا') &&
    view.lineAr.includes('ينتظر مبيعات كل شهر'), view.lineAr);
  const self = investmentFundingView({ ...plan, grantAsk: 0 });
  check('self-funded line claims no financing',
    self.financingGold === 0 && self.lineAr.includes('كله من المؤسس'),
    self.lineAr);
}

// Request -> approval (each kind) -> construction -> operation books
// -> monthly settlement. Seed-3 cube 143 shop fixture (as V3.262).
const cubes0 = s.cubes.map((c: any) =>
  c.id === 142 ? { ...c, themeId: null, secondThemeId: null } : c);
const target = cubes0[143];
const req = {
  id: 'lreq-v3300', citizenId: founder.id, cubeId: target.id,
  price: 60, month: s.totalMonths, businessThemeId: 'shop',
  signal: 'work', source: 'unemployment', reasonAr: 'بطالة',
  selfContribution: 99, totalCost: 121, crewNeeded: 2,
  grantAsk: 42, reserveGold: 20,
  workingCapitalGold: plan.workingCapitalGold,
  projectCost: 61, planTotal: plan.planTotal,
};
const partner = { ...s.citizens[1], wealth: 300, wageSilver: 0 };
const approveKind = (kind: string) => resolveLandRequest({
  cubes: cubes0,
  citizens: [founder, partner, ...s.citizens.slice(2)] as any,
  landRequests: [req] as any, policeRecords: [],
  gold: 5000, totalMonths: s.totalMonths, requestId: 'lreq-v3300',
  approve: true, prices: s.prices, financeKind: kind,
  partnerCitizenId: kind === 'rich_musharaka' ? partner.id : null,
} as any) as any;

for (const kind of ['qard_hasan', 'musharaka', 'istisna', 'rich_musharaka']) {
  const ok = approveKind(kind);
  check(`${kind}: request approved with a real contract`,
    ok.approved === true && ok.grantPaid === 42 &&
    ok.contract?.kind === kind && ok.contract.outstandingGold >= 42,
    JSON.stringify({ a: ok.approved, paid: ok.grantPaid, why: ok.blockedReasonAr }));

  const built = processPrivateConstruction({
    cubes: ok.cubes, citizens: ok.citizens, warehouse: { ...s.warehouse },
    prices: s.prices, gold: ok.gold, now: 1000,
    onlyCubeIds: new Set([target.id]),
  } as any) as any;
  const cube = built.cubes.find((c: any) => c.id === target.id);
  check(`${kind}: project actually built and operating plot owned`,
    built.builtCount === 1 && cube.themeId === 'shop' &&
    cube.privateOwnerId === founder.id,
    JSON.stringify({ built: built.builtCount, theme: cube.themeId }));

  // One operating month: real book net +100, founder cash 100
  // (sales collected), reserve 20 protected.
  const opCube = {
    ...cube,
    privateBooksLastMonth: { sales: 160, purchases: 30, wages: 24, upkeep: 6, tax: 0 },
  };
  const citizens = built.citizens.map((c: any) =>
    c.id === founder.id ? { ...c, wealth: 100 } : c);
  const partnerBefore = citizens.find((c: any) => c.id === partner.id).wealth;
  const settled = settleInvestmentContractsMonth({
    contracts: [ok.contract], citizens, cubes: [opCube],
    gold: built.gold, totalMonths: s.totalMonths + 1,
    reserveByCitizen: new Map([[founder.id, 20]]),
  });
  const c1 = settled.contracts[0];
  const founderAfter = settled.citizens.find((c: any) => c.id === founder.id)!.wealth;
  const partnerAfter = settled.citizens.find((c: any) => c.id === partner.id)!.wealth;
  const paid = c1.paidGold;
  check(`${kind}: settlement pays from founder cash, gold conserved`,
    paid > 0 && founderAfter === 100 - paid &&
    (kind === 'rich_musharaka'
      ? partnerAfter === partnerBefore + paid && settled.gold === built.gold
      : settled.gold === built.gold + paid),
    JSON.stringify({ paid, founderAfter, partnerAfter, gold: settled.gold, before: built.gold }));
  if (kind === 'qard_hasan') {
    check('qard installment is principal only (42/12 -> 4)',
      paid === 4 && c1.outstandingGold === 38, JSON.stringify(c1));
  }
  if (kind === 'istisna') {
    check('istisna total is principal + fixed margin, installment 4',
      ok.contract.marginGold === 2 && paid === 4 &&
      c1.outstandingGold === 40, JSON.stringify(c1));
  }
  if (kind === 'musharaka' || kind === 'rich_musharaka') {
    check(`${kind}: distribution is the real profit share only`,
      paid === Math.round(100 * ok.contract.sharePct / 100) && paid === 25,
      JSON.stringify({ paid, share: ok.contract.sharePct }));
  }
  const view = investmentContractView(c1);
  check(`${kind}: contract view names paid, outstanding, next settlement`,
    view.lineAr.includes(`اتدفع ${paid}`) &&
    view.lineAr.includes(`الباقي ${c1.outstandingGold}`) &&
    view.nextAr.length > 10, view.lineAr);

  // Loss month (partnership) / thin cash (all): defer, zero increase.
  const lossCube = {
    ...cube,
    privateBooksLastMonth: { sales: 10, purchases: 30, wages: 24, upkeep: 6, tax: 0 },
  };
  const thinCitizens = built.citizens.map((c: any) =>
    c.id === founder.id ? { ...c, wealth: 20 } : c);
  const deferred = settleInvestmentContractsMonth({
    contracts: [c1], citizens: thinCitizens, cubes: [lossCube],
    gold: settled.gold, totalMonths: s.totalMonths + 2,
    reserveByCitizen: new Map([[founder.id, 20]]),
  });
  check(`${kind}: loss/thin month defers with no increase, no gold moves`,
    deferred.contracts[0].outstandingGold === c1.outstandingGold &&
    deferred.contracts[0].deferredMonths === c1.deferredMonths + 1 &&
    deferred.gold === settled.gold, JSON.stringify(deferred.contracts[0]));
  check(`${kind}: deferred view names the deferral`,
    investmentContractView(deferred.contracts[0]).lineAr.includes('تأجل'));
}

// Player surfaces read the one honest view; contracts are listed.
{
  const adv = readFileSync('src/components/AdvisorOverlay.tsx', 'utf8');
  const insp = readFileSync('src/components/Inspector.tsx', 'utf8');
  check('advisor request card reads the funding view',
    adv.includes('citizenInvestmentFinancingProjectContractView(state)'));
  check('advisor lists standing contracts with settlement truth',
    adv.includes('عقود استثمار المواطنين') &&
    adv.includes('investmentView.contracts.map'));
  check('inspector request reads the same funding view',
    insp.includes('citizenInvestmentFinancingProjectContractView(state)'));
  check('no surface claims working capital is prefunded',
    !adv.includes('مال التشغيل مموّل مقدمًا') &&
    !insp.includes('مال التشغيل مموّل مقدمًا'));
}

console.log(`\n${pass}/${pass + fail} passed`);
process.exit(fail ? 1 : 0);
