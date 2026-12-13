// Economy certification (احمد, 2026-12-09): sequential measurement,
// no parallel runs (CPU contention skewed earlier batteries).
//
// Full gate (default): 6 seeds x 4 ruling patterns x 36 months using
// the existing offline harness (fresh kingdom + sea/farm/well/house,
// one 30-day offline step per month, serialize/hydrate each month —
// the family-test/class-test pattern — but with placements that
// actually land: the old harness silently lost its well (no stone)
// and house (placed on the palace cube), so this harness buys the
// materials first, uses lawful positions, and ASSERTS every build
// landed), plus one full reproducibility
// rerun and one resume-from-serialized-save rerun of the first cell.
//   bun tests/economy-certification-test.ts
// Quick preventive run (monopoly/repro/resume logic only):
//   CERT_MONTHS=6 CERT_SEEDS=4242 CERT_PATTERNS=inclusive,extractive \
//     bun tests/economy-certification-test.ts
//
// Owner rules gated here — and ONLY these (no fixed balance value,
// no poverty/employment target band is invented):
//  - character goods START at 1..20 silver; 20 is not a cap.
//  - rich (+investor, the class above rich) <= 30% of population.
//  - world value conserved exactly in silver; treasury never < 0;
//    kingdom not extinct; citizens.length === population.
//  - ruling patterns DIVERGE (not all identical outcomes).
//  - same seed + same schedule => identical final save; resuming
//    from a JSON-round-tripped mid save => identical final save.
// Poverty/employment/income are REPORTED with their definitions,
// never forced toward a fixed ratio.
import { createFreshGameState, gameReducer, hydrateGameState } from '../src/game/gameState';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { createSeededRng } from '../src/game/rng';
import { totalWorldSilver } from '../src/game/goldLedger';
import { economicPathShares, marketHHIFromOwners, monopolyShareFromSlots, rawPathShares, sanitizeKingdomPathState } from '../src/game/pathMemory';
import { BASE_BUY_PRICES, createEmptyTradeVolumes, TRADED_RESOURCES, WAGE_BY_THEME } from '../src/game/constants';
import { rolloverBoursePrices } from '../src/game/economy';
import { ageYears } from '../src/game/citizens';
import { flooredWage } from '../src/game/payroll';
import { canonicalSaveJson, firstSaveDifference, saveFingerprint } from '../src/game/integrationAudit';
import type { GameState, TaxPolicyMode } from '../src/game/types';
import { judgeSimilarityFamilies, judgeJusticeStop, privateEvidence, compositionSimilarity } from '../src/game/kingdomIdentity';

let pass = 0; let fail = 0;
function check(name: string, ok: boolean, detail = '') {
  if (ok) { pass++; console.log(`ok - ${name}`); }
  else { fail++; console.log(`FAIL - ${name} ${detail}`); }
}
const r2 = (v: number) => Math.round(v * 100) / 100;
const pct = (v: number | null) => (v === null ? null : r2(v * 100));

// --- monopolyShare truth table (regression: old fallback invented 0.3) ---
check('monopoly 0 slots -> 0 (no market, no evidence)', monopolyShareFromSlots(0, 0) === 0);
check('monopoly 1 crown slot -> 1', monopolyShareFromSlots(1, 0) === 1);
check('monopoly 1 private slot -> 0', monopolyShareFromSlots(0, 1) === 0);
check('monopoly 3 crown / 1 private -> 0.75', monopolyShareFromSlots(3, 1) === 0.75);
check('monopoly forged inputs bounded', monopolyShareFromSlots(-5, Number.NaN) === 0 && monopolyShareFromSlots(2, -1) === 1);

// --- real concentration (HHI): a private monopoly is a monopoly ---
// Crown share alone read one citizen owning every shop as 0.
const hhi = marketHHIFromOwners;
check('HHI no market -> 0', hhi([]) === 0);
check('HHI single crown slot -> 1', hhi(['crown']) === 1);
check('HHI single private slot -> 1 (private monopoly counts)', hhi([7]) === 1);
check('HHI four equal owners -> 0.25', hhi(['crown', 1, 2, 3]) === 0.25);
check('HHI crown 2/3 + one private 1/3 -> 0.556', Math.abs(hhi(['crown', 'crown', 7]) - 5 / 9) < 1e-9);
check('HHI one private 3/4 + crown 1/4 -> 0.625 (not crown-share 0.25)',
  Math.abs(hhi([7, 7, 7, 'crown']) - 0.625) < 1e-9);

// --- richest-10% measurement (reported, no invented cap) ---
// Rich-class % alone hides concentration: a kingdom can read 0%
// rich while one citizen holds all citizen wealth. Top decile =
// richest ceil(pop/10) citizens' share of total citizen wealth
// (gold wealth + silver wage purse at 100 silver = 1 gold).
function topDecileWealthShare(wealths: number[]): { share: number; k: number; total: number } {
  const sorted = [...wealths].sort((a, b) => b - a);
  const total = sorted.reduce((a, v) => a + Math.max(0, v), 0);
  const k = Math.max(1, Math.ceil(sorted.length / 10));
  if (total <= 0 || sorted.length === 0) return { share: 0, k: sorted.length ? k : 0, total };
  return { share: sorted.slice(0, k).reduce((a, v) => a + Math.max(0, v), 0) / total, k, total };
}
check('top10 equal wealth: 10 citizens x 10 -> 10%',
  Math.abs(topDecileWealthShare(Array(10).fill(10)).share - 0.1) < 1e-9);
check('top10 one holder: 1x100 + 9x0 -> 100% (rich-class % would hide it)',
  topDecileWealthShare([100, ...Array(9).fill(0)]).share === 1);
check('top10 zero total wealth -> 0, no division by zero',
  topDecileWealthShare([0, 0, 0]).share === 0);
check('top10 k = ceil(pop/10): pop 35 -> k 4',
  topDecileWealthShare(Array(35).fill(1)).k === 4);

// --- silver: 1..20 is the START, not a cap ---
const characterGoods = TRADED_RESOURCES.filter((r) => !['goldOre', 'gem', 'jewelry'].includes(r));
check('character goods start 1..20 silver',
  characterGoods.every((r) => BASE_BUY_PRICES[r] >= 1 && BASE_BUY_PRICES[r] <= 20),
  characterGoods.map((r) => `${r}=${BASE_BUY_PRICES[r]}`).join(','));
{
  const bought = createEmptyTradeVolumes(); bought.bread = 400;
  const up = rolloverBoursePrices({ ...BASE_BUY_PRICES }, bought, createEmptyTradeVolumes(), 2, () => 0.5, { bread: 0.2 });
  check('silver 20 is not a cap: strong demand pushes bread above 20', up.prices.bread > 20,
    `bread ${BASE_BUY_PRICES.bread} -> ${up.prices.bread}`);
}

const MONTHS = Number(process.env.CERT_MONTHS ?? 36);
const SEEDS = (process.env.CERT_SEEDS ?? '11,42,101,4242,7777,20261209').split(',').map(Number);
const ALL_PATTERNS: Record<string, { mode: TaxPolicyMode; percent: number }> = {
  'no-tax': { mode: 'none', percent: 0 },
  welfare: { mode: 'grant', percent: 20 },
  inclusive: { mode: 'take', percent: 15 },
  extractive: { mode: 'take', percent: 45 },
};
const PATTERN_NAMES = (process.env.CERT_PATTERNS ?? Object.keys(ALL_PATTERNS).join(',')).split(',');
const BASE = 1767225600000; // fixed savedAt base: seed is the only variable
const STEP_MS = 30 * 3600 * 1000; // one game month (1 game day = 1 real hour)

interface RunResult {
  seed: number; pattern: string; months: number;
  popStart: number; popEnd: number; goldEnd: number; treasuryDeltaLast12: number;
  satisfaction: number; arrears: number; minWageGold: number;
  richPct: number | null; investorPct: number | null; wealthyPct: number | null; wealthyMaxMonthPct: number;
  // V3.96 audit fix: survivor denominators never hide exits; every
  // share carries numerator/denominator; zero denominator = null.
  deaths: number; emigrated: number; births: number; arrivals: number;
  cohortStart: number; cohortSurvivors: number;
  adultPoorNum: number; adultDenominator: number;
  buildAttempts: number; buildFailures: number;
  basketIndex: number; realGoldEnd: number; realCitizenWealth: number;
  top10WealthPct: number; top10Count: number; citizenWealthTotal: number;
  marketHHI: number; crownMarketShare: number; marketSlots: number;
  unemployedPct: number | null; adultEmploymentPct: number | null; adultPoorPct: number | null;
  adultIncomePoorPct: number | null; validSeatPct: number | null;
  incomeLast12PerMonth: number; outgoLast12PerMonth: number; payrollLast12PerMonth: number;
  silverDelta: number; goldNeverNegative: boolean; citizensMatchPop: boolean;
  priceMinChar: number; priceMaxChar: number; pathMonopoly: number | null;
  fingerprint: string; finalSaveJson: string; ms: number;
  privateBuildings: number; buildingThemes: Record<string, number>;
  privateThemes: Record<string, number>; privateOwners: number; privateTopOwnerShare: number;
  jobThemes: Record<string, number>; classShares: Record<string, number>;
  basketLivePerPersonGold: number; family4BasketGold: number; wageMinusFamily4Basket: number;
  productiveSeats: number; filledSeats: number;
  pathShares: Record<string, number>; pathRaw: Record<string, number>; dominantPath: string;
}

let buildAttempts = 0; let buildFailures = 0;
function buildKingdom(seed: number, pattern: string): GameState {
  let s = createFreshGameState(BASE, seed, createSeededRng(seed));
  const at = (st: GameState, col: number, row: number) => st.cubes.find((c) => c.col === col && c.row === row)!;
  s = gameReducer(s, { type: 'BUY_MATERIALS', items: { wood: 10, stone: 5 } });
  const builds: Array<[number, number, 'well' | 'sea' | 'farm' | 'house']> = [
    [9, 9, 'well'], [9, 10, 'sea'], [9, 11, 'farm'], [11, 11, 'house'],
  ];
  for (const [col, row, themeId] of builds) {
    buildAttempts++;
    s = gameReducer(s, { type: 'PLACE_THEME', cubeId: at(s, col, row).id, themeId, now: BASE });
    // A silently refused build would certify a different kingdom
    // than the one named — fail loudly instead.
    if (at(s, col, row).themeId !== themeId && at(s, col, row).secondThemeId !== themeId) {
      buildFailures++;
      throw new Error(`harness build refused: ${themeId} at ${col},${row} (seed ${seed})`);
    }
  }
  const p = ALL_PATTERNS[pattern];
  if (p.mode !== 'none') s = gameReducer(s, { type: 'SET_TAX_POLICY', mode: p.mode, percent: p.percent });
  return s;
}

function runCell(seed: number, pattern: string, resumeAtMonth = -1): RunResult {
  const t0 = Date.now();
  let s = buildKingdom(seed, pattern);
  const popStart = s.population;
  const cohortIds = new Set(s.citizens.map((c) => c.id));
  let deaths = 0; let emigrated = 0; let births = 0; let arrivals = 0;
  const attemptsAtStart = buildAttempts; const failuresAtStart = buildFailures;
  const silver0 = totalWorldSilver(s);
  let savedAt = BASE;
  let persisted = serializeGameState(s, savedAt);
  let goldNeverNegative = s.gold >= 0;
  let citizensMatchPop = true;
  let wealthyMax = 0;
  let goldAtWindowStart = s.gold;
  let income = 0; let outgo = 0; let payroll = 0; let windowMonths = 0;
  const windowStart = Math.max(1, MONTHS - 11);
  for (let m = 1; m <= MONTHS; m++) {
    if (m === windowStart) goldAtWindowStart = s.gold;
    const { restored, awayReport } = simulateOfflineProgress(persisted, savedAt + STEP_MS);
    deaths += awayReport?.populationCauses?.deaths ?? 0;
    emigrated += awayReport?.populationCauses?.emigrated ?? 0;
    births += awayReport?.populationCauses?.births ?? 0;
    arrivals += awayReport?.populationCauses?.arrivals ?? 0;
    s = hydrateGameState(restored);
    savedAt += STEP_MS;
    persisted = serializeGameState(s, savedAt);
    if (m === resumeAtMonth) {
      // Resume proof: only the JSON-round-tripped save survives.
      persisted = JSON.parse(JSON.stringify(persisted));
      s = hydrateGameState(persisted);
      persisted = serializeGameState(s, savedAt);
    }
    if (s.gold < 0) goldNeverNegative = false;
    if (s.citizens.length !== s.population) citizensMatchPop = false;
    const wealthy = s.citizens.filter((c) => c.wealthClass === 'rich' || c.wealthClass === 'investor').length;
    if (s.population > 0) wealthyMax = Math.max(wealthyMax, wealthy / s.population);
    if (m >= windowStart) {
      const st = s.lastMonthStats;
      income += st.foodRevenue + st.leisureRevenue + st.businessTax + (st.exportRevenue ?? 0) + st.taxWithheld;
      payroll += awayReport?.payrollPaid ?? 0;
      outgo += (st.upkeepPaid ?? 0) + st.grantsPaid + (st.importCost ?? 0) + (st.livingAllowancePaid ?? 0) + (awayReport?.payrollPaid ?? 0);
      windowMonths++;
    }
  }
  // V3.96 complete fingerprint: canonical whole-save (ledger included).
  const finalSaveJson = canonicalSaveJson(persisted);
  const adults = s.citizens.filter((c) => ageYears(c, s.totalMonths) >= 18);
  // Valid seat: adult matched to a real cube/theme seat or employer.
  const cubeById = new Map(s.cubes.map((c) => [c.id, c]));
  const seatWage = (c: typeof adults[number]) => {
    if (typeof c.employerId === 'number') return s.minimumWageGold;
    if (c.jobCubeId === null) return 0;
    const cube = cubeById.get(c.jobCubeId);
    if (!cube || !(cube.themeId || cube.secondThemeId)) return 0;
    return flooredWage(WAGE_BY_THEME[c.jobThemeId as keyof typeof WAGE_BY_THEME] ?? s.minimumWageGold, s.minimumWageGold);
  };
  const employedAdults = adults.filter((c) => seatWage(c) > 0).length;
  // Poverty counts the silver purse too (wealth + wageSilver/100).
  const purseGold = (c: typeof adults[number]) => c.wealth + (c.wageSilver ?? 0) / 100;
  const poorAdults = adults.filter((c) => purseGold(c) < s.minimumWageGold).length;
  // Income poverty: seat wage + purse buffer below one min wage.
  const incomePoorAdults = adults.filter(
    (c) => seatWage(c) + purseGold(c) / 12 < s.minimumWageGold
  ).length;
  const share = (n: number, d: number) => (d > 0 ? n / d : null);
  const charPrices = characterGoods.map((r) => s.prices[r]);
  const top10 = topDecileWealthShare(s.citizens.map((c) => c.wealth + (c.wageSilver ?? 0) / 100));
  const marketOwners: (string | number)[] = [];
  for (const cube of s.cubes) {
    for (const themeId of [cube.themeId, cube.secondThemeId]) {
      if (themeId && ['shop', 'grand_market', 'market'].includes(themeId)) {
        marketOwners.push(typeof cube.privateOwnerId === 'number' ? cube.privateOwnerId : 'crown');
      }
    }
  }
  const buildingThemes: Record<string, number> = {};
  const jobThemes: Record<string, number> = {};
  const classShares: Record<string, number> = {};
  let privateBuildings = 0; let productiveSeats = 0;
  for (const cube of s.cubes) {
    for (const t of [cube.themeId, cube.secondThemeId]) if (t) buildingThemes[t]=(buildingThemes[t]??0)+1;
    if (typeof cube.privateOwnerId === 'number' && (cube.themeId || cube.secondThemeId)) privateBuildings++;
  }
  for (const c of s.citizens) {
    classShares[c.wealthClass]=(classShares[c.wealthClass]??0)+1;
    if (c.jobThemeId) jobThemes[c.jobThemeId]=(jobThemes[c.jobThemeId]??0)+1;
  }
  // Live basket (ChatGPT correction): 30 units x 1.5 no-shelf channel
  // at live crops price, ceil to gold = 5 gold/person at genesis 9
  // silver — not the stale 2-gold rod. Family of 4 = 20 vs wage 12.
  const basketLivePerPersonGold = Math.ceil((30 * 1.5 * (s.prices.crops ?? 9)) / 100);
  const basketIndex = characterGoods.reduce((a, r) => a + s.prices[r], 0)
    / characterGoods.reduce((a, r) => a + BASE_BUY_PRICES[r], 0);
  return {
    seed, pattern, months: MONTHS, popStart, popEnd: s.population, goldEnd: s.gold,
    deaths, emigrated, births, arrivals,
    cohortStart: cohortIds.size,
    cohortSurvivors: s.citizens.filter((c) => cohortIds.has(c.id)).length,
    adultPoorNum: poorAdults, adultDenominator: adults.length,
    buildAttempts: buildAttempts - attemptsAtStart,
    buildFailures: buildFailures - failuresAtStart,
    basketIndex: r2(basketIndex),
    realGoldEnd: r2(s.gold / basketIndex),
    realCitizenWealth: r2(top10.total / basketIndex),
    treasuryDeltaLast12: s.gold - goldAtWindowStart,
    satisfaction: r2(s.satisfaction), arrears: s.arrears, minWageGold: r2(s.minimumWageGold),
    richPct: pct(share(s.citizens.filter((c) => c.wealthClass === 'rich').length, s.population)),
    investorPct: pct(share(s.citizens.filter((c) => c.wealthClass === 'investor').length, s.population)),
    wealthyPct: pct(share(s.citizens.filter((c) => c.wealthClass === 'rich' || c.wealthClass === 'investor').length, s.population)),
    wealthyMaxMonthPct: pct(wealthyMax),
    top10WealthPct: pct(top10.share), top10Count: top10.k, citizenWealthTotal: r2(top10.total),
    marketHHI: r2(marketHHIFromOwners(marketOwners)),
    crownMarketShare: r2(share(marketOwners.filter((o) => o === 'crown').length, marketOwners.length) ?? 0),
    marketSlots: marketOwners.length,
    unemployedPct: pct(share(s.citizens.filter((c) => c.wealthClass === 'unemployed').length, s.population)),
    adultEmploymentPct: pct(share(employedAdults, adults.length)),
    adultPoorPct: pct(share(poorAdults, adults.length)),
    adultIncomePoorPct: pct(share(incomePoorAdults, adults.length)),
    validSeatPct: pct(share(employedAdults, adults.length)),
    incomeLast12PerMonth: r2(income / Math.max(1, windowMonths)),
    outgoLast12PerMonth: r2(outgo / Math.max(1, windowMonths)),
    payrollLast12PerMonth: r2(payroll / Math.max(1, windowMonths)),
    silverDelta: totalWorldSilver(s) - silver0,
    goldNeverNegative, citizensMatchPop,
    priceMinChar: Math.min(...charPrices), priceMaxChar: Math.max(...charPrices),
    pathMonopoly: s.kingdomPath ? r2(s.kingdomPath.institutions.monopoly) : null,
    fingerprint: saveFingerprint(persisted), finalSaveJson, ms: Date.now() - t0,
    privateBuildings, buildingThemes, jobThemes, classShares,
    privateThemes: privateEvidence(s.cubes).privateThemes,
    privateOwners: privateEvidence(s.cubes).distinctOwners,
    privateTopOwnerShare: r2((privateEvidence(s.cubes).topOwnerShare * privateEvidence(s.cubes).privateSlots) / Math.max(1, Object.values(jobThemes).reduce((a,v)=>a+v,0))), // V3.132 seat capture = TOP owner's private slots / productive seats (was total private slots: 7 owners x1 read 0.7 capture)
    basketLivePerPersonGold, family4BasketGold: basketLivePerPersonGold * 4,
    wageMinusFamily4Basket: r2(s.minimumWageGold - basketLivePerPersonGold * 4),
    productiveSeats: Object.values(jobThemes).reduce((a,v)=>a+v,0), filledSeats: employedAdults,
    // V3.117: which economic path this ruler's decisions built —
    // reported per cell so similarity across policies is measured
    // on real path divergence, never assumed.
    pathShares: Object.fromEntries(Object.entries(economicPathShares(s.kingdomPath)).map(([k,v])=>[k,r2(v)])),
    // V3.118 absolute raw beside normalized shares: share-only
    // similarity hid absolute collapse (extractive ~ inclusive).
    pathRaw: Object.fromEntries(Object.entries(rawPathShares(sanitizeKingdomPathState(s.kingdomPath))).map(([k,v])=>[k,r2(Math.max(0,v))])),
    dominantPath: Object.entries(economicPathShares(s.kingdomPath)).sort((a,b)=>b[1]-a[1])[0][0],
  };
}

console.log(`certification: ${SEEDS.length} seeds x ${PATTERN_NAMES.length} patterns x ${MONTHS} months, sequential`);
const results: RunResult[] = [];
for (const seed of SEEDS) {
  for (const pattern of PATTERN_NAMES) {
    const r = runCell(seed, pattern);
    results.push(r);
    const { finalSaveJson: _omit, ...printable } = r;
    console.log(`RUN ${JSON.stringify(printable)}`);
  }
}

for (const r of results) {
  const id = `seed ${r.seed}/${r.pattern}`;
  check(`${id}: not extinct, citizens==pop`, r.popEnd > 0 && r.citizensMatchPop, `pop ${r.popEnd}`);
  check(`${id}: silver conserved exactly`, r.silverDelta === 0, `delta ${r.silverDelta}`);
  check(`${id}: treasury never negative`, r.goldNeverNegative);
  check(`${id}: rich+investor <= 30% (final and every month)`,
    r.wealthyPct !== null && r.wealthyPct <= 30 && r.wealthyMaxMonthPct <= 30,
    `final ${r.wealthyPct}% maxMonth ${r.wealthyMaxMonthPct}%`);
  // Employment/poverty are success conditions, not just reports.
  // Conditional by ruler pattern (no single fixed balance value):
  // extractive rule may impoverish more, never collapse employment.
  check(`${id}: adult employment >= 50%`, r.adultEmploymentPct !== null && r.adultEmploymentPct >= 50,
    `${r.adultEmploymentPct}%`);
  check(`${id}: unemployment <= 50%`, r.unemployedPct !== null && r.unemployedPct <= 50,
    `${r.unemployedPct}%`);
  const poorCap = r.pattern === 'extractive' ? 65 : 35;
  check(`${id}: adult poverty (incl. silver purse) <= ${poorCap}%`,
    r.adultPoorPct !== null && r.adultPoorPct <= poorCap, `${r.adultPoorPct}% (${r.adultPoorNum}/${r.adultDenominator}, deaths ${r.deaths}, emigrated ${r.emigrated})`);
  check(`${id}: adult income poverty <= ${poorCap}%`,
    r.adultIncomePoorPct !== null && r.adultIncomePoorPct <= poorCap, `${r.adultIncomePoorPct}%`);
}

// Divergence + احمد dissimilarity rule (2026-12-12): kingdom
// similarity must not reach 15%. Similarity = mean per-dimension
// overlap (1 - capped relative difference) over decision-linked
// economy/movement outcomes: population, treasury, satisfaction,
// wealthy, income-poverty, employment, deaths, emigration, basket
// index, top-10 share. Same seed, different rulers.
function kingdomSimilarity(a: RunResult, b: RunResult): number {
  const dims: Array<[number, number]> = [
    [a.popEnd,b.popEnd],[a.goldEnd,b.goldEnd],[a.satisfaction,b.satisfaction],
    [a.wealthyPct??0,b.wealthyPct??0],[a.adultIncomePoorPct??0,b.adultIncomePoorPct??0],
    [a.adultEmploymentPct??0,b.adultEmploymentPct??0],[a.deaths,b.deaths],
    [a.emigrated,b.emigrated],[a.basketIndex,b.basketIndex],[a.top10WealthPct,b.top10WealthPct],
  ];
  const overlaps = dims.map(([x,y]) => {
    const scale = Math.max(Math.abs(x), Math.abs(y), 1);
    return 1 - Math.min(1, Math.abs(x-y)/scale);
  });
  return overlaps.reduce((t,v)=>t+v,0)/overlaps.length;
}
if (PATTERN_NAMES.length > 1) {
  for (const seed of SEEDS) {
    const cells = results.filter((r) => r.seed === seed);
    let maxSim = 0; let pair = '';
    for (let i=0;i<cells.length;i++) for (let j=i+1;j<cells.length;j++) {
      const sim = kingdomSimilarity(cells[i], cells[j]);
      if (sim > maxSim) { maxSim = sim; pair = `${cells[i].pattern}~${cells[j].pattern}`; }
    }
    // V3.98 composition similarity (reported beside, never replacing
    // the old overlap silently): sum of min shares over building
    // themes, job themes (movement destinations), and class shares.
    const comp = (a: Record<string,number>, b: Record<string,number>) => {
      const ta=Object.values(a).reduce((x,v)=>x+v,0), tb=Object.values(b).reduce((x,v)=>x+v,0);
      if (!ta || !tb) return null;
      const keys=new Set([...Object.keys(a),...Object.keys(b)]);
      let sum=0; for (const k of keys) sum+=Math.min((a[k]??0)/ta,(b[k]??0)/tb);
      return sum;
    };
    let maxComp=0; let compPair='';
    for (let i=0;i<cells.length;i++) for (let j=i+1;j<cells.length;j++) {
      const vals=[comp(cells[i].buildingThemes,cells[j].buildingThemes),comp(cells[i].jobThemes,cells[j].jobThemes),comp(cells[i].classShares,cells[j].classShares)].filter((v):v is number=>v!==null);
      const m=vals.length?Math.max(...vals):0;
      if (m>maxComp){maxComp=m;compPair=`${cells[i].pattern}~${cells[j].pattern}`;}
    }
    // V3.118 honest measurement families BESIDE the old overlap
    // (never replacing it silently; احمد has not approved a metric
    // change, so the old <15% check below stays and stays red
    // until material divergence earns it). Families: total
    // variation distance of path shares / building / job / class
    // composition (0 identical, 1 disjoint), and fixed-scale
    // outcome distance. Similarity = 1 - distance. All reported;
    // compliance is claimed on NONE of them alone.
    const tvd = (a: Record<string,number>, b: Record<string,number>) => {
      const ta=Object.values(a).reduce((x,v)=>x+v,0), tb=Object.values(b).reduce((x,v)=>x+v,0);
      if (!ta || !tb) return null;
      const keys=new Set([...Object.keys(a),...Object.keys(b)]);
      let sum=0; for (const k of keys) sum+=Math.abs((a[k]??0)/ta-(b[k]??0)/tb);
      return sum/2;
    };
    const outcomeDist = (a: RunResult, b: RunResult) => {
      const dims: Array<[number,number,number]> = [
        [a.popEnd,b.popEnd,40],[a.satisfaction,b.satisfaction,100],
        [a.adultIncomePoorPct??0,b.adultIncomePoorPct??0,100],
        [a.adultEmploymentPct??0,b.adultEmploymentPct??0,100],
        [a.privateBuildings,b.privateBuildings,10],
        [a.top10WealthPct,b.top10WealthPct,100],
      ];
      return dims.reduce((s,[x,y,sc])=>s+Math.min(1,Math.abs(x-y)/sc),0)/dims.length;
    };
    for (let i=0;i<cells.length;i++) for (let j=i+1;j<cells.length;j++) {
      const a=cells[i], b=cells[j];
      const f=(v:number|null)=>v===null?'null':`${r2((1-v)*100)}%`;
      console.log(`DIVERGENCE seed=${seed} ${a.pattern}~${b.pattern} pathSim=${f(tvd(a.pathShares,b.pathShares))} buildingSim=${f(tvd(a.buildingThemes,b.buildingThemes))} jobSim=${f(tvd(a.jobThemes,b.jobThemes))} classSim=${f(tvd(a.classShares,b.classShares))} outcomeSim=${r2((1-outcomeDist(a,b))*100)}% overlapSim=${r2(kingdomSimilarity(a,b)*100)}% decisionPrivateSim=${(()=>{const v=compositionSimilarity(a.privateThemes,b.privateThemes);return v===null?'null':r2(v*100)+'%';})()} privateOwners=${a.privateOwners}/${b.privateOwners} topOwner=${a.privateTopOwnerShare}/${b.privateTopOwnerShare}`);
    }
    // R-048/049/074/088: per-family raw verdict, no averaging;
    // justice stop independent of similarity.
    {
      const fam: Record<string, number[]> = { path: [], building: [], job: [], class: [], outcome: [], overlap: [] };
      for (let i=0;i<cells.length;i++) for (let j=i+1;j<cells.length;j++) {
        const a=cells[i], b=cells[j];
        const push=(k:string,v:number|null)=>{ if(v!==null) fam[k].push((1-v)*100); };
        push('path',tvd(a.pathShares,b.pathShares)); push('building',tvd(a.buildingThemes,b.buildingThemes));
        push('job',tvd(a.jobThemes,b.jobThemes)); push('class',tvd(a.classShares,b.classShares));
        fam.outcome.push((1-outcomeDist(a,b))*100); fam.overlap.push(kingdomSimilarity(a,b)*100);
      }
      const verdict = judgeSimilarityFamilies(Object.entries(fam).map(([family,readingsPct])=>({family,readingsPct})));
      console.log(`FAMILY-VERDICT seed=${seed} pass=${verdict.pass} worst=${JSON.stringify(Object.fromEntries(Object.entries(verdict.worstByFamily).map(([k,v])=>[k,r2(v)])))}`);
      check(`seed ${seed}: similarity <15% every family (R-092)`, verdict.pass, verdict.crossingFamilies.join(','));
      for (const c of cells) {
        const j = judgeJusticeStop({ arrearsGold: c.arrears, seatCaptureShare: c.privateTopOwnerShare, informationCaptureShare: 0, classImpoverished: false });
        check(`seed ${seed} ${c.pattern}: justice stop clear (arrears)`, !j.stop, j.reasonsAr.join(','));
      }
    }
    console.log(`COMPOSITION seed=${seed} maxFamily=${r2(maxComp*100)}% pair=${compPair}`);
    check(`seed ${seed}: composition similarity < 15% (each family)`, maxComp < 0.15, `max ${(maxComp*100).toFixed(2)}% ${compPair}`);
    console.log(`SIMILARITY seed=${seed} max=${r2(maxSim*100)}% pair=${pair}`);
    check(`seed ${seed}: kingdom similarity < 15%`, maxSim < 0.15,
      `max ${(maxSim*100).toFixed(2)}% ${pair}`);
  }
}

// Reproducibility + resume on the first cell, full length.
{
  const first = results[0];
  const rerun = runCell(first.seed, first.pattern);
  console.log(`RERUN ${first.seed}/${first.pattern} fingerprint ${rerun.fingerprint} ms ${rerun.ms}`);
  check('same seed + same schedule -> identical final save',
    rerun.finalSaveJson === first.finalSaveJson && rerun.fingerprint === first.fingerprint,
    `${first.fingerprint} vs ${rerun.fingerprint} first-diff ${firstSaveDifference(JSON.parse(first.finalSaveJson), JSON.parse(rerun.finalSaveJson))}`);
  const resumed = runCell(first.seed, first.pattern, Math.floor(MONTHS / 2));
  console.log(`RESUME ${first.seed}/${first.pattern} at month ${Math.floor(MONTHS / 2)} fingerprint ${resumed.fingerprint} ms ${resumed.ms}`);
  check('resume from serialized mid save -> identical final save',
    resumed.finalSaveJson === first.finalSaveJson && resumed.fingerprint === first.fingerprint,
    `${first.fingerprint} vs ${resumed.fingerprint} first-diff ${firstSaveDifference(JSON.parse(first.finalSaveJson), JSON.parse(resumed.finalSaveJson))}`);
}

// Market scenario (separate from the 24-cell matrix): a real shop
// slot must produce slots>0 and HHI>0 with silver conserved.
{
  let s = buildKingdom(11, 'no-tax');
  const cube = s.cubes.find((c) => c.col === 11 && c.row === 9)!;
  cube.themeId = 'shop' as typeof cube.themeId;
  cube.owner = 'player';
  const silver0 = totalWorldSilver(s);
  let savedAt = BASE;
  let persisted = serializeGameState(s, savedAt);
  for (let m = 1; m <= 12; m++) {
    const { restored } = simulateOfflineProgress(persisted, savedAt + STEP_MS);
    s = hydrateGameState(restored);
    savedAt += STEP_MS;
    persisted = serializeGameState(s, savedAt);
  }
  const owners: (string | number)[] = [];
  for (const c of s.cubes) for (const t of [c.themeId, c.secondThemeId])
    if (t && ['shop', 'grand_market', 'market'].includes(t))
      owners.push(typeof c.privateOwnerId === 'number' ? c.privateOwnerId : 'crown');
  console.log(`MARKET-SCENARIO slots=${owners.length} hhi=${marketHHIFromOwners(owners)} silverDelta=${totalWorldSilver(s) - silver0} pop=${s.population}`);
  check('market scenario: slots > 0', owners.length > 0);
  check('market scenario: HHI > 0', marketHHIFromOwners(owners) > 0);
  check('market scenario: silver conserved', totalWorldSilver(s) - silver0 === 0);
}

const range = (f: (r: RunResult) => number | null) => {
  const vals = results.map(f).filter((v): v is number => v !== null);
  return vals.length ? `${Math.min(...vals)}..${Math.max(...vals)}` : 'null(no denominator)';
};
console.log(`SUMMARY cells=${results.length} popEnd=${range((r) => r.popEnd)} goldEnd=${range((r) => r.goldEnd)} ` +
  `satisfaction=${range((r) => r.satisfaction)} arrears=${range((r) => r.arrears)} minWage=${range((r) => r.minWageGold)} ` +
  `wealthyPct=${range((r) => r.wealthyPct)} top10WealthPct=${range((r) => r.top10WealthPct)} ` +
  `marketHHI=${range((r) => r.marketHHI)} unemployedPct=${range((r) => r.unemployedPct)} ` +
  `adultEmploymentPct=${range((r) => r.adultEmploymentPct)} adultPoorPct=${range((r) => r.adultPoorPct)} ` +
  `income/mo=${range((r) => r.incomeLast12PerMonth)} outgo/mo=${range((r) => r.outgoLast12PerMonth)} ` +
  `treasuryDeltaLast12=${range((r) => r.treasuryDeltaLast12)} charPriceMax=${range((r) => r.priceMaxChar)}`);
console.log(`economy-certification: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
