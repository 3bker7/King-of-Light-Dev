// Noor Al-Shaab — the honest poverty counter, six seeds, N months.
// Run: npx tsx sandbox-tests/chain5-poverty-honest.ts [months] [seed,seed,...]
//
// WHAT THIS MEASURES, and why each piece is the game's own number:
//  - WHO: every adult citizen (18+), the same adult test the brain adapter uses.
//  - MONEY IN HAND: his gold plus his held silver fraction (Citizen.wealth,
//    Citizen.wageSilver). A crown wage that was never paid appears here as
//    nothing, so the "wages paid only" rule is applied where it is exact,
//    by construction, not by a convention in the counter.
//  - A MONTH OF LIVING: the game's own living-cost index, computeFoodUnitCost
//    (spending.ts) — about 2 gold a person a month at index 100.
//  - THE LINE: the game's own poverty line, povertyLine (kingdomAdvisory.ts):
//    the larger of one month of living and 60% of the kingdom's median
//    monthly income, the at-risk-of-poverty convention.
//  - MEDIAN INCOME: the median over adults of money that actually ARRIVED in
//    his purse during the month (purse value after minus before, floored at
//    zero). That is money in hand, not money promised; it is net of what he
//    spent inside the month, which is stated as a limit, not hidden.
//
// The month path is the project's own gate harness path (chain5-soak-driver):
// a seeded genesis, one monthly processor per month, the result threaded back
// exactly as the live reducer does. No player acts; the kingdom is whatever
// its own mechanisms make of it.
//
// Nothing is tuned. Every number printed is what the run produced, including
// a village too small to carry a percentage.
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { computeFoodUnitCost } from '../src/game/spending';
import { povertyLine } from '../src/game/kingdomAdvisory';
import { ageYears } from '../src/game/citizens';
import type { GameState } from '../src/game/types';

const NOW = 1_700_000_000_000;
const ADULT_YEARS = 18;

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fnv(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Purse value in silver: gold x 100 + held silver fraction. */
const purseSilver = (c: { wealth: number; wageSilver?: number }): number =>
  Math.max(0, Math.round(c.wealth * 100)) + Math.max(0, Math.min(99, Math.round(c.wageSilver ?? 0)));

const median = (xs: number[]): number => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};

function advanceMonth(state: GameState, m: number, rng: () => number): GameState {
  const mp = runMonthlyProcessor({
    cubes: state.cubes,
    warehouse: state.warehouse,
    prices: state.prices,
    inflationIndex: state.inflationIndex,
    population: state.population,
    gold: state.gold,
    arrears: state.arrears,
    citizenWealth: state.citizenWealth,
    citizens: state.citizens,
    nextCitizenId: state.nextCitizenId,
    totalMonths: state.totalMonths,
    officeFaxes: state.officeFaxes,
    policeRecords: state.policeRecords,
    monthlyBusinessTax: state.monthlyBusinessTax,
    landRequests: state.landRequests,
    privateAds: state.privateAds,
    lastSpentMonth: state.lastSpentMonth,
    palaceOfPeople: state.palaceOfPeople,
    bankTrust: state.bankTrust,
    bankLoans: state.bankLoans,
    peoplesBank: state.peoplesBank,
    constructionIstisna: state.constructionIstisna,
    salarySystem: state.salarySystem,
    treasurySilver: state.treasurySilver,
    dailyBought: state.dailyBought as Record<string, number>,
    dailySold: state.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: state.lastBankNetWorthWarnMonth,
    taxPolicy: state.taxPolicy,
    decrees: state.decrees,
    advisorBriefing: state.advisorBriefing,
    provinces: state.provinces,
    camp: state.camp,
    provinceEvents: state.provinceEvents,
    hungerFlag: state.hungerFlag,
    isOffline: false,
    eternalRecord: state.eternalRecord,
    lastDeathMonth: state.lastDeathMonth,
    estates: state.estates,
    cemetery: state.cemetery,
    inheritanceTrusts: state.inheritanceTrusts,
    inheritanceTrustsSilver: state.inheritanceTrustsSilver,
    assetShares: state.assetShares,
    shareOffers: state.shareOffers,
    decisionLog: state.decisionLog,
    citizenLearningEnabled: state.citizenLearningEnabled,
    cultureVector: state.cultureVector,
    cultureLedger: state.cultureLedger,
    mizanSnapshots: state.mizanSnapshots,
    wagePressure: state.wagePressure,
    health: state.health,
    chains: state.chains,
    populationLedger: state.populationLedger,
    day: m * 30 + 1,
    now: NOW + m * 3_600_000,
    rng,
  });
  state = {
    ...state,
    totalMonths: mp.totalMonths,
    population: mp.population,
    cubes: mp.cubes,
    warehouse: mp.warehouse,
    gold: mp.gold,
    arrears: mp.arrears,
    citizenWealth: mp.citizenWealth,
    citizens: mp.citizens,
    nextCitizenId: mp.nextCitizenId,
    officeFaxes: mp.officeFaxes,
    policeRecords: mp.policeRecords,
    lastMonthStats: mp.lastMonthStats,
    monthlyBusinessTax: mp.monthlyBusinessTax,
    landRequests: mp.landRequests,
    privateAds: mp.privateAds,
    lastSpentMonth: mp.lastSpentMonth,
    palaceOfPeople: mp.palaceOfPeople,
    bankTrust: mp.bankTrust,
    bankLoans: mp.bankLoans,
    peoplesBank: mp.peoplesBank,
    constructionIstisna: mp.constructionIstisna,
    salarySystem: mp.salarySystem,
    treasurySilver: mp.treasurySilver,
    advisorBriefing: mp.advisorBriefing,
    decrees: mp.decrees,
    provinces: mp.provinces,
    camp: mp.camp,
    provinceEvents: mp.provinceEvents,
    eternalRecord: mp.eternalRecord,
    lastDeathMonth: mp.lastDeathMonth,
    estates: mp.estates,
    cemetery: mp.cemetery,
    inheritanceTrusts: mp.inheritanceTrusts,
    inheritanceTrustsSilver: mp.inheritanceTrustsSilver,
    assetShares: mp.assetShares,
    shareOffers: mp.shareOffers,
    decisionLog: mp.decisionLog,
    cultureVector: mp.cultureVector,
    cultureLedger: mp.cultureLedger,
    mizanSnapshots: mp.mizanSnapshots,
    wagePressure: mp.wagePressure,
    health: mp.health,
    chains: mp.chains,
    populationLedger: mp.populationLedger,
  };
  return state;
}

// ------------------------------------------------------------------ the run

const argMonths = Math.max(1, Math.trunc(Number(process.argv[2] ?? 36)) || 36);
const seeds = (process.argv[3] ?? '4242,777,13,17,5,20261205')
  .split(',')
  .map((x) => Math.trunc(Number(x)))
  .filter((x) => Number.isFinite(x) && x > 0);

const summary: Array<Record<string, unknown>> = [];

for (const seed of seeds) {
  const genesisSeed = seed;
  let state: GameState = createFreshGameState(NOW, genesisSeed, lcg(genesisSeed * 7 + 1));
  const rng = lcg(genesisSeed);
  const rows: Array<Record<string, number>> = [];

  for (let m = 1; m <= argMonths; m++) {
    const before = new Map<number, number>();
    for (const c of state.citizens) before.set(c.id, purseSilver(c));
    const adultsBefore = state.citizens.filter((c) => ageYears(c, state) >= ADULT_YEARS);

    state = advanceMonth(state, m, rng);

    // Money that actually arrived this month, per adult still present.
    const incomes: number[] = [];
    const hands: number[] = [];
    let poor = 0;
    let counted = 0;
    for (const c of state.citizens) {
      if (ageYears(c, state) < ADULT_YEARS) continue;
      const prev = before.get(c.id);
      const now = purseSilver(c);
      const arrived = prev === undefined ? 0 : Math.max(0, now - prev);
      incomes.push(arrived / 100);
      hands.push(now / 100);
      counted++;
    }
    const medIncome = median(incomes);
    const living = computeFoodUnitCost(state.inflationIndex);
    for (const h of hands) {
      const line = povertyLine(living, medIncome);
      if (h < line) poor++;
    }
    rows.push({
      month: m,
      adults: counted,
      poor,
      sharePct: counted > 0 ? Math.round((poor / counted) * 1000) / 10 : 0,
      medianIncomeGold: Math.round(medIncome * 100) / 100,
      lineGold: Math.round(povertyLine(living, medIncome) * 100) / 100,
      livingGold: living,
      population: state.population,
      treasuryGold: Math.round(state.gold * 100) / 100,
      arrearsGold: Math.round(state.arrears * 100) / 100,
      payrollDue: state.lastPayroll?.due ?? 0,
      payrollPaid: state.lastPayroll?.paid ?? 0,
      citizensWithMoney: hands.filter((h) => h > 0).length,
    });
  }

  const tailRows = rows.slice(-6);
  const settled = tailRows.reduce((a, r) => a + r.sharePct, 0) / Math.max(1, tailRows.length);
  for (const r of rows) {
    console.log(`seed ${seed} month ${String(r.month).padStart(2)} adults ${r.adults} poor ${r.poor} share ${r.sharePct}% line ${r.lineGold} medianIncome ${r.medianIncomeGold} living ${r.livingGold} pop ${r.population} treasury ${r.treasuryGold} arrears ${r.arrearsGold} payroll ${r.payrollPaid}/${r.payrollDue} withMoney ${r.citizensWithMoney}`);
  }
  const last = rows[rows.length - 1];
  console.log(`seed ${seed} SETTLED ${Math.round(settled * 10) / 10}% (mean of last ${tailRows.length} months) adults ${last.adults} poor ${last.poor} population ${last.population}`);
  summary.push({
    seed,
    settledPct: Math.round(settled * 10) / 10,
    lastMonthPct: last.sharePct,
    adults: last.adults,
    poor: last.poor,
    population: last.population,
    finalHash: fnv(JSON.stringify(state)),
  });
}

console.log('SUMMARY ' + JSON.stringify(summary));
const inBand = summary.filter((s) => (s.settledPct as number) >= 66 && (s.settledPct as number) <= 72).length;
console.log(`SEEDS IN BAND 66-72: ${inBand} of ${summary.length}`);
