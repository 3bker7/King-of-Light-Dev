// Noor Al-Shaab — Chain Step 5 soak driver (Phase-3 gate harness).
// Run: bun sandbox-tests/chain5-soak-driver.ts [off|on] [months]
// Drives a seeded genesis through N monthly processors, threading
// the result back exactly as the live reducer does, and prints a
// stable hash of the final state + the learned-priors summary.
// Deliberately imports NOTHING from the wiring, so the identical
// file runs on the pre-wiring base tree: base hash == flag-OFF hash
// is the OFF≡ON (kill-switch) proof; flag-ON must differ AND carry
// learned priors (the anti-inertness proof).
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import type { GameState } from '../src/game/types';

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

const mode = process.argv[2] === 'on' ? 'on' : 'off';
const months = Math.max(1, Math.trunc(Number(process.argv[3] ?? 12)) || 12);
const NOW = 1_700_000_000_000;

let state: GameState = createFreshGameState(
  NOW,
  4242,
  lcg(777),
  mode === 'on' ? true : undefined
);
const rng = lcg(4242);

for (let m = 1; m <= months; m++) {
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
}

let priorsCount = 0;
let priorsCitizens = 0;
let evidenceTotal = 0;
for (const c of state.citizens) {
  const keys = c.priors ? Object.keys(c.priors) : [];
  if (keys.length > 0) priorsCitizens++;
  priorsCount += keys.length;
  for (const k of keys) evidenceTotal += c.priors![k].evidence;
}

const { citizenLearningEnabled: _flag, ...hashable } = state;
const hash = fnv(JSON.stringify(hashable));
console.log(
  JSON.stringify({
    mode,
    months,
    hash,
    totalMonths: state.totalMonths,
    population: state.population,
    gold: state.gold,
    citizenWealth: state.citizenWealth,
    decisionLogSize: state.decisionLog.length,
    priorsCitizens,
    priorsCount,
    evidenceTotal,
  })
);
