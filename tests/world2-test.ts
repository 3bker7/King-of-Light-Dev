// Noor Al-Shaab — Prompt 8 part 3 (embassies / visas / newsletter) verification
// Run: bun tests/world2-test.ts
import { createFreshGameState } from '../repo/src/game/gameState';
import { computeEmbassyFee, pickEmbassyPlotCube } from '../repo/src/net/worldEmbassies';
import { pickVisaApplicants } from '../repo/src/game/visas';
import { buildNewsletterLines } from '../repo/src/net/worldNewsletter';
import { BASE_BUY_PRICES } from '../repo/src/game/constants';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

// 1. Embassy fee: exact values + clamps
check('fee at inflation 80 = 200', computeEmbassyFee(80) === 200);
check('fee at inflation 100 = 250', computeEmbassyFee(100) === 250);
check('fee at inflation 120 = 300', computeEmbassyFee(120) === 300);
check('fee clamps at index 300 (750)', computeEmbassyFee(1000) === 750);
check('fee clamps at index 50 (125)', computeEmbassyFee(10) === 125);
check('fee with NaN index falls back to 250', computeEmbassyFee(NaN) === 250);

// 2. Embassy plot picker: validity + every lock
{
  const s = createFreshGameState();
  const palaceId = s.cubes.find((c) => c.themeId === 'palace')!.id;
  const picked = pickEmbassyPlotCube(s.cubes, s.camp.cubeId);
  check('a plot is found in the starting kingdom', picked !== null);
  check('plot is player-owned, empty, not the palace', !!picked && picked.owner === 'player' && !picked.themeId && picked.id !== palaceId);
  // Theme every free owned cube except one VALID one, then lock that one each way.
  // (Cube 117 in the starting 3x3 is rocky — the picker rightly rejects it, so the
  // "only" cube must be the first non-rocky free cube.)
  const cubes = s.cubes.map((c) => ({ ...c }));
  const freeOwned = cubes.filter((c) => c.owner === 'player' && !c.themeId);
  const only = freeOwned.find((c) => !(c as any).isRocky)!;
  for (const c of freeOwned) if (c.id !== only.id) c.themeId = 'farm' as any;
  check('the single remaining free cube is picked', pickEmbassyPlotCube(cubes, null)?.id === only.id);
  check('camp cube is ineligible', pickEmbassyPlotCube(cubes, only.id) === null);
  const locked = cubes.map((c) => (c.id === only.id ? { ...c, collateralLoanId: 'loan-1' as any } : c));
  check('bank-collateral cube is ineligible', pickEmbassyPlotCube(locked, null) === null);
  const priv = cubes.map((c) => (c.id === only.id ? { ...c, privateOwnerId: 7 as any } : c));
  check('privately-owned cube is ineligible', pickEmbassyPlotCube(priv, null) === null);
  const allThemed = s.cubes.map((c) => (c.owner === 'player' && !c.themeId ? { ...c, themeId: 'farm' as any } : { ...c }));
  check('no free cube -> no plot (agreement without plot is honest)', pickEmbassyPlotCube(allThemed, null) === null);
}

// 3. Visa applicants: every condition, the cap, determinism, the border toggle
{
  const s = createFreshGameState();
  const base = s.citizens.map((c) => ({ ...c }));
  const mkCit = (id: number, patch: any): any => ({
    ...base[0], id, householdId: 9000 + id, spouseId: null, homeCubeId: 130,
    birthMonth: -240, jobCubeId: 130, jobThemeId: 'farm', wealth: 0,
    cvFiled: false, cvFiledMonth: null, lastVisaMonth: null, ...patch,
  });
  const citizens = [
    mkCit(101, {}), // employed adult, dissatisfied kingdom -> qualifies
    mkCit(102, { birthMonth: 5 }), // child -> never
    mkCit(103, { jobCubeId: null, jobThemeId: null, cvFiled: true, cvFiledMonth: 7, wealth: 60 }), // unemployed 3 months + means -> qualifies
    mkCit(104, { lastVisaMonth: 5 }), // granted 5 months ago -> cooldown blocks
    mkCit(105, { jobCubeId: null, jobThemeId: null, cvFiled: false, wealth: 10 }), // unemployed, no CV, no means -> no
  ];
  const state: any = { citizens, totalMonths: 10, satisfaction: 30, reputation: 50, borderOpen: true };
  const mkKingdom = (uid: string, reputation: number, wx: number, wy: number): any => ({
    uid, nameAr: uid, rulerName: uid, wx, wy, reputation, population: 20, provincesCount: 1, goldBand: 'mid', updatedAt: 0,
  });
  const neighbors = [mkKingdom('good', 80, 1, 0), mkKingdom('far', 95, 20, 0), mkKingdom('weak', 62, 0, 1)];
  const picks = pickVisaApplicants(state, neighbors, { wx: 0, wy: 0 }, 'me');
  const pickedIds = picks.map((p) => p.citizenId).sort((a, b) => a - b);
  check('exactly the two qualifying citizens are picked', JSON.stringify(pickedIds) === JSON.stringify([101, 103]), JSON.stringify(picks));
  check('all picks target the only eligible destination', picks.every((p) => p.toUid === 'good'));
  check('selection is deterministic', JSON.stringify(pickVisaApplicants(state, neighbors, { wx: 0, wy: 0 }, 'me')) === JSON.stringify(picks));
  const many = [...citizens, mkCit(106, {}), mkCit(107, {}), mkCit(108, {})];
  check('cap of 3 per month holds', pickVisaApplicants({ ...state, citizens: many }, neighbors, { wx: 0, wy: 0 }, 'me').length === 3);
  check('closed borders -> no applications', pickVisaApplicants({ ...state, borderOpen: false }, neighbors, { wx: 0, wy: 0 }, 'me').length === 0);
  check('a content kingdom (satisfaction 80) produces no dissatisfaction visas for the employed', pickVisaApplicants({ ...state, satisfaction: 80, citizens: [citizens[0]] }, neighbors, { wx: 0, wy: 0 }, 'me').length === 0);
}

// 4. Newsletter: omission honesty + recomputed movers
{
  check('empty aggregates -> no lines at all', buildNewsletterLines({}).length === 0);
  const prices = { ...BASE_BUY_PRICES };
  const previousPrices = { ...BASE_BUY_PRICES, fish: Math.round(BASE_BUY_PRICES.fish / 1.2) };
  const withBourse = buildNewsletterLines({ worldBourse: { prices, previousPrices, inflationIndex: 100 } });
  check('bourse-only aggregates -> mover lines exist', withBourse.length >= 1, `lines=${withBourse.length}`);
  check('mover line carries the recomputed +20% for fish', withBourse.some((l) => l.includes('20')), JSON.stringify(withBourse));
  const withStats = buildNewsletterLines({
    worldBourse: { prices, previousPrices, inflationIndex: 100 },
    yesterdayMarketStats: { day: 1, totalVolume: 40, largestSaleAmount: 300, largestSaleSellerNameAr: 'مملكة النور' } as any,
  });
  check('adding market stats adds lines (nothing was invented before)', withStats.length > withBourse.length, `${withBourse.length} -> ${withStats.length}`);
  check('newsletter is deterministic', JSON.stringify(buildNewsletterLines({ worldBourse: { prices, previousPrices, inflationIndex: 100 } })) === JSON.stringify(withBourse));
}

console.log(`\n==== WORLD2 RESULT: ${pass} passed, ${fail} failed ====`);
