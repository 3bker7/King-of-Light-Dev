/**
 * V5 Prompt 12 — Health & Disease harness.
 *
 * Proves, against the real engine modules:
 *  1. Health is a pure function of real state (same state → same view;
 *     worse need history / homelessness / illness → lower score, with
 *     the deciding factors named).
 *  2. Deprivation raises disease incidence MEASURABLY in simulation
 *     (starved cohort vs fed cohort, identical otherwise, seeded RNG).
 *  3. Malnutrition onsets ONLY from real deprivation (fed cohort: zero).
 *  4. Treatment changes outcomes vs untreated (recovery up, deaths down).
 *  5. Clinic fees follow the payer order (patient → spouse → waived),
 *     medicine is really consumed, and gold is CONSERVED across fees
 *     and restock (totalWorldGold delta exactly 0 every month).
 *  6. Deaths happen ONLY through the mortality pipeline: the health
 *     pass nominates, processDeaths executes with cause 'disease' and
 *     the disease named in the eternal record.
 *  7. Save-editing cannot forge health: unknown diseases, future
 *     contractions and phantom clinic stock are rejected on hydrate.
 *  8. Anchor: fresh satisfaction follows real basics (aud06) and nobody
 *     starts sick; save/hydrate roundtrip keeps illness + stock.
 *  9. Sick workers really slow production (pace factor), a healthy
 *     crew keeps the Prompt 9 pace bit-for-bit (health factor 1).
 */

import {
  CLINIC_MEDICINE_CAPACITY,
  MEDICINE_IMPORT_PRICE,
  combinedPaceFactorForWorkers,
  computeHealthView,
  createEmptyHealthState,
  formatCitizenCardHealth,
  getClinicPanelView,
  healthFactorForWorkers,
  runHealthPass,
  sanitizeHealthStateOnHydrate,
  sanitizeIllnessOnHydrate,
  type HealthPassSlice,
} from '../src/game/health';
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { totalWorldGold } from '../src/game/goldLedger';
import { processDeaths } from '../src/game/mortality';
import { computeNeedsAndSatisfaction } from '../src/game/people';
import { makeSlotKey } from '../src/game/production';
import {
  serializeGameState,
  simulateOfflineProgress,
} from '../src/game/save';
import type {
  Citizen,
  CitizenIllness,
  Cube,
  GameState,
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

const lcg = (seed0: number) => {
  let seed = seed0;
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
};

const TM = 200;
const fresh = createFreshGameState(21);
const template = fresh.citizens[0];
const cubeTemplate = fresh.cubes[0];

const mkCitizen = (over: Partial<Citizen>): Citizen => ({
  ...template,
  spouseId: null,
  parentIds: null,
  jobCubeId: null,
  jobSlot: null,
  jobThemeId: null,
  employerId: null,
  homeCubeId: 1,
  householdId: 1,
  wealth: 0,
  memories: [],
  wardrobe: { outfits: [], current: -1 },
  illness: null,
  needHistory7: [80, 80, 80, 80, 80, 80, 80],
  attrs: { ...template.attrs, health: 55 },
  birthMonth: TM - 360, // 30 years old
  ...over,
});

const mkCube = (over: Partial<Cube>): Cube => ({
  ...cubeTemplate,
  themeId: null,
  secondThemeId: null,
  privateOwnerId: null,
  privateIntendedTheme: null,
  collateralLoanId: null,
  owner: 'player',
  ...over,
});

const ill = (
  diseaseId: CitizenIllness['diseaseId'],
  over: Partial<CitizenIllness> = {}
): CitizenIllness => ({
  diseaseId,
  contractedMonth: TM - 1,
  monthsSick: 1,
  stage: 1,
  treatedMonths: 0,
  origin: 'onset',
  ...over,
});

/** Dense cube array (id === index, as in the real game) with a clinic at 9. */
const clinicCubesDense = (): Cube[] => {
  const arr: Cube[] = [];
  for (let i = 0; i < 10; i++) {
    arr.push(mkCube({ id: i, themeId: i === 9 ? 'clinic' : null }));
  }
  return arr;
};

const mkSlice = (over: Partial<HealthPassSlice>): HealthPassSlice => {
  const citizens = over.citizens ?? [];
  return {
    citizens,
    cubes: [],
    population: citizens.length,
    gold: 0,
    citizenWealth: citizens.reduce((s, c) => s + c.wealth, 0),
    palaceOfPeople: { ...fresh.palaceOfPeople, gold: 0 },
    peoplesBank: fresh.peoplesBank,
    ledger: [],
    day: 1,
    health: createEmptyHealthState(),
    ...over,
  };
};

// ===========================================================================
// 1. Health view: pure function of real state, factors named truthfully
// ===========================================================================
{
  const base = mkCitizen({ id: 1 });
  const v1 = computeHealthView(base, TM);
  const v2 = computeHealthView(base, TM);
  check('view: same state → same score and factors', v1.score === v2.score && v1.factorsAr.join() === v2.factorsAr.join());

  const starved = mkCitizen({ id: 2, needHistory7: [10, 12, 8, 15, 10, 9, 11] });
  const vStarved = computeHealthView(starved, TM);
  check('view: deprivation lowers the score', vStarved.score < v1.score, `fed ${v1.score} starved ${vStarved.score}`);
  check('view: deprivation is NAMED among the factors', vStarved.factorsAr.some((f) => f.includes('غذاؤه الأخير ضعيف')));

  const homeless = mkCitizen({ id: 3, homeCubeId: null });
  check('view: homelessness lowers the score', computeHealthView(homeless, TM).score < v1.score);

  const sick = mkCitizen({ id: 4, illness: ill('flu', { stage: 2, contractedMonth: TM - 3, monthsSick: 3 }) });
  const vSick = computeHealthView(sick, TM);
  check('view: illness lowers the score and is named', vSick.score < v1.score && vSick.factorsAr.some((f) => f.includes('إنفلونزا')));

  const strong = mkCitizen({ id: 5, attrs: { ...template.attrs, health: 90 } });
  check('view: stronger constitution → higher score', computeHealthView(strong, TM).score > v1.score);

  const card = formatCitizenCardHealth(sick, TM);
  check('card: illness line names the disease and its symptoms truth', !!card.illnessLineAr && card.illnessLineAr.includes('إنفلونزا'));
  check('card: treatment line states the real clinic cost', !!card.treatmentLineAr && card.treatmentLineAr.includes('4'));
  const cardHealthy = formatCitizenCardHealth(base, TM);
  check('card: healthy citizen has no illness line', cardHealthy.illnessLineAr === null);
}

// ===========================================================================
// 2. Sanitizers: forged health cannot enter through a save
// ===========================================================================
{
  check('forge: unknown disease dropped', sanitizeIllnessOnHydrate({ diseaseId: 'plague_x', contractedMonth: 1, monthsSick: 1, stage: 1, treatedMonths: 0, origin: 'onset' }, TM) === null);
  check('forge: future contraction clamped to the present', sanitizeIllnessOnHydrate(ill('flu', { contractedMonth: TM + 5 }), TM)?.contractedMonth === TM);
  check('forge: absurd stage clamped to 3', sanitizeIllnessOnHydrate(ill('flu', { stage: 9 as 1 }), TM)?.stage === 3);
  check('forge: negative monthsSick clamped to 0', sanitizeIllnessOnHydrate(ill('flu', { monthsSick: -4 }), TM)?.monthsSick === 0);
  const legit = sanitizeIllnessOnHydrate(ill('pneumonia', { stage: 2 }), TM);
  check('forge: a legitimate illness survives intact', legit?.diseaseId === 'pneumonia' && legit.stage === 2);

  const cubes = [mkCube({ id: 0 }), mkCube({ id: 1 }), mkCube({ id: 2, themeId: 'clinic' }), mkCube({ id: 3, themeId: 'farm' })];
  const forged = sanitizeHealthStateOnHydrate(
    { clinicStock: { '2:0': 9999, '3:0': 50, '777:0': 10 }, clinicLastMonth: { '2:0': { treated: 3, waiting: 1 } } },
    cubes
  );
  check('forge: stock clamped to clinic capacity', forged.clinicStock['2:0'] === CLINIC_MEDICINE_CAPACITY, JSON.stringify(forged.clinicStock));
  check('forge: stock on a non-clinic slot dropped', !('3:0' in forged.clinicStock));
  check('forge: stock on a nonexistent slot dropped', !('777:0' in forged.clinicStock));
  check('forge: clinic last-month truth kept only for real clinic slots', forged.clinicLastMonth['2:0']?.treated === 3);
  const neg = sanitizeHealthStateOnHydrate({ clinicStock: { '2:0': -5 } }, cubes);
  check('forge: negative stock clamped to 0', neg.clinicStock['2:0'] === 0);
}

// ===========================================================================
// 3. Anchor + fresh state + roundtrip
// ===========================================================================
{
  const s = createFreshGameState(45);
  const ev = computeNeedsAndSatisfaction(s.cubes, s.warehouse, s.population, false, 0, s.citizens, s.totalMonths);
  check('anchor: fresh satisfaction follows real basics (aud06, no fake 85)', ev.satisfaction >= 60 && s.needs.food > 0 && s.needs.water > 0, `sat=${ev.satisfaction} food=${s.needs.food} water=${s.needs.water}`);
  check('anchor: nobody starts sick', s.citizens.every((c) => !c.illness));
  check('anchor: fresh health state is empty', Object.keys(s.health.clinicStock).length === 0 && Object.keys(s.health.clinicLastMonth).length === 0);

  // Roundtrip: an ill citizen + clinic stock survive serialize/hydrate.
  const clinicCube = s.cubes.find((c) => !c.themeId && !c.secondThemeId && c.owner === 'player')!;
  let s2: GameState = {
    ...s,
    cubes: s.cubes.map((c) => (c.id === clinicCube.id ? { ...c, themeId: 'clinic' as const } : c)),
    citizens: s.citizens.map((c, i) => (i === 0 ? { ...c, illness: ill('flu', { stage: 2, contractedMonth: Math.max(0, s.totalMonths - 2), monthsSick: 2 }) } : c)),
    health: { clinicStock: { [`${clinicCube.id}:0`]: 7 }, clinicLastMonth: { [`${clinicCube.id}:0`]: { treated: 2, waiting: 1 } } },
  };
  const back = hydrateGameState(serializeGameState(s2, Date.now()));
  check('roundtrip: illness survives', back.citizens[0].illness?.diseaseId === 'flu' && back.citizens[0].illness?.stage === 2);
  check('roundtrip: clinic stock survives', back.health.clinicStock[`${clinicCube.id}:0`] === 7);
  check('roundtrip: clinic counters survive', back.health.clinicLastMonth[`${clinicCube.id}:0`]?.treated === 2 && back.health.clinicLastMonth[`${clinicCube.id}:0`]?.waiting === 1);
}

// ===========================================================================
// 4. Pace: sick crews slow down, healthy crews keep the Prompt 9 pace
// ===========================================================================
{
  const healthy = [mkCitizen({ id: 1 }), mkCitizen({ id: 2 })];
  check('pace: healthy crew health factor is exactly 1', healthFactorForWorkers(healthy, TM) === 1);
  const fluCrew = [mkCitizen({ id: 3, illness: ill('flu', { stage: 2, contractedMonth: TM - 3, monthsSick: 3 }) }), mkCitizen({ id: 4, illness: ill('flu', { stage: 2, contractedMonth: TM - 3, monthsSick: 3 }) })];
  check('pace: stage-2 flu crew factor is 0.4 (0.5 − 0.1)', Math.abs(healthFactorForWorkers(fluCrew, TM) - 0.4) < 1e-9, `got ${healthFactorForWorkers(fluCrew, TM)}`);
  const mixed = combinedPaceFactorForWorkers(fluCrew, healthy.length ? TM : TM);
  check('pace: combined factor of a sick crew is below the healthy pace', mixed < combinedPaceFactorForWorkers(healthy, TM));
}

// ===========================================================================
// 5. Deprivation → incidence (seeded sim, health pass directly)
// ===========================================================================
function runCohort(opts: {
  needLevel: number;
  months: number;
  seed: number;
}): { newCases: number; malnutritionOnsets: number; citizens: Citizen[] } {
  let citizens: Citizen[] = [];
  for (let i = 0; i < 60; i++) {
    citizens.push(
      mkCitizen({
        id: 1000 + i,
        householdId: 500 + Math.floor(i / 2), // pairs share a household
        needHistory7: Array(7).fill(opts.needLevel),
        wealth: 20,
      })
    );
  }
  const rng = lcg(opts.seed);
  let slice = mkSlice({ citizens });
  let newCases = 0;
  let malnutritionOnsets = 0;
  for (let m = 1; m <= opts.months; m++) {
    const res = runHealthPass(slice, TM + m, new Set<string>(), rng);
    newCases += res.stats.newCases;
    for (const c of res.state.citizens) {
      if (c.illness?.diseaseId === 'malnutrition' && c.illness.monthsSick === 0) {
        malnutritionOnsets++;
      }
    }
    slice = { ...res.state, ledger: [] };
  }
  return { newCases, malnutritionOnsets, citizens: slice.citizens };
}

{
  const fed = runCohort({ needLevel: 90, months: 12, seed: 777 });
  const starved = runCohort({ needLevel: 15, months: 12, seed: 777 });
  console.log(`  [incidence sim] fed newCases ${fed.newCases}, starved newCases ${starved.newCases} over 12 months (60 citizens each)`);
  check('sim: deprivation raises incidence measurably', starved.newCases >= fed.newCases + 8, `fed ${fed.newCases} starved ${starved.newCases}`);
  check('sim: malnutrition NEVER onsets without deprivation', fed.malnutritionOnsets === 0, `fed malnutrition ${fed.malnutritionOnsets}`);
  check('sim: malnutrition onsets under real deprivation', starved.malnutritionOnsets >= 2, `starved malnutrition ${starved.malnutritionOnsets}`);
}

// ===========================================================================
// 6. Treatment changes outcomes (pneumonia cohorts, seeded)
// ===========================================================================
function runTreatmentSim(withClinic: boolean, seed: number) {
  const patients: Citizen[] = [];
  for (let i = 0; i < 40; i++) {
    patients.push(
      mkCitizen({
        id: 2000 + i,
        householdId: 900 + i,
        wealth: 30,
        illness: ill('pneumonia', { stage: 2, contractedMonth: TM - 1, monthsSick: 1 }),
      })
    );
  }
  let cubes: Cube[] = [];
  let staffed = new Set<string>();
  let citizens = patients;
  if (withClinic) {
    const doctor = mkCitizen({
      id: 3000,
      householdId: 999,
      wealth: 30,
      jobCubeId: 9,
      jobSlot: 0,
      jobThemeId: 'clinic',
    });
    citizens = [...patients, doctor];
    cubes = clinicCubesDense();
    staffed = new Set([makeSlotKey(9, 0)]);
  }
  let slice = mkSlice({
    citizens,
    cubes,
    gold: 500,
    palaceOfPeople: { ...fresh.palaceOfPeople, gold: 200 },
  });
  const rng = lcg(seed);
  let recovered = 0;
  let nominated = 0;
  let goldOk = true;
  for (let m = 1; m <= 8; m++) {
    const before = totalWorldGold(slice);
    const res = runHealthPass(slice, TM + m, staffed, rng);
    recovered += res.stats.recovered;
    nominated += res.deathsNominated.size;
    if (totalWorldGold(res.state) !== before) goldOk = false;
    slice = { ...res.state, ledger: [] };
  }
  return { recovered, nominated, goldOk, slice };
}

{
  const treated = runTreatmentSim(true, 4242);
  const untreated = runTreatmentSim(false, 4242);
  console.log(`  [treatment sim] treated: recovered ${treated.recovered}, deaths nominated ${treated.nominated} | untreated: recovered ${untreated.recovered}, deaths nominated ${untreated.nominated} (40 pneumonia stage-2 patients, 8 months)`);
  check('treatment: clinic cohort recovers far more', treated.recovered >= untreated.recovered + 10, `treated ${treated.recovered} untreated ${untreated.recovered}`);
  check('treatment: untreated cohort dies more', untreated.nominated > treated.nominated, `treated deaths ${treated.nominated} untreated ${untreated.nominated}`);
  check('treatment: gold conserved every month (fees + restock are transfers)', treated.goldOk && untreated.goldOk);
}

// ===========================================================================
// 7. Clinic economics: payer order, waived fees, medicine really consumed
// ===========================================================================
{
  const clinicCubes = clinicCubesDense();
  const staffed = new Set([makeSlotKey(9, 0)]);
  const doctor = mkCitizen({ id: 3000, householdId: 999, jobCubeId: 9, jobSlot: 0, jobThemeId: 'clinic' });

  // (a) Patient pays himself.
  {
    const patient = mkCitizen({ id: 1, householdId: 1, wealth: 10, illness: ill('flu') });
    const slice = mkSlice({ citizens: [patient, doctor], cubes: clinicCubes, gold: 500 });
    const res = runHealthPass(slice, TM + 1, staffed, lcg(11));
    const after = res.state.citizens.find((c) => c.id === 1)!;
    check('fees: patient pays the flu fee himself (10 → 6)', after.wealth === 6, `wealth ${after.wealth}`);
    check('fees: collected fee recorded', res.stats.feesCollected === 4, `collected ${res.stats.feesCollected}`);
    check('fees: medicine really consumed from stock', res.stats.medicineUsed === 1 && (res.state.health.clinicStock['9:0'] ?? 0) === CLINIC_MEDICINE_CAPACITY - 1, `used ${res.stats.medicineUsed} stock ${res.state.health.clinicStock['9:0']}`);
    check('fees: restock was paid from the treasury at the import price', res.stats.restockCost === CLINIC_MEDICINE_CAPACITY * MEDICINE_IMPORT_PRICE, `restockCost ${res.stats.restockCost}`);
    check('fees: gold conserved across fee + restock', totalWorldGold(res.state) === totalWorldGold(slice));
    check('fees: the treated patient is never richer for being sick', after.wealth < 10);
  }

  // (b) Broke patient, solvent spouse: the household carries the cost.
  {
    const patient = mkCitizen({ id: 1, householdId: 1, wealth: 0, spouseId: 2, illness: ill('flu') });
    const spouse = mkCitizen({ id: 2, householdId: 1, wealth: 10, spouseId: 1, gender: 'f' });
    const slice = mkSlice({ citizens: [patient, spouse, doctor], cubes: clinicCubes, gold: 500 });
    const res = runHealthPass(slice, TM + 1, staffed, lcg(12));
    const afterSpouse = res.state.citizens.find((c) => c.id === 2)!;
    check('fees: spouse carries the cost when the patient is broke (10 → 6)', afterSpouse.wealth === 6, `spouse wealth ${afterSpouse.wealth}`);
    check('fees: treatment still happened', res.stats.treated === 1);
  }

  // (c) Nobody can pay: the fee is WAIVED (counted), treatment still happens.
  {
    const patient = mkCitizen({ id: 1, householdId: 1, wealth: 0, illness: ill('flu') });
    const slice = mkSlice({ citizens: [patient, doctor], cubes: clinicCubes, gold: 500 });
    const res = runHealthPass(slice, TM + 1, staffed, lcg(13));
    check('fees: unpayable fee is waived and COUNTED, never minted', res.stats.feesWaived === 4 && res.stats.feesCollected === 0, `waived ${res.stats.feesWaived} collected ${res.stats.feesCollected}`);
    check('fees: the broke are still treated', res.stats.treated === 1 && res.stats.medicineUsed === 1);
    check('fees: gold conserved even when fees are waived', totalWorldGold(res.state) === totalWorldGold(slice));
  }

  // (d) No doctor: nobody is treated, no fee moves, blocker names it.
  {
    const patient = mkCitizen({ id: 1, householdId: 1, wealth: 10, illness: ill('flu') });
    const slice = mkSlice({ citizens: [patient], cubes: clinicCubes, gold: 500, health: { clinicStock: { '9:0': 10 }, clinicLastMonth: {} } });
    const res = runHealthPass(slice, TM + 1, new Set<string>(), lcg(14));
    check('clinic: unstaffed clinic treats nobody and charges nothing', res.stats.treated === 0 && res.stats.feesCollected === 0 && res.stats.waiting === 1);
    const view = getClinicPanelView({ cubes: clinicCubes, citizens: res.state.citizens, health: res.state.health, staffedSlots: new Set<string>(), cubeId: 9, slot: 0, totalMonths: TM + 1 });
    check('clinic: panel blocker names the missing doctor', !!view.blockerAr && view.blockerAr.includes('طبيب'), view.blockerAr ?? 'null');
    check('clinic: panel stock matches the real stock', view.stock === (res.state.health.clinicStock['9:0'] ?? 0) && view.capacity === CLINIC_MEDICINE_CAPACITY, `view ${view.stock} state ${res.state.health.clinicStock['9:0']}`);
  }
}

// ===========================================================================
// 8. Death ONLY through mortality, with the truthful cause recorded
// ===========================================================================
{
  const doomed = mkCitizen({
    id: 1,
    householdId: 1,
    wealth: 5,
    illness: ill('pneumonia', { stage: 3, monthsSick: 4, contractedMonth: TM - 4 }),
  });
  const slice = mkSlice({ citizens: [doomed] });
  // First roll 0.99: natural recovery FAILS (sev-3 natural chance 0.08).
  // Every later roll 0: the stage-3 death roll fires.
  let rollIdx = 0;
  const res = runHealthPass(slice, TM + 1, new Set<string>(), () => (rollIdx++ === 0 ? 0.99 : 0));
  check('death: health pass NOMINATES but never executes', res.state.citizens.length === 1 && res.deathsNominated.get(1) === 'pneumonia', `citizens ${res.state.citizens.length} nominated ${[...res.deathsNominated.entries()]}`);

  const deathRes = processDeaths(
    {
      citizens: res.state.citizens,
      population: 1,
      totalMonths: TM + 1,
      day: 1,
      gold: res.state.gold,
      citizenWealth: res.state.citizenWealth,
      palaceOfPeople: res.state.palaceOfPeople,
      peoplesBank: res.state.peoplesBank,
      ledger: [],
      policeRecords: [],
      officeFaxes: [],
      eternalRecord: [],
      lastDeathMonth: null,
    },
    () => 0.99,
    new Map([[1, 'التهاب رئوي']])
  );
  check('death: mortality executes the nomination', deathRes.state.citizens.length === 0 && deathRes.deaths.length === 1);
  check('death: cause recorded truthfully as disease', deathRes.deaths[0]?.cause === 'disease', `cause ${deathRes.deaths[0]?.cause}`);
  check('death: the disease is NAMED in the eternal record', (deathRes.deaths[0]?.deathDetailAr ?? '').includes('التهاب رئوي'), deathRes.deaths[0]?.deathDetailAr ?? 'missing');
  check('death: eternal record holds exactly this death', deathRes.state.eternalRecord.length === 1);

  // Control: without the nomination, the same citizen survives mortality
  // on a kind roll — no second death path exists.
  const control = processDeaths(
    {
      citizens: [doomed],
      population: 1,
      totalMonths: TM + 1,
      day: 1,
      gold: 0,
      citizenWealth: 5,
      palaceOfPeople: { ...fresh.palaceOfPeople, gold: 0 },
      peoplesBank: fresh.peoplesBank,
      ledger: [],
      policeRecords: [],
      officeFaxes: [],
      eternalRecord: [],
      lastDeathMonth: null,
    },
    () => 0.99
  );
  check('death: no nomination → no disease death (single path)', control.deaths.length === 0 && control.state.citizens.length === 1);
}

// ===========================================================================
// 9. Offline smoke: health survives the offline path, sanitized
// ===========================================================================
{
  const s = createFreshGameState(9);
  const savedAt = Date.now();
  const persisted = serializeGameState(s, savedAt);
  const { restored } = simulateOfflineProgress(persisted, savedAt + 3 * 30 * 3600 * 1000);
  const back = hydrateGameState(restored);
  check('offline: restored state carries a valid health state', !!back.health && typeof back.health.clinicStock === 'object');
  check('offline: every restored illness is a real disease', back.citizens.every((c) => !c.illness || sanitizeIllnessOnHydrate(c.illness, back.totalMonths) !== null));
}

console.log(`\n==== HEALTH RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log(`failures: ${failures.join(' | ')}`);
  process.exit(1);
}
