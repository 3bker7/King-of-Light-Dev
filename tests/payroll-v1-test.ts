// Board repair V1 (مجلس الإدارة, vote V1 — 11 + 2 amendments, 0
// against): the salary repair. Floor live at 12, crew-total 25%
// premium («علاوة النظام الشهري»), the real choice moment, switches
// at the boundary only, pro-rated first advances, REAL daily
// settlement, and the advisor's payroll warning — all proven here
// against the settlement engine and the monthly processor.
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../repo/src/game/gameState';
import { serializeGameState } from '../repo/src/game/save';
import { stampSaveIntegrity } from '../repo/src/game/saveIntegrity';
import { runMonthlyProcessor } from '../repo/src/game/monthlyProcessor';
import {
  getCrownCrewAssignments,
  runLaborMatching,
} from '../repo/src/game/laborOffice';
import {
  settleDailyWageDay,
  settleMonthlyAdvance,
  sweepExitedCitizenSilver,
} from '../repo/src/game/wageSettlement';
import { purseAdd, type SilverPurse } from '../repo/src/game/silver';
import { advisorBriefing } from '../repo/src/game/advisor';
import type {
  Citizen,
  GameState,
  MonthlyProcessorInput,
} from '../repo/src/game/types';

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

const valueOf = (c: Citizen) => c.wealth * 100 + (c.wageSilver ?? 0);
const NO_TAX = { mode: 'none' as const, percent: 0 };

function cubeAt(s: GameState, col: number, row: number) {
  return s.cubes[row * 12 + col];
}

/** Genesis fixture repair (world-placement adoption, 2026-12-06): the
 * Diamond & Designs Store stands on an owned genesis cube (143 in
 * round 1; relocated to 118 by fix round 2's property audit), and under
 * the clearance law (a placement may never seal a building's door) a
 * hard-coded sea cube is a fragile assumption — with the shop at 143
 * the old sea cube (129) was outright unlawful. The fixture's intent is
 * "a sea, somewhere lawful": place it on the first owned empty cube
 * where the placement actually lands. */
function placeSea(s: GameState): GameState {
  for (const c of s.cubes) {
    if (c.owner !== 'player' || c.themeId !== null || c.secondThemeId !== null) continue;
    const next = gameReducer(s, { type: 'PLACE_THEME', cubeId: c.id, themeId: 'sea' });
    if (next.cubes[c.id].themeId === 'sea') return next;
  }
  return s;
}

/** Genesis + a staffed farm and a staffed sea (the reasonable
 * player's first workplaces), crews seated by labor matching.
 * Guards-as-citizens migration (2026-12-06): the same matching also
 * seats the palace's two real guards in every fixture below — the
 * expected totals count all three crews (farm 2 + sea 2 + palace 2
 * = 6 crown workers), which is the new world truth, not a fudge. */
function farmSeaState(seed = 13): GameState {
  let s = createFreshGameState(seed);
  s = placeSea(s);
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 9, 11).id, themeId: 'farm' });
  const matched = runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths);
  return { ...s, citizens: matched.citizens };
}

function processorInput(
  s: GameState,
  over: Partial<MonthlyProcessorInput> = {}
): MonthlyProcessorInput {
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
    chains: s.chains, populationLedger: s.populationLedger,
    salarySystem: s.salarySystem, treasurySilver: s.treasurySilver,
    minimumWageGold: s.minimumWageGold,
    day: (s.totalMonths + 1) * 30 + 1, rng: () => 0.5,
    ...over,
  };
}

// ---------------------------------------------------------------------------
// A. Floor-12 activation: the reasonable player's month-1 advance is
// the panel's predicted ~60 under the monthly system (was 56 under
// the retired per-worker rounding at floor 0).
// ---------------------------------------------------------------------------
{
  let s = farmSeaState();
  const crew = getCrownCrewAssignments(s.citizens, s.cubes, s.population);
  check('A fixture: farm + sea + palace fully crewed (6 workers)', crew.workers === 6, `workers=${crew.workers}`);
  // The king picks monthly at the first choice moment (queued at
  // genesis, effective at the month-1 boundary).
  s = gameReducer(s, { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
  check('A: the monthly choice queues for the boundary', s.salarySystem.mode === 'daily' && s.salarySystem.pendingMode === 'monthly');
  const mp = runMonthlyProcessor(processorInput(s, { isOffline: true }));
  check('A: the switch took effect AT the boundary and locked from it', mp.salarySystem.mode === 'monthly' && mp.salarySystem.lockedUntilMonth === 4, JSON.stringify(mp.salarySystem));
  check('A: month-1 advance at the live floor of 12 is exactly 90 (60 farm+sea panel prediction + 30 for the two palace guards)', mp.lastPayroll.due === 90 && mp.lastPayroll.paid === 90, JSON.stringify(mp.lastPayroll));
  check('A: the advance is ledgered under the new honest name', mp.ledgerItems.some((e) => e.labelAr.includes('علاوة النظام الشهري')), mp.ledgerItems.map((e) => e.labelAr).join(' | '));
  check('A: no ledger line anywhere carries the retired name', !mp.ledgerItems.some((e) => e.labelAr.includes('بدل تأخير')));
  check('A: the treasury stayed solvent through the advance', mp.gold >= 0, `gold=${mp.gold}`);
}

// ---------------------------------------------------------------------------
// B. Crew-total premium exactness in silver (unit settlement).
// Farm crew of 2 at wage 10 advances 25 — never the retired 26.
// ---------------------------------------------------------------------------
{
  const s = farmSeaState();
  const before = new Map(s.citizens.map((c) => [c.id, valueOf(c)]));
  const res = settleMonthlyAdvance({
    citizens: s.citizens, cubes: s.cubes, population: s.population,
    minimumWageGold: 0, taxPolicy: NO_TAX,
    treasury: { gold: 1000, silver: 0 }, palaceGold: 0,
    arrears: { gold: 0, silver: 0 }, boundaryDay: 31,
  });
  const gain = (id: number) =>
    valueOf(res.citizens.find((c) => c.id === id)!) - (before.get(id) ?? 0);
  const { crew } = getCrownCrewAssignments(s.citizens, s.cubes, s.population);
  const farmCrew = crew.filter((m) => m.themeId === 'farm');
  const seaCrew = crew.filter((m) => m.themeId === 'sea');
  const palaceCrew = crew.filter((m) => m.themeId === 'palace');
  check('B: each farm worker gains exactly 1,250 silver (wage 10 x 125%)',
    farmCrew.every((m) => gain(m.citizen.id) === 1250),
    farmCrew.map((m) => gain(m.citizen.id)).join(','));
  check('B: the farm crew total is exactly 25 gold, not 26',
    farmCrew.reduce((sum, m) => sum + gain(m.citizen.id), 0) === 2500);
  check('B: each sea worker gains exactly 1,500 silver (wage 12 x 125%)',
    seaCrew.every((m) => gain(m.citizen.id) === 1500),
    seaCrew.map((m) => gain(m.citizen.id)).join(','));
  check('B: each palace guard gains exactly 1,500 silver (wage 12 x 125%) — guards are paid like every crown hand',
    palaceCrew.length === 2 && palaceCrew.every((m) => gain(m.citizen.id) === 1500),
    palaceCrew.map((m) => gain(m.citizen.id)).join(','));
  check('B: settlement due == paid == 8,500 silver (5,500 farm+sea + 3,000 palace), treasury lost exactly that',
    res.dueSilver === 8500 && res.paidSilver === 8500 &&
      res.treasury.gold === 915 && res.treasury.silver === 0,
    `due=${res.dueSilver} paid=${res.paidSilver} treasury=${res.treasury.gold}/${res.treasury.silver}`);
}

// ---------------------------------------------------------------------------
// C. Pro-rated first advance (hacker amendment): an arrival present
// 11 of 30 days draws exactly 11/30 of his advance, silver-exact.
// ---------------------------------------------------------------------------
{
  const s = farmSeaState();
  const { crew } = getCrownCrewAssignments(s.citizens, s.cubes, s.population);
  const seaHand = crew.find((m) => m.themeId === 'sea')!;
  const farmHand = crew.find((m) => m.themeId === 'farm')!;
  const citizens = s.citizens.map((c) =>
    c.id === seaHand.citizen.id ? { ...c, arrivedDay: 20 } : c
  );
  const before = new Map(citizens.map((c) => [c.id, valueOf(c)]));
  const res = settleMonthlyAdvance({
    citizens, cubes: s.cubes, population: s.population,
    minimumWageGold: 0, taxPolicy: NO_TAX,
    treasury: { gold: 1000, silver: 0 }, palaceGold: 0,
    arrears: { gold: 0, silver: 0 }, boundaryDay: 31,
  });
  const gain = (id: number) =>
    valueOf(res.citizens.find((c) => c.id === id)!) - (before.get(id) ?? 0);
  check('C: arrival on day 20 of the month draws exactly 550 of 1,500 silver (11/30)',
    gain(seaHand.citizen.id) === 550, `gain=${gain(seaHand.citizen.id)}`);
  check('C: a lifelong resident draws the full advance (no pro-ration)',
    gain(farmHand.citizen.id) === 1250, `gain=${gain(farmHand.citizen.id)}`);
}

// ---------------------------------------------------------------------------
// D. REAL daily settlement: 30 daily pays sum EXACTLY to the monthly
// wage per citizen; purses return to their start; a mid-month
// arrival is paid only for his days; a death sweeps his fraction
// back — world silver value conserved every single day.
// ---------------------------------------------------------------------------
{
  const s = farmSeaState();
  let citizens = s.citizens;
  let treasury: SilverPurse = { gold: 500, silver: 0 };
  const palaceGold = 0;
  const worldValue = () =>
    treasury.gold * 100 + treasury.silver +
    citizens.reduce((sum, c) => sum + valueOf(c), 0) + palaceGold * 100;
  const value0 = worldValue();
  const gains = new Map<number, number>();
  const before = new Map(citizens.map((c) => [c.id, valueOf(c)]));
  let conservedEveryDay = true;
  for (let d = 1; d <= 30; d++) {
    const res = settleDailyWageDay({
      citizens, cubes: s.cubes, population: s.population,
      minimumWageGold: 12, taxPolicy: NO_TAX,
      treasury, palaceGold, arrears: { gold: 0, silver: 0 }, dayOfMonth: d,
    });
    citizens = res.citizens;
    treasury = res.treasury;
    if (worldValue() !== value0) conservedEveryDay = false;
  }
  for (const c of citizens) gains.set(c.id, valueOf(c) - (before.get(c.id) ?? 0));
  const { crew } = getCrownCrewAssignments(s.citizens, s.cubes, s.population);
  check('D: every crew citizen\'s 30 daily pays sum EXACTLY to his monthly wage (1,200 silver at the floor)',
    crew.every((m) => gains.get(m.citizen.id) === 1200),
    crew.map((m) => gains.get(m.citizen.id)).join(','));
  check('D: world silver value conserved on every one of the 30 days', conservedEveryDay);
  check('D: after a full month the treasury purse is back to whole gold (carries returned)',
    treasury.silver === 0 && treasury.gold === 500 - 72,
    `treasury=${treasury.gold}/${treasury.silver}`);
  check('D: after a full month every citizen\'s silver fraction is back to 0',
    crew.every((m) => (citizens.find((c) => c.id === m.citizen.id)?.wageSilver ?? 0) === 0));

  // Odd silver: a farm worker at wage 10 (floor 0) is paid exactly
  // 33 silver on day 1 — sub-gold money is real, held, and shown.
  const s2 = farmSeaState();
  const day1 = settleDailyWageDay({
    citizens: s2.citizens, cubes: s2.cubes, population: s2.population,
    minimumWageGold: 0, taxPolicy: NO_TAX,
    treasury: { gold: 100, silver: 0 }, palaceGold: 0,
    arrears: { gold: 0, silver: 0 }, dayOfMonth: 1,
  });
  const crew2 = getCrownCrewAssignments(s2.citizens, s2.cubes, s2.population);
  const farmHand2 = crew2.crew.find((m) => m.themeId === 'farm')!;
  const paid2 = day1.citizens.find((c) => c.id === farmHand2.citizen.id)!;
  check('D: day 1 of a 10/month wage pays exactly 33 silver (held as a fraction)',
    paid2.wealth === farmHand2.citizen.wealth && (paid2.wageSilver ?? 0) === 33,
    `wealth=${paid2.wealth} silver=${paid2.wageSilver}`);

  // Mid-month arrival + death with the mint-rule sweep (a lone
  // sea: crew of 2 at wage 12, the floor's twin).
  let s3 = createFreshGameState(13);
  s3 = placeSea(s3);
  const matched3 = runLaborMatching(s3.citizens, s3.cubes, s3.population, s3.totalMonths);
  s3 = { ...s3, citizens: matched3.citizens };
  const shopCube = s3.cubes.find((c) => c.themeId === 'sea')!;
  // Unseat the shop's second hand: he "arrives" (is seated) on day 11.
  const shopCrew = getCrownCrewAssignments(s3.citizens, s3.cubes, s3.population).crew
    .filter((m) => m.themeId === 'sea');
  check('D fixture: the sea seats 2 hands', shopCrew.length === 2, `crew=${shopCrew.length}`);
  const lateHand = shopCrew[1].citizen;
  const earlyHand = shopCrew[0].citizen;
  let citizens3 = s3.citizens.map((c) =>
    c.id === lateHand.id ? { ...c, jobCubeId: null, jobSlot: null, jobThemeId: null } : c
  );
  let treasury3: SilverPurse = { gold: 500, silver: 0 };
  let palace3 = 0;
  // A dead citizen's GOLD wealth does not vanish: the estate
  // system holds it for his heirs (inheritance suite's ground).
  // Only his silver fraction is this suite's business (the sweep).
  let estate3 = 0;
  const value3 = () =>
    treasury3.gold * 100 + treasury3.silver + palace3 * 100 + estate3 +
    citizens3.reduce((sum, c) => sum + valueOf(c), 0);
  const startValue3 = value3();
  const startWealth = new Map(citizens3.map((c) => [c.id, valueOf(c)]));
  let conserved3 = true;
  for (let d = 1; d <= 30; d++) {
    if (d === 11) {
      citizens3 = citizens3.map((c) =>
        c.id === lateHand.id
          ? { ...c, jobCubeId: shopCube.id, jobSlot: lateHand.jobSlot ?? 1, jobThemeId: 'sea' as const }
          : c
      );
    }
    const res = settleDailyWageDay({
      citizens: citizens3, cubes: s3.cubes, population: s3.population,
      minimumWageGold: 12, taxPolicy: NO_TAX,
      treasury: treasury3, palaceGold: palace3, arrears: { gold: 0, silver: 0 }, dayOfMonth: d,
    });
    citizens3 = res.citizens;
    treasury3 = res.treasury;
    palace3 = res.palaceGold;
    if (d === 15) {
      // The early sea hand dies after day 15's pay: his held
      // fraction sweeps back to the treasury (the mint rule), and
      // his gold wealth passes to his estate (held, not burned).
      const beforeExit = citizens3;
      const dead = beforeExit.find((c) => c.id === earlyHand.id)!;
      citizens3 = citizens3.filter((c) => c.id !== earlyHand.id);
      const swept = sweepExitedCitizenSilver(beforeExit, citizens3);
      treasury3 = purseAdd(treasury3, swept);
      estate3 += dead.wealth * 100;
    }
    if (value3() !== startValue3) conserved3 = false;
  }
  const lateGain = valueOf(citizens3.find((c) => c.id === lateHand.id)!) - (startWealth.get(lateHand.id) ?? 0);
  check('D: a hand seated on day 11 is paid exactly his 20 days (800 of 1,200 silver)',
    lateGain === 800, `gain=${lateGain}`);
  check('D: world value conserved across the arrival AND the death (sweep, no burn)',
    conserved3);
}

// ---------------------------------------------------------------------------
// E. Daily arrears: an empty treasury pays nothing, mints nothing,
// and the unpaid due lands in the arrears pool exactly.
// ---------------------------------------------------------------------------
{
  const s = farmSeaState();
  const res = settleDailyWageDay({
    citizens: s.citizens, cubes: s.cubes, population: s.population,
    minimumWageGold: 12, taxPolicy: NO_TAX,
    treasury: { gold: 0, silver: 0 }, palaceGold: 0,
    arrears: { gold: 0, silver: 0 }, dayOfMonth: 1,
  });
  check('E: empty treasury -> paid 0, due carried to the arrears pool exactly',
    res.paidSilver === 0 && res.dueSilver > 0 &&
      res.arrears.gold * 100 + res.arrears.silver === res.dueSilver,
    `due=${res.dueSilver} arrears=${res.arrears.gold}/${res.arrears.silver}`);
  check('E: no balance ever goes negative', res.treasury.gold >= 0 && res.treasury.silver >= 0 && res.palaceGold >= 0);

  // Processor level: a broke kingdom on the daily system ends the
  // month with arrears recorded and a non-negative treasury.
  let broke = farmSeaState();
  broke = { ...broke, gold: 0, palaceOfPeople: { ...broke.palaceOfPeople, gold: 0 } };
  broke = gameReducer(broke, { type: 'SET_SALARY_SYSTEM', mode: 'daily' });
  const mp = runMonthlyProcessor(processorInput(broke, { isOffline: true }));
  check('E: processor month with no money -> arrears recorded, treasury never negative',
    mp.gold >= 0 && (mp.arrears > 0 || (mp.salarySystem.unpaidSilver ?? 0) > 0) && mp.lastPayroll.paid < mp.lastPayroll.due,
    `gold=${mp.gold} arrears=${mp.arrears} unpaidSilver=${mp.salarySystem.unpaidSilver} payroll=${JSON.stringify(mp.lastPayroll)}`);
}

// ---------------------------------------------------------------------------
// F. The switch seam: pay under the old system up to the boundary,
// the new system from the boundary — never both, never twice.
// ---------------------------------------------------------------------------
{
  // monthly -> daily: at the effective boundary NO advance is paid.
  let s = farmSeaState();
  s = {
    ...s,
    salarySystem: {
      mode: 'monthly', lockedUntilMonth: 0, choiceMade: true,
      pendingMode: 'daily', pendingEffectiveMonth: 1,
      unpaidSilver: 0, monthDueSilver: 0, monthPaidSilver: 0,
    },
  };
  const mp = runMonthlyProcessor(processorInput(s, { isOffline: false, dailySettlement: 'live' }));
  check('F: monthly->daily resolves at the boundary (mode daily, lock from the boundary)',
    mp.salarySystem.mode === 'daily' && mp.salarySystem.lockedUntilMonth === 4 && !mp.salarySystem.pendingMode,
    JSON.stringify(mp.salarySystem));
  check('F: no advance is paid at the daily switch boundary (no double-pay)',
    !mp.ledgerItems.some((e) => e.labelAr.includes('رواتب مقدمة')) && mp.lastPayroll.due === 0,
    `payroll=${JSON.stringify(mp.lastPayroll)}`);

  // daily -> monthly: at the effective boundary the advance is paid
  // exactly once (farm + sea + palace at the floor: 90), and nothing else.
  let s2 = farmSeaState();
  s2 = {
    ...s2,
    salarySystem: {
      mode: 'daily', lockedUntilMonth: 0, choiceMade: true,
      pendingMode: 'monthly', pendingEffectiveMonth: 1,
      unpaidSilver: 0, monthDueSilver: 0, monthPaidSilver: 0,
    },
  };
  const mp2 = runMonthlyProcessor(processorInput(s2, { isOffline: true }));
  check('F: daily->monthly pays the advance exactly once at the boundary (90)',
    mp2.salarySystem.mode === 'monthly' && mp2.lastPayroll.due === 90 && mp2.lastPayroll.paid === 90,
    `payroll=${JSON.stringify(mp2.lastPayroll)} mode=${mp2.salarySystem.mode}`);
  check('F: the choice card is raised at a boundary while no choice was made',
    (() => {
      const s3 = farmSeaState();
      const mp3 = runMonthlyProcessor(processorInput(s3, { isOffline: true }));
      return mp3.salarySystem.choicePending === true && mp3.salarySystem.choiceMade === false;
    })());
}

// ---------------------------------------------------------------------------
// G. Advisor warning: projected payroll over 25% of (treasury +
// palace) is shown with the real numbers; a solvent kingdom is not
// warned.
// ---------------------------------------------------------------------------
{
  let s = farmSeaState();
  s = gameReducer(s, { type: 'SET_MINIMUM_WAGE', amount: 1000 });
  const briefing = advisorBriefing(s);
  const warning = briefing.lines.find((l) => l.textAr.includes('رواتب الشهر القادم المتوقعة'));
  check('G: the advisor warns with the real projection (6 workers x 1,000 floor = 6,000)',
    Boolean(warning) && warning!.textAr.includes('6000'),
    warning?.textAr ?? 'no warning line');
  const calm = advisorBriefing(farmSeaState());
  check('G: no warning when the payroll is well inside the quarter',
    !calm.lines.some((l) => l.textAr.includes('رواتب الشهر القادم المتوقعة')));
}

// ---------------------------------------------------------------------------
// H. Hydrate hardening of every new field (red-team): forged choice
// state, pending switches, pro-ration data and silver purses all
// sanitize; a legitimate pending switch survives the round trip.
// ---------------------------------------------------------------------------
{
  const s = farmSeaState();
  const saved = serializeGameState(s, 1000);
  const forged = stampSaveIntegrity({
    ...saved,
    treasurySilver: 250,
    salarySystem: {
      mode: 'weekly', lockedUntilMonth: 999999,
      pendingMode: 'weekly', pendingEffectiveMonth: 999999,
      choiceMade: 'yes', choicePending: 1,
      unpaidSilver: 5000, monthDueSilver: -3, monthPaidSilver: 1e9,
    },
    citizens: saved.citizens.map((c, i) =>
      i === 0 ? { ...c, wageSilver: 300, arrivedDay: -4 } : c
    ),
  } as never);
  const h = hydrateGameState(forged);
  check('H: forged mode falls back to daily; forged lock clamped to the horizon',
    h.salarySystem.mode === 'daily' && h.salarySystem.lockedUntilMonth <= h.totalMonths + 3,
    JSON.stringify(h.salarySystem));
  check('H: forged pending switch does not survive', !h.salarySystem.pendingMode);
  check('H: forged silver fields clamp into range',
    h.treasurySilver <= 99.5 && (h.salarySystem.unpaidSilver ?? 0) <= 99 &&
      (h.salarySystem.monthDueSilver ?? 0) >= 0 &&
      (h.citizens[0].wageSilver ?? 0) <= 99.5,
    `treasurySilver=${h.treasurySilver} unpaid=${h.salarySystem.unpaidSilver} citizenSilver=${h.citizens[0].wageSilver}`);
  check('H: a negative forged arrival day is dropped (lifelong resident)',
    h.citizens[0].arrivedDay === undefined || h.citizens[0].arrivedDay === null);

  let legit = gameReducer(farmSeaState(), { type: 'SET_SALARY_SYSTEM', mode: 'monthly' });
  const rt = hydrateGameState(serializeGameState(legit, 1000));
  check('H: a legitimate pending switch survives save/load intact',
    rt.salarySystem.pendingMode === 'monthly' && rt.salarySystem.pendingEffectiveMonth === 1 && rt.salarySystem.mode === 'daily',
    JSON.stringify(rt.salarySystem));
}

console.log(`\n==== PAYROLL V1 (BOARD REPAIR) RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log(`FAILURES: ${failures.join(' | ')}`);
