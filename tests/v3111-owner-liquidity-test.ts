// V3.111 owner liquidity: wage timing, sales collection, working capital.
// Measured seed11 no-tax through m17: standing owners financed other
// projects down to half-plot reserve, then missed their own wage bill;
// a weaver founded with 0 gold + 14 silver; payroll ignored silver purse.
import {
  pickPartnerSyndicate,
  pickRichPartner,
  wageBillProtectionByCitizen,
} from '../src/game/investmentFinance';
import { computeInvestmentPlan, processPrivateConstruction } from '../src/game/privateLand';
import { createFreshGameState } from '../src/game/gameState';
import { runPrivatePayroll } from '../src/game/privateJobs';
import type { Citizen, PrivateAd } from '../src/game/types';

let pass = 0;
let fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`PASS ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};
const cit = (id: number, wealth: number, wageSilver = 0, extra: object = {}): Citizen =>
  ({ id, name: `c${id}`, wealth, wageSilver, wealthClass: 'middle', attrs: {}, ...extra } as unknown as Citizen);
const ad = (ownerId: number, filledBy: number | null, wage: number, cubeId = 9): PrivateAd =>
  ({ id: `pad-${cubeId}-0-1`, ownerId, cubeId, themeId: 'shop', wage, filledBy } as PrivateAd);

// 1. Protection is two months of FILLED private wage bill only.
{
  const protection = wageBillProtectionByCitizen([
    ad(2, 7, 14, 9),
    ad(2, 8, 14, 10),
    ad(3, null, 14, 11),
  ]);
  check('two-month filled wage bill protected', protection.get(2) === 56, JSON.stringify([...protection]));
  check('unfilled seat creates no protection', !protection.has(3));
}

// 2. Single partner is never drained below max(half-plot, wage float).
{
  const citizens = [cit(1, 10), cit(2, 100), cit(3, 90)];
  const protection = new Map([[2, 56], [3, 56]]);
  check(
    'partner below wage float rejected',
    pickRichPartner({ citizens, founderId: 1, amountGold: 45, reserveGold: 20, protectedByCitizen: protection }) === null
  );
  const picked = pickRichPartner({
    citizens: [cit(1, 10), cit(2, 100), cit(3, 96)],
    founderId: 1,
    amountGold: 40,
    reserveGold: 20,
    protectedByCitizen: protection,
  });
  check('smallest partner who keeps wage float picked', picked?.id === 3, String(picked?.id));
}

// 3. Syndicate pool excludes every standing owner's wage float.
{
  const citizens = [cit(1, 10), cit(2, 80), cit(3, 80), cit(4, 80)];
  const protection = new Map([[2, 56], [3, 56], [4, 56]]);
  const syn = pickPartnerSyndicate({
    citizens, founderId: 1, amountGold: 72, reserveGold: 20, protectedByCitizen: protection,
  });
  check('syndicate uses only surplus above wage float', !!syn && syn.reduce((a, p) => a + p.amountGold, 0) === 72, JSON.stringify(syn));
  check('no syndicate member below wage float', !!syn && syn.every((p) => citizens[p.citizenId - 1].wealth - p.amountGold >= 56));
  check(
    'syndicate refuses protected money',
    pickPartnerSyndicate({ citizens, founderId: 1, amountGold: 73, reserveGold: 20, protectedByCitizen: protection }) === null
  );
}

// 4. Founder reserve floor is one real crew-wage month when that is
// larger than half a plot; احمد's half-to-one-plot rule is preserved.
{
  const plan = computeInvestmentPlan({
    citizen: cit(1, 200), landPrice: 30, crownPlotPrice: 30, themeId: 'wheat_farm',
  });
  check('founder reserve covers crew wage month', plan.reserveGold >= 20, `reserve ${plan.reserveGold}`);
  const driven = computeInvestmentPlan({
    citizen: cit(1, 200, 0, { traits: { ambition: 'driven' } }),
    landPrice: 40, crownPlotPrice: 40, themeId: 'shop',
  });
  check('driven founder keeps full-plot reserve', driven.reserveGold === 40, `reserve ${driven.reserveGold}`);
}

// 5. Payroll deducts exact total-purse value and keeps silver remainder.
{
  const owner = cit(2, 14, 95.5);
  const worker = cit(7, 0, 0, { jobCubeId: 9, employerId: 2, jobThemeId: 'shop' });
  const beforeSilver = owner.wealth * 100 + (owner.wageSilver ?? 0) + worker.wealth * 100;
  const res = runPrivatePayroll({ citizens: [owner, worker], privateAds: [ad(2, 7, 14)], totalMonths: 12 });
  const nextOwner = res.citizens.find((c) => c.id === 2)!;
  const nextWorker = res.citizens.find((c) => c.id === 7)!;
  const afterSilver = nextOwner.wealth * 100 + (nextOwner.wageSilver ?? 0) + nextWorker.wealth * 100 + (nextWorker.wageSilver ?? 0);
  check('payroll succeeds from gold+silver purse', res.privateWagesPaid === 14 && nextWorker.wealth === 14, JSON.stringify(res.citizens));
  check('payroll purse conversion conserves silver', afterSilver === beforeSilver, `${beforeSilver} -> ${afterSilver}`);
  check('owner remainder renormalized exactly', nextOwner.wealth === 0 && nextOwner.wageSilver === 95.5, JSON.stringify(nextOwner));
}

// 6. Total purse short: wage is recorded unpaid, nobody minted money.
{
  const owner = cit(2, 5, 50);
  const worker = cit(7, 0, 0, { jobCubeId: 9, employerId: 2, jobThemeId: 'shop', birthMonth: -360 });
  const res = runPrivatePayroll({ citizens: [owner, worker], privateAds: [ad(2, 7, 14)], totalMonths: 12 });
  check('short total purse pays nothing', res.privateWagesPaid === 0 && res.releasedWorkers === 1);
  check('unpaid wage recorded on ad', res.privateAds[0].unpaidWage === 14 && res.privateAds[0].unpaidWorkerId === 7, JSON.stringify(res.privateAds[0]));
  check('short purse unchanged', res.citizens[0].wealth === 5 && res.citizens[0].wageSilver === 50);
}

// 7. Immediate construction builds only the newly approved plot, so
// the financing advance is spent on the asset before personal spending.
{
  const st: any = createFreshGameState(3);
  const free = st.cubes.filter((c: any) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
  const owner = { ...st.citizens[0], wealth: 200, wageSilver: 0 };
  free[0].privateOwnerId = owner.id;
  free[0].privateIntendedTheme = 'shop';
  free[1].privateOwnerId = owner.id;
  free[1].privateIntendedTheme = 'mill';
  const res = processPrivateConstruction({
    cubes: st.cubes,
    citizens: [owner, ...st.citizens.slice(1)],
    warehouse: st.warehouse,
    prices: st.prices,
    gold: st.gold,
    treasurySilver: st.treasurySilver,
    palaceOfPeople: st.palaceOfPeople,
    now: 0,
    onlyCubeIds: new Set([free[0].id]),
  });
  check('newly approved plot builds immediately', res.cubes[free[0].id].themeId === 'shop' && res.builtCount === 1);
  check('old plot does not retry in second pass', res.cubes[free[1].id].themeId === null && !(res.cubes[free[1].id].privateBuildRetries > 0));
}

console.log(`\nv3111: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
