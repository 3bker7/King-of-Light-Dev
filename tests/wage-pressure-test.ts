/**
 * Mizan م4 — wage-pressure loop suite (sandbox/m4-wage-pressure).
 *
 * Proves the mechanism the board approved (BOARD-REVIEW.md,
 * conditions C1–C8): the signal's math, its gradual bounded
 * dynamics, the pricing of held posts vs unheld posts vs arrears,
 * the private ad wage, the allowance's measured income, the
 * hydrate sanitizer, and the C8 demolition-to-depress scenario
 * (measured, gradualism asserted). Imports resolve against THIS
 * sandbox's src — at adoption the suite moves to the shared tests
 * tree with '../repo/src' paths, unchanged otherwise.
 */
import { THEMES, WAGE_BY_THEME } from '../repo/src/game/constants';
import { createFreshGameState, hydrateGameState } from '../repo/src/game/gameState';
import { measureHouseholdIncome } from '../repo/src/game/livingAllowance';
import { computeMonthlyPayroll, flooredWage } from '../repo/src/game/payroll';
import { getPrivateAdWage } from '../repo/src/game/privateJobs';
import { serializeGameState } from '../repo/src/game/save';
import { stampSaveIntegrity } from '../repo/src/game/saveIntegrity';
import { dailyWageSilver, monthlyAdvanceSilver } from '../repo/src/game/silver';
import {
  computeWageMarket,
  evolveWagePressure,
  genesisWagePressure,
  sanitizeWagePressureOnHydrate,
  wageFactorFor,
  WAGE_PRESSURE_P,
} from '../repo/src/game/wagePressure';
import {
  settleArrearsPool,
  settleDailyWageDay,
  settleMonthlyAdvance,
} from '../repo/src/game/wageSettlement';
import type { Citizen, Cube, ThemeId } from '../repo/src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail?: string) {
  if (cond) {
    pass++;
    console.log(`  PASS ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
  }
}

const T0 = 1_700_000_000_000;

// ------------------------------------------------------------------
// Fixtures: minimal citizens/cubes carrying exactly the fields the
// labour-market functions read (real genesis citizens are used for
// the settlement tests, where the full record matters).
// ------------------------------------------------------------------
let nextId = 1;
function mkCitizen(over: Partial<Citizen>): Citizen {
  return {
    id: nextId++,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    cvFiled: false,
    cvFiledMonth: null,
    birthMonth: -240, // ~20 years old at month 0..12
    attrs: { physical: 5, professional: 5, social: 5, health: 5, intelligence: 5 },
    competenceByTheme: {},
    ...over,
  } as Citizen;
}
function mkCube(id: number, themeId: ThemeId | null, over: Partial<Cube> = {}): Cube {
  return {
    id,
    owner: 'player',
    themeId,
    secondThemeId: null,
    ...over,
  } as Cube;
}
/**
 * A CV citizen whose best fit (scoreCitizenForTheme = attrs ×
 * MATCH_WEIGHTS) is the clinic: intelligence/professional-heavy —
 * clinic and school share a weight row and clinic stands first in
 * THEMES order. (Competence records do not enter the score; attrs
 * are the steering truth, exactly as in the live game.)
 */
function clinicWaiter(month = 0): Citizen {
  return mkCitizen({
    cvFiled: true,
    cvFiledMonth: month,
    attrs: { physical: 1, professional: 10, social: 0, health: 1, intelligence: 10 },
  });
}
function seated(theme: ThemeId, cubeId: number): Citizen {
  return mkCitizen({ jobCubeId: cubeId, jobSlot: 0, jobThemeId: theme });
}

// ------------------------------------------------------------------
// 1. Pricing primitives: factor 1 reproduces the pre-م4 game exactly.
// ------------------------------------------------------------------
{
  let ok = true;
  for (const t of Object.keys(WAGE_BY_THEME) as ThemeId[]) {
    const base = WAGE_BY_THEME[t] ?? 0;
    if (flooredWage(base, 12, 1) !== flooredWage(base, 12)) ok = false;
    if (flooredWage(base, 12) !== Math.max(base, 12)) ok = false;
    if (getPrivateAdWage(t, 12, 1) !== getPrivateAdWage(t, 12)) ok = false;
  }
  check('PRICE: factor 1 === pre-م4 pricing for every theme (crown + private)', ok);
  check(
    'PRICE: pressure prices the post, floor outermost',
    flooredWage(12, 12, 1.35) === 16 && // round(16.2)
      flooredWage(16, 12, 0.65) === 12 && // round(10.4)=10 → floor 12
      flooredWage(18, 12, 0.8) === 14 && // round(14.4)
      flooredWage(10, 12, 1.35) === 14, // a low-table post may rise above the floor
  );
  check(
    'PRICE: private wage = table × factor × 1.15, floor outermost',
    getPrivateAdWage('farm', 12, 1.35) === 16 && // round(15.525)
      getPrivateAdWage('blacksmith', 12, 1.35) === 25 && // round(24.84)
      getPrivateAdWage('farm', 12, 0.65) === 14, // premium floor ceil(12×1.15)
  );
}

// ------------------------------------------------------------------
// 2. The signal: counts are real (D1), dynamics gradual + bounded.
// ------------------------------------------------------------------
{
  const farmWorkers = THEMES.farm.workers;
  const cubes = [mkCube(1, 'farm'), mkCube(2, 'farm')];
  const market0 = computeWageMarket([], cubes, 0);
  check(
    'SIGNAL D1: seats = ALL standing buildings, even with nobody to staff them',
    market0.farm?.seats === farmWorkers * 2 && market0.farm?.vacant === farmWorkers * 2,
    JSON.stringify(market0.farm),
  );

  // Scarce: seats stand empty, no waiters → ratio 1 → target 1.30.
  let st = genesisWagePressure();
  const path: number[] = [];
  for (let m = 0; m < 6; m++) {
    st = evolveWagePressure(st, [], cubes, m);
    path.push(st.factors.farm ?? 1);
  }
  check(
    'SIGNAL: scarcity climbs by at most +0.10/month to the K/P target 1.30',
    path[0] === 1.1 && path[1] === 1.2 && path[2] === 1.3 && path[5] === 1.3,
    path.join(','),
  );

  // Surplus: many qualified waiters, no vacancy → ratio 0 → 0.70.
  const clinicCubes = [mkCube(3, 'clinic'), mkCube(4, 'clinic')];
  const clinicSeats = THEMES.clinic.workers * 2;
  const clinicCrew = Array.from({ length: clinicSeats }, (_, i) =>
    seated('clinic', i < THEMES.clinic.workers ? 3 : 4),
  );
  const waiters = Array.from({ length: 9 }, () => clinicWaiter());
  let st2 = genesisWagePressure();
  const path2: number[] = [];
  for (let m = 0; m < 5; m++) {
    st2 = evolveWagePressure(st2, [...clinicCrew, ...waiters], clinicCubes, m);
    path2.push(st2.factors.clinic ?? 1);
  }
  check(
    'SIGNAL: surplus sinks by at most −0.10/month toward 0.70',
    path2[0] === 0.9 && path2[1] === 0.8 && path2[2] === 0.7 && path2[4] === 0.7,
    path2.join(','),
  );

  // Balanced (D4): full seats, empty queue → observation 0.5 → 1.
  const full = Array.from({ length: farmWorkers * 2 }, (_, i) =>
    seated('farm', i < farmWorkers ? 1 : 2),
  );
  let st3 = { factors: { farm: 1.3 }, ratioRing: { farm: [1, 1, 1] } };
  for (let m = 0; m < 4; m++) st3 = evolveWagePressure(st3, full, cubes, m);
  check(
    'SIGNAL D4: a balanced market eases the factor back to 1 (never jumps)',
    Math.abs((st3.factors.farm ?? 0) - 1) < 0.001,
    String(st3.factors.farm),
  );

  // Bounds under adversarial swings (clinic scarcity ↔ surplus).
  let st4 = genesisWagePressure();
  let inBand = true;
  for (let m = 0; m < 24; m++) {
    st4 = evolveWagePressure(
      st4,
      m % 2 === 0 ? [] : [...clinicCrew, ...waiters],
      clinicCubes,
      m,
    );
    const f = st4.factors.clinic ?? 1;
    if (f < 1 - WAGE_PRESSURE_P - 1e-9 || f > 1 + WAGE_PRESSURE_P + 1e-9) inBand = false;
    if ((st4.ratioRing.clinic ?? []).length > 3) inBand = false;
  }
  check('SIGNAL: factor never leaves [0.65, 1.35]; ring never exceeds 3', inBand);
}

// ------------------------------------------------------------------
// 3. D3 + C5: no seats ⇒ frozen factor, ring cleared, fresh restart.
// ------------------------------------------------------------------
{
  const cubes = [mkCube(1, 'farm')];
  let st = genesisWagePressure();
  for (let m = 0; m < 3; m++) st = evolveWagePressure(st, [], cubes, m);
  const frozen = st.factors.farm;
  st = evolveWagePressure(st, [], [], 3); // the farm is gone
  check(
    'D3: with no seats the factor freezes (it prices nothing)',
    st.factors.farm === frozen,
    `${frozen} -> ${st.factors.farm}`,
  );
  check(
    'C5: the gap clears the ring — a returning theme restarts fresh',
    st.ratioRing.farm === undefined,
  );
  st = evolveWagePressure(st, [], cubes, 4); // the farm returns, still scarce
  check(
    'C5: first observation after the gap is a ring of one',
    (st.ratioRing.farm ?? []).length === 1,
  );
}

// ------------------------------------------------------------------
// 4. D1 consistency: private seats and private employees are counted
//    by the same inclusiveness on both sides of the ratio.
// ------------------------------------------------------------------
{
  const shopWorkers = THEMES.shop.workers;
  const shopCube = mkCube(9, 'shop', { workplaceOwnerId: 7 } as Partial<Cube>);
  const employee = mkCitizen({
    jobCubeId: 9,
    jobSlot: 0,
    jobThemeId: 'shop',
    employerId: 7,
  });
  const m = computeWageMarket([employee], [shopCube], 0);
  check(
    'D1: a private business contributes its seats AND its seated employee',
    m.shop?.seats === shopWorkers && m.shop?.seated === 1,
    JSON.stringify(m.shop),
  );
}

// ------------------------------------------------------------------
// 5. Settlement: held posts priced by the market; unheld posts at
//    the table wage (C2); arrears never re-priced (C1).
// ------------------------------------------------------------------
{
  const s = createFreshGameState(T0);
  const farmIds = s.cubes.slice(0, 2).map((c) => c.id);
  const cubes = s.cubes.map((c) =>
    farmIds.includes(c.id)
      ? { ...c, owner: 'player' as const, themeId: 'farm' as ThemeId, secondThemeId: null }
      : { ...c, themeId: null, secondThemeId: null },
  );
  const workers = s.citizens.slice(0, 2).map((c) => ({
    ...c,
    jobCubeId: farmIds[0],
    jobSlot: 0 as const,
    jobThemeId: 'farm' as ThemeId,
    employerId: null,
  }));
  const citizens = [...workers, ...s.citizens.slice(2)];
  const base = {
    citizens,
    cubes,
    population: 4, // staffs both farm slots; slot B stays unheld
    minimumWageGold: 12,
    taxPolicy: s.taxPolicy,
    palaceGold: 0,
    arrears: { gold: 0, silver: 0 },
  };
  const farmWorkers = THEMES.farm.workers;
  const heldPlain = monthlyAdvanceSilver(flooredWage(10, 12)); // 12 → 1500
  const heldPressed = monthlyAdvanceSilver(flooredWage(10, 12, 1.35)); // 14 → 1750
  const unheldPlain = monthlyAdvanceSilver(flooredWage(10, 12)) * farmWorkers;

  const plain = settleMonthlyAdvance({ ...base, treasury: { gold: 100000, silver: 0 } });
  const pressed = settleMonthlyAdvance({
    ...base,
    treasury: { gold: 100000, silver: 0 },
    wagePressure: { farm: 1.35 },
  });
  check(
    'SETTLE: unfactored advance = held at table + unheld at table',
    plain.dueSilver === heldPlain * 2 + unheldPlain,
    `${plain.dueSilver} vs ${heldPlain * 2 + unheldPlain}`,
  );
  check(
    'SETTLE C2: factored advance moves ONLY the held posts (unheld stays at table)',
    pressed.dueSilver === heldPressed * 2 + unheldPlain,
    `${pressed.dueSilver} vs ${heldPressed * 2 + unheldPlain}`,
  );

  const dayPlain = settleDailyWageDay({
    ...base,
    treasury: { gold: 100000, silver: 0 },
    dayOfMonth: 15,
  });
  const dayPressed = settleDailyWageDay({
    ...base,
    treasury: { gold: 100000, silver: 0 },
    dayOfMonth: 15,
    wagePressure: { farm: 1.35 },
  });
  check(
    'SETTLE: the daily settler prices held posts by the same factor',
    dayPlain.dueSilver >= dailyWageSilver(12, 15) * 2 &&
      dayPressed.dueSilver - dayPlain.dueSilver ===
        (dailyWageSilver(14, 15) - dailyWageSilver(12, 15)) * 2,
    `${dayPlain.dueSilver} -> ${dayPressed.dueSilver}`,
  );

  // C1: the arrears pool is a fixed debt — a factor map changes
  // neither the amount paid nor any citizen's resulting purse.
  const withDebt = { ...base, arrears: { gold: 5, silver: 0 } };
  const poolPlain = settleArrearsPool({ ...withDebt, treasury: { gold: 100, silver: 0 } });
  const poolPressed = settleArrearsPool({
    ...withDebt,
    treasury: { gold: 100, silver: 0 },
    wagePressure: { farm: 1.35 },
  });
  const purse = (r: typeof poolPlain) =>
    r.citizens.map((c) => `${c.id}:${c.wealth}:${c.silver ?? 0}`).join('|');
  check(
    'SETTLE C1: arrears settle identically with and without a factor map (the full 500-silver pool pays out)',
    poolPlain.paidSilver === 500 &&
      poolPlain.paidSilver === poolPressed.paidSilver &&
      purse(poolPlain) === purse(poolPressed),
    `${poolPlain.paidSilver} vs ${poolPressed.paidSilver}`,
  );
}

// ------------------------------------------------------------------
// 6. Allowance measurement (D5/C6): income = the wage actually paid
//    for that job — crown effective, private the ad's own wage.
// ------------------------------------------------------------------
{
  const smithy = mkCube(1, 'blacksmith');
  const crownSmith = mkCitizen({ jobCubeId: 1, jobSlot: 0, jobThemeId: 'blacksmith' });
  const crownIncome = measureHouseholdIncome({
    members: [crownSmith],
    cubes: [smithy],
    minimumWageGold: 12,
    totalMonths: 0,
    wagePressure: { blacksmith: 1.35 },
  });
  check(
    'ALLOWANCE D5: a crown worker is measured at his effective wage (16 × 1.35 → 22)',
    crownIncome === flooredWage(16, 12, 1.35),
    String(crownIncome),
  );
  const shopCube = mkCube(2, 'shop', { workplaceOwnerId: 7 } as Partial<Cube>);
  const privateHand = mkCitizen({
    jobCubeId: 2,
    jobSlot: 0,
    jobThemeId: 'shop',
    employerId: 7,
  });
  const adIncome = measureHouseholdIncome({
    members: [privateHand],
    cubes: [shopCube],
    minimumWageGold: 12,
    totalMonths: 0,
    wagePressure: { shop: 1.35 },
    privateAds: [
      {
        id: 'pad-x',
        ownerId: 7,
        cubeId: 2,
        themeId: 'shop',
        wage: 19,
        filledBy: privateHand.id,
      } as never,
    ],
  });
  check(
    'ALLOWANCE C6: a private employee is measured at his own ad wage (19), not the crown formula',
    adIncome === 19,
    String(adIncome),
  );
}

// ------------------------------------------------------------------
// 7. Hydrate sanitizer: forged markets collapse into the legal band.
// ------------------------------------------------------------------
{
  const clean = sanitizeWagePressureOnHydrate({
    factors: { farm: 99, sea: 0.01, blacksmith: Number.NaN } as never,
    ratioRing: { farm: [0, 0.2, 0.4, 0.6, 1.7], bogus_theme: [1] } as never,
  });
  check(
    'HYDRATE: factors clamped to [0.65, 1.35], NaN + unknown themes dropped',
    clean.factors.farm === 1.35 &&
      clean.factors.sea === 0.65 &&
      clean.factors.blacksmith === undefined,
    JSON.stringify(clean.factors),
  );
  check(
    'HYDRATE: rings cut to the last 3 ratios, each within [0, 1]',
    JSON.stringify(clean.ratioRing.farm) === JSON.stringify([0.4, 0.6, 1]),
    JSON.stringify(clean.ratioRing),
  );
  check(
    'HYDRATE: absent state ⇒ genesis (every factor 1)',
    wageFactorFor(sanitizeWagePressureOnHydrate(undefined).factors, 'farm') === 1,
  );
}

// ------------------------------------------------------------------
// 8. State roundtrip: genesis carries the market state; a save with
//    factors hydrates back identical.
// ------------------------------------------------------------------
{
  const s = createFreshGameState(T0);
  check(
    'STATE: genesis wage pressure is the empty market (all factors 1)',
    Object.keys(s.wagePressure.factors).length === 0 &&
      wageFactorFor(s.wagePressure.factors, 'farm') === 1,
  );
  const withMarket = {
    ...s,
    wagePressure: { factors: { farm: 1.2 }, ratioRing: { farm: [1, 1] } },
  };
  const saved = stampSaveIntegrity(serializeGameState(withMarket, T0));
  const back = hydrateGameState(saved);
  check(
    'STATE: factors + ring survive serialize → hydrate bit-for-bit',
    back.wagePressure.factors.farm === 1.2 &&
      JSON.stringify(back.wagePressure.ratioRing.farm) === '[1,1]',
    JSON.stringify(back.wagePressure),
  );
}

// ------------------------------------------------------------------
// 9. C8 — the demolition-to-depress scenario, MEASURED: a king
//    demolishes half a scarce profession's buildings; the displaced
//    workers flood its queue and the factor sinks — but only at the
//    lawful ±0.10/month, priced here month by month.
// ------------------------------------------------------------------
{
  const clinicWorkers = THEMES.clinic.workers;
  const clinicCubes = [mkCube(1, 'clinic'), mkCube(2, 'clinic')];
  const crew = [
    ...Array.from({ length: clinicWorkers }, () => seated('clinic', 1)),
    ...Array.from({ length: clinicWorkers }, () => seated('clinic', 2)),
  ];
  // Fill only half the seats → vacant = clinicWorkers, waiters 0.
  const scarceCrew = crew.slice(0, clinicWorkers);
  let st = genesisWagePressure();
  for (let m = 0; m < 6; m++) st = evolveWagePressure(st, scarceCrew, clinicCubes, m);
  const peak = st.factors.clinic ?? 1;
  const peakWage = flooredWage(WAGE_BY_THEME.clinic ?? 0, 12, peak);

  // Demolition: cube 2 is razed; its (would-be) market shrinks to one
  // clinic, fully seated, and two displaced specialists file CVs.
  const displaced = [clinicWaiter(6), clinicWaiter(6)];
  const after = [...scarceCrew, ...displaced];
  const oneClinic = [clinicCubes[0]];
  const marketAfter = computeWageMarket(after, oneClinic, 6);
  check(
    'C8 setup: the displaced specialists really queue for the clinic (waiters = 2, vacant = 0)',
    marketAfter.clinic?.waiters === 2 && marketAfter.clinic?.vacant === 0,
    JSON.stringify(marketAfter.clinic),
  );
  const trajectory: number[] = [];
  let prev = peak;
  let gradual = true;
  for (let m = 6; m < 12; m++) {
    st = evolveWagePressure(st, after, oneClinic, m);
    const f = st.factors.clinic ?? 1;
    if (Math.abs(f - prev) > 0.1 + 1e-9) gradual = false;
    trajectory.push(f);
    prev = f;
  }
  const finalWage = flooredWage(WAGE_BY_THEME.clinic ?? 0, 12, prev);
  console.log(
    `  [C8 measurement] clinic factor at peak ${peak} (wage ${peakWage}); ` +
      `after demolition: ${trajectory.join(' → ')} (wage ${finalWage})`,
  );
  check(
    'C8: demolition depresses the wage ONLY gradually (≤0.10/month), never in one blow',
    gradual && peak === 1.3 && trajectory[0] === 1.2,
    trajectory.join(','),
  );
  check(
    'C8: the saving is bounded + bought with a razed building and a visible queue',
    finalWage < peakWage && finalWage >= flooredWage(WAGE_BY_THEME.clinic ?? 0, 12, 0.65),
    `${peakWage} -> ${finalWage}`,
  );
}

// ------------------------------------------------------------------
// 10. The migrated Tier-4 foundation assertions (D6): the same
//     intent — pressure answers scarcity, stays bounded — on the
//     new stateful API.
// ------------------------------------------------------------------
{
  const s = createFreshGameState(T0);
  const farmCubes = s.cubes.map((c) =>
    c.id === 9 * 12 + 9 ? { ...c, themeId: 'farm' as const } : c,
  );
  let scarce = genesisWagePressure();
  for (let m = 0; m < 4; m++) scarce = evolveWagePressure(scarce, [], farmCubes, m);
  const seatedAll = s.citizens.map((c) => ({
    ...c,
    jobCubeId: 9 * 12 + 9,
    jobSlot: 0 as const,
    jobThemeId: 'farm' as ThemeId,
  }));
  let staffed = genesisWagePressure();
  for (let m = 0; m < 4; m++) staffed = evolveWagePressure(staffed, seatedAll, farmCubes, m);
  check(
    'PRESSURE (migrated): vacant posts with no seekers push the factor up; a staffed market sits at the table wage',
    (scarce.factors.farm ?? 1) > (staffed.factors.farm ?? 1),
    `scarce ${scarce.factors.farm} staffed ${staffed.factors.farm}`,
  );
  check(
    'PRESSURE (migrated): factors stay inside the market band [0.65, 1.35]',
    Object.values(scarce.factors).every((v) => v >= 0.65 && v <= 1.35) &&
      Object.values(staffed.factors).every((v) => v >= 0.65 && v <= 1.35),
  );
  check(
    'PROJECTION: computeMonthlyPayroll with a factor map quotes the settlement wage',
    computeMonthlyPayroll(farmCubes, 10, 'daily', 1000, { farm: 1.35 }).due ===
      computeMonthlyPayroll(farmCubes, 10, 'daily', 1000).due,
    'at floor 1000 the floor swallows the factor — dues identical, as the law orders',
  );
}

console.log(`\n==== WAGE PRESSURE (م4) RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) {
  console.log('failures:', failures.join(' | '));
  process.exit(1);
}
