// Noor Al-Shaab — QW3: the treasury stress alert (إنذار إجهاد
// الخزانة), the board session-1 winning quick-win the Scribe's
// neglected book found carrier-less. It is the Mizan plan §4-2's
// «تغطية على الحافة» warning made real: the §3-2 treasury cover
// under its 1.5-month floor, as a sixth READ-ONLY detector.
// Run: bun tests/treasury-alert-test.ts
// Proves: the cover is measured at the month boundary with the
// gauge's own formula and decomposition; the alert fires on the
// crossing month only (crossed flag), stands while the cover is
// under the floor, and clears on recovery; direction and cause are
// spoken only when the ledger recorded them (no invented causes);
// a forged snapshot is clamped by the hydrate sanitizer and can at
// worst make a display speak; NOTHING in any decision system reads
// the alert's fields (fs-scan); the anchor holds.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createFreshGameState, gameReducer } from '../repo/src/game/gameState';
import {
  runMizanDetectors,
  sanitizeMizanSnapshotsOnHydrate,
  TREASURY_COVER_FLOOR_MONTHS,
} from '../repo/src/game/mizanDetectors';
import { palaceAvailableGold } from '../repo/src/game/mizanGauges';
import { runMonthlyProcessor, type MonthlyProcessorInput } from '../repo/src/game/monthlyProcessor';
import type { GameState, MizanMonthSnapshot } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

function snap(over: Partial<MizanMonthSnapshot> = {}): MizanMonthSnapshot {
  return {
    totalMonths: 7,
    basketIndex: 100,
    foodBasketIndex: 100,
    assetIndex: 100,
    silverRatioPct: null,
    valueDwellMonths: null,
    arrearsSilver: 0,
    entities: [],
    waitingByTheme: {},
    vacantThemes: [],
    ...over,
  };
}
function stress(snaps: MizanMonthSnapshot[]) {
  return runMizanDetectors(snaps).find((d) => d.id === 'treasury_stress')!;
}

// ---------- 0. Anchor ----------
{
  const fresh = createFreshGameState();
  check('anchor: fresh satisfaction is exactly 85', fresh.satisfaction === 85, `got ${fresh.satisfaction}`);
}

// ---------- A. The firing rule ----------
{
  check('A: the floor is the B27/§3-2 declared 1.5 months', TREASURY_COVER_FLOOR_MONTHS === 1.5);

  const none = stress([]);
  check('A: no snapshots → the alert exists in the list and is silent', none.active === false && none.detailAr === '');

  const healthy = stress([snap({ treasuryCoverMonths: 3.2 })]);
  check('A: cover 3.2 (inside [1.5, 6]) → silent', healthy.active === false);

  const atFloor = stress([snap({ treasuryCoverMonths: 1.5 })]);
  check('A: cover exactly at the 1.5 floor → silent (the floor is inclusive)', atFloor.active === false);

  const unmeasured = stress([snap({ treasuryCoverMonths: null })]);
  check('A: no measured outflow (cover null) → silent, no invented number', unmeasured.active === false && unmeasured.numbers.measured === 0);

  const legacy = stress([snap({})]);
  check('A: a pre-QW3 snapshot (field absent) → silent', legacy.active === false && legacy.numbers.measured === 0);
}

// ---------- B. Crossing: fires once, stands, clears ----------
{
  const crossed = stress([
    snap({ treasuryCoverMonths: 2.4 }),
    snap({
      treasuryCoverMonths: 1.2,
      treasuryOutflow: { payrollGold: 300, upkeepGold: 50, livingAllowanceGold: 20 },
      treasuryIncomeGold: 200,
    }),
  ]);
  check('B: 2.4 → 1.2 fires, and the crossing month is marked crossed=1', crossed.active && crossed.numbers.crossed === 1, JSON.stringify(crossed.numbers));
  check('B: the sentence names the real cover and the floor', crossed.detailAr.includes('1.2') && crossed.detailAr.includes('1.5'), crossed.detailAr);
  check('B: direction is spoken from real history (falling from 2.4)', crossed.detailAr.includes('تهبط') && crossed.detailAr.includes('2.4'), crossed.detailAr);
  check('B: the top real cause is the wage bill, with its amount and share', crossed.detailAr.includes('الأجور') && crossed.detailAr.includes('300') && crossed.detailAr.includes('81٪'), crossed.detailAr);
  check('B: income under outflow is stated with its real number', crossed.detailAr.includes('200') && crossed.detailAr.includes('لم يغطِّ'), crossed.detailAr);

  const standing = stress([
    snap({ treasuryCoverMonths: 2.4 }),
    snap({ treasuryCoverMonths: 1.2 }),
    snap({ treasuryCoverMonths: 1.1 }),
  ]);
  check('B: still under the floor next month → stands, but crossed=0 (no re-firing)', standing.active && standing.numbers.crossed === 0, JSON.stringify(standing.numbers));

  const recovered = stress([
    snap({ treasuryCoverMonths: 1.1 }),
    snap({ treasuryCoverMonths: 1.8 }),
  ]);
  check('B: recovery to 1.8 → the alert clears', recovered.active === false && recovered.detailAr === '');

  const rising = stress([
    snap({ treasuryCoverMonths: 0.9 }),
    snap({ treasuryCoverMonths: 1.3 }),
  ]);
  check('B: rising but still under the floor → active, direction says rising', rising.active && rising.detailAr.includes('تصعد'), rising.detailAr);

  const flat = stress([
    snap({ treasuryCoverMonths: 1.2 }),
    snap({ treasuryCoverMonths: 1.2 }),
  ]);
  check('B: unchanged under the floor → active, direction says flat', flat.active && flat.detailAr.includes('ثابتة'), flat.detailAr);
}

// ---------- C. Honest silence: no cause, no direction invented ----------
{
  const noPrev = stress([
    snap({
      treasuryCoverMonths: 1.0,
      treasuryOutflow: { payrollGold: 100, upkeepGold: 0, livingAllowanceGold: 0 },
      treasuryIncomeGold: 500,
    }),
  ]);
  check('C: first measured month under the floor → fires, crossed=0', noPrev.active && noPrev.numbers.crossed === 0);
  check('C: no previous cover → no direction is claimed', !/تهبط|تصعد|ثابتة/.test(noPrev.detailAr), noPrev.detailAr);
  check('C: income covering outflow → no shortfall is claimed', !noPrev.detailAr.includes('لم يغطِّ'), noPrev.detailAr);

  const noCause = stress([
    snap({ treasuryCoverMonths: 2.0 }),
    snap({ treasuryCoverMonths: 1.0, treasuryOutflow: null, treasuryIncomeGold: null }),
  ]);
  check('C: no recorded decomposition → number + direction only, no cause sentence', noCause.active && !noCause.detailAr.includes('أكبر مصروف'), noCause.detailAr);

  const upkeepTop = stress([
    snap({
      treasuryCoverMonths: 1.0,
      treasuryOutflow: { payrollGold: 40, upkeepGold: 160, livingAllowanceGold: 10 },
      treasuryIncomeGold: 210,
    }),
  ]);
  check('C: when upkeep is the largest channel, upkeep is named (not wages by habit)', upkeepTop.detailAr.includes('الصيانة') && upkeepTop.detailAr.includes('160'), upkeepTop.detailAr);
  check('C: income equal to outflow → no shortfall claimed', !upkeepTop.detailAr.includes('لم يغطِّ'), upkeepTop.detailAr);
}

// ---------- D. Hydrate sanitizer: forged values are clamped ----------
{
  const forged = sanitizeMizanSnapshotsOnHydrate([
    {
      totalMonths: 9, basketIndex: 100, foodBasketIndex: 100, assetIndex: 100,
      silverRatioPct: null, arrearsSilver: 0, entities: [], waitingByTheme: {}, vacantThemes: [],
      treasuryCoverMonths: 1e9,
      treasuryOutflow: { payrollGold: -50, upkeepGold: 3.9, livingAllowanceGold: 'x' },
      treasuryIncomeGold: Number.NaN,
    },
    {
      totalMonths: 10, basketIndex: 100, foodBasketIndex: 100, assetIndex: 100,
      silverRatioPct: null, arrearsSilver: 0, entities: [], waitingByTheme: {}, vacantThemes: [],
      treasuryCoverMonths: 'low',
    },
  ]);
  check('D: a forged cover of 1e9 clamps to the 1200 bound', forged[0].treasuryCoverMonths === 1200, `${forged[0].treasuryCoverMonths}`);
  check('D: negative/forged outflow parts clean to non-negative integers', forged[0].treasuryOutflow?.payrollGold === 0 && forged[0].treasuryOutflow?.upkeepGold === 3 && forged[0].treasuryOutflow?.livingAllowanceGold === 0, JSON.stringify(forged[0].treasuryOutflow));
  check('D: NaN income cleans to null; a string cover cleans to null', forged[0].treasuryIncomeGold === null && forged[1].treasuryCoverMonths === null);
  check('D: a clamped rich cover keeps the alert silent', stress(forged).active === false);
}

// ---------- E. The processor measures it (gauge formula, end to end) ----------
function processorInput(s: GameState, over: Partial<MonthlyProcessorInput> = {}): MonthlyProcessorInput {
  return {
    cubes: s.cubes, warehouse: s.warehouse, prices: s.prices,
    inflationIndex: s.inflationIndex, population: s.population,
    gold: s.gold, arrears: s.arrears, citizenWealth: s.citizenWealth,
    citizens: s.citizens, nextCitizenId: s.nextCitizenId, totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes, policeRecords: s.policeRecords,
    monthlyBusinessTax: s.monthlyBusinessTax, landRequests: s.landRequests,
    privateAds: s.privateAds, lastSpentMonth: s.lastSpentMonth,
    palaceOfPeople: s.palaceOfPeople, bankTrust: s.bankTrust,
    bankLoans: s.bankLoans, peoplesBank: s.peoplesBank,
    dailyBought: s.dailyBought as Record<string, number>,
    dailySold: s.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: s.lastBankNetWorthWarnMonth,
    taxPolicy: s.taxPolicy, decrees: s.decrees, advisorBriefing: s.advisorBriefing,
    provinces: s.provinces, camp: s.camp, provinceEvents: s.provinceEvents,
    hungerFlag: s.hungerFlag, isOffline: false,
    eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth,
    estates: s.estates, cemetery: s.cemetery, inheritanceTrusts: s.inheritanceTrusts,
    inheritanceTrustsSilver: s.inheritanceTrustsSilver, assetShares: s.assetShares,
    shareOffers: s.shareOffers, decisionLog: s.decisionLog,
    cultureVector: s.cultureVector, cultureLedger: s.cultureLedger,
    mizanSnapshots: s.mizanSnapshots, health: s.health,
    chains: s.chains, populationLedger: s.populationLedger,
    salarySystem: s.salarySystem, treasurySilver: s.treasurySilver,
    minimumWageGold: s.minimumWageGold, lastMonthStats: s.lastMonthStats,
    day: (s.totalMonths + 1) * 30 + 1, rng: () => 0.5,
    ...over,
  } as MonthlyProcessorInput;
}
{
  const s0 = createFreshGameState();
  const mp0 = runMonthlyProcessor(processorInput(s0));
  check('E: genesis (no outflow) → the snapshot cover is honestly null', mp0.summary.mizan.snapshot.treasuryCoverMonths === null, `${mp0.summary.mizan.snapshot.treasuryCoverMonths}`);
  check('E: the monthly summary carries six detector reports incl. treasury_stress', mp0.summary.mizan.detectors.length === 6 && mp0.summary.mizan.detectors.some((d) => d.id === 'treasury_stress' && !d.active));

  let s = createFreshGameState();
  const empties = s.cubes.filter((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
  s = {
    ...s,
    cubes: s.cubes.map((c) =>
      c.id === empties[0].id ? { ...c, themeId: 'farm' as const, builtAt: 1 } : c.id === empties[1].id ? { ...c, themeId: 'sea' as const, builtAt: 1 } : c
    ),
  };
  s = gameReducer(s, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
  const mp = runMonthlyProcessor(processorInput(s, { isOffline: true }));
  const snapE = mp.summary.mizan.snapshot;
  const outflow =
    Math.max(0, mp.lastPayroll.paid) +
    Math.max(0, mp.lastMonthStats.upkeepPaid ?? 0) +
    Math.max(0, mp.lastMonthStats.livingAllowancePaid ?? 0);
  check('E: a working kingdom records a real outflow decomposition', outflow > 0 && snapE.treasuryOutflow !== null && snapE.treasuryOutflow !== undefined, `outflow=${outflow}`);
  const expected =
    outflow > 0
      ? Math.round(((mp.gold + palaceAvailableGold(mp.palaceOfPeople.gold)) / outflow) * 10) / 10
      : null;
  check('E: the recorded cover equals the gauge formula recomputed from the result state', snapE.treasuryCoverMonths === expected, `snap=${snapE.treasuryCoverMonths} expected=${expected}`);
  check(
    'E: the decomposition sums to the gauge denominator',
    (snapE.treasuryOutflow?.payrollGold ?? 0) +
      (snapE.treasuryOutflow?.upkeepGold ?? 0) +
      (snapE.treasuryOutflow?.livingAllowanceGold ?? 0) ===
      outflow
  );
  check(
    'E: the recorded income is the gauge revenue trio of the result stats',
    snapE.treasuryIncomeGold ===
      Math.max(0, mp.lastMonthStats.foodRevenue) +
        Math.max(0, mp.lastMonthStats.leisureRevenue) +
        Math.max(0, mp.lastMonthStats.businessTax),
    `${snapE.treasuryIncomeGold}`
  );

  const mpAgain = runMonthlyProcessor(processorInput(s, { isOffline: true }));
  check(
    'E: determinism — the same boundary measures the same cover twice',
    mpAgain.summary.mizan.snapshot.treasuryCoverMonths === snapE.treasuryCoverMonths &&
      JSON.stringify(mpAgain.summary.mizan.snapshot.treasuryOutflow) === JSON.stringify(snapE.treasuryOutflow)
  );
}

// ---------- F. Fences: display only, nothing decides on it ----------
{
  const detSrc = readFileSync(join(process.cwd(), 'repo/src/game/mizanDetectors.ts'), 'utf8');
  const importLines = detSrc.split('\n').filter((l) => l.startsWith('import'));
  check('F: the detectors module imports types only (cannot move a coin)', importLines.length > 0 && importLines.every((l) => l.startsWith('import type')), importLines.join(' | '));

  const readers: string[] = [];
  for (const f of ['spending.ts', 'chains.ts', 'payroll.ts', 'classes.ts', 'needs.ts', 'businessSignals.ts', 'livingAllowance.ts', 'pricing.ts', 'wageSettlement.ts', 'economy.ts', 'advisor.ts']) {
    const src = readFileSync(join(process.cwd(), 'repo/src/game', f), 'utf8');
    if (src.includes('treasuryCoverMonths') || src.includes('treasuryOutflow') || src.includes('treasury_stress')) readers.push(f);
  }
  check('F: no decision system reads the alert fields', readers.length === 0, readers.join(','));

  const panel = readFileSync(join(process.cwd(), 'repo/src/components/BoursePanel.tsx'), 'utf8');
  // Actionable deep-links (owner rulings 22:23 + 22:26): the six «وجهتك»
  // lines moved from per-detector inline conditionals
  // (`{d.id === 'treasury_stress' && '…'}`) into the DETECTOR_DESTINATION
  // record, so the line and its remedies travel together to the link
  // renderer. The probe follows the shape: the treasury_stress KEY with
  // its «مالية القصر» guidance line, rendered from the record for the
  // detector at hand. Removing the entry or the render still fails it.
  check('F: the alert renders inside the Mizan panel surface with its guidance line', panel.includes('treasury_stress:') && panel.includes('مالية القصر') && panel.includes('DETECTOR_DESTINATION[d.id]'), '');
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(' ; ')}`);
  process.exit(1);
}
