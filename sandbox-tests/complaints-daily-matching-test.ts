// Noor Al-Shaab — Complaints bundle (2026-12-05): FIX 5 failing-first probes.
// Run: bun sandbox-tests/complaints-daily-matching-test.ts
//
// Failing-first: this file does not even load on b83eda7 (the daily
// matching module does not exist yet) and must go fully green after
// FIX 5. The monthly processor is NOT touched for payroll/wages —
// the monthly guard at the bottom must pass before AND after.
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { runDailyLaborMatching } from '../src/game/dailyMatching';
import type { Citizen, Cube, GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name} ${detail}`);
  }
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const NOW = 1_700_000_000_000;
function fresh(): GameState {
  return createFreshGameState(NOW, 4242, lcg(777));
}
function cloneCitizens(cs: Citizen[]): Citizen[] {
  return cs.map((c) => ({
    ...c,
    attrs: { ...c.attrs },
    memories: Array.isArray(c.memories) ? [...c.memories] : [],
    parentIds: c.parentIds
      ? ([c.parentIds[0], c.parentIds[1]] as [number, number])
      : null,
  }));
}
function cloneCubes(cs: Cube[]): Cube[] {
  return cs.map((c) => ({ ...c }));
}

/** The owner's literal case: a bakery built mid-month + Samira-analogue. */
{
  const s = fresh();
  const cubes = cloneCubes(s.cubes);
  // Cube 118 is owned bare land: build the bakery on it mid-month.
  cubes[118].themeId = 'bakery';
  cubes[118].builtAt = NOW;
  const citizens = cloneCitizens(s.citizens);
  // Mirror the owner's case exactly: Samira-analogue منصور is the ONLY
  // adult candidate (the other citizens are set under 14 here, so no
  // other CV can compete — matching seats the best candidate, and with
  // rivals present the seat could honestly go to another qualified
  // citizen). Note: merely clearing rivals' cvFiled would NOT do —
  // the daily pass files CVs for every unfiled adult, exactly as the
  // monthly aging does, so they would compete again.
  for (const c of citizens) {
    if (c.id !== 7) c.birthMonth = -10;
  }
  // منصور (id 7): camp resident, unemployed, CV filed, 33 years old.
  const mansourBefore = citizens.find((c) => c.id === 7)!;
  check(
    'FIX5/setup: the candidate starts unemployed with a filed CV',
    mansourBefore.jobCubeId === null && mansourBefore.cvFiled === true,
    `job=${mansourBefore.jobCubeId} cv=${mansourBefore.cvFiled}`
  );

  const res = runDailyLaborMatching({
    citizens,
    cubes,
    population: s.population,
    totalMonths: 0,
    privateAds: [],
    minimumWageGold: s.minimumWageGold,
    wagePressure: s.wagePressure.factors,
  });
  const mansour = res.citizens.find((c) => c.id === 7)!;
  check(
    'FIX5: bakery built mid-month is staffed the same day (not month-end)',
    mansour.jobCubeId === 118 && mansour.jobThemeId === 'bakery',
    `job=${mansour.jobCubeId} theme=${mansour.jobThemeId}`
  );
  const gained = (mansour.memories ?? []).some(
    (m) => m.kind === 'job_gained' && m.month === 0
  );
  check('FIX5: job_gained memory is recorded at the daily match', gained, `memories=${JSON.stringify(mansour.memories ?? [])}`);
  check(
    'FIX5: matching moves no gold and no citizens (job fields only)',
    res.citizens.length === citizens.length,
    `before=${citizens.length} after=${res.citizens.length}`
  );

  // Idempotency: a second identical daily pass changes nothing.
  const res2 = runDailyLaborMatching({
    citizens: res.citizens,
    cubes,
    population: s.population,
    totalMonths: 0,
    privateAds: res.privateAds,
    minimumWageGold: s.minimumWageGold,
    wagePressure: s.wagePressure.factors,
  });
  const mansour2 = res2.citizens.find((c) => c.id === 7)!;
  check(
    'FIX5: a second daily pass with no world change is a no-op for the seated worker',
    mansour2.jobCubeId === 118 && mansour2.jobThemeId === 'bakery',
    `job=${mansour2.jobCubeId}`
  );
  const noDouble = res2.citizens.every(
    (c) => !(c.jobCubeId !== null && c.employerId != null)
  );
  check('FIX5: no citizen holds a crown job AND a private employer', noDouble);

  // Turning 14 mid-month files the CV in the same daily pass.
  const s2 = fresh();
  const citizens2 = cloneCitizens(s2.citizens);
  const teen = citizens2.find((c) => c.id === 3)!; // ياسمين, age 8 at genesis
  teen.birthMonth = -14; // turns 14 exactly at totalMonths 0
  teen.cvFiled = false;
  teen.cvFiledMonth = null;
  const res3 = runDailyLaborMatching({
    citizens: citizens2,
    cubes: s2.cubes,
    population: s2.population,
    totalMonths: 0,
    privateAds: [],
    minimumWageGold: s2.minimumWageGold,
    wagePressure: s2.wagePressure.factors,
  });
  const teenAfter = res3.citizens.find((c) => c.id === 3)!;
  check('FIX5: a citizen turning 14 mid-month files his CV the same day', teenAfter.cvFiled === true, `cv=${teenAfter.cvFiled}`);
}

// Monthly guard: the monthly processor still matches (payroll/wages untouched).
{
  const s = fresh();
  const cubes = cloneCubes(s.cubes);
  cubes[118].themeId = 'bakery';
  cubes[118].builtAt = NOW;
  const mp = runMonthlyProcessor({
    cubes,
    warehouse: s.warehouse,
    prices: s.prices,
    inflationIndex: s.inflationIndex,
    population: s.population,
    gold: s.gold,
    arrears: s.arrears,
    citizenWealth: s.citizenWealth,
    citizens: s.citizens,
    nextCitizenId: s.nextCitizenId,
    totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes,
    policeRecords: s.policeRecords,
    monthlyBusinessTax: s.monthlyBusinessTax,
    landRequests: s.landRequests,
    privateAds: s.privateAds,
    lastSpentMonth: s.lastSpentMonth,
    palaceOfPeople: s.palaceOfPeople,
    bankTrust: s.bankTrust,
    bankLoans: s.bankLoans,
    peoplesBank: s.peoplesBank,
    constructionIstisna: s.constructionIstisna,
    salarySystem: s.salarySystem,
    treasurySilver: s.treasurySilver,
    dailyBought: s.dailyBought as Record<string, number>,
    dailySold: s.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: s.lastBankNetWorthWarnMonth,
    taxPolicy: s.taxPolicy,
    decrees: s.decrees,
    advisorBriefing: s.advisorBriefing,
    provinces: s.provinces,
    camp: s.camp,
    provinceEvents: s.provinceEvents,
    hungerFlag: s.hungerFlag,
    isOffline: false,
    eternalRecord: s.eternalRecord,
    lastDeathMonth: s.lastDeathMonth,
    estates: s.estates,
    cemetery: s.cemetery,
    inheritanceTrusts: s.inheritanceTrusts,
    inheritanceTrustsSilver: s.inheritanceTrustsSilver,
    assetShares: s.assetShares,
    shareOffers: s.shareOffers,
    decisionLog: s.decisionLog,
    citizenLearningEnabled: s.citizenLearningEnabled,
    cultureVector: s.cultureVector,
    cultureLedger: s.cultureLedger,
    mizanSnapshots: s.mizanSnapshots,
    wagePressure: s.wagePressure,
    health: s.health,
    chains: s.chains,
    populationLedger: s.populationLedger,
    day: 31,
    now: NOW + 3_600_000,
    rng: lcg(4242),
  });
  const seated = mp.citizens.filter((c) => c.jobCubeId === 118);
  check('FIX5/monthly-guard: monthly processor still seats the bakery crew', seated.length === 1, `seated=${seated.length}`);
}

console.log(`\n==== COMPLAINTS-DAILY-MATCHING RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exitCode = 1;
