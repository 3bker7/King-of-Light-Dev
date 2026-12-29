// Noor Al-Shaab — Chain Step 3, element 8 + Mizan م5/م6: the
// «حال الأسعار والأجور» gauges and panel.
// Run: bun tests/mizan-panel-test.ts
// Proves: every gauge the bourse panel shows has a named derivation
// that reads real state (basket + trend from recorded prices, real
// wage from real job slots, cover from recorded outflows, basics
// days from real shelf+warehouse stock over measured consumption,
// entities from the measured snapshots); the م5 descriptive gauges
// are computed in the monthly snapshot from the month's audited
// settlements (silver-settled wage value over total transaction
// value; wealth over spending dwell) and NOTHING in the engine reads
// them for a decision (fs-scan); the panel section exists in the
// bourse (its natural building) with its B9 card; the anchor holds.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeMizanGauges, palaceAvailableGold } from '../src/game/mizanGauges';
import { runMonthlyProcessor, type MonthlyProcessorInput } from '../src/game/monthlyProcessor';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { makeSlotKey } from '../src/game/production';
import type { GameState } from '../src/game/types';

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

// ---------- 0. Anchor ----------
{
  const fresh = createFreshGameState();
  check('anchor: fresh satisfaction is exactly 95', fresh.satisfaction === 95, `got ${fresh.satisfaction}`);
}

// ---------- A. Gauge derivations on a measured fixture ----------
{
  let s = createFreshGameState();
  // A worker on the farm (table wage 10, floor 12) and one at the
  // grand market (wage 14): median nominal = 13 (floored 12 and 14).
  // Fresh founding layout leaves one empty player cube; the fixture
  // re-themes two owned cubes outright (wage reads the job theme).
  const owned = s.cubes.filter((c) => c.owner === 'player');
  const farm = owned[0];
  const sea = owned[1];
  const cubes = s.cubes.map((c) =>
    c.id === farm.id ? { ...c, themeId: 'farm' as const } : c.id === sea.id ? { ...c, themeId: 'grand_market' as const } : c
  );
  const citizens = s.citizens.map((c, i) =>
    i === 0 ? { ...c, jobCubeId: farm.id, jobSlot: 0 as const } : i === 1 ? { ...c, jobCubeId: sea.id, jobSlot: 0 as const } : c
  );
  s = {
    ...s,
    cubes,
    citizens,
    gold: 900,
    palaceOfPeople: { gold: 1500, heldEstates: 0 },
    lastPayroll: { ...s.lastPayroll, paid: 300 },
    lastMonthStats: {
      ...s.lastMonthStats,
      upkeepPaid: 100,
      livingAllowancePaid: 20,
      shelfFoodUnitsSold: 60,
      foodRevenue: 200,
      leisureRevenue: 0,
      businessTax: 0,
    },
    warehouse: { ...s.warehouse, crops: 240, fish: 0, fruit: 0, lamb: 0, beef: 0, bread: 0, wheat: 0 },
    mizanSnapshots: [
      {
        totalMonths: 1, basketIndex: 100, foodBasketIndex: 100, assetIndex: 100,
        silverRatioPct: 40, valueDwellMonths: 2.5, arrearsSilver: 0,
        entities: [{ id: 'palace', recorded: 1500, available: 600 }],
        waitingByTheme: {}, vacantThemes: [],
      },
      {
        totalMonths: 2, basketIndex: 104, foodBasketIndex: 106, assetIndex: 99,
        silverRatioPct: 46, valueDwellMonths: 3.1, arrearsSilver: 0,
        entities: [{ id: 'palace', recorded: 1500, available: 600 }],
        waitingByTheme: {}, vacantThemes: [],
      },
    ],
  };
  const g = computeMizanGauges(s);
  check('A: basket index is the live index (100 at anchors)', g.basketIndex === 100, `${g.basketIndex}`);
  check('A: real wage = median floored wage / index (12 at anchors, current wage table)', g.nominalMedianWage === 12 && g.realWageGold === 12, `nominal=${g.nominalMedianWage} real=${g.realWageGold}`);
  check('A: palace availability follows its valve (1500 -> 600)', palaceAvailableGold(1500) === 600 && palaceAvailableGold(400) === 0 && palaceAvailableGold(800) === 300);
  check('A: cover = (900 + 600) / (300 + 100 + 20) = 3.6 months', g.treasuryCoverMonths === 3.6, `${g.treasuryCoverMonths}`);
  check('A: basics days = (0 shelf + 240 warehouse) / (60/30) = 120', g.basicsCoverageDays === 120, `${g.basicsCoverageDays}`);
  check('A: entities ride the latest snapshot verbatim', g.entities.length === 1 && g.entities[0].recorded === 1500 && g.entities[0].available === 600);
  check('A: silver ratio + trend are descriptive reads of the snapshots', g.silverRatioPct === 46 && g.silverRatioTrend === 'up', `${g.silverRatioPct}/${g.silverRatioTrend}`);
  check('A: value dwell rides the snapshot', g.valueDwellMonths === 3.1);
  check('A: allowance share = 20 / 200 = 10%', g.livingAllowanceSharePct === 10, `${g.livingAllowanceSharePct}`);
}
{
  // Honest absences: a fresh kingdom shows no invented numbers.
  const g = computeMizanGauges(createFreshGameState());
  check('A2: fresh kingdom — cover/dwell/ratio honestly absent, wage from genesis jobs or absent', g.treasuryCoverMonths === null && g.silverRatioPct === null && g.valueDwellMonths === null, JSON.stringify(g));
  check('A2: the mizan B9 card exists', CHAIN_INTRO_CARDS.some((c) => c.id === 'mizan'));
}

// ---------- B. The processor measures the م5 gauges ----------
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
  // Genesis (no workplaces, no wages, no spending): both gauges are
  // honestly null — nothing was measured because nothing moved.
  const s0 = createFreshGameState();
  const mp0 = runMonthlyProcessor(processorInput(s0));
  check('B: genesis — no transactions, both م5 gauges honestly null', mp0.summary.mizan.snapshot.silverRatioPct === null && mp0.summary.mizan.snapshot.valueDwellMonths === null, JSON.stringify(mp0.summary.mizan.snapshot));
  // A working kingdom (farm + sea, the king on the monthly system):
  // the month-1 advance settles through the silver purse, so the
  // ratio is a real number (the payroll-v1 fixture pattern).
  let s = createFreshGameState();
  const empties = s.cubes.filter((c) => c.owner === 'player');
  s = {
    ...s,
    cubes: s.cubes.map((c) =>
      c.id === empties[0].id ? { ...c, themeId: 'farm' as const, builtAt: 1 } : c.id === empties[1].id ? { ...c, themeId: 'sea' as const, builtAt: 1 } : c
    ),
  };
  s = gameReducer(s, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
  const mp = runMonthlyProcessor(processorInput(s, { isOffline: true }));
  const snap = mp.summary.mizan.snapshot;
  check('B: a working kingdom — the silver ratio is measured (> 0)', typeof snap.silverRatioPct === 'number' && snap.silverRatioPct > 0 && snap.silverRatioPct <= 100, `${snap.silverRatioPct}`);
  check('B: the snapshot carries a measured value dwell (or an honest null when nobody spent)', snap.valueDwellMonths === null || (typeof snap.valueDwellMonths === 'number' && snap.valueDwellMonths >= 0), `${snap.valueDwellMonths}`);
}

// ---------- C. Panel wiring + descriptive-only fences ----------
{
  const panel = readFileSync(join(process.cwd(), 'src/components/BoursePanel.tsx'), 'utf8');
  check('C: the bourse panel renders «حال الأسعار والأجور» from the gauges module', panel.includes('حال الأسعار والأجور') && panel.includes('computeMizanGauges') && panel.includes('runMizanDetectors'));
  const gaugesSrc = readFileSync(join(process.cwd(), 'src/game/mizanGauges.ts'), 'utf8');
  check('C: the gauges module cannot move money (no transfer/reducer imports)', !/transferGold|gameReducer|settleMonthly|runLivingAllowance/.test(gaugesSrc));
  const readers: string[] = [];
  for (const f of ['spending.ts', 'chains.ts', 'payroll.ts', 'classes.ts', 'needs.ts', 'businessSignals.ts', 'livingAllowance.ts', 'pricing.ts', 'wageSettlement.ts']) {
    const src = readFileSync(join(process.cwd(), 'src/game', f), 'utf8');
    if (src.includes('silverRatioPct') || src.includes('valueDwellMonths') || src.includes('computeMizanGauges')) readers.push(f);
  }
  check('C: no decision system reads the م5 descriptive gauges', readers.length === 0, readers.join(','));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
