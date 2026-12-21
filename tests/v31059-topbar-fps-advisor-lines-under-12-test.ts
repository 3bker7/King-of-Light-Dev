// V3.1059 — raw FPS leaked to the player in two TopBar spots
// (folded menu pill + graphics-quality card) with no developer
// gate, while FpsChip/Settings already show the band label only.
// Player reads «سلاسة اللعب» band; the raw number is developer
// only, in both spots. Plus the advisor-text guard: every actual
// advisor generator (first step, diagnosis view, monthly + daily
// reports, faxes, satisfaction cause, investment requests /
// contracts / alternatives / nearest candidate) is called with
// multi-digit states and no player line segment may reach
// 12 words (احمد law 2026-12-17: full details under 12 words).
// No economy numbers changed.
import { readFileSync } from 'node:fs';
import {
  advisorBriefing,
  advisorDiagnosisRouteFixView,
  adviseFax,
  computeDailyBriefing,
  deriveFirstStep,
  faxDisplayTextAr,
  gateLockedAdviceLines,
  satisfactionCauseLine,
  takeAdvisorDaySnapshot,
} from '../src/game/advisor';
import {
  citizenInvestmentFinancingProjectContractView,
  investmentRequestFactsLinesAr,
  investmentRequestFinanceLinesAr,
  investmentRequestInspectorLinesAr,
} from '../src/game/citizenInvestmentView';
import {
  investmentContractView,
  investmentFundingView,
} from '../src/game/investmentFinance';
import {
  deriveInvestmentOutlook,
  investmentOutlookNearestLinesAr,
} from '../src/game/privateLand';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;

check('version >= V3.1059',
  Number(GAME_VERSION.match(/^V3\.(\d+)$/)?.[1]) >= 1059, GAME_VERSION);

// ── TopBar FPS: band for the player, raw number developer only ──
const topBar = src('src/components/TopBar.tsx');
check('TopBar imports fpsBandLabel', /import \{[^}]*fpsBandLabel[^}]*\} from '\.\/perf'/.test(topBar));
check('no ungated raw fps in folded pill',
  !topBar.includes("{typeof fps === 'number' ? fps : fps === 'suspended' ? 'معلّق' : '—'}"));
check('no ungated raw fps in quality card',
  !topBar.includes("typeof fps === 'number' ? `سرعة ${fps}` : fps === 'suspended'"));
// V3.2171: the pill moved to FpsChip in src/components/perf.tsx
// (TopBar passes developerMode={isDeveloper}); same law there.
const perf = src('src/components/perf.tsx');
check('pill: raw only for developer, band for player',
  perf.includes("developerMode && typeof fps === 'number' ? fps : fpsBandLabel(fps)") &&
  topBar.includes('developerMode={isDeveloper}'));
check('quality card: raw only for developer, band for player',
  topBar.includes("isDeveloper && typeof fps === 'number'") &&
  topBar.includes('`سلاسة اللعب: ${fpsBandLabel(fps)}`'));
check('every سرعة ${fps} render is developer-gated',
  [...topBar.matchAll(/سرعة \$\{fps\}/g)].length >= 1 &&
  !/(?<!isDeveloper && typeof fps === 'number' \? )`سرعة \$\{fps\}`/.test(topBar));

// ── Advisor generators: no player segment reaches 12 words ──
const collected: Array<[string, string]> = [];
const add = (from: string, lines: Array<string | null | undefined>) => {
  for (const l of lines) if (l) collected.push([from, l]);
};

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true) as GameState & Record<string, any>;

function bigCitizens(n: number) {
  return Array.from({ length: n }, (_, i) => {
    const c = structuredClone(fresh.citizens[i % fresh.citizens.length]) as any;
    c.id = 10000 + i;
    return c;
  });
}
const warehouseAll = (v: number) =>
  Object.fromEntries(Object.keys(fresh.warehouse).map((k) => [k, v]));
const bigStats = (v: number) => {
  const stats = { ...fresh.lastMonthStats } as Record<string, unknown>;
  for (const k of Object.keys(stats)) if (typeof stats[k] === 'number') stats[k] = v;
  return stats;
};
const activeLoan = {
  id: 'l1', principal: 54321, repayable: 54321, termMonths: 24,
  startMonth: 100, monthsElapsed: 17, collateralCubeIds: [],
  missedCount: 2, deferredDue: 3210, paidSoFar: 43210, status: 'active',
};

function variant(mutate: (s: any) => void): any {
  const s = structuredClone(fresh);
  mutate(s);
  return s;
}
const states: Array<[string, any]> = [
  ['fresh', fresh],
  ['stressed', variant((s) => {
    s.arrears = 123456; s.gold = 12; s.satisfaction = 23;
    s.inflationIndex = 234; s.citizenWealth = 987654;
    s.totalMonths = 123; s.day = 2345;
    s.warehouse = warehouseAll(0);
    s.citizens = bigCitizens(137); s.population = 137;
    s.pendingArrivals = 1234; s.treasurySilver = 34567;
    s.palaceOfPeople = { ...s.palaceOfPeople, gold: 456, silver: 7890 };
    s.bankLoans = [activeLoan];
    s.lastMonthStats = bigStats(12345);
    s.needs = { ...s.needs, food: 5, water: 12, housing: 18, entertainment: 25 };
    s.advisorBriefing = { month: 123, topAction: { type: 'none' }, lines: [] };
    s.officeFaxes = ['housing', 'labor', 'bank', 'registry'].map((office, i) => ({
      id: `f${i}`, month: 123, office,
      textAr: 'برقية مكتب طويلة من الشهر الماضي', status: 'unread',
    }));
    s.advisorDailyBriefings = Array.from({ length: 7 }, (_, i) => ({
      day: 2300 + i, read: i % 2 === 0, events: [], missing: [], guidance: [],
    }));
  })],
  ['rich', variant((s) => {
    s.arrears = 0; s.gold = 9876543; s.satisfaction = 99;
    s.inflationIndex = 87; s.citizenWealth = 8765432;
    s.totalMonths = 234; s.day = 3456;
    s.warehouse = warehouseAll(98765);
    s.citizens = bigCitizens(88); s.population = 88;
    s.pendingArrivals = 0; s.treasurySilver = 987654;
    s.lastMonthStats = bigStats(9876);
  })],
  ['mid', variant((s) => {
    s.arrears = 3456; s.gold = 2345; s.satisfaction = 54;
    s.inflationIndex = 145; s.citizenWealth = 45678;
    s.totalMonths = 45; s.day = 678;
    s.warehouse = warehouseAll(123);
    s.citizens = bigCitizens(56); s.population = 56;
    s.pendingArrivals = 345;
    s.needs = { ...s.needs, food: 40, water: 35, housing: 30, entertainment: 20 };
  })],
];

function collectFromState(name: string, s: any) {
  for (const lvl of [1, 2, 5]) {
    const step = deriveFirstStep(s, lvl);
    add(`${name}/firstStep${lvl}`, [step.titleAr, step.reasonAr, step.buttonAr]);
  }
  for (const dev of [false, true]) {
    const diag = advisorDiagnosisRouteFixView(s, dev);
    add(`${name}/diagnosis${dev ? 'Dev' : ''}`, [diag.titleAr, ...diag.linesAr]);
  }
  const brief = advisorBriefing(s);
  add(`${name}/monthly`, brief.lines.map((l) => l.textAr));
  for (const lvl of [1, 2]) {
    add(`${name}/monthlyGated${lvl}`,
      gateLockedAdviceLines(brief.lines, lvl).map((l) => l.textAr));
  }
  const dailyBase = {
    cubes: s.cubes, citizens: s.citizens, warehouse: s.warehouse,
    prices: s.prices, gold: s.gold, population: s.population,
    satisfaction: s.satisfaction, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, arrears: s.arrears,
    bankLoans: s.bankLoans, inflationIndex: s.inflationIndex,
    pendingArrivals: s.pendingArrivals, totalMonths: s.totalMonths,
    chains: s.chains, peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold, treasurySilver: s.treasurySilver,
    palaceSilver: s.palaceOfPeople.silver,
    lastMonthStats: s.lastMonthStats, graves: s.cemetery?.graves,
    needs: s.needs, constructionIstisna: s.constructionIstisna,
  };
  const daily = computeDailyBriefing({
    ...dailyBase, day: s.day,
    snapshot: takeAdvisorDaySnapshot(s.day, Math.max(0, s.gold - 12345),
      Math.max(0, s.population - 12), s.cubes),
    hungerFlag: name === 'stressed',
    ledger: s.ledger ?? [], marketStory: s.marketStory ?? [],
    births: 123, arrivals: 234, emigrated: 345,
    villagesJoined: [
      { id: 1, name: 'قرية النور الكبيرة' }, { id: 2, name: 'قرية الوادي' },
    ],
    wagePaidGold: 12345, wageDueGold: 23456, wageWorkers: 137,
    monthPayrollPaid: 34567, monthPayrollWorkers: 137, playerLevel: 1,
  } as any);
  add(`${name}/daily`,
    [...daily.events, ...daily.missing, ...daily.guidance].map((l) => l.textAr));
  const dailyNull = computeDailyBriefing({
    ...dailyBase, day: s.day, snapshot: null, hungerFlag: false,
    ledger: [], marketStory: [], births: 0, arrivals: 0, emigrated: 0,
    villagesJoined: [], wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, playerLevel: 5,
  } as any);
  add(`${name}/dailyNull`,
    [...dailyNull.events, ...dailyNull.missing, ...dailyNull.guidance]
      .map((l) => l.textAr));
  for (const office of ['housing', 'labor', 'bank', 'registry'] as const) {
    const fax = {
      id: 'fx', month: s.totalMonths, office,
      textAr: 'برقية مكتب من الشهر الماضي عن المشكلة', status: 'unread',
    } as any;
    const advice = adviseFax(fax, s);
    add(`${name}/fax-${office}`, [
      advice.dataAr, advice.recommendationAr,
      faxDisplayTextAr(fax, advice),
      ...(advice.remedies ?? []).map((r) => r.labelAr),
    ]);
  }
  const cause = satisfactionCauseLine({
    satisfaction: s.satisfaction, needs: s.needs, cubes: s.cubes,
    citizens: s.citizens, totalMonths: s.totalMonths, arrears: s.arrears,
    population: s.population, hungerFlag: true,
    constructionIstisna: s.constructionIstisna,
  });
  if (cause) add(`${name}/satCause`, [cause.textAr]);
  const inv = citizenInvestmentFinancingProjectContractView(s);
  add(`${name}/investment`, [inv.titleAr, ...inv.linesAr]);
  for (const r of inv.requests) {
    add(`${name}/invReq`, [r.lineAr, r.fundingLineAr, ...r.linesAr,
      ...r.fundingLinesAr, ...r.approvalBlockersAr]);
    for (const alt of r.alternatives) {
      add(`${name}/invAlt`, [alt.labelAr, alt.costAr, alt.riskAr, alt.blockedAr]);
    }
  }
  for (const c of inv.contracts) add(`${name}/invContract`, [c.lineAr, ...c.linesAr]);
  const outlook = deriveInvestmentOutlook({
    cubes: s.cubes, citizens: s.citizens, landRequests: s.landRequests,
    totalMonths: s.totalMonths, prices: s.prices,
  });
  if (outlook?.nearest) {
    add(`${name}/invNearest`, [
      ...investmentOutlookNearestLinesAr(outlook.nearest),
      outlook.nearest.blockerAr,
      ...investmentFundingView({
        landPrice: outlook.nearest.landPrice,
        projectCost: outlook.nearest.projectCost,
        workingCapitalGold: outlook.nearest.workingCapitalGold,
        reserveGold: outlook.nearest.reserveGold,
        planTotal: outlook.nearest.planTotal,
        selfContribution: outlook.nearest.wealth,
        grantAsk: outlook.nearest.grantAsk,
      }).linesAr,
    ]);
  }
}
for (const [name, s] of states) collectFromState(name, s);

// Satisfaction cause: each needs field as the worst component.
for (const field of ['food', 'water', 'housing', 'entertainment']) {
  for (const hunger of [false, true]) {
    const needs = { ...fresh.needs, food: 90, water: 90, housing: 90, entertainment: 90, [field]: 5 };
    const cause = satisfactionCauseLine({
      satisfaction: 34, needs, cubes: fresh.cubes, citizens: fresh.citizens,
      totalMonths: 123, arrears: 123456, population: 137,
      hungerFlag: hunger, constructionIstisna: fresh.constructionIstisna,
    });
    if (cause) add(`satCause-${field}-${hunger}`, [cause.textAr]);
  }
}
{
  const cause = satisfactionCauseLine({
    satisfaction: 34,
    needs: { ...fresh.needs, food: 100, water: 100, housing: 100, entertainment: 100 },
    cubes: fresh.cubes, citizens: fresh.citizens, totalMonths: 123,
    arrears: 123456, population: 137, hungerFlag: false,
    constructionIstisna: fresh.constructionIstisna,
  });
  if (cause) add('satCause-arrears', [cause.textAr]);
}

// Investment requests + contracts with multi-digit numbers,
// incl. a poor founder (financing alternatives) and a syndicate.
{
  const s = variant((v) => {
    v.gold = 123456; v.totalMonths = 123;
    const richFounder = v.citizens[0]; richFounder.wealth = 23456;
    const poorFounder = v.citizens[1]; poorFounder.wealth = 123;
    const frontier = v.cubes.find((c: any) => c.owner !== 'player' && !c.isSea) ?? v.cubes[10];
    const owned = v.cubes.find((c: any) =>
      c.owner === 'player' && c.themeId === null && !c.isRocky && !c.isSea) ?? v.cubes[11];
    const req = (id: string, citizenId: number, cubeId: number) => ({
      id, citizenId, cubeId, price: 12345, month: 120,
      businessThemeId: 'shop', signal: 'work', source: 'legacy',
      reasonAr: 'عاوز يفتح محل يخدم الناس', selfContribution: 23456,
      totalCost: 45678, crewNeeded: 12, grantAsk: 34567,
      projectCost: 33333, reserveGold: 4567, workingCapitalGold: 5678,
    });
    v.landRequests = [
      req('req1', richFounder.id, frontier.id),
      req('req2', poorFounder.id, owned.id),
    ];
    const partners = v.citizens.slice(2, 8).map((c: any, i: number) => ({
      citizenId: c.id, amountGold: 11111 * (i + 1),
    }));
    v.investmentContracts = [
      { id: 'c1', kind: 'qard', founderId: richFounder.id, partnerCitizenId: null, cubeId: frontier.id, amountGold: 45678, marginGold: 0, sharePct: 0, outstandingGold: 34567, paidGold: 11111, status: 'active', startMonth: 110, deferredMonths: 13, themeId: 'shop' },
      { id: 'c2', kind: 'musharaka', founderId: richFounder.id, partnerCitizenId: null, cubeId: frontier.id, amountGold: 55555, marginGold: 0, sharePct: 45, outstandingGold: 44444, paidGold: 11111, status: 'active', startMonth: 100, deferredMonths: 0, themeId: 'farm' },
      { id: 'c3', kind: 'rich_musharaka', founderId: richFounder.id, partnerCitizenId: partners[0].citizenId, partners, cubeId: frontier.id, amountGold: 66666, marginGold: 0, sharePct: 55, outstandingGold: 55555, paidGold: 11111, status: 'active', startMonth: 95, deferredMonths: 3, themeId: 'bakery' },
      { id: 'c4', kind: 'istisna', founderId: richFounder.id, partnerCitizenId: null, cubeId: frontier.id, amountGold: 66666, marginGold: 7777, sharePct: 0, outstandingGold: 0, paidGold: 74443, status: 'settled', startMonth: 90, deferredMonths: 0, themeId: 'bakery' },
      { id: 'c5', kind: 'qard', founderId: richFounder.id, partnerCitizenId: null, cubeId: frontier.id, amountGold: 33333, marginGold: 0, sharePct: 0, outstandingGold: 22222, paidGold: 11111, status: 'written_off', startMonth: 80, deferredMonths: 9, themeId: 'shop' },
    ];
  });
  collectFromState('investing', s);
  for (const contract of s.investmentContracts) {
    const view = investmentContractView(contract);
    add('direct/contract', [view.labelAr, view.statusAr, view.nextAr, view.lineAr, ...view.linesAr]);
  }
}

// Direct investment generators, multi-digit and zero.
add('direct/invFacts', investmentRequestFactsLinesAr({
  landPriceGold: 123456, projectCostGold: 234567, workingCapitalGold: 34567,
  reserveGold: 45678, purseGold: 56789, financingGold: 67890, treasuryGold: 78901,
}));
add('direct/invFinance', investmentRequestFinanceLinesAr({
  liquidityGold: 123456, netWorthGold: 987654, outstandingGold: 54321,
}));
add('direct/invFinance0', investmentRequestFinanceLinesAr({
  liquidityGold: 0, netWorthGold: 0, outstandingGold: 0,
}));
add('direct/invInspector', investmentRequestInspectorLinesAr({
  purseGold: 123456, landPriceGold: 234567, projectCostGold: 345678, crewNeeded: 123,
}));
for (const plan of [
  { landPrice: 123456, projectCost: 234567, workingCapitalGold: 34567, reserveGold: 45678, planTotal: 456789, selfContribution: 56789, grantAsk: 67890 },
  { landPrice: 0, projectCost: 0, workingCapitalGold: 0, reserveGold: 0, planTotal: 0, selfContribution: 0, grantAsk: 0 },
]) {
  const funding = investmentFundingView(plan);
  add('direct/invFunding', [funding.lineAr, ...funding.linesAr]);
}

// One minute of real ticks, then the advisor still speaks short.
let sim: GameState = fresh;
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
collectFromState('after60Ticks', sim);
check('60 ticks keep population === citizens',
  sim.population === sim.citizens.length,
  `${sim.population}/${sim.citizens.length}`);

const bad: string[] = [];
const seen = new Set<string>();
let maxWords = 0;
for (const [from, line] of collected) {
  for (const segment of line.split('\n')) {
    const w = words(segment);
    if (w > maxWords) maxWords = w;
    const key = `${from}|${segment}`;
    if (w >= 12 && !seen.has(key)) {
      seen.add(key);
      bad.push(`${w}w [${from}] ${segment}`);
    }
  }
}
check(`advisor lines collected (${collected.length})`, collected.length >= 400,
  String(collected.length));
check(`no advisor player segment reaches 12 words (max ${maxWords})`,
  bad.length === 0, bad.slice(0, 12).join(' || '));

console.log(`\n${pass}/${pass + fail}`);
if (fail) process.exit(1);
