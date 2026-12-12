// V3.104 citizen syndicate musharaka + silver purse self-contribution.
// Measured root (seed11 no-tax): mill plan ~131, founder self ~57,
// deficit ~74, no single citizen held deficit+reserve -> chain stopped
// at wheat 36 months. Citizens now pool surplus above own reserve.
import {
  pickPartnerSyndicate, pickRichPartner, createInvestmentContract,
  settleInvestmentContractsMonth, sanitizeInvestmentContractsOnHydrate,
} from '../src/game/investmentFinance';
import { computeInvestmentPlan } from '../src/game/privateLand';
import type { Citizen } from '../src/game/types';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}
const cit = (id: number, wealth: number, wageSilver = 0): Citizen =>
  ({ id, name: `c${id}`, wealth, wageSilver, wealthClass: 'middle' } as unknown as Citizen);

// 1. No single partner, syndicate pools surplus above reserve only.
{
  const citizens = [cit(1, 57), cit(2, 60), cit(3, 55), cit(4, 50), cit(5, 20)];
  check('single partner impossible', pickRichPartner({ citizens, founderId: 1, amountGold: 74, reserveGold: 20 }) === null);
  const syn = pickPartnerSyndicate({ citizens, founderId: 1, amountGold: 74, reserveGold: 20 });
  check('syndicate covers deficit', !!syn && syn.reduce((a, p) => a + p.amountGold, 0) === 74, JSON.stringify(syn));
  check('nobody below reserve', !!syn && syn.every((p) => citizens[p.citizenId - 1].wealth - p.amountGold >= 20));
  check('founder never own partner', !!syn && syn.every((p) => p.citizenId !== 1));
}
// 2. Single sufficient partner still preferred (smallest sufficient).
{
  const citizens = [cit(1, 10), cit(2, 200), cit(3, 120)];
  const syn = pickPartnerSyndicate({ citizens, founderId: 1, amountGold: 74, reserveGold: 20 });
  check('single smallest sufficient preferred', !!syn && syn.length === 1 && syn[0].citizenId === 3);
}
// 3. Insufficient total surplus -> null, no invented money.
{
  const citizens = [cit(1, 10), cit(2, 30), cit(3, 25)];
  check('insufficient surplus null', pickPartnerSyndicate({ citizens, founderId: 1, amountGold: 74, reserveGold: 20 }) === null);
}
// 4. Settlement distributes pro-rata, conserved exactly.
{
  const contract = createInvestmentContract({
    id: 'fin-t', kind: 'rich_musharaka', founderId: 1, cubeId: 9,
    amountGold: 74, planTotal: 131, projectCost: 60, month: 0,
    partners: [{ citizenId: 2, amountGold: 40 }, { citizenId: 3, amountGold: 34 }],
  });
  check('contract records partners', contract.partners?.length === 2 && contract.partnerCitizenId === 2);
  const cube = { id: 9, privateBooksLastMonth: { sales: 100, purchases: 0, wages: 0, tax: 0, upkeep: 0 } } as never;
  const citizens = [cit(1, 200), cit(2, 20), cit(3, 20)];
  const res = settleInvestmentContractsMonth({
    contracts: [contract], citizens, cubes: [cube], gold: 500,
    totalMonths: 1, reserveByCitizen: new Map([[1, 20]]),
  });
  const total = res.citizens.reduce((a, c) => a + c.wealth, 0) + res.gold;
  check('settlement conserved', total === 740, `total ${total}`);
  check('partners paid pro-rata', res.citizens[1].wealth > 20 && res.citizens[2].wealth > 20 &&
    Math.abs((res.citizens[1].wealth - 20) - (res.citizens[2].wealth - 20)) <= 6,
    JSON.stringify(res.citizens.map((c) => c.wealth)));
}
// 5. Hydrate: forged partner sums rescaled to amount, founder excluded.
{
  const raw = [{
    id: 'fin-x', kind: 'rich_musharaka', founderId: 1, partnerCitizenId: 2,
    partners: [{ citizenId: 2, amountGold: 9999 }, { citizenId: 3, amountGold: 9999 }, { citizenId: 1, amountGold: 500 }],
    cubeId: 9, amountGold: 74, marginGold: 0, sharePct: 50,
    outstandingGold: 74, paidGold: 0, startMonth: 0, deferredMonths: 0, status: 'active',
  }];
  const clean = sanitizeInvestmentContractsOnHydrate(raw, new Set([1, 2, 3]));
  check('forged syndicate rescaled', clean.length === 1 &&
    clean[0].partners!.reduce((a, p) => a + p.amountGold, 0) === 74 &&
    clean[0].partners!.every((p) => p.citizenId !== 1), JSON.stringify(clean[0]?.partners));
}
// 6. Silver purse counts in founder self-contribution.
{
  const plan = computeInvestmentPlan({
    citizen: cit(1, 40, 2000), landPrice: 10, crownPlotPrice: 40, themeId: 'mill',
  });
  check('purse counted self=60', plan.selfContribution === 60, `self ${plan.selfContribution}`);
}
console.log(`v3104: ${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
