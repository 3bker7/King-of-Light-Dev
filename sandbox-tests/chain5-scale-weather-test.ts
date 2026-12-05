// Noor Al-Shaab — Chain Step 5, NB-056 (E19): the seeded-founding /
// three-weathers scale simulation method (NoorBrain
// tests/noor-brain-self-town.ts + noor-brain-self-weather.ts,
// commits 0014550, ed44bd4).
// ADOPTED the METHOD, not their table or their direction pins:
// the same town under contrasting event mixes, fixed seeds,
// drift measured + reported, never hidden.
//   - The town: 30 kingdoms, fixed genesis seeds (2000..2029),
//     12 months each. AMENDED 2026-12-05 (بيرو's ruling, citizen-life
//     adoption): the original check hard-coded the classic genesis
//     template (30 x 10 = 300 citizens). Citizen-life round 1
//     deliberately replaced that template with SEEDED founding
//     (2–4 households of 1–6, total 6–10 per kingdom), so the town
//     total is now asserted as the sum of the actual founders,
//     each kingdom's founding total inside 6–10.
//   - The weathers: three EVENT MIXES. The fold's only live
//     input in monthly driving is the citizens' monthly memories
//     (mood_opinion records come from computeCitizenMood over
//     this month's memories — monthlyProcessor.ts:1927; the
//     memories are drawn by the month's rng stream). Two levers
//     were MEASURED and found dead before this design was
//     settled, and are recorded here so nobody re-tries them:
//     price level (x0.7 / x1.5, applied to every monthly
//     input) and warehouse food (x0.3 / x3 at genesis) both
//     left log, priors and gold BYTE-IDENTICAL — because the
//     daily spending layer never runs in monthly driving, so
//     citizens never experience a price or a warehouse. The
//     weather that DOES move the events is the monthly rng
//     stream itself (the stream that draws births, illness,
//     prayer, deaths): same town, same genesis seeds, three
//     streams (0 / 777 / 31337). A weather is therefore NAMED
//     by its stream, and the suite REPORTS what each stream's
//     event mix actually was (the memory-kind distribution) —
//     it never claims a mix it did not measure.
//   - The drift quantities, per weather: the town's mean
//     learned-prior weight (start measured from the actual
//     start state — genesis citizens carry NO priors, so the
//     start is 0, not assumed), mean |weight|, mean
//     opinionOfKing, mean wealth, total gold. Direction + size
//     are REPORTED per weather; the suite gates NOTHING on the
//     direction (the direction belongs to the town's lived
//     experience, not to the fold — a town with jobs and houses
//     must be allowed to drift the other way). What IS gated:
//     learning happened, bounds held, every change written,
//     the town is not frozen, the town is still alive in the
//     last month, diversity kept.
//   - The source's direction pins (patience rises in all three
//     weathers) are NOT adopted: that pin was the one-way
//     defect their c961149 later fixed. Our probe already
//     shows the direction is NOT locked here (seed 777 stream 0
//     drifted +3.50 while stream 777 drifted -10.71) — the
//     method's value is the measurement, not the pin.
//   - The one-dimensionality finding (reported, not gated):
//     the town's learning today is ONE context only
//     (king_opinion — the fold's only live input in monthly
//     driving). The top context's share is printed per weather;
//     it is expected to be ~100% until a second decision
//     record kind reaches the fold.
//   - OFF/ON money-neutrality (the soak's property, extended
//     to 30 citizens): 3 kingdoms, stream 0, gold + citizen
//     wealth identical with the flag off and on.
// Run: bun sandbox-tests/chain5-scale-weather-test.ts
// (a simulation battery — ~90s; give it a 240s cap).

import { createFreshGameState } from '../src/game/gameState';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';

const lcg = (s: number) => {
  let x = s >>> 0;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
};
const NOW = 1_700_000_000_000;
const MONTHS = 12;
const KINGDOM_SEEDS = Array.from({ length: 30 }, (_, i) => 2000 + i);
const STREAMS = [0, 777, 31337] as const;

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

function sd(xs: number[]): number {
  if (xs.length === 0) return 0;
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) * (b - m), 0) / xs.length);
}

interface TownResult {
  stream: number;
  foundingCounts: number[];
  startCitizens: number;
  endCitizens: number;
  records: number;
  month12Records: number;
  evidence: number;
  meanWStart: number;
  meanWEnd: number;
  meanAbsWEnd: number;
  meanOpStart: number;
  meanOpEnd: number;
  meanWealthStart: number;
  meanWealthEnd: number;
  goldStart: number;
  goldEnd: number;
  contextsStart: number;
  contextsEnd: number;
  topContextShare: number;
  topContext: string;
  sdAbsW: number;
  sdOp: number;
  memoryKinds: [string, number][];
  boundsOk: boolean;
  writtenOk: boolean;
  unchangedOk: boolean;
}

function driveTown(stream: number, learning: boolean, seeds: number[]): TownResult {
  let records = 0;
  let month12Records = 0;
  let evidence = 0;
  const foundingCounts: number[] = [];
  let startCitizens = 0;
  let endCitizens = 0;
  let wStart = 0;
  let nStart = 0;
  let opStart = 0;
  let wealthStart = 0;
  let goldStart = 0;
  let wEnd = 0;
  let absWEnd = 0;
  let nEnd = 0;
  let opEnd = 0;
  let wealthEnd = 0;
  let goldEnd = 0;
  const ctxStart = new Set<string>();
  const ctxEnd = new Set<string>();
  const perCtxAbs = new Map<string, number>();
  let totAbs = 0;
  const perCitizenAbs: number[] = [];
  const opinions: number[] = [];
  let boundsOk = true;
  let writtenOk = true;
  let unchangedOk = true;
  const memoryKinds = new Map<string, number>();
  for (const seed of seeds) {
    let s: any = createFreshGameState(NOW, seed, lcg(seed ^ 0x5eed), true);
    s = { ...s, citizenLearningEnabled: learning };
    const startPriors = new Map<number, string>();
    for (const c of s.citizens) {
      startPriors.set(c.id, JSON.stringify(c.priors ?? {}));
      for (const k of Object.keys(c.priors ?? {})) ctxStart.add(k);
      for (const e of Object.values(c.priors ?? {} as any)) {
        wStart += (e as any).weight ?? 0;
        nStart++;
      }
      opStart += c.opinionOfKing ?? 0;
      wealthStart += c.wealth ?? 0;
    }
    foundingCounts.push(s.citizens.length);
    startCitizens += s.citizens.length;
    goldStart += s.gold + s.citizens.reduce((a: number, c: any) => a + (c.wealth ?? 0), 0);
    for (let m = 1; m <= MONTHS; m++) {
      const mp: any = runMonthlyProcessor({
        cubes: s.cubes, warehouse: s.warehouse, prices: s.prices,
        inflationIndex: s.inflationIndex, population: s.population, gold: s.gold,
        arrears: s.arrears, citizenWealth: s.citizenWealth, citizens: s.citizens,
        nextCitizenId: s.nextCitizenId, totalMonths: s.totalMonths,
        officeFaxes: s.officeFaxes, policeRecords: s.policeRecords,
        monthlyBusinessTax: s.monthlyBusinessTax, landRequests: s.landRequests,
        privateAds: s.privateAds, lastSpentMonth: s.lastSpentMonth,
        palaceOfPeople: s.palaceOfPeople, bankTrust: s.bankTrust, bankLoans: s.bankLoans,
        peoplesBank: s.peoplesBank, constructionIstisna: s.constructionIstisna,
        salarySystem: s.salarySystem, treasurySilver: s.treasurySilver,
        dailyBought: s.dailyBought, dailySold: s.dailySold,
        lastBankNetWorthWarnMonth: s.lastBankNetWorthWarnMonth, taxPolicy: s.taxPolicy,
        decrees: s.decrees, advisorBriefing: s.advisorBriefing, provinces: s.provinces,
        camp: s.camp, provinceEvents: s.provinceEvents, hungerFlag: s.hungerFlag,
        isOffline: false, eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth,
        estates: s.estates, cemetery: s.cemetery, inheritanceTrusts: s.inheritanceTrusts,
        inheritanceTrustsSilver: s.inheritanceTrustsSilver, assetShares: s.assetShares,
        shareOffers: s.shareOffers, decisionLog: s.decisionLog,
        citizenLearningEnabled: learning, cultureVector: s.cultureVector,
        cultureLedger: s.cultureLedger, mizanSnapshots: s.mizanSnapshots,
        wagePressure: s.wagePressure, health: s.health, chains: s.chains,
        populationLedger: s.populationLedger, day: m * 30 + 1, now: NOW + m * 3_600_000,
        rng: lcg(seed * 1000 + stream + m),
      });
      s = {
        ...s, totalMonths: mp.totalMonths, population: mp.population, cubes: mp.cubes,
        warehouse: mp.warehouse, gold: mp.gold, arrears: mp.arrears,
        citizenWealth: mp.citizenWealth, citizens: mp.citizens,
        nextCitizenId: mp.nextCitizenId, officeFaxes: mp.officeFaxes,
        policeRecords: mp.policeRecords, lastMonthStats: mp.lastMonthStats,
        monthlyBusinessTax: mp.monthlyBusinessTax, landRequests: mp.landRequests,
        privateAds: mp.privateAds, lastSpentMonth: mp.lastSpentMonth,
        palaceOfPeople: mp.palaceOfPeople, bankTrust: mp.bankTrust, bankLoans: mp.bankLoans,
        peoplesBank: mp.peoplesBank, constructionIstisna: mp.constructionIstisna,
        salarySystem: mp.salarySystem, treasurySilver: mp.treasurySilver,
        advisorBriefing: mp.advisorBriefing, decrees: mp.decrees, provinces: mp.provinces,
        camp: mp.camp, provinceEvents: mp.provinceEvents, eternalRecord: mp.eternalRecord,
        lastDeathMonth: mp.lastDeathMonth, estates: mp.estates, cemetery: mp.cemetery,
        inheritanceTrusts: mp.inheritanceTrusts,
        inheritanceTrustsSilver: mp.inheritanceTrustsSilver, assetShares: mp.assetShares,
        shareOffers: mp.shareOffers, decisionLog: mp.decisionLog,
        cultureVector: mp.cultureVector, cultureLedger: mp.cultureLedger,
        mizanSnapshots: mp.mizanSnapshots,
      };
    }
    records += s.decisionLog.length;
    month12Records += s.decisionLog.filter((r: any) => r.month === s.totalMonths).length;
    const byCitizen = new Map<number, number>();
    for (const r of s.decisionLog) byCitizen.set(r.citizenId, (byCitizen.get(r.citizenId) ?? 0) + 1);
    for (const c of s.citizens) {
      const priors = c.priors ?? {};
      const keys = Object.keys(priors);
      let absSum = 0;
      for (const [k, e] of Object.entries(priors as any)) {
        ctxEnd.add(k);
        const w = (e as any).weight ?? 0;
        if (w < -100 || w > 100) boundsOk = false;
        wEnd += w;
        absWEnd += Math.abs(w);
        absSum += Math.abs(w);
        totAbs += Math.abs(w);
        perCtxAbs.set(k, (perCtxAbs.get(k) ?? 0) + Math.abs(w));
        evidence += (e as any).evidence ?? 0;
        nEnd++;
      }
      perCitizenAbs.push(keys.length ? absSum / keys.length : 0);
      opinions.push(c.opinionOfKing ?? 0);
      if ((c.opinionOfKing ?? 0) < -100 || (c.opinionOfKing ?? 0) > 100) boundsOk = false;
      opEnd += c.opinionOfKing ?? 0;
      wealthEnd += c.wealth ?? 0;
      for (const mem of c.memories) memoryKinds.set(mem.kind, (memoryKinds.get(mem.kind) ?? 0) + 1);
      if (keys.length > 0 && !((byCitizen.get(c.id) ?? 0) > 0)) writtenOk = false;
      if (!((byCitizen.get(c.id) ?? 0) > 0)) {
        const start = startPriors.get(c.id);
        if (start !== undefined && JSON.stringify(priors) !== start) unchangedOk = false;
      }
    }
    endCitizens += s.citizens.length;
    goldEnd += s.gold + s.citizens.reduce((a: number, c: any) => a + (c.wealth ?? 0), 0);
  }
  const top = [...perCtxAbs.entries()].sort((a, b) => b[1] - a[1])[0];
  return {
    stream, foundingCounts, startCitizens, endCitizens, records, month12Records, evidence,
    meanWStart: nStart ? wStart / nStart : 0,
    meanWEnd: nEnd ? wEnd / nEnd : 0,
    meanAbsWEnd: nEnd ? absWEnd / nEnd : 0,
    meanOpStart: startCitizens ? opStart / startCitizens : 0,
    meanOpEnd: endCitizens ? opEnd / endCitizens : 0,
    meanWealthStart: startCitizens ? wealthStart / startCitizens : 0,
    meanWealthEnd: endCitizens ? wealthEnd / endCitizens : 0,
    goldStart, goldEnd,
    contextsStart: ctxStart.size, contextsEnd: ctxEnd.size,
    topContextShare: totAbs ? (top ? top[1] / totAbs : 0) : 0,
    topContext: top ? top[0] : '(none)',
    sdAbsW: sd(perCitizenAbs), sdOp: sd(opinions),
    memoryKinds: [...memoryKinds.entries()].sort((a, b) => b[1] - a[1]),
    boundsOk, writtenOk, unchangedOk,
  };
}

const t0 = Date.now();
const towns = STREAMS.map((stream) => driveTown(stream, true, KINGDOM_SEEDS));
console.log(`\nNB-056 scale town: ${KINGDOM_SEEDS.length} kingdoms, seeded founding (${towns[0].foundingCounts.join('+')} = ${towns[0].startCitizens} citizens), ${MONTHS} months, ${STREAMS.length} weathers (${((Date.now() - t0) / 1000).toFixed(1)}s)`);

// AMENDED 2026-12-05 (بيرو's ruling): was «the town is 300 citizens
// (30 kingdoms x 10)» — the classic-template expectation citizen-life
// round 1 replaced. The seeded-founding law: every kingdom is founded
// on 6–10 citizens (2–4 households of 1–6) and the town total is the
// sum of the actual founders.
check('NB-056: every kingdom is founded on 6–10 citizens and the town is the sum of the actual founders (seeded-founding law)',
  towns.every((t) => t.foundingCounts.length === KINGDOM_SEEDS.length && t.foundingCounts.every((n) => n >= 6 && n <= 10) && t.startCitizens === t.foundingCounts.reduce((a, b) => a + b, 0)),
  `founding: ${towns.map((t) => t.foundingCounts.join(',')).join(' | ')}`);
for (const t of towns) {
  console.log(
    `  weather stream ${t.stream}: citizens ${t.startCitizens} -> ${t.endCitizens} | records ${t.records} (month 12: ${t.month12Records}) | evidence ${t.evidence} | ` +
      `meanW ${t.meanWStart.toFixed(2)} -> ${t.meanWEnd.toFixed(2)} (drift ${(t.meanWEnd - t.meanWStart >= 0 ? '+' : '')}${(t.meanWEnd - t.meanWStart).toFixed(2)}) | ` +
      `mean|W| ${t.meanAbsWEnd.toFixed(2)} | meanOp ${t.meanOpStart.toFixed(1)} -> ${t.meanOpEnd.toFixed(1)} | ` +
      `meanWealth ${t.meanWealthStart.toFixed(1)} -> ${t.meanWealthEnd.toFixed(1)} | gold ${t.goldStart} -> ${t.goldEnd} | ` +
      `contexts ${t.contextsStart} -> ${t.contextsEnd} (top ${t.topContext} ${(100 * t.topContextShare).toFixed(0)}%) | ` +
      `events ${JSON.stringify(t.memoryKinds)}`,
  );
  check(`NB-056: weather ${t.stream} — the log grew (decisions happened)`, t.records > 0, `records ${t.records}`);
  check(`NB-056: weather ${t.stream} — learning happened (evidence > 0)`, t.evidence > 0, `evidence ${t.evidence}`);
  check(`NB-056: weather ${t.stream} — the town is not frozen (some prior weight moved)`, t.meanAbsWEnd > 0, `mean|W| ${t.meanAbsWEnd}`);
  check(`NB-056: weather ${t.stream} — bounds held (weights and opinions inside their ranges)`, t.boundsOk);
  check(`NB-056: weather ${t.stream} — every change written (a citizen with a prior has a decision record)`, t.writtenOk);
  check(`NB-056: weather ${t.stream} — a citizen with no records is unchanged (his priors are his start priors)`, t.unchangedOk);
  check(`NB-056: weather ${t.stream} — contexts never shrink (learning adds, never deletes)`, t.contextsEnd >= t.contextsStart, `${t.contextsStart} -> ${t.contextsEnd}`);
  check(`NB-056: weather ${t.stream} — the town is still alive in the last month (month-12 records > 0)`, t.month12Records > 0, `month 12: ${t.month12Records}`);
  check(`NB-056: weather ${t.stream} — diversity kept (citizens learned differently; opinions differ)`, t.sdAbsW > 0 && t.sdOp > 0, `sd|W| ${t.sdAbsW.toFixed(2)} sdOp ${t.sdOp.toFixed(2)}`);
}
// The drift itself is REPORTED above, per weather, direction +
// size — it is never hidden and never gated here. The one
// honest summary: the three weathers' drifts.
const drifts = towns.map((t) => t.meanWEnd - t.meanWStart);
console.log(`  DRIFT per weather (mean prior weight): ${towns.map((t, i) => `stream ${t.stream} ${drifts[i] >= 0 ? '+' : ''}${drifts[i].toFixed(2)}`).join(' | ')} — biggest |drift| ${Math.max(...drifts.map(Math.abs)).toFixed(2)}`);

// OFF/ON money-neutrality at scale (the soak's property, 30
// citizens): the learning layer never touches money.
const offTown = driveTown(0, false, KINGDOM_SEEDS.slice(0, 3));
const onTown = driveTown(0, true, KINGDOM_SEEDS.slice(0, 3));
check(
  'NB-056: OFF vs ON — gold + citizen wealth identical (the learning layer is money-neutral at scale)',
  offTown.goldEnd === onTown.goldEnd && offTown.meanWealthEnd === onTown.meanWealthEnd,
  `OFF gold ${offTown.goldEnd} wealth ${offTown.meanWealthEnd.toFixed(1)} | ON gold ${onTown.goldEnd} wealth ${onTown.meanWealthEnd.toFixed(1)}`,
);
check(
  'NB-056: OFF vs ON — the flag OFF learns nothing (no priors, no evidence)',
  onTown.evidence > 0 && offTown.evidence === 0,
  `OFF evidence ${offTown.evidence} | ON evidence ${onTown.evidence}`,
);

console.log(`\n==== NB-056 SCALE WEATHER RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
