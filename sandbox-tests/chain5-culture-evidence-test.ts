// Noor Al-Shaab — Chain Step 5, E22: culture evidence at REAL
// movement sites (CREW-LOG §0.4.3, second half). Run:
//   bun sandbox-tests/chain5-culture-evidence-test.ts
//
// The town pattern is NB-056's (the scale suite): 30 genesis
// kingdoms (seeds 2000..2029) driven 12 months each through the
// REAL monthly processor — a single kingdom is too small to
// guarantee movement in 12 months (measured: the soak kingdom
// has zero births/deaths/arrivals/emigrations in its first
// year), the town is not.
//
// Proves:
//  - With the learning flag ON, every kingdom-month's culture-
//    ledger growth equals EXACTLY that month's real movement
//    events as the processor itself names them (populationLedger
//    causes: births + deaths + arrivals + emigrated) — one
//    evidence unit per event, recorded at the site where the
//    counts become final, never from a timer.
//  - The two currents carry the right signs: the renewal dim's
//    entries sum to births − deaths and the attraction dim's to
//    arrivals − emigrated, per month and cumulatively; no other
//    dim is ever written by the movement wiring.
//  - The vector stays a pure cache of the ledger:
//    rebuildCultureFromEvidence(ledger) deep-equals the vector.
//  - Flag OFF: nothing is recorded anywhere in the town (ledgers
//    + vectors stay at genesis-empty) — the OFF month is the
//    pre-wiring month.
//  - Calibration (hook 5): with setLearningEnabled(false) the
//    hook no-ops even on flag-ON months — nothing is recorded.
//  - The processor never READS the vector: no cultureValue call
//    exists in monthlyProcessor.ts (descriptive only, hook 3).
import { readFileSync } from 'node:fs';
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import {
  cultureValue,
  rebuildCultureFromEvidence,
  setLearningEnabled,
} from '../src/game/priors';
import type {
  CultureEvidenceEntry,
  GameState,
} from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, extra?: string): void {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name}${extra ? ` — ${extra}` : ''}`);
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

interface MonthRecord {
  month: number;
  causes: { births: number; arrivals: number; deaths: number; emigrated: number };
  entries: CultureEvidenceEntry[];
}

// Drive ONE genesis kingdom through N monthly processors,
// threading the result back exactly as the live reducer does
// (the soak driver's pattern).
function driveKingdom(
  seed: number,
  months: number,
  learning: boolean | undefined
): { state: GameState; perMonth: MonthRecord[] } {
  let state: GameState = createFreshGameState(NOW, seed, lcg(seed ^ 0x5eed), learning);
  const perMonth: MonthRecord[] = [];
  for (let m = 1; m <= months; m++) {
    const ledgerBefore = state.cultureLedger.entries.length;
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
      rng: lcg(seed * 1000 + m),
    });
    // The ledger omits zero-cause months entirely
    // (recordPopulationCauses returns it unchanged), so this
    // month's causes are the entry FOR this month, or zeros.
    const entry = mp.populationLedger.find((e) => e.month === mp.totalMonths);
    const causes = entry ?? { births: 0, arrivals: 0, deaths: 0, emigrated: 0 };
    perMonth.push({
      month: mp.totalMonths,
      causes: {
        births: causes.births,
        arrivals: causes.arrivals,
        deaths: causes.deaths,
        emigrated: causes.emigrated,
      },
      entries: mp.cultureLedger.entries.slice(ledgerBefore),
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
  return { state, perMonth };
}

const SEEDS = Array.from({ length: 30 }, (_, i) => 2000 + i);
const MONTHS = 12;

// ── Flag ON: the per-kingdom-month identity across the town ────
let totalEvents = 0;
let identityOk = true;
let renewalOk = true;
let attractionOk = true;
let dimsOk = true;
let monthStampOk = true;
let cacheOk = true;
let zeroMonths = 0;
let kingdomMonths = 0;
let onStates: GameState[] = [];
for (const seed of SEEDS) {
  const { state, perMonth } = driveKingdom(seed, MONTHS, true);
  onStates.push(state);
  for (const pm of perMonth) {
    kingdomMonths++;
    const total =
      pm.causes.births + pm.causes.deaths + pm.causes.arrivals + pm.causes.emigrated;
    totalEvents += total;
    if (total === 0) zeroMonths++;
    // S12 extended the identity: the same site also records
    // hospitality (+1 per arrival) and homeAttachment (−1 per
    // emigration) from his 13-dim vocabulary.
    if (pm.entries.length !== total + pm.causes.arrivals + pm.causes.emigrated) identityOk = false;
    const renewal = pm.entries.filter((e) => e.dim === 'renewal');
    const attraction = pm.entries.filter((e) => e.dim === 'attraction');
    const hospitality = pm.entries.filter((e) => e.dim === 'hospitality');
    const homeAttachment = pm.entries.filter((e) => e.dim === 'homeAttachment');
    if (renewal.length + attraction.length + hospitality.length + homeAttachment.length !== pm.entries.length) dimsOk = false;
    if (hospitality.length !== pm.causes.arrivals || hospitality.some((e) => e.delta !== 1)) dimsOk = false;
    if (homeAttachment.length !== pm.causes.emigrated || homeAttachment.some((e) => e.delta !== -1)) dimsOk = false;
    if (
      renewal.reduce((a, e) => a + e.delta, 0) !== pm.causes.births - pm.causes.deaths ||
      renewal.length !== pm.causes.births + pm.causes.deaths
    )
      renewalOk = false;
    if (
      attraction.reduce((a, e) => a + e.delta, 0) !==
        pm.causes.arrivals - pm.causes.emigrated ||
      attraction.length !== pm.causes.arrivals + pm.causes.emigrated
    )
      attractionOk = false;
    if (pm.entries.some((e) => e.month !== pm.month)) monthStampOk = false;
  }
  const rebuilt = rebuildCultureFromEvidence(state.cultureLedger);
  if (JSON.stringify(rebuilt) !== JSON.stringify(state.cultureVector)) cacheOk = false;
}
check(
  'ON: the town drive really had movement events (suite is not vacuous)',
  totalEvents > 0,
  `totalEvents=${totalEvents} over ${kingdomMonths} kingdom-months`
);
check(
  'ON: every kingdom-month, ledger growth == that month\u2019s named movement events',
  identityOk
);
check('ON: renewal entries are exactly births (+1) and deaths (−1)', renewalOk);
check(
  'ON: attraction entries are exactly arrivals (+1) and emigrations (−1)',
  attractionOk
);
check('ON: the movement wiring writes no dim but renewal/attraction + S12 hospitality/homeAttachment', dimsOk);
check('ON: every entry is stamped with the month it happened', monthStampOk);
check(
  'ON: the vector is a pure cache — rebuild from ledger == live vector (all 30 kingdoms)',
  cacheOk
);
const withRenewal = onStates.filter((s) => (s.cultureVector['renewal']?.evidence ?? 0) > 0);
check(
  'ON: cultureValue(renewal) is the mean of the real renewal current where evidence exists',
  withRenewal.length > 0 &&
    withRenewal.every((s) => {
      const d = s.cultureVector['renewal'];
      return Math.abs(cultureValue(s.cultureVector, 'renewal') - d.sum / d.evidence) < 1e-9;
    }),
  `kingdoms with renewal evidence: ${withRenewal.length}/30`
);
console.log(
  `  [info] zero-movement kingdom-months: ${zeroMonths}/${kingdomMonths} (a zero month grows the ledger by zero — the identity above covers each one)`
);
onStates = [];

// ── Flag OFF: nothing recorded anywhere in the town ────────────
let offEvents = 0;
let offClean = true;
for (const seed of SEEDS) {
  const { state, perMonth } = driveKingdom(seed, MONTHS, undefined);
  for (const pm of perMonth)
    offEvents += pm.causes.births + pm.causes.deaths + pm.causes.arrivals + pm.causes.emigrated;
  if (
    state.cultureLedger.entries.length !== 0 ||
    Object.keys(state.cultureLedger.checkpoint).length !== 0 ||
    Object.keys(state.cultureVector).length !== 0
  )
    offClean = false;
}
check(
  'OFF: the town drive really had movement events (not a vacuous OFF)',
  offEvents > 0,
  `offEvents=${offEvents}`
);
check(
  'OFF: culture ledgers + vectors stay genesis-empty across the whole town',
  offClean
);

// ── Calibration: hook 5 no-op beats the flag ────────────────────
setLearningEnabled(false);
try {
  let calClean = true;
  for (const seed of SEEDS.slice(0, 3)) {
    const { state } = driveKingdom(seed, 3, true);
    if (
      state.cultureLedger.entries.length !== 0 ||
      Object.keys(state.cultureVector).length !== 0
    )
      calClean = false;
  }
  check(
    'calibration OFF (setLearningEnabled(false)): flag-ON months record nothing',
    calClean
  );
} finally {
  setLearningEnabled(true);
}

// ── Descriptive only: the processor never reads the vector ─────
const mpSource = readFileSync(
  new URL('../src/game/monthlyProcessor.ts', import.meta.url),
  'utf8'
);
check(
  'fs: monthlyProcessor.ts contains no cultureValue read (descriptive only)',
  !mpSource.includes('cultureValue(')
);
check(
  'fs: monthlyProcessor.ts has exactly one recordCultureEvidence call site',
  mpSource.split('recordCultureEvidence(').length - 1 === 1
);

console.log(`\n==== E22 CULTURE EVIDENCE RESULT: ${pass} passed, ${fail} failed ====`);
process.exit(fail > 0 ? 1 : 0);
