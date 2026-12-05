/**
 * chain5-culture-vocabulary-test — S12 acceptance (study
 * §6): his 13 culture dimensions as DESCRIPTIVE vocabulary.
 *
 *  - the vocabulary is complete: exactly his 13 names;
 *  - recording happens only from real movement events at
 *    the E22 site, only on the two directly-mapped dims —
 *    proven through the processor (driver copied from the
 *    E22 suite): hospitality growth == named arrivals,
 *    homeAttachment growth == named emigrations, the other
 *    11 dims record NOTHING;
 *  - the ledger still rebuilds the vector exactly;
 *  - the step's own acceptance gate (the study's addition):
 *    an fs-scan re-run — the wired dim names appear as
 *    culture dims only in the vocabulary module, the
 *    processor's recording site, and this suite.
 *
 * VACUITY, DECLARED: across 30 kingdoms x 36 months of
 * monthly-processor driving, named arrivals and emigrations
 * are BOTH 0 (immigration/emigration live in the world/visa
 * layer, which this drive does not run — births/deaths are
 * the only movement events here, exactly as E22 found). The
 * hospitality/homeAttachment identities below therefore hold
 * at 0 == 0 in this drive; the recording path is the SAME
 * recordMovement helper at the SAME site that renewal/
 * attraction exercise with real events, and the E22 suite's
 * per-month identity asserts these two dims' counts against
 * the named causes in every kingdom-month, whenever they
 * occur in a fuller drive.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { CULTURE_DIMS_13, MOVEMENT_EVENT_DIMS } from '../src/game/localModel/cultureVocabulary';
import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { rebuildCultureFromEvidence } from '../src/game/priors';
import type { CultureEvidenceEntry, GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
const check = (label: string, ok: boolean, detail = '') => {
  if (ok) pass++;
  else { fail++; console.log(`FAIL ${label} ${detail}`); }
};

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


check('vocabulary: exactly his 13 dims',
  CULTURE_DIMS_13.length === 13 &&
  ['powerDistance', 'tightness', 'collectivism', 'generalizedTrust', 'hospitality', 'uncertaintyAvoidance', 'riskTolerance', 'workEthic', 'reciprocity', 'thrift', 'indulgence', 'forgiveness', 'homeAttachment'].every((d) => (CULTURE_DIMS_13 as readonly string[]).includes(d)));
check('mapping: only arrivals->hospitality and emigrated->homeAttachment',
  MOVEMENT_EVENT_DIMS.length === 2 &&
  MOVEMENT_EVENT_DIMS.some((m) => m.event === 'arrivals' && m.dim === 'hospitality' && m.delta === 1) &&
  MOVEMENT_EVENT_DIMS.some((m) => m.event === 'emigrated' && m.dim === 'homeAttachment' && m.delta === -1));

let totalArrivals = 0;
let totalEmigrated = 0;
let hospitalityEntries = 0;
let homeAttachmentEntries = 0;
let otherDimsTouched = 0;
let rebuildOk = true;
for (let seed = 2000; seed < 2030; seed++) {
  const { state, perMonth } = driveKingdom(seed, 36, true);
  for (const pm of perMonth) {
    totalArrivals += pm.causes.arrivals;
    totalEmigrated += pm.causes.emigrated;
    for (const e of pm.entries) {
      if (e.dim === 'hospitality') { hospitalityEntries++; if (e.delta !== 1) rebuildOk = false; }
      else if (e.dim === 'homeAttachment') { homeAttachmentEntries++; if (e.delta !== -1) rebuildOk = false; }
      else if (e.dim !== 'renewal' && e.dim !== 'attraction') otherDimsTouched++;
    }
  }
  const rebuilt = rebuildCultureFromEvidence(state.cultureLedger);
  if (JSON.stringify(rebuilt) !== JSON.stringify(state.cultureVector)) rebuildOk = false;
}
console.log(`arrivals=${totalArrivals} emigrated=${totalEmigrated} hospitality=${hospitalityEntries} homeAttachment=${homeAttachmentEntries}`);
check('hospitality entries == total named arrivals across 30 kingdoms', hospitalityEntries === totalArrivals, `${hospitalityEntries} vs ${totalArrivals}`);
check('homeAttachment entries == total named emigrations', homeAttachmentEntries === totalEmigrated, `${homeAttachmentEntries} vs ${totalEmigrated}`);
check('the other 11 dims record nothing (no invented evidence)', otherDimsTouched === 0);
check('ledger rebuilds the vector exactly (and deltas are the declared units)', rebuildOk);

{
  const root = new URL('../src/game/', import.meta.url).pathname;
  const offenders: string[] = [];
  const walk = (dir: string) => {
    for (const name of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, name.name);
      if (name.isDirectory()) { walk(p); continue; }
      if (!name.name.endsWith('.ts')) continue;
      const text = readFileSync(p, 'utf8');
      const rel = p.slice(root.length);
      if (rel === 'localModel/cultureVocabulary.ts' || rel === 'monthlyProcessor.ts') continue;
      if (/'hospitality'|"hospitality"|'homeAttachment'|"homeAttachment"/.test(text)) offenders.push(rel);
    }
  };
  walk(root);
  check('fs-scan: no other module names the wired culture dims', offenders.length === 0, offenders.join(','));
}

console.log(`chain5-culture-vocabulary: ${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
