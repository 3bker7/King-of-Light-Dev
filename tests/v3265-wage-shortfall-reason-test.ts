// V3.265 — a short wage carries its settlement statement: due, paid,
// debt created, treasury before, palace cover, and whether the palace
// had no cover left. Numbers come from the settlement itself.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { runLaborMatching } from '../src/game/laborOffice';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { settleDailyWageDay } from '../src/game/wageSettlement';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState, MonthlyProcessorInput } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.292 (${GAME_VERSION})`);

const NO_TAX = { mode: 'none' as const, percent: 0 };

function fixture(): GameState {
  let s = createFreshGameState(13);
  for (const c of s.cubes) {
    if (c.owner !== 'player' || c.themeId !== null || c.secondThemeId !== null) continue;
    const next = gameReducer(s, { type: 'PLACE_THEME', cubeId: c.id, themeId: 'sea' });
    if (next.cubes[c.id].themeId === 'sea') { s = next; break; }
  }
  s = gameReducer(s, {
    type: 'PLACE_THEME',
    cubeId: s.cubes[11 * 12 + 9].id,
    themeId: 'farm',
  });
  const matched = runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths);
  return { ...s, citizens: matched.citizens };
}

function settle(s: GameState, treasuryGold: number, palaceGold: number) {
  return settleDailyWageDay({
    citizens: s.citizens, cubes: s.cubes, population: s.population,
    minimumWageGold: 12, taxPolicy: NO_TAX,
    treasury: { gold: treasuryGold, silver: 0 }, palaceGold,
    arrears: { gold: 0, silver: 0 }, dayOfMonth: 1,
  });
}

const s = fixture();

// Empty treasury, empty palace: everything due becomes debt, and the
// statement says so with the settlement's own numbers.
{
  const r = settle(s, 0, 0);
  ok(r.crewDueSilver > 0, 'crew due measured', `${r.crewDueSilver}`);
  ok(r.crewPaidSilver === 0, 'nothing paid from empty purses');
  ok(r.shortfallAddedSilver === r.crewDueSilver,
    'whole crew due became new debt', `${r.shortfallAddedSilver}/${r.crewDueSilver}`);
  ok(r.treasuryBeforeSilver === 0, 'treasury before recorded as 0');
  ok(r.palaceCoverSilver === 0, 'no palace cover recorded');
  ok(r.palaceExhausted === true, 'palace had no cover left');
  ok(r.arrears.gold * 100 + r.arrears.silver === r.shortfallAddedSilver,
    'debt statement matches arrears pool');
}

// Treasury short, palace covers: full pay, cover named, no debt.
{
  const r = settle(s, 1, 1000);
  ok(r.shortfallAddedSilver === 0, 'palace cover leaves no new debt');
  ok(r.crewPaidSilver === r.crewDueSilver, 'crew paid in full with cover',
    `${r.crewPaidSilver}/${r.crewDueSilver}`);
  ok(r.palaceCoverSilver > 0, 'palace cover amount recorded', `${r.palaceCoverSilver}`);
  ok(r.treasuryBeforeSilver === 100, 'treasury before recorded in silver');
  ok(r.palaceExhausted === false, 'palace not exhausted when cover suffices');
}

// Both short: partial pay, remaining debt exact, palace exhausted.
{
  const r = settle(s, 1, 1);
  ok(r.palaceCoverSilver === 100, 'palace gave all it held', `${r.palaceCoverSilver}`);
  ok(r.palaceExhausted === true, 'palace exhausted under shortfall');
  ok(r.crewPaidSilver > 0 && r.crewPaidSilver < r.crewDueSilver,
    'partial crew pay', `${r.crewPaidSilver}/${r.crewDueSilver}`);
  ok(r.crewDueSilver - r.crewPaidSilver === r.shortfallAddedSilver,
    'due minus paid equals debt created',
    `${r.crewDueSilver}-${r.crewPaidSilver} vs ${r.shortfallAddedSilver}`);
}

// Processor record: the player-facing last-payroll record carries the
// statement through a broke month.
{
  let broke = fixture();
  broke = { ...broke, gold: 0, palaceOfPeople: { ...broke.palaceOfPeople, gold: 0 } };
  broke = gameReducer(broke, { type: 'SET_SALARY_SYSTEM', mode: 'daily' });
  const input: MonthlyProcessorInput = {
    cubes: broke.cubes, warehouse: broke.warehouse, prices: broke.prices,
    inflationIndex: broke.inflationIndex, population: broke.population,
    gold: broke.gold, arrears: broke.arrears, citizenWealth: broke.citizenWealth,
    citizens: broke.citizens, nextCitizenId: broke.nextCitizenId,
    totalMonths: broke.totalMonths, officeFaxes: broke.officeFaxes,
    policeRecords: broke.policeRecords, monthlyBusinessTax: broke.monthlyBusinessTax,
    landRequests: broke.landRequests, privateAds: broke.privateAds,
    lastSpentMonth: broke.lastSpentMonth, palaceOfPeople: broke.palaceOfPeople,
    bankTrust: broke.bankTrust, bankLoans: broke.bankLoans,
    peoplesBank: broke.peoplesBank, dailyBought: broke.dailyBought as Record<string, number>,
    dailySold: broke.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: broke.lastBankNetWorthWarnMonth,
    taxPolicy: broke.taxPolicy, decrees: broke.decrees,
    advisorBriefing: broke.advisorBriefing, provinces: broke.provinces,
    camp: broke.camp, provinceEvents: broke.provinceEvents,
    hungerFlag: broke.hungerFlag, isOffline: true,
    eternalRecord: broke.eternalRecord, lastDeathMonth: broke.lastDeathMonth,
    estates: broke.estates, cemetery: broke.cemetery,
    inheritanceTrusts: broke.inheritanceTrusts, chains: broke.chains,
    populationLedger: broke.populationLedger, salarySystem: broke.salarySystem,
    treasurySilver: broke.treasurySilver, minimumWageGold: broke.minimumWageGold,
    day: (broke.totalMonths + 1) * 30 + 1, rng: () => 0.5,
  };
  const mp = runMonthlyProcessor(input);
  const p = mp.lastPayroll;
  ok((p.crewDue ?? 0) > 0, 'record crew due present', JSON.stringify(p));
  ok((p.unpaidDebt ?? 0) > 0, 'record unpaid debt present', JSON.stringify(p));
  ok(p.palaceExhausted === true, 'record palace exhausted', JSON.stringify(p));
  ok((p.treasuryBefore ?? -1) >= 0, 'record treasury before present', JSON.stringify(p));
  ok((p.palaceCover ?? -1) >= 0, 'record palace cover present', JSON.stringify(p));
}

// Player-facing statement in the treasury inspector, plain words.
{
  const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
  ok(inspector.includes('كشف آخر رواتب'), 'inspector shows payroll statement');
  ok(inspector.includes('استحق العمال'), 'statement names due');
  ok(inspector.includes('اتقبض فعلًا'), 'statement names paid');
  ok(inspector.includes('صار دينًا على المملكة'), 'statement names debt');
  ok(inspector.includes('الخزانة قبل الصرف'), 'statement names treasury before');
  ok(inspector.includes('تغطية قصر الشعب'), 'statement names palace cover');
  ok(inspector.includes('ما كانش عند قصر الشعب تغطية متبقية'),
    'statement names exhausted palace');
  ok(inspector.includes('دخل الشهر الماضي المقاس'), 'statement compares measured income');
}

console.log(`v3265-wage-shortfall-reason ${pass}/${pass + fail}`);
if (fail) process.exit(1);
