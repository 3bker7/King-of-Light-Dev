// S2 — Mission engine (scenarioMissions.ts): the five first missions
// of chapter one, each triggered from real state, proven from the
// game's own records (never player self-report), failing only by a
// window reset with no penalty, and paying 1 coin from the Mission
// Fund through the FIFO queue at the price locked at activation.
// Spec: scenario-first-missions-2026-12-05 §2–§3.
import {
  createFreshGameState,
  hydrateGameState,
} from '../src/game/gameState';
import {
  createKingsCoinState,
  PRICE_ANCHOR_SILVER,
} from '../src/game/kingsCoin';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import type { MonthlyProcessorInput } from '../src/game/monthlyProcessor';
import { serializeGameState } from '../src/game/save';
import {
  createScenarioState,
  markMissionsPaid,
  observeScenarioDay,
  observeScenarioMonth,
  sanitizeScenarioStateOnHydrate,
} from '../src/game/scenarioMissions';
import { verifyFundBook } from '../src/game/scenarioFund';
import type {
  ScenarioDayFacts,
  ScenarioMonthFacts,
} from '../src/game/scenarioMissions';
import type {
  GameState,
  KingsCoinState,
  ScenarioState,
} from '../src/game/types';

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

function unlockedCoin(over: Partial<KingsCoinState> = {}): KingsCoinState {
  return {
    ...createKingsCoinState(),
    unlocked: true,
    rankIndex: 0,
    priceSilver: PRICE_ANCHOR_SILVER,
    missionFundSilver: 100000,
    ...over,
  };
}

let daySeq = 0;
function dayFacts(over: Partial<ScenarioDayFacts> = {}): ScenarioDayFacts {
  daySeq += 1;
  return {
    day: daySeq,
    totalMonths: 1,
    level: 1,
    homelessResidents: 3,
    business: null,
    kingTransferToBusinessSilver: 0,
    ...over,
  };
}
function monthFacts(over: Partial<ScenarioMonthFacts> = {}): ScenarioMonthFacts {
  return {
    totalMonths: 2,
    level: 2,
    foodClean: false,
    ableUnemployed: 2,
    wagesFullyPaid: false,
    ...over,
  };
}

// ── M1 «ابنِ قريتك»: the village-standing event itself ────────────
{
  let scn = createScenarioState();
  let coin = unlockedCoin();
  check('M1: at genesis only the founding mission is active, at the anchor price',
    scn.missions.founding.status === 'active' &&
      scn.missions.founding.lockedPriceSilver === PRICE_ANCHOR_SILVER &&
      scn.missions.roofs.status === 'locked' &&
      scn.missions.market.status === 'locked');
  const before = observeScenarioDay(scn, coin, dayFacts({ level: 1 }));
  check('M1: no completion while the village has not stood',
    before.completed.length === 0 && before.coin.missionQueue.length === 0);
  const stood = observeScenarioDay(before.scenario, before.coin, dayFacts({ level: 2 }));
  scn = stood.scenario;
  coin = stood.coin;
  check('M1: the village standing completes it and enqueues 1 coin as a milestone',
    stood.completed.includes('founding') &&
      scn.missions.founding.status === 'completed' &&
      coin.missionQueue.length === 1 &&
      coin.missionQueue[0].coinsCents === 100 &&
      coin.missionQueue[0].milestone === true &&
      coin.missionQueue[0].lockedPriceSilver === PRICE_ANCHOR_SILVER,
    JSON.stringify({ q: coin.missionQueue, m: scn.missions.founding }));
  check('M1: the payment id is recorded on the mission',
    scn.missions.founding.paymentId === coin.missionQueue[0].id);
  const again = observeScenarioDay(scn, coin, dayFacts({ level: 2 }));
  check('M1: a structural milestone fires once — no second queue entry',
    again.coin.missionQueue.length === 1 && again.completed.length === 0);
  const paid = markMissionsPaid(scn, { ...coin, missionQueue: [] });
  check('M1: once the queue entry is gone the mission reads paid',
    paid.missions.founding.status === 'paid');
}

// ── M2 «سقف فوق رأس الجميع»: 30 consecutive homeless-free nights ──
{
  let scn = createScenarioState();
  let coin = unlockedCoin({ priceSilver: 1100 });
  // Village stands: roofs activates and locks TODAY's price (1100).
  let r = observeScenarioDay(scn, coin, dayFacts({ level: 2, homelessResidents: 2 }));
  scn = r.scenario;
  coin = { ...r.coin, priceSilver: 900 }; // the price floats on afterwards
  check('M2: activation at the village locks the price of that moment',
    scn.missions.roofs.status === 'active' &&
      scn.missions.roofs.lockedPriceSilver === 1100,
    JSON.stringify(scn.missions.roofs));
  for (let i = 0; i < 29; i++) {
    r = observeScenarioDay(scn, coin, dayFacts({ level: 2, homelessResidents: 0 }));
    scn = r.scenario; coin = r.coin;
  }
  check('M2: 29 clean nights do not complete it',
    scn.missions.roofs.windowDays === 29 && scn.missions.roofs.status === 'active');
  r = observeScenarioDay(scn, coin, dayFacts({ level: 2, homelessResidents: 1 }));
  scn = r.scenario; coin = r.coin;
  check('M2: one night with a homeless resident resets the window, no penalty',
    scn.missions.roofs.windowDays === 0 && scn.missions.roofs.status === 'active');
  for (let i = 0; i < 30; i++) {
    r = observeScenarioDay(scn, coin, dayFacts({ level: 2, homelessResidents: 0 }));
    scn = r.scenario; coin = r.coin;
  }
  const entry = coin.missionQueue.find((q) => q.id === scn.missions.roofs.paymentId);
  check('M2: 30 clean nights complete it and pay at the LOCKED price, not today\'s',
    scn.missions.roofs.status === 'completed' &&
      !!entry && entry.lockedPriceSilver === 1100 && entry.milestone === false,
    JSON.stringify({ m: scn.missions.roofs, entry }));
}

// ── M3 «شبعانين» + M4 «شغل للجميع»: monthly ledger windows ───────
{
  let scn = createScenarioState();
  let coin = unlockedCoin();
  let r = observeScenarioMonth(scn, coin, monthFacts());
  scn = r.scenario; coin = r.coin;
  check('M3: a month with any food deficit resets (never starts) the window',
    scn.missions.fed.windowDays === 0 && scn.missions.fed.status === 'active');
  r = observeScenarioMonth(scn, coin, monthFacts({ foodClean: true }));
  scn = r.scenario; coin = r.coin;
  check('M3: one fully clean food month completes the 30-day window',
    scn.missions.fed.status === 'completed' &&
      coin.missionQueue.some((q) => q.id === scn.missions.fed.paymentId),
    JSON.stringify(scn.missions.fed));

  r = observeScenarioMonth(scn, coin, monthFacts({ ableUnemployed: 0, wagesFullyPaid: false }));
  scn = r.scenario; coin = r.coin;
  check('M4: employed-but-unpaid (arrears) does not count — paid wages only',
    scn.missions.work.windowDays === 0 && scn.missions.work.status === 'active');
  r = observeScenarioMonth(scn, coin, monthFacts({ ableUnemployed: 1, wagesFullyPaid: true }));
  scn = r.scenario; coin = r.coin;
  check('M4: one able unemployed citizen resets the window',
    scn.missions.work.windowDays === 0);
  r = observeScenarioMonth(scn, coin, monthFacts({ ableUnemployed: 0, wagesFullyPaid: true }));
  scn = r.scenario; coin = r.coin;
  check('M4: a month of zero able-unemployed with every wage paid completes it',
    scn.missions.work.status === 'completed' &&
      coin.missionQueue.some((q) => q.id === scn.missions.work.paymentId),
    JSON.stringify(scn.missions.work));
}

// ── M5 «سوق حي»: first licensed business, solvent 30 days ────────
{
  let scn = createScenarioState();
  let coin = unlockedCoin();
  let r = observeScenarioDay(scn, coin, dayFacts({ level: 2 }));
  scn = r.scenario; coin = r.coin;
  check('M5: before any licensed business exists the mission stays locked',
    scn.missions.market.status === 'locked');
  r = observeScenarioDay(scn, coin, dayFacts({ level: 2, business: { cubeId: 42, solvent: true } }));
  scn = r.scenario; coin = r.coin;
  check('M5: the first licensed business offers and starts the mission',
    scn.missions.market.status === 'active' && scn.marketCubeId === 42 &&
      scn.missions.market.windowDays === 1,
    JSON.stringify({ m: scn.missions.market, cube: scn.marketCubeId }));
  for (let i = 0; i < 28; i++) {
    r = observeScenarioDay(scn, coin, dayFacts({ level: 2, business: { cubeId: 42, solvent: true } }));
    scn = r.scenario; coin = r.coin;
  }
  r = observeScenarioDay(scn, coin, dayFacts({ level: 2, business: { cubeId: 42, solvent: false } }));
  scn = r.scenario; coin = r.coin;
  check('M5: an illiquid day at day 29 resets the window',
    scn.missions.market.windowDays === 0 && scn.missions.market.status === 'active');
  for (let i = 0; i < 10; i++) {
    r = observeScenarioDay(scn, coin, dayFacts({ level: 2, business: { cubeId: 42, solvent: true } }));
    scn = r.scenario; coin = r.coin;
  }
  r = observeScenarioDay(scn, coin, dayFacts({ level: 2, business: { cubeId: 42, solvent: true }, kingTransferToBusinessSilver: 500 }));
  scn = r.scenario; coin = r.coin;
  check('M5: a king transfer into the business resets the window (no pumped solvency)',
    scn.missions.market.windowDays === 0);
  r = observeScenarioDay(scn, coin, dayFacts({ level: 2, business: null }));
  scn = r.scenario; coin = r.coin;
  check('M5: when the tracked business dies the mission retargets (window cleared)',
    scn.marketCubeId === null && scn.missions.market.status === 'active');
  r = observeScenarioDay(scn, coin, dayFacts({ level: 2, business: { cubeId: 77, solvent: true } }));
  scn = r.scenario; coin = r.coin;
  for (let i = 0; i < 29; i++) {
    r = observeScenarioDay(scn, coin, dayFacts({ level: 2, business: { cubeId: 77, solvent: true } }));
    scn = r.scenario; coin = r.coin;
  }
  check('M5: the retargeted business completes after its own clean 30 days',
    scn.missions.market.status === 'completed' && scn.marketCubeId === 77 &&
      coin.missionQueue.some((q) => q.id === scn.missions.market.paymentId),
    JSON.stringify({ m: scn.missions.market, cube: scn.marketCubeId }));
}

// ── Idempotence: the same day observed twice counts once ─────────
{
  let scn = createScenarioState();
  const coin = unlockedCoin();
  const facts = dayFacts({ level: 2, homelessResidents: 0 });
  const once = observeScenarioDay(scn, coin, facts);
  const twice = observeScenarioDay(once.scenario, once.coin, facts);
  check('IDEM: re-observing the same day changes nothing',
    twice.scenario === once.scenario &&
      once.scenario.missions.roofs.windowDays === 1);
}

// ── Flag discipline + processor integration ───────────────────────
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
    hungerFlag: s.hungerFlag, isOffline: true,
    eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth,
    estates: s.estates, cemetery: s.cemetery, inheritanceTrusts: s.inheritanceTrusts,
    chains: s.chains, populationLedger: s.populationLedger,
    salarySystem: s.salarySystem, treasurySilver: s.treasurySilver,
    minimumWageGold: s.minimumWageGold,
    kingsCoin: s.kingsCoin,
    level: s.level,
    day: (s.totalMonths + 1) * 30 + 1, rng: () => 0.5,
    ...over,
  };
}
{
  const off = createFreshGameState(1700000000000, 7);
  check('FLAG: a default genesis carries no scenario flag and no scenario state',
    off.scenarioEnabled === undefined && off.scenario === undefined);
  const offSave = serializeGameState(off, 1700000000000);
  check('FLAG: an OFF save serializes without any scenario keys',
    !('scenarioEnabled' in offSave) && !('scenario' in offSave));
  const mpOff = runMonthlyProcessor(processorInput(off));
  check('FLAG: the processor returns no scenario state when not threaded',
    mpOff.scenario === undefined);

  const on = createFreshGameState(1700000000000, 7, undefined, undefined, undefined, true);
  check('FLAG: an ON genesis carries the flag and a fresh scenario state',
    on.scenarioEnabled === true && !!on.scenario &&
      on.scenario.missions.founding.status === 'active');
  const onSave = serializeGameState(on, 1700000000000);
  check('FLAG: an ON save persists flag + state',
    (onSave as unknown as Record<string, unknown>).scenarioEnabled === true &&
      !!(onSave as unknown as Record<string, unknown>).scenario);
  const re = hydrateGameState(onSave);
  check('FLAG: hydrate restores the ON state, and OFF stays OFF',
    re.scenarioEnabled === true && !!re.scenario &&
      hydrateGameState(offSave).scenarioEnabled === undefined);

  // A village-standing month through the real processor: founding
  // completes, its milestone payment is enqueued BEFORE the boundary
  // conversion, and the fund book reconciles with the real purse.
  let s: GameState = { ...on, level: 2, gold: 1400 };
  s = { ...s, kingsCoin: { ...s.kingsCoin, unlocked: true, rankIndex: 0 } };
  const mp = runMonthlyProcessor(processorInput(s, {
    scenarioEnabled: true,
    scenario: s.scenario,
  }));
  check('INT: the processor returns the scenario state when threaded',
    !!mp.scenario && !!mp.kingsCoin);
  check('INT: founding completed through the processor month',
    mp.scenario?.missions.founding.status === 'completed' ||
      mp.scenario?.missions.founding.status === 'paid',
    JSON.stringify(mp.scenario?.missions.founding));
  if (mp.scenario && mp.kingsCoin) {
    const v = verifyFundBook(mp.scenario, mp.kingsCoin);
    check('INT: the fund book reconciles with the mission purse after the month',
      v.ok, JSON.stringify(v));
    check('INT: if the founding reward was paid this month, its payout is in the book',
      mp.scenario.missions.founding.status !== 'paid' ||
        mp.scenario.fundLines.some(
          (l) => l.kind === 'payout' && l.paymentId === mp.scenario!.missions.founding.paymentId
        ),
      JSON.stringify(mp.scenario.fundLines));
  }
}

// ── Hydrate sanitizer ─────────────────────────────────────────────
{
  const cleaned = sanitizeScenarioStateOnHydrate({
    fundLines: [{ seq: 1, month: 1, day: 30, kind: 'surplus', amountSilver: 500 }],
    nextLineSeq: 2,
    missions: {
      founding: { status: 'completed', windowDays: 0, lockedPriceSilver: 1000, paymentId: 'kc-pay-1' },
      roofs: { status: 'bogus', windowDays: -3, lockedPriceSilver: 5 },
    },
    marketCubeId: 42,
    lastObservedDay: 30,
  });
  check('HYD: valid progress survives, malformed progress is rebuilt locked',
    cleaned.missions.founding.status === 'completed' &&
      cleaned.missions.roofs.status === 'locked' &&
      cleaned.missions.fed.status === 'locked' &&
      cleaned.marketCubeId === 42 && cleaned.fundLines.length === 1,
    JSON.stringify(cleaned.missions));
  check('HYD: garbage hydrates to a fresh state',
    sanitizeScenarioStateOnHydrate('garbage').missions.founding.status === 'active');
}

console.log(`\nSCENARIO-MISSIONS SUITE: pass=${pass} fail=${fail}`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
