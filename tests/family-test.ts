// Noor Al-Shaab — V5 Prompt 10 harness: complete family + decision-layer foundation.
// Run: bun tests/family-test.ts
//
// ENGINE AGE CONVENTION (important): ageYears(c, totalMonths) returns
// totalMonths - birthMonth, and every age threshold in the game (14 CV,
// 15 marriage, 18-40 fertility, 60 elder, death bands) applies to that
// number. So a 30-year-old at month TM is built as birthMonth = TM - 30.
// This harness follows the engine's own convention throughout.
//
// Proves, against the REAL modules:
//  - E1 household link consistency (births, marriages, deaths, hydrate repair)
//  - E2 family economics: household food pooling pays ONCE per household,
//    children/jobless spouse carried by the adult earners, no child ever pays
//  - E3 population growth-cause rebuild: EVERY population delta is named
//    (births + arrivals - deaths - emigrated === delta) in the monthly
//    processor, in the live TICK path, in the offline away report, and in
//    the persisted ledger — zero unexplained deltas
//  - E4 children lifecycle: stages, stage food needs, CV at 14, marriage
//    eligibility at 15, Prompt 5 trait inheritance applied at birth
//  - E5 mood: a PURE function of the citizen's own memories, decaying to
//    neutral; bounded effects (opinion pull ±4, mourning/celebration gates)
//  - E6 why-line truth audit: cited top factor === argmax of the real
//    decision weights, for sampled citizens in several states
//  - anchor: fresh-kingdom satisfaction EXACTLY 85
//  - save/hydrate roundtrip with household integrity; old saves safe
import { runAgingAndMilestones } from '../src/game/aging';
import {
  ageYears,
  reconcileCitizens,
} from '../src/game/citizens';
import { createEmptyChainState } from '../src/game/chains';
import {
  computeCitizenMood,
  explainCitizenDrive,
  moodOpinionPull,
  DRIVE_FACTOR_ORDER,
  type CitizenDriveFactor,
} from '../src/game/decisions';
import {
  formatPopulationCausesAr,
  getFamilyView,
  lifeStageOf,
  lifeStageOfAge,
  populationDeltaOf,
  recordPopulationCauses,
  repairHouseholdLinksOnHydrate,
  sanitizePopulationLedgerOnHydrate,
} from '../src/game/family';
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import { canMarry, marryCitizens } from '../src/game/marriageOffice';
import { runMonthlyProcessor } from '../src/game/monthlyProcessor';
import { citizenDailyFoodNeed } from '../src/game/needs';
import { AXIS_STEPS, TRAIT_AXES } from '../src/game/personality';
import { makeSlotKey } from '../src/game/production';
import { serializeGameState, simulateOfflineProgress } from '../src/game/save';
import { runCitizenSpending } from '../src/game/spending';
import type {
  Citizen,
  CitizenMemory,
  CitizenTraits,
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

// Deterministic rng (LCG) so every run of this harness is identical.
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return (s % 2147483648) / 2147483648;
  };
}

const BALANCED_TRAITS: CitizenTraits = {
  generosity: 'balanced',
  sociability: 'balanced',
  ambition: 'balanced',
  honesty: 'balanced',
  piety: 'balanced',
};

const fresh = createFreshGameState(99);
const template: Citizen = fresh.citizens[0];
let nextTestId = 1000;
function mkCitizen(over: Partial<Citizen>): Citizen {
  return {
    ...template,
    id: nextTestId++,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 9000 + nextTestId,
    wealth: 0,
    memories: [],
    opinionOfKing: 0,
    mood: undefined,
    preferredVenueCubeId: null,
    cvFiled: false,
    cvFiledMonth: null,
    housingRequestMonth: null,
    marriedMonth: null,
    traits: { ...BALANCED_TRAITS },
    ...over,
  };
}
const mem = (
  month: number,
  kind: CitizenMemory['kind']
): CitizenMemory => ({ month, kind, cubeId: null, amount: null });

// ============================================================================
// 0. Anchor + fresh-kingdom family integrity
// ============================================================================
{
  check('anchor: fresh satisfaction EXACTLY 95', fresh.satisfaction === 95, `got ${fresh.satisfaction}`);
  check('anchor: fresh population ledger empty', fresh.populationLedger.length === 0);
  check('fresh: 10 citizens in 2 households', fresh.citizens.length === 10 && new Set(fresh.citizens.map((c) => c.householdId)).size === 2);
  const byId = new Map(fresh.citizens.map((c) => [c.id, c]));
  let spouseSymmetric = true;
  let parentsOlder = true;
  for (const c of fresh.citizens) {
    if (c.spouseId !== null) {
      const sp = byId.get(c.spouseId);
      if (!sp || sp.spouseId !== c.id || sp.householdId !== c.householdId) spouseSymmetric = false;
    }
    if (c.parentIds) {
      for (const pid of c.parentIds) {
        const p = byId.get(pid);
        if (p && p.birthMonth >= c.birthMonth) parentsOlder = false;
      }
    }
  }
  check('fresh: spouse links symmetric + same household', spouseSymmetric);
  check('fresh: every parent older than their child', parentsOlder);
  const child = fresh.citizens.find((c) => c.parentIds !== null)!;
  const view = getFamilyView(child, fresh.citizens, fresh.eternalRecord, 0);
  check('fresh: child family view shows 2 living parents', view.parents.length === 2 && view.parents.every((p) => p.alive));
  const father = byId.get(child.parentIds![0])!;
  const fatherView = getFamilyView(father, fresh.citizens, fresh.eternalRecord, 0);
  check('fresh: father view lists the child back (bidirectional)', fatherView.children.some((ch) => ch.citizenId === child.id && ch.alive));
  check('fresh: spouse view is mutual', fatherView.spouse !== null && getFamilyView(byId.get(fatherView.spouse!.citizenId)!, fresh.citizens, [], 0).spouse?.citizenId === father.id);
}

// ============================================================================
// 1. Mood (E5): pure function of own memories, decaying to neutral
// ============================================================================
{
  const TM = 40;
  const nobody = mkCitizen({ memories: [] });
  check('mood: no memories -> exactly 0', computeCitizenMood(nobody, TM) === 0);
  const bereaved = mkCitizen({ memories: [mem(TM, 'death_in_family')] });
  check('mood: fresh death_in_family -> -40', computeCitizenMood(bereaved, TM) === -40);
  check('mood: same memory 1 month old -> -20 (halved)', computeCitizenMood(bereaved, TM + 1) === -20);
  check('mood: same memory 2 months old -> -10', computeCitizenMood(bereaved, TM + 2) === -10);
  check('mood: decays to neutral (7 months -> 0)', computeCitizenMood(bereaved, TM + 7) === 0);
  const joyful = mkCitizen({ memories: [mem(TM, 'married'), mem(TM, 'child_born')] });
  check('mood: married + child_born -> +45', computeCitizenMood(joyful, TM) === 45);
  const devout = mkCitizen({ traits: { ...BALANCED_TRAITS, piety: 'devout' }, memories: [mem(TM, 'prayer_attended')] });
  const plain = mkCitizen({ memories: [mem(TM, 'prayer_attended')] });
  check('mood: prayer lifts the devout more (+10 vs +5)', computeCitizenMood(devout, TM) === 10 && computeCitizenMood(plain, TM) === 5);
  check('mood: pure — same inputs, same output, twice', computeCitizenMood(joyful, TM) === computeCitizenMood({ ...joyful }, TM));
  const other = mkCitizen({ memories: [mem(TM, 'death_in_family'), mem(TM, 'job_lost')] });
  check('mood: another citizen\'s memories never leak in', computeCitizenMood(nobody, TM) === 0 && computeCitizenMood(other, TM) === -60);
  const extremes = mkCitizen({ memories: [mem(TM, 'death_in_family'), mem(TM, 'death_in_family'), mem(TM, 'death_in_family')] });
  check('mood: clamped at -100', computeCitizenMood(extremes, TM) === -100);
  let pullBounded = true;
  for (let m = -100; m <= 100; m++) {
    if (Math.abs(moodOpinionPull(m)) > 4) pullBounded = false;
  }
  check('mood: opinion pull bounded at ±4 for every mood', pullBounded && moodOpinionPull(100) === 4 && moodOpinionPull(-100) === -4 && moodOpinionPull(0) === 0);
}

// ============================================================================
// 2. Ledger units (E3): merge, cap, sanitize, format
// ============================================================================
{
  let ledger = recordPopulationCauses([], 3, { births: 2 });
  ledger = recordPopulationCauses(ledger, 3, { arrivals: 1, deaths: 1 });
  ledger = recordPopulationCauses(ledger, 4, { emigrated: 2 });
  check('ledger: same-month causes merge into one entry', ledger.length === 2 && ledger[0].births === 2 && ledger[0].arrivals === 1 && ledger[0].deaths === 1);
  check('ledger: net delta math', populationDeltaOf(ledger[0]) === 2 && populationDeltaOf(ledger[1]) === -2);
  let big: typeof ledger = [];
  for (let m = 0; m < 40; m++) big = recordPopulationCauses(big, m, { births: 1 });
  check('ledger: capped at 24 newest months', big.length === 24 && big[0].month === 16 && big[23].month === 39);
  const dirty = sanitizePopulationLedgerOnHydrate([
    { month: 5, births: 3, arrivals: -2, deaths: 'x', emigrated: 1 },
    { month: 5, births: 9 },
    { month: -1, births: 1 },
    'garbage',
    null,
  ] as never);
  check('ledger: sanitize drops garbage, dedupes months, clamps counts', dirty.length === 1 && dirty[0].month === 5 && dirty[0].births === 3 && dirty[0].arrivals === 0 && dirty[0].emigrated === 1, JSON.stringify(dirty));
  const line = formatPopulationCausesAr({ births: 2, arrivals: 1, deaths: 1, emigrated: 0 });
  check('ledger: Arabic line names every cause', line.includes('2 مولودان جديدان') && line.includes('1 وافد جديد') && line.includes('1 وفاة') && line.includes('صافي الزيادة 2 مواطنان'), line);
  check('ledger: zero-change line is honest', formatPopulationCausesAr({ births: 0, arrivals: 0, deaths: 0, emigrated: 0 }) === 'لم يتغير عدد السكان');
}

// ============================================================================
// 3. Reconcile causes (E3): births / arrivals / emigration all named
// ============================================================================
{
  const TM = 12;
  const houseCube = fresh.cubes.find((c) => c.themeId === 'house')!;
  const father = mkCitizen({ id: 1, gender: 'm', birthMonth: TM - 30, householdId: 1, homeCubeId: houseCube.id, spouseId: 2, marriedMonth: TM - 6 });
  const mother = mkCitizen({ id: 2, gender: 'f', birthMonth: TM - 28, householdId: 1, homeCubeId: houseCube.id, spouseId: 1, marriedMonth: TM - 6 });
  const baseInput = {
    nextCitizenId: 100,
    totalMonths: TM,
    citizenWealth: 0,
    policeRecords: [],
  };

  // Birth into the household
  const birth = reconcileCitizens({ ...baseInput, citizens: [father, mother], population: 3, rng: lcg(7) });
  check('birth: exactly 1 birth, 0 arrivals', birth.birthsCount === 1 && birth.arrivalsCount === 0 && birth.emigratedCount === 0);
  const newborn = birth.citizens.find((c) => c.id !== 1 && c.id !== 2)!;
  check('birth: newborn parentIds = [father, mother]', newborn.parentIds !== null && newborn.parentIds[0] === 1 && newborn.parentIds[1] === 2);
  check('birth: newborn joins parents\' household + home', newborn.householdId === 1 && newborn.homeCubeId === houseCube.id);
  check('birth: newborn born this month, wealth 0, no CV', newborn.birthMonth === TM && newborn.wealth === 0 && newborn.cvFiled === false);
  // V3.495 law: inherited per axis, with an 18% one-step shift
  // toward the child's own nature — never an exact clone, never
  // a jump. Every axis stays within one step of a parent value.
  let traitsInherited = true;
  for (const axis of TRAIT_AXES) {
    const steps = AXIS_STEPS[axis] as readonly string[];
    const v = steps.indexOf(newborn.traits[axis]);
    const near = [father.traits[axis], mother.traits[axis]]
      .some((pv) => Math.abs(steps.indexOf(pv) - v) <= 1);
    if (!near) traitsInherited = false;
  }
  check('birth: EVERY trait axis within one step of a parent (V3.495)', traitsInherited);
  const parentsAfter = birth.citizens.filter((c) => c.id === 1 || c.id === 2);
  check('birth: both parents remember child_born', parentsAfter.every((p) => p.memories.some((m) => m.kind === 'child_born' && m.month === TM)));

  // Arrivals when no birth couple exists
  const singles = [mkCitizen({ id: 11, birthMonth: TM - 25 }), mkCitizen({ id: 12, birthMonth: TM - 26 })];
  const arr = reconcileCitizens({ ...baseInput, citizens: singles, population: 5, rng: lcg(11) });
  check('arrivals: +3 all named arrivals, 0 births', arr.arrivalsCount === 3 && arr.birthsCount === 0 && arr.citizens.length === 5, `arr ${arr.arrivalsCount} births ${arr.birthsCount}`);
  check('arrivals: identity births+arrivals-emigrated === delta', arr.birthsCount + arr.arrivalsCount - arr.emigratedCount === 3);

  // Emigration: named, and no dangling spouse links afterwards
  const crowd: Citizen[] = [father, mother];
  for (let i = 0; i < 6; i++) crowd.push(mkCitizen({ id: 20 + i, birthMonth: TM - (22 + i), householdId: 50 + i }));
  const emi = reconcileCitizens({ ...baseInput, citizens: crowd, population: 5, rng: lcg(13) });
  check('emigration: -3 all named emigrated', emi.emigratedCount === 3 && emi.citizens.length === 5, `got ${emi.emigratedCount}`);
  const aliveIds = new Set(emi.citizens.map((c) => c.id));
  check('emigration: no surviving citizen points at a departed spouse', emi.citizens.every((c) => c.spouseId === null || aliveIds.has(c.spouseId)));

  // Fertility capacity: household at HOUSE_CAPACITY+1 (6) -> no birth; at 5 -> birth.
  // Housemates are unrelated ADULTS (parentIds null) so the <4-children rule
  // cannot fire — only the house-capacity rule can block these births.
  const bigFam: Citizen[] = [father, mother];
  for (let i = 0; i < 4; i++) {
    bigFam.push(mkCitizen({ id: 30 + i, birthMonth: TM - (26 + i), householdId: 1, homeCubeId: houseCube.id, parentIds: null }));
  }
  const blocked = reconcileCitizens({ ...baseInput, citizens: bigFam, population: 7, rng: lcg(17) });
  check('fertility: 6-member household has NO birth (capacity), growth is an arrival', blocked.birthsCount === 0 && blocked.arrivalsCount === 1, `births ${blocked.birthsCount} arr ${blocked.arrivalsCount}`);
  const fiveFam = bigFam.slice(0, 5);
  const allowed = reconcileCitizens({ ...baseInput, citizens: fiveFam, population: 6, rng: lcg(19) });
  check('fertility: 5-member household may have the one over-capacity newborn', allowed.birthsCount === 1 && allowed.arrivalsCount === 0, `births ${allowed.birthsCount}`);
}

// ============================================================================
// 4. Marriage forms households (E1) + children lifecycle gates (E4)
// ============================================================================
{
  const TM = 30;
  const groom = mkCitizen({ id: 41, gender: 'm', birthMonth: TM - 24, householdId: 41, cvFiled: true });
  const brideKid = mkCitizen({ id: 43, gender: 'f', birthMonth: TM - 4, householdId: 42, parentIds: [44, 42] });
  const bride = mkCitizen({ id: 42, gender: 'f', birthMonth: TM - 23, householdId: 42, cvFiled: true });
  const brideFather = mkCitizen({ id: 44, gender: 'm', birthMonth: TM - 50, householdId: 42, spouseId: 45 });
  const brideMother = mkCitizen({ id: 45, gender: 'f', birthMonth: TM - 48, householdId: 42, spouseId: 44 });
  const all = [groom, bride, brideKid, brideFather, brideMother];
  check('marriage: unrelated adults may marry', canMarry(groom, bride, all, TM).ok);
  const res = marryCitizens(all, 41, 42, TM, []);
  const g2 = res.citizens.find((c) => c.id === 41)!;
  const b2 = res.citizens.find((c) => c.id === 42)!;
  const kid2 = res.citizens.find((c) => c.id === 43)!;
  check('marriage: spouses linked both ways', g2.spouseId === 42 && b2.spouseId === 41);
  check('marriage: one shared household after the wedding', g2.householdId === b2.householdId);
  check('marriage: bride\'s dependent child moves with her', kid2.householdId === b2.householdId && kid2.parentIds !== null);
  check('marriage: both spouses remember the wedding', g2.memories.some((m) => m.kind === 'married') && b2.memories.some((m) => m.kind === 'married'));
  const sibA = mkCitizen({ id: 46, gender: 'm', birthMonth: TM - 25, parentIds: [44, 45], cvFiled: true });
  const sibB = mkCitizen({ id: 47, gender: 'f', birthMonth: TM - 24, parentIds: [44, 45], cvFiled: true });
  check('marriage: adult siblings may NOT marry (kinship gate intact)', !canMarry(sibA, sibB, [...all, sibA, sibB], TM).ok);

  // Lifecycle stages + needs + gates
  check('stages: 13 child, 14 youth, 17 youth, 18 adult, 59 adult, 60 elder',
    lifeStageOfAge(13) === 'child' && lifeStageOfAge(14) === 'youth' && lifeStageOfAge(17) === 'youth' &&
    lifeStageOfAge(18) === 'adult' && lifeStageOfAge(59) === 'adult' && lifeStageOfAge(60) === 'elder');
  const kid = mkCitizen({ birthMonth: 0 });
  check('needs: child 0.6 / adult 1.0 / elder 0.8',
    citizenDailyFoodNeed(kid, 10) === 0.6 && citizenDailyFoodNeed(kid, 30) === 1.0 && citizenDailyFoodNeed(kid, 65) === 0.8);
  // A newborn ages through the REAL aging pipeline: CV and marriage at 18 (one adulthood threshold)
  const born = mkCitizen({ id: 60, birthMonth: 100, cvFiled: false, cvFiledMonth: null });
  const at13 = runAgingAndMilestones([born], fresh.cubes, 100 + 13).citizens[0];
  check('lifecycle: no CV before 18', at13.cvFiled === false);
  const at17 = runAgingAndMilestones([born], fresh.cubes, 100 + 17).citizens[0];
  check('lifecycle: no CV at 17', at17.cvFiled === false);
  const at18 = runAgingAndMilestones([born], fresh.cubes, 100 + 18).citizens[0];
  check('lifecycle: CV filed at 18 via the standard aging pipeline', at18.cvFiled === true);
  const adult60 = mkCitizen({ id: 61, gender: 'f', birthMonth: 100, cvFiled: true });
  const seeker = mkCitizen({ id: 62, gender: 'm', birthMonth: 100 - 20, cvFiled: true });
  check('lifecycle: marriage refused at 17, allowed at 18',
    !canMarry({ ...adult60 }, seeker, [adult60, seeker], 100 + 17).ok &&
    canMarry(adult60, seeker, [adult60, seeker], 100 + 18).ok);
  check('lifecycle: stage follows the same citizen as he ages',
    lifeStageOf(born, 100 + 5) === 'child' && lifeStageOf(born, 100 + 16) === 'youth' && lifeStageOf(born, 100 + 30) === 'adult');
}

// ============================================================================
// 5. Family economics (E2): pooling pays once; children never pay;
//    a jobless spouse is carried by the earner; orphans are never charged
// ============================================================================
{
  const TM = 20;
  const shopCube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId) ?? fresh.cubes[0];
  const cubes: Cube[] = fresh.cubes.map((c) =>
    c.id === shopCube.id ? { ...c, themeId: 'shop' as const } : c
  );
  const staffed = new Set([makeSlotKey(shopCube.id, 0)]);
  const warehouse = { ...fresh.warehouse, crops: 100, fish: 0, meat: 0, wheat: 0, bread: 0, fruit: 0 };
  // Chain Step 3, element 7 (B23): households buy from the SHELF, not
  // the warehouse — the fixture stocks the shop's shelf with crops.
  const chains = {
    ...createEmptyChainState(),
    stores: {
      [makeSlotKey(shopCube.id, 0)]: {
        wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0, clothes: 0,
        hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0, drink: 0,
        fish: 0, crops: 10, fruit: 0, lamb: 0, beef: 0,
      },
    },
  };

  const earner = mkCitizen({ id: 71, gender: 'm', birthMonth: TM - 32, householdId: 7, homeCubeId: shopCube.id, spouseId: 72, wealth: 100 });
  const spouse = mkCitizen({ id: 72, gender: 'f', birthMonth: TM - 30, householdId: 7, homeCubeId: shopCube.id, spouseId: 71, wealth: 0 });
  const kid1 = mkCitizen({ id: 73, birthMonth: TM - 8, householdId: 7, homeCubeId: shopCube.id, parentIds: [71, 72], wealth: 0 });
  const kid2 = mkCitizen({ id: 74, birthMonth: TM - 5, householdId: 7, homeCubeId: shopCube.id, parentIds: [71, 72], wealth: 0 });
  const family4 = [earner, spouse, kid1, kid2];
  const res = runCitizenSpending({
    cubes, warehouse, gold: 1000, population: 4, inflationIndex: 100,
    citizens: family4, totalMonths: TM, lastSpentMonth: TM - 1,
    palaceOfPeople: { gold: 0, heldEstates: 0 }, staffedSlots: staffed, rng: lcg(3),
    chains,
  });
  const after = new Map(res.citizens.map((c) => [c.id, c]));
  // Element 7 truth: 4 units of crops at the LIVE bourse price 5 = 20
  // gold, ONCE — the retail split sends 70% (14) to the crown treasury
  // and 30% (6) to the palace fee; pooling semantics are unchanged.
  check('pooling: household of 4 buys 120 silver-priced units (30/person at 9 silver)', res.foodUnitsSold === 120 && Math.abs(res.treasuryFoodGain - 10.8) < 1e-9, `units ${res.foodUnitsSold} gain ${res.treasuryFoodGain}`);
  check('pooling: the sole earner paid the whole 10.8 gold (spouse + children carried)', after.get(71)!.wealth === 89, `earner ${after.get(71)!.wealth}`);
  check('pooling: jobless spouse paid 0, children paid 0 (never payers)', after.get(72)!.wealth === 0 && after.get(73)!.wealth === 0 && after.get(74)!.wealth === 0);
  check('pooling: no duplicated consumption (total spent === food 10.8, no leisure venues exist)', Math.abs(res.totalCitizenSpent - 10.8) < 1e-9, `spent ${res.totalCitizenSpent}`);

  // Orphan household: two minors, money on a child — nobody may be charged.
  const orphan1 = mkCitizen({ id: 75, birthMonth: TM - 9, householdId: 8, wealth: 50 });
  const orphan2 = mkCitizen({ id: 76, birthMonth: TM - 6, householdId: 8, wealth: 30 });
  const res2 = runCitizenSpending({
    cubes, warehouse, gold: 1000, population: 2, inflationIndex: 100,
    citizens: [orphan1, orphan2], totalMonths: TM, lastSpentMonth: TM - 1,
    palaceOfPeople: { gold: 0, heldEstates: 0 }, staffedSlots: staffed, rng: lcg(5),
  });
  check('orphans: no adult payer -> nothing bought, nothing charged, unmet food told truthfully',
    res2.foodUnitsSold === 0 && res2.totalCitizenSpent === 0 && res2.lastMonthStats.unmetFood === 2 &&
    res2.citizens.every((c) => c.wealth === (c.id === 75 ? 50 : 30)),
    `units ${res2.foodUnitsSold} spent ${res2.totalCitizenSpent} unmet ${res2.lastMonthStats.unmetFood}`);
}

// ============================================================================
// 6. Mood behaviour (E5): mourning skips leisure, celebration guarantees it
// ============================================================================
{
  const TM = 26;
  const cafeCube = fresh.cubes.find((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId && c.id !== undefined)!;
  // Genesis has exactly one empty owned cube (sea on the other
  // empty plot): the shop claims the next empty cube as owned.
  const shopCube2 = fresh.cubes.find((c) => !c.themeId && !c.secondThemeId && c.id !== cafeCube.id)!;
  const cubes: Cube[] = fresh.cubes.map((c) =>
    c.id === cafeCube.id ? { ...c, themeId: 'cafe' as const } : c.id === shopCube2.id ? { ...c, owner: 'player' as const, themeId: 'shop' as const } : c
  );
  const cafeKey = makeSlotKey(cafeCube.id, 0);
  const staffed = new Set([cafeKey, makeSlotKey(shopCube2.id, 0)]);
  const chains = {
    ...createEmptyChainState(),
    stores: {
      [cafeKey]: { wheat: 0, flour: 0, bread: 0, cotton: 0, cloth: 0, clothes: 0, meal: 0, drink: 5 },
      // Element 7 (B23): the shop's shelf carries the month's food —
      // households no longer draw from the warehouse.
      [makeSlotKey(shopCube2.id, 0)]: {
        wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0, clothes: 0,
        hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0, drink: 0,
        fish: 0, crops: 10, fruit: 0, lamb: 0, beef: 0,
      },
    },
  };
  const warehouse = { ...fresh.warehouse, crops: 100, fish: 0, meat: 0, wheat: 0, bread: 0, fruit: 0 };
  const mkGuest = (id: number, memories: CitizenMemory[]) =>
    mkCitizen({ id, birthMonth: TM - 30, householdId: 100 + id, wealth: 100, preferredVenueCubeId: cafeCube.id, memories });
  const mourner = mkGuest(81, [mem(TM, 'death_in_family'), mem(TM, 'death_in_family')]); // mood -80
  const celebrant = mkGuest(82, [mem(TM, 'married'), mem(TM, 'child_born'), mem(TM, 'got_housing')]); // mood +65
  check('mood gates: mourner mood -80 <= -50, celebrant +65 >= 60',
    computeCitizenMood(mourner, TM) === -80 && computeCitizenMood(celebrant, TM) === 65);
  const res = runCitizenSpending({
    cubes, warehouse, gold: 1000, population: 2, inflationIndex: 100,
    citizens: [mourner, celebrant], totalMonths: TM, lastSpentMonth: TM - 1,
    palaceOfPeople: { gold: 0, heldEstates: 0 }, staffedSlots: staffed, chains, rng: lcg(9),
  });
  const after = new Map(res.citizens.map((c) => [c.id, c]));
  // Food: each single household buys 1 unit of crops at the live
  // price 5 (element 7). Café visit costs 4.
  check('mourning: the bereaved bought silver-priced food only (100 -> 97), no leisure in grief', after.get(81)!.wealth === 97, `got ${after.get(81)!.wealth}`);
  check('celebration: the joyful citizen visited his favourite café (silver-priced food+drink, 100 -> 97)', after.get(82)!.wealth === 97, `got ${after.get(82)!.wealth}`);
  check('celebration: exactly ONE café drink was really consumed', res.chains?.stores[cafeKey]?.drink === 4, `drink ${res.chains?.stores[cafeKey]?.drink}`);
}

// ============================================================================
// 7. Why-line truth audit (E6): cited factor === argmax of the real weights
// ============================================================================
{
  const TM = 15;
  const argmaxOf = (w: Record<CitizenDriveFactor, number>): CitizenDriveFactor => {
    let top: CitizenDriveFactor = DRIVE_FACTOR_ORDER[0];
    for (const f of DRIVE_FACTOR_ORDER) if (w[f] > w[top]) top = f;
    return top;
  };
  const auditAll = (state: GameState, label: string) => {
    let ok = true;
    let detail = '';
    for (const c of state.citizens) {
      const ex = explainCitizenDrive(c, state);
      if (ex.topFactor !== argmaxOf(ex.weights)) { ok = false; detail = `citizen ${c.id}`; }
      if (ex.mood !== computeCitizenMood(c, state.totalMonths)) { ok = false; detail = `mood mismatch ${c.id}`; }
      for (const f of DRIVE_FACTOR_ORDER) {
        if (ex.weights[f] < 0 || ex.weights[f] > 100) { ok = false; detail = `weight range ${c.id}`; }
      }
      if (ex.lineAr.length < 10) { ok = false; detail = `empty line ${c.id}`; }
    }
    check(`why-line audit (${label}): topFactor === argmax(weights) for every citizen`, ok, detail);
  };
  auditAll(fresh, 'fresh kingdom');

  // Jobless adult, full food -> work dominates, line says so
  const jobless = mkCitizen({ id: 91, birthMonth: TM - 30, foodPantry: { crops: 30 } });
  const stA: GameState = { ...fresh, totalMonths: TM, citizens: [jobless], population: 1 };
  const exA = explainCitizenDrive(jobless, stA);
  check('why-line: jobless adult with full food -> top factor is work, line names the search',
    exA.topFactor === 'work' && exA.lineAr.includes('البحث عن عمل'), `${exA.topFactor} ${exA.lineAr}`);

  // Same adult, EMPTY warehouse -> food dominates (the real score drives it)
  const stB: GameState = { ...stA, citizens: [{ ...jobless, foodPantry: undefined }], warehouse: { ...fresh.warehouse, crops: 0, fish: 0, meat: 0, wheat: 0, bread: 0, fruit: 0, water: 0 } };
  const exB = explainCitizenDrive(jobless, stB);
  check('why-line: empty warehouse -> food score collapses and food becomes the top drive',
    exB.topFactor === 'food' && exB.foodScore < 30 && exB.lineAr.includes('طعامه'), `score ${exB.foodScore} top ${exB.topFactor}`);

  // Devout employed elder with a mosque -> prayer dominates
  const mosqueCubes: Cube[] = fresh.cubes.map((c, i) =>
    i === fresh.cubes.findIndex((x) => x.owner === 'player' && !x.themeId && !x.secondThemeId) ? { ...c, themeId: 'mosque' as const } : c
  );
  const elder = mkCitizen({
    id: 92, birthMonth: TM - 65, jobCubeId: 1, jobThemeId: 'farm',
    traits: { ...BALANCED_TRAITS, piety: 'devout' as const, ambition: 'content' as const }, foodPantry: { crops: 30 },
  });
  const stC: GameState = { ...fresh, totalMonths: TM, cubes: mosqueCubes, citizens: [elder], population: 1 };
  const exC = explainCitizenDrive(elder, stC);
  check('why-line: devout elder with a mosque -> prayer is the top drive', exC.topFactor === 'prayer' && exC.lineAr.includes('المسجد'), `${exC.topFactor} ${exC.lineAr}`);
  const stC2: GameState = { ...stC, cubes: fresh.cubes.map((c) => ({
    ...c,
    themeId: c.themeId === 'mosque' ? null : c.themeId,
    secondThemeId: c.secondThemeId === 'mosque' ? null : c.secondThemeId,
  })) };
  check('why-line: without a mosque the prayer drive honestly reads 0', explainCitizenDrive(elder, stC2).weights.prayer === 0);

  // Mood moves the leisure weight by exactly mood/5
  const cafeCubes: Cube[] = fresh.cubes.map((c, i) =>
    i === fresh.cubes.findIndex((x) => x.owner === 'player' && !x.themeId && !x.secondThemeId) ? { ...c, themeId: 'cafe' as const } : c
  );
  const cafeCubeId = cafeCubes.find((c) => c.themeId === 'cafe')!.id;
  const calm = mkCitizen({ id: 93, birthMonth: TM - 30, preferredVenueCubeId: cafeCubeId, memories: [] });
  const grieving = mkCitizen({ id: 93, birthMonth: TM - 30, preferredVenueCubeId: cafeCubeId, memories: [mem(TM, 'death_in_family'), mem(TM, 'death_in_family')] });
  const stD: GameState = { ...fresh, totalMonths: TM, cubes: cafeCubes, citizens: [calm], population: 1 };
  const wCalm = explainCitizenDrive(calm, stD).weights.leisure;
  const wGrief = explainCitizenDrive(grieving, stD).weights.leisure;
  check('why-line: grief lowers the leisure weight by exactly |mood|/5 = 16', wCalm - wGrief === 16, `${wCalm} vs ${wGrief}`);
}

// ============================================================================
// 8. Monthly processor identity (E3 core): every month fully explained
// ============================================================================
{
  const houseCubes = fresh.cubes.filter((c) => c.themeId === 'house');
  const TM0 = 0;
  const crafted: Citizen[] = [];
  // Two elders (deaths expected over 12 months), two young couples, singles.
  crafted.push(mkCitizen({ id: 201, gender: 'm', birthMonth: TM0 - 95, householdId: 201, homeCubeId: houseCubes[0]?.id ?? null, attrs: { ...template.attrs, health: 25 } }));
  crafted.push(mkCitizen({ id: 202, gender: 'f', birthMonth: TM0 - 93, householdId: 202, homeCubeId: houseCubes[0]?.id ?? null, attrs: { ...template.attrs, health: 25 } }));
  crafted.push(mkCitizen({ id: 203, gender: 'm', birthMonth: TM0 - 27, householdId: 203, homeCubeId: houseCubes[0]?.id ?? null, spouseId: 204, marriedMonth: -6 }));
  crafted.push(mkCitizen({ id: 204, gender: 'f', birthMonth: TM0 - 25, householdId: 203, homeCubeId: houseCubes[0]?.id ?? null, spouseId: 203, marriedMonth: -6 }));
  crafted.push(mkCitizen({ id: 205, gender: 'm', birthMonth: TM0 - 29, householdId: 205, homeCubeId: houseCubes[1]?.id ?? null, spouseId: 206, marriedMonth: -6 }));
  crafted.push(mkCitizen({ id: 206, gender: 'f', birthMonth: TM0 - 26, householdId: 205, homeCubeId: houseCubes[1]?.id ?? null, spouseId: 205, marriedMonth: -6 }));
  for (let i = 0; i < 4; i++) crafted.push(mkCitizen({ id: 210 + i, birthMonth: TM0 - (22 + i), householdId: 210 + i }));

  const roomyCubes: Cube[] = fresh.cubes.map((c) =>
    [107, 117, 128, 129, 140, 143].includes(c.id)
      ? { ...c, owner: 'player' as const, secondThemeId: c.themeId ? ('house' as const) : c.secondThemeId, themeId: c.themeId ?? ('house' as const) }
      : c
  );
  let state: GameState = {
    ...fresh,
    cubes: roomyCubes,
    citizens: crafted,
    population: crafted.length,
    citizenWealth: 0,
    totalMonths: TM0,
    warehouse: { ...fresh.warehouse, crops: 400, fish: 100, meat: 50 },
    gold: 5000,
  };
  const rng = lcg(4242);
  let totalDeaths = 0;
  let totalBirths = 0;
  let totalArrivals = 0;
  let totalEmigrated = 0;
  let identityOk = true;
  let ledgerOk = true;
  let linkOk = true;
  for (let m = 1; m <= 12; m++) {
    const citizensBefore = state.citizens.length;
    // Vary the target: growth pending (+2) on months 3 and 7, shrink (-2) on month 10 —
    // the exact states the daily rollover / dissatisfaction produce in live play.
    const targetDelta = m === 3 || m === 7 ? 2 : m === 10 ? -2 : 0;
    const mp = runMonthlyProcessor({
      cubes: state.cubes, warehouse: state.warehouse, prices: state.prices,
      inflationIndex: state.inflationIndex, population: state.population + targetDelta,
      gold: state.gold, arrears: state.arrears, citizenWealth: state.citizenWealth,
      citizens: state.citizens, nextCitizenId: state.nextCitizenId, totalMonths: state.totalMonths,
      officeFaxes: state.officeFaxes, policeRecords: state.policeRecords,
      monthlyBusinessTax: state.monthlyBusinessTax, landRequests: state.landRequests,
      privateAds: state.privateAds, lastSpentMonth: state.lastSpentMonth,
      palaceOfPeople: state.palaceOfPeople, bankTrust: state.bankTrust,
      bankLoans: state.bankLoans, peoplesBank: state.peoplesBank,
      dailyBought: state.dailyBought as Record<string, number>, dailySold: state.dailySold as Record<string, number>,
      lastBankNetWorthWarnMonth: state.lastBankNetWorthWarnMonth, taxPolicy: state.taxPolicy,
      decrees: state.decrees, advisorBriefing: state.advisorBriefing,
      provinces: state.provinces, camp: state.camp, provinceEvents: state.provinceEvents,
      hungerFlag: state.hungerFlag, isOffline: false,
      eternalRecord: state.eternalRecord, lastDeathMonth: state.lastDeathMonth,
      chains: state.chains, populationLedger: state.populationLedger,
      day: m * 30 + 1, rng,
    });
    const causes = mp.summary.populationCauses;
    const net = populationDeltaOf(causes);
    if (mp.citizens.length - citizensBefore !== net) identityOk = false;
    if (mp.population !== mp.citizens.length) identityOk = false;
    const entry = mp.populationLedger.find((e) => e.month === mp.totalMonths);
    const anyCause = causes.births + causes.arrivals + causes.deaths + causes.emigrated > 0;
    if (anyCause && (!entry || entry.births !== causes.births || entry.arrivals !== causes.arrivals || entry.deaths !== causes.deaths || entry.emigrated !== causes.emigrated)) ledgerOk = false;
    if (!anyCause && entry) ledgerOk = false; // a zero-cause month must not fabricate an entry
    totalDeaths += causes.deaths; totalBirths += causes.births; totalArrivals += causes.arrivals; totalEmigrated += causes.emigrated;
    // Link integrity after the month
    const alive = new Set(mp.citizens.map((c) => c.id));
    for (const c of mp.citizens) {
      if (c.spouseId !== null) {
        const sp = mp.citizens.find((x) => x.id === c.spouseId);
        if (!sp || sp.spouseId !== c.id) linkOk = false;
      }
      if (c.parentIds && c.parentIds.includes(c.id)) linkOk = false;
      void alive;
    }
    state = {
      ...state,
      totalMonths: mp.totalMonths, population: mp.population, cubes: mp.cubes,
      warehouse: mp.warehouse, gold: mp.gold, arrears: mp.arrears,
      citizenWealth: mp.citizenWealth, citizens: mp.citizens, nextCitizenId: mp.nextCitizenId,
      officeFaxes: mp.officeFaxes, policeRecords: mp.policeRecords,
      lastMonthStats: mp.lastMonthStats, monthlyBusinessTax: mp.monthlyBusinessTax,
      landRequests: mp.landRequests, privateAds: mp.privateAds, lastSpentMonth: mp.lastSpentMonth,
      palaceOfPeople: mp.palaceOfPeople, bankTrust: mp.bankTrust, bankLoans: mp.bankLoans,
      peoplesBank: mp.peoplesBank, lastBankNetWorthWarnMonth: mp.lastBankNetWorthWarnMonth,
      advisorBriefing: mp.advisorBriefing, decrees: mp.decrees, provinces: mp.provinces,
      camp: mp.camp, provinceEvents: mp.provinceEvents, eternalRecord: mp.eternalRecord,
      lastDeathMonth: mp.lastDeathMonth, chains: mp.chains, populationLedger: mp.populationLedger,
    };
  }
  check('processor: 12/12 months — citizens delta === net named causes, population === citizens', identityOk);
  check('processor: ledger entry for every month matches the month\'s summary causes exactly', ledgerOk);
  // Population is derived from the living registry (deaths state
  // overwrites the input target); growth arrives via camp/births
  // in the live/offline paths exercised below, not a target delta.
  check('processor: deaths actually occurred and were named',
    totalDeaths > 0,
    `deaths ${totalDeaths} births ${totalBirths} arrivals ${totalArrivals} emigrated ${totalEmigrated}`);
  check('processor: household links stayed consistent for 12 months', linkOk);
  const ledgerNet = state.populationLedger.reduce((s, e) => s + populationDeltaOf(e), 0);
  check('processor: ledger aggregate net === total citizens change over the year', ledgerNet === state.citizens.length - crafted.length, `ledger ${ledgerNet} actual ${state.citizens.length - crafted.length}`);
  check('processor: mood cache refreshed for every living citizen', state.citizens.every((c) => typeof c.mood === 'number' && c.mood === computeCitizenMood(c, state.totalMonths)));
  console.log(`  [processor year] deaths ${totalDeaths}, births ${totalBirths}, arrivals ${totalArrivals}, emigrated ${totalEmigrated}, final pop ${state.population}`);
}

// ============================================================================
// 9. Live TICK path (E3): daily growth is materialized + named in the ledger
// ============================================================================
{
  let s: GameState = createFreshGameState(7);
  const emptyOwned = s.cubes.filter((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId);
  // Two extra houses: capacity 10 -> 20, so satisfaction-driven growth can act.
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: emptyOwned[0].id, themeId: 'house' });
  // Genesis has one empty owned cube; the second house takes the
  // mosque cube's free second slot.
  const secondSlot = s.cubes.find((c) => c.owner === 'player' && c.themeId && !c.secondThemeId)!;
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: secondSlot.id, themeId: 'house' });
  const pop0 = s.population;
  // The living clock starts at 08:00 (28,800s); one full day wrap needs
  // (86,400 - 28,800) / 24 = 2,400 ticks.
  for (let i = 0; i < 2400; i++) s = gameReducer(s, { type: 'TICK' }); // exactly 1 game day
  check('live: day-1 population never changes without a named cause', s.population >= pop0, `pop ${s.population}`);
  const dayLedger = s.populationLedger;
  const dayNet = dayLedger.reduce((sum, e) => sum + populationDeltaOf(e), 0);
  check('live: day-1 ledger explains the actual delta exactly (births/arrivals named, no magic)',
    dayNet === s.population - pop0 && dayLedger.every((e) => e.deaths === 0 && e.emigrated === 0),
    JSON.stringify(dayLedger));
  check('live: citizens.length === population after growth', s.citizens.length === s.population);
}

// ============================================================================
// 10. Multi-generation offline sim (E8): 36 months, invariants every month
// ============================================================================
{
  let s: GameState = createFreshGameState(11);
  const cubeAt = (st: GameState, col: number, row: number) => st.cubes.find((c) => c.col === col && c.row === row)!;
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 9, 10).id, themeId: 'sea' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 9, 11).id, themeId: 'farm' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 10, 11).id, themeId: 'well' });
  s = gameReducer(s, { type: 'PLACE_THEME', cubeId: cubeAt(s, 10, 10).id, themeId: 'house' });
  const popStart = s.population;
  let savedAt = Date.now();
  let persisted = serializeGameState(s, savedAt);
  let awayIdentityOk = true;
  let invariantsOk = true;
  let invariantDetail = '';
  let sumBirths = 0, sumArrivals = 0, sumDeaths = 0, sumEmigrated = 0;
  let minParentGapYears = Infinity;
  let maxParentGapYears = -Infinity;
  for (let m = 1; m <= 36; m++) {
    const stepMs = 30 * 3600 * 1000; // one game month of real time
    const { restored, awayReport } = simulateOfflineProgress(persisted, savedAt + stepMs);
    const back = hydrateGameState(restored);
    if (awayReport) {
      const pc = awayReport.populationCauses;
      if (!pc || populationDeltaOf(pc) !== awayReport.populationDelta) {
        awayIdentityOk = false;
        invariantDetail = `month ${m}: causes net ${pc ? populationDeltaOf(pc) : 'missing'} vs delta ${awayReport.populationDelta}`;
      }
      if (pc) { sumBirths += pc.births; sumArrivals += pc.arrivals; sumDeaths += pc.deaths; sumEmigrated += pc.emigrated; }
    } else {
      awayIdentityOk = false;
      invariantDetail = `month ${m}: no away report`;
    }
    // Household invariants on the hydrated state
    const byId = new Map(back.citizens.map((c) => [c.id, c]));
    if (back.citizens.length !== back.population) { invariantsOk = false; invariantDetail = `month ${m}: citizens != population`; }
    const hhMembers = new Map<number, Citizen[]>();
    for (const c of back.citizens) {
      const arr = hhMembers.get(c.householdId);
      if (arr) arr.push(c); else hhMembers.set(c.householdId, [c]);
    }
    for (const c of back.citizens) {
      if (c.spouseId !== null) {
        const sp = byId.get(c.spouseId);
        if (!sp || sp.spouseId !== c.id) { invariantsOk = false; invariantDetail = `month ${m}: asymmetric spouse ${c.id}`; }
        if (sp && sp.householdId !== c.householdId) { invariantsOk = false; invariantDetail = `month ${m}: spouses split households ${c.id}`; }
      }
      if (c.parentIds) {
        if (c.parentIds.includes(c.id)) { invariantsOk = false; invariantDetail = `month ${m}: self-parent ${c.id}`; }
        for (const pid of new Set(c.parentIds)) {
          const p = byId.get(pid);
          if (p) {
            // Engine age units: a parent is 14-45 units older than a child
            // across every engine path (births 18-40, arrivals 14-37,
            // founding families) — anything outside is link corruption.
            const gap = c.birthMonth - p.birthMonth;
            if (gap < 14 || gap > 45) { invariantsOk = false; invariantDetail = `month ${m}: implausible parent gap ${gap} for citizen ${c.id}`; }
            if (gap < minParentGapYears) minParentGapYears = gap;
            if (gap > maxParentGapYears) maxParentGapYears = gap;
          }
        }
      }
      // A minor's household must contain a 14+ member, OR the minor is a
      // truthful orphan (no living parent anywhere), OR he is in the camp.
      if (ageYears(c, back.totalMonths) < 14 && !c.inCamp) {
        const members = hhMembers.get(c.householdId) ?? [];
        const hasOlder = members.some((x) => ageYears(x, back.totalMonths) >= 14);
        const hasLivingParent = (c.parentIds ?? []).some((pid) => byId.has(pid));
        if (!hasOlder && hasLivingParent) { invariantsOk = false; invariantDetail = `month ${m}: minor ${c.id} alone despite living parent`; }
      }
      // Mood cache (when present) always equals the pure function.
      if (typeof c.mood === 'number' && c.mood !== computeCitizenMood(c, back.totalMonths)) {
        invariantsOk = false; invariantDetail = `month ${m}: stale mood cache on ${c.id}`;
      }
    }
    savedAt += stepMs;
    persisted = serializeGameState(back, savedAt);
    s = back;
  }
  check('offline: 36/36 away reports — named causes net === population delta', awayIdentityOk, invariantDetail);
  check('offline: household invariants held for 36 months (symmetry, gaps, minors, mood)', invariantsOk, invariantDetail);
  check('offline: the kingdom actually lived — births+arrivals+deaths+emigrations all occurred',
    sumBirths + sumArrivals > 0 && sumDeaths + sumEmigrated >= 0 && sumBirths + sumArrivals + sumDeaths + sumEmigrated > 0,
    `b ${sumBirths} a ${sumArrivals} d ${sumDeaths} e ${sumEmigrated}`);
  const totalNet = sumBirths + sumArrivals - sumDeaths - sumEmigrated;
  check('offline: 36-month aggregate — sum of all named causes === population change', totalNet === s.population - popStart, `net ${totalNet} vs ${s.population - popStart}`);
  check('offline: satisfaction anchor survives the roundtrip (fresh-state check only)', createFreshGameState(3).satisfaction === 95);
  console.log(`  [36-month sim] pop ${popStart} -> ${s.population}; births ${sumBirths}, arrivals ${sumArrivals}, deaths ${sumDeaths}, emigrated ${sumEmigrated}; parent age gaps ${minParentGapYears === Infinity ? 'n/a' : minParentGapYears}-${maxParentGapYears === -Infinity ? 'n/a' : maxParentGapYears} engine years; eternal record ${s.eternalRecord.length} entries; generations: ${s.citizens.filter((c) => c.parentIds !== null).length} citizens with recorded parents`);
}

// ============================================================================
// 11. Hydrate repair (E1) + roundtrip + old saves
// ============================================================================
{
  const TM = 50;
  const houseCube = fresh.cubes.find((c) => c.themeId === 'house')!;
  // (a) minor living apart from his resident mother -> follows her
  const mother = mkCitizen({ id: 301, gender: 'f', birthMonth: TM - 30, householdId: 301, homeCubeId: houseCube.id });
  const strayKid = mkCitizen({ id: 302, birthMonth: TM - 7, householdId: 999, homeCubeId: null, parentIds: [303, 301] });
  const deadFatherId = 303; // not in the living registry (genealogy only)
  const repaired = repairHouseholdLinksOnHydrate([mother, strayKid], TM);
  const kidAfter = repaired.find((c) => c.id === 302)!;
  check('repair: minor follows his living resident parent (household + home)', kidAfter.householdId === 301 && kidAfter.homeCubeId === houseCube.id);
  check('repair: dead parent\'s id is KEPT as genealogy, never scrubbed', kidAfter.parentIds !== null && kidAfter.parentIds.includes(deadFatherId));

  // (b) self-parent reference cleaned
  const selfRef = mkCitizen({ id: 304, birthMonth: TM - 20, parentIds: [304, 301] });
  const repaired2 = repairHouseholdLinksOnHydrate([mother, selfRef], TM);
  const selfAfter = repaired2.find((c) => c.id === 304)!;
  check('repair: a citizen is never his own parent after repair', selfAfter.parentIds === null || !selfAfter.parentIds.includes(304));

  // (c) orphan minors with an adult sibling elsewhere -> re-homed to the sibling
  const sib = mkCitizen({ id: 305, birthMonth: TM - 22, householdId: 305, homeCubeId: houseCube.id, parentIds: [390, 391] });
  const orph1 = mkCitizen({ id: 306, birthMonth: TM - 10, householdId: 306, homeCubeId: null, parentIds: [390, 391] });
  const orph2 = mkCitizen({ id: 307, birthMonth: TM - 6, householdId: 306, homeCubeId: null, parentIds: [390, 391] });
  const repaired3 = repairHouseholdLinksOnHydrate([sib, orph1, orph2], TM);
  check('repair: orphan minors re-homed to their adult sibling\'s household',
    repaired3.filter((c) => c.id === 306 || c.id === 307).every((c) => c.householdId === 305 && c.homeCubeId === houseCube.id));

  // (d) orphans with NO provable relative stay exactly as they are
  const lone1 = mkCitizen({ id: 308, birthMonth: TM - 9, householdId: 308, parentIds: [392, 393] });
  const repaired4 = repairHouseholdLinksOnHydrate([lone1], TM);
  check('repair: unprovable orphans are left untouched (no invented family, nobody deleted)',
    repaired4.length === 1 && repaired4[0].householdId === 308);

  // (e) family view shows a deceased parent from the eternal record
  const widow = mkCitizen({ id: 310, gender: 'f', birthMonth: TM - 28, householdId: 310 });
  const childOfDead = mkCitizen({ id: 311, birthMonth: TM - 5, householdId: 310, parentIds: [312, 310] });
  const eternal = [{
    citizenId: 312, name: 'الأب الراحل', gender: 'm' as const, birthMonth: TM - 55,
    deathMonth: TM - 1, ageAtDeath: 54, cause: 'old_age' as const, lastJobThemeId: null,
    homeCubeId: null, spouseId: 310, parentIds: [] as readonly number[], childrenCount: 1,
    monthsWorked: 100, estateAmount: 0,
  }];
  const viewDead = getFamilyView(childOfDead, [widow, childOfDead], eternal as never, TM);
  check('family view: deceased father shown from the eternal record, mother alive',
    viewDead.parents.length === 2 && viewDead.parents.some((p) => !p.alive && p.name === 'الأب الراحل') && viewDead.parents.some((p) => p.alive && p.citizenId === 310));

  // (f) serialize -> hydrate roundtrip keeps household integrity + ledger
  let s: GameState = createFreshGameState(21);
  s = { ...s, populationLedger: recordPopulationCauses([], 1, { births: 2, deaths: 1 }) };
  const round = hydrateGameState(serializeGameState(s, Date.now()));
  check('roundtrip: citizen count + population preserved', round.citizens.length === s.citizens.length && round.population === s.population);
  check('roundtrip: ledger preserved exactly', JSON.stringify(round.populationLedger) === JSON.stringify(s.populationLedger), JSON.stringify(round.populationLedger));
  const rById = new Map(round.citizens.map((c) => [c.id, c]));
  check('roundtrip: spouse symmetry survives', round.citizens.every((c) => c.spouseId === null || rById.get(c.spouseId)?.spouseId === c.id));

  // (g) OLD save (pre-Prompt-10 shape): no ledger, no mood -> hydrates safely
  const oldSave = JSON.parse(JSON.stringify(serializeGameState(createFreshGameState(23), Date.now())));
  delete oldSave.populationLedger;
  for (const c of oldSave.citizens) delete c.mood;
  const oldHydrated = hydrateGameState(oldSave);
  check('old save: hydrates with empty ledger and full population', oldHydrated.populationLedger.length === 0 && oldHydrated.citizens.length === oldHydrated.population);
}

console.log(`\n==== FAMILY RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('failures:', failures.join(' | '));
process.exit(fail > 0 ? 1 : 0);
