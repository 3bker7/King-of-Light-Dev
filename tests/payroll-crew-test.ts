// Noor Al-Shaab — Mega-audit Tier 2-B (CREW PAYROLL) verification harness
// Run: bun tests/payroll-crew-test.ts
// The audit's Tier 2 re-measurement found the root cause of kingdom
// similarity in the one-holder-per-slot labor model: a slot that
// "employs N" paid ONE citizen wage x N. Tier 2-B seats a real crew of
// up to THEMES[theme].workers citizens per staffed crown slot and pays
// EACH worker the per-worker wage. These checks prove:
//   - matching seats full crews (and solo posts stay solo),
//   - distribution pays every crew member exactly his own wage when
//     the treasury pays the full due (identity tax transform),
//   - the treasury's total obligation and world gold are conserved
//     exactly (same totals out, different distribution),
//   - partial crews are paid only for seated workers,
//   - displacement challenges the WEAKEST crew member (S5 semantics),
//   - crews survive serialize -> hydrate (the old crown cap of 1 in
//     the sanitizer stripped all but the first worker on every load).
import {
  createFreshGameState,
  hydrateGameState,
} from '../repo/src/game/gameState';
import {
  distributePayrollToCitizens,
  getStaffedWorkplaceSlots,
  runLaborMatching,
  scoreCitizenCompetence,
} from '../repo/src/game/laborOffice';
import { computeMonthlyPayroll } from '../repo/src/game/payroll';
import { THEMES, WAGE_BY_THEME } from '../repo/src/game/constants';
import { serializeGameState } from '../repo/src/game/save';
import { sumCitizenWealth } from '../repo/src/game/citizens';
import { runMonthlyProcessor } from '../repo/src/game/monthlyProcessor';
import type { Citizen, Cube, GameState } from '../repo/src/game/types';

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

const FARM_WAGE = WAGE_BY_THEME.farm ?? 0;
const FARM_CREW = THEMES.farm.workers;
// Guards-as-citizens (2026-12-06): every genesis fixture also carries
// the palace's two real guard posts — the migrations below count them
// as the crown crew they now are instead of pretending the palace
// employs nobody.
const PALACE_WAGE = WAGE_BY_THEME.palace ?? 0;
const PALACE_CREW = THEMES.palace.workers;

function emptyCubeOf(cubes: Cube[]): Cube {
  return cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  )!;
}

function mkCitizen(
  src: Citizen,
  level: number,
  over: Partial<Citizen>
): Citizen {
  return {
    ...src,
    attrs: {
      physical: level,
      professional: level,
      social: level,
      intelligence: level,
      health: level,
    },
    birthMonth: -30, // 30 years old at month 0
    wealth: 0,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    jobSinceMonth: null,
    cvFiled: true,
    cvFiledMonth: 0,
    ...over,
  };
}

function baseState(): { s: GameState; cubes: Cube[]; farmCube: Cube } {
  const s = createFreshGameState(1000);
  const cubes: Cube[] = s.cubes.map((c) => ({ ...c }));
  const farmCube = emptyCubeOf(cubes);
  farmCube.themeId = 'farm';
  farmCube.builtAt = 1;
  return { s, cubes, farmCube };
}

// ---------- 1. Matching seats a full crew ----------
{
  const { s, cubes, farmCube } = baseState();
  const adults = s.citizens.filter((c) => c.birthMonth <= -18);
  check(
    'setup: fresh state provides at least a full farm crew of adults',
    adults.length >= FARM_CREW,
    `adults=${adults.length} crew=${FARM_CREW}`
  );
  const pool = adults.map((c, i) => mkCitizen(c, 40 + i * 5, {}));
  const res = runLaborMatching(pool, cubes, 10, 0);
  const crew = res.citizens.filter(
    (c) => c.jobCubeId === farmCube.id && c.jobThemeId === 'farm'
  );
  check(
    `matching seats the full farm crew (${FARM_CREW} workers, not 1)`,
    crew.length === FARM_CREW,
    `crew=${crew.length}`
  );
  check(
    'crew members are distinct citizens',
    new Set(crew.map((c) => c.id)).size === crew.length
  );
}

// ---------- 2. Distribution pays EACH worker his own wage ----------
{
  const { s, cubes, farmCube } = baseState();
  const adults = s.citizens.filter((c) => c.birthMonth <= -18);
  const pool = adults.map((c, i) => mkCitizen(c, 40 + i * 5, {}));
  const matched = runLaborMatching(pool, cubes, 10, 0).citizens;
  const crewIds = new Set(
    matched
      .filter((c) => c.jobCubeId === farmCube.id)
      .map((c) => c.id)
  );
  const due = computeMonthlyPayroll(cubes, 10).due;
  check(
    'payroll due is wage x crew size, farm + palace crews (treasury obligation unchanged)',
    due === FARM_WAGE * FARM_CREW + PALACE_WAGE * PALACE_CREW,
    `due=${due} expected=${FARM_WAGE * FARM_CREW + PALACE_WAGE * PALACE_CREW}`
  );
  const dist = distributePayrollToCitizens(matched, cubes, 10, due);
  check(
    'full due distributes in full',
    dist.distributed === due,
    `distributed=${dist.distributed} due=${due}`
  );
  let eachOwnWage = true;
  let outsidersZero = true;
  for (const c of dist.citizens) {
    const before = matched.find((m) => m.id === c.id)!.wealth;
    const delta = c.wealth - before;
    // Every seated crown worker (farm hand or palace guard) gains
    // exactly his own theme's wage; everyone else gains nothing.
    const seated = matched.find((m) => m.id === c.id)!;
    const ownWage =
      seated.jobThemeId !== null ? (WAGE_BY_THEME[seated.jobThemeId] ?? 0) : 0;
    if (crewIds.has(c.id)) {
      if (delta !== FARM_WAGE) eachOwnWage = false;
    }
    if (delta !== ownWage) outsidersZero = false;
  }
  check(
    `every farm crew member gains exactly his own wage (${FARM_WAGE}), nobody gains wage x crew`,
    eachOwnWage
  );
  check('non-workers gain nothing from crown payroll', outsidersZero);
  check(
    'no staffed slot is left unheld when a crew exists',
    dist.unheldSlots === 0,
    `unheld=${dist.unheldSlots}`
  );
}

// ---------- 3. Partial crew: only seated workers are payees ----------
{
  const { s, cubes, farmCube } = baseState();
  const adults = s.citizens.filter((c) => c.birthMonth <= -18);
  // Only ONE eligible adult exists -> crew of 1 in a 2-worker farm.
  const solo = mkCitizen(adults[0], 50, {});
  const matched = runLaborMatching([solo], cubes, 10, 0).citizens;
  const crew = matched.filter((c) => c.jobCubeId === farmCube.id);
  check('partial crew seats the only available worker', crew.length === 1);
  const dist = distributePayrollToCitizens(matched, cubes, 10, FARM_WAGE);
  const paid = dist.citizens.find((c) => c.id === solo.id)!;
  check(
    'the single seated worker is paid his own wage (paid == his entitlement)',
    paid.wealth === FARM_WAGE && dist.distributed === FARM_WAGE,
    `wealth=${paid.wealth} distributed=${dist.distributed}`
  );
}

// ---------- 4. Solo posts stay solo (workers === 1 themes) ----------
{
  const soloTheme = (Object.keys(THEMES) as Array<keyof typeof THEMES>).find(
    (t) => THEMES[t].workers === 1 && (WAGE_BY_THEME[t] ?? 0) > 0
  )!;
  const { s, cubes } = baseState();
  const cube = emptyCubeOf(cubes.filter((c) => c.id !== cubes.find((x) => x.themeId === 'farm')!.id));
  cube.themeId = soloTheme;
  cube.builtAt = 1;
  const adults = s.citizens.filter((c) => c.birthMonth <= -18);
  const pool = adults.map((c, i) => mkCitizen(c, 40 + i * 5, {}));
  const slots = getStaffedWorkplaceSlots(cubes, 30);
  const soloSlot = slots.find((x) => x.themeId === soloTheme);
  check(
    `solo theme ${soloTheme} declares crewSize 1`,
    soloSlot !== undefined && soloSlot.crewSize === 1,
    `crewSize=${soloSlot?.crewSize}`
  );
  const res = runLaborMatching(pool, cubes, 30, 0);
  const holders = res.citizens.filter(
    (c) => c.jobCubeId === cube.id && c.jobThemeId === soloTheme
  );
  check('solo post seats exactly one worker', holders.length === 1, `holders=${holders.length}`);
}

// ---------- 5. Displacement challenges the weakest crew member ----------
{
  const { s, cubes, farmCube } = baseState();
  const adults = s.citizens.filter((c) => c.birthMonth <= -18);
  const strong = mkCitizen(adults[0], 80, {
    jobCubeId: farmCube.id,
    jobSlot: 0,
    jobThemeId: 'farm',
    jobSinceMonth: 0,
    cvFiledMonth: null,
  });
  const weak = mkCitizen(adults[1], 30, {
    jobCubeId: farmCube.id,
    jobSlot: 0,
    jobThemeId: 'farm',
    jobSinceMonth: 0,
    cvFiledMonth: null,
  });
  const mid = mkCitizen(adults[2], 55, {
    cvFiledMonth: 24,
  });
  // Guards-as-citizens migration (2026-12-06): the palace's two guard
  // posts exist in this kingdom too — left vacant, Pass 1 would seat
  // the challenger there (correct new-world behaviour, but not what
  // this section measures). Two strong incumbents hold the posts, so
  // the contest below is purely over the farm crew: a challenger must
  // also fail against them (80+15 tenure = 95; 55 and even the star's
  // 95 cannot clear 95+15).
  const palaceCube = cubes.find((c) => c.themeId === 'palace')!;
  const guardA = mkCitizen(adults[4], 80, {
    jobCubeId: palaceCube.id,
    jobSlot: 0,
    jobThemeId: 'palace',
    jobSinceMonth: 0,
    cvFiledMonth: null,
  });
  const guardB = mkCitizen(adults[5], 80, {
    jobCubeId: palaceCube.id,
    jobSlot: 0,
    jobThemeId: 'palace',
    jobSinceMonth: 0,
    cvFiledMonth: null,
  });
  // Month 24: strong scores 80+15(tenure cap)=95, weak 30+15=45.
  // mid competence 55 < 45+15=60 -> cannot displace anyone.
  const r1 = runLaborMatching([strong, weak, mid, guardA, guardB], cubes, 10, 24);
  check(
    'a mid challenger who cannot clear the weakest member stays unemployed',
    r1.citizens.find((c) => c.id === mid.id)!.jobCubeId === null &&
      r1.citizens.find((c) => c.id === weak.id)!.jobCubeId === farmCube.id
  );
  const star = mkCitizen(adults[3], 95, { cvFiledMonth: 24 });
  const r2 = runLaborMatching(
    [...r1.citizens, star],
    cubes,
    10,
    24
  );
  // (r1.citizens carries the two palace guards forward, posts held.)
  const weakAfter = r2.citizens.find((c) => c.id === weak.id)!;
  const strongAfter = r2.citizens.find((c) => c.id === strong.id)!;
  const starAfter = r2.citizens.find((c) => c.id === star.id)!;
  check(
    'a star challenger displaces the WEAKEST crew member, not the strong one',
    starAfter.jobCubeId === farmCube.id &&
      weakAfter.jobCubeId === null &&
      strongAfter.jobCubeId === farmCube.id,
    `star=${starAfter.jobCubeId} weak=${weakAfter.jobCubeId} strong=${strongAfter.jobCubeId}`
  );
  check(
    'the displaced member is genuinely the weakest (competence order)',
    scoreCitizenCompetence(weak, 'farm') < scoreCitizenCompetence(strong, 'farm')
  );
}

// ---------- 6. Crews survive serialize -> hydrate ----------
{
  const { s, cubes, farmCube } = baseState();
  const adults = s.citizens.filter((c) => c.birthMonth <= -18);
  const pool = adults.map((c, i) => mkCitizen(c, 40 + i * 5, {}));
  const matched = runLaborMatching(pool, cubes, 10, 0).citizens;
  const crewBefore = matched
    .filter((c) => c.jobCubeId === farmCube.id)
    .map((c) => c.id)
    .sort((a, b) => a - b);
  const stateLike = {
    ...s,
    cubes,
    citizens: matched,
    citizenWealth: sumCitizenWealth(matched),
  } as GameState;
  const restored = hydrateGameState(serializeGameState(stateLike, 5000));
  const crewAfter = restored.citizens
    .filter((c) => c.jobCubeId === farmCube.id && c.jobThemeId === 'farm')
    .map((c) => c.id)
    .sort((a, b) => a - b);
  check(
    'hydrate keeps the whole crew (old crown cap of 1 stripped all but one)',
    JSON.stringify(crewAfter) === JSON.stringify(crewBefore) &&
      crewAfter.length === FARM_CREW,
    `before=${crewBefore} after=${crewAfter}`
  );
}

// ---------- 7. End-to-end: monthly processor pays crews, gold conserved ----------
{
  const s = createFreshGameState(1000);
  const cubes: Cube[] = s.cubes.map((c) => ({ ...c }));
  const farmCube = emptyCubeOf(cubes);
  farmCube.themeId = 'farm';
  farmCube.builtAt = 1;
  const treasury = 100000;
  const palaceGold = 1000;
  const bankGold = s.peoplesBank.gold;
  const citizenBefore = sumCitizenWealth(s.citizens);
  const totalBefore = (treasury + palaceGold + bankGold + citizenBefore) * 100 + s.citizens.reduce((a, c) => a + (c.wageSilver ?? 0), 0);
  const res = runMonthlyProcessor({
    cubes,
    warehouse: { ...s.warehouse },
    prices: s.prices,
    inflationIndex: s.inflationIndex,
    population: s.population,
    gold: treasury,
    arrears: 0,
    citizenWealth: citizenBefore,
    citizens: s.citizens,
    nextCitizenId: s.nextCitizenId,
    totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes,
    policeRecords: s.policeRecords,
    monthlyBusinessTax: 0,
    landRequests: s.landRequests,
    privateAds: s.privateAds,
    lastSpentMonth: 0,
    palaceOfPeople: { gold: palaceGold, heldEstates: 0 },
    peoplesBank: s.peoplesBank,
    taxPolicy: s.taxPolicy,
    day: 30,
    now: 1000,
    rng: () => 0.5,
  });
  const farmCrewAfter = res.citizens.filter(
    (c) => c.jobCubeId === farmCube.id && c.jobThemeId === 'farm'
  );
  check(
    'monthly processor seats a full farm crew',
    farmCrewAfter.length === FARM_CREW,
    `crew=${farmCrewAfter.length}`
  );
  check(
    'payroll record still reports the full crew as workers',
    res.lastPayroll.workers >= FARM_CREW && res.lastPayroll.due >= FARM_WAGE * FARM_CREW,
    `workers=${res.lastPayroll.workers} due=${res.lastPayroll.due}`
  );
  const totalAfter =
    (res.gold + res.palaceOfPeople.gold + sumCitizenWealth(res.citizens) + res.peoplesBank.gold) * 100 +
    (res.treasurySilver ?? 0) + (res.palaceOfPeople.silver ?? 0) + (res.peoplesBank.silver ?? 0) +
    res.citizens.reduce((a, c) => a + (c.wageSilver ?? 0), 0);
  check(
    'world gold conserved exactly through the crew payroll month',
    totalAfter === totalBefore,
    `before=${totalBefore} after=${totalAfter}`
  );
  // The crew the REAL processor seated, paid through the REAL
  // distribution function with the processor's own paid amount: every
  // crew member is a payee. (Asserting on post-month wealth deltas
  // instead would be flaky — same-month spending and illness fees move
  // wealth after payroll, legitimately. The processor calls exactly
  // this function with exactly this amount; tests 2-3 prove the
  // function's per-worker exactness deterministically.)
  const dist = distributePayrollToCitizens(
    res.citizens,
    cubes,
    s.population,
    res.lastPayroll.paid
  );
  const crewIds = new Set(farmCrewAfter.map((c) => c.id));
  const payees = dist.citizens.filter((c) => {
    const before = res.citizens.find((m) => m.id === c.id)!;
    return crewIds.has(c.id) && c.wealth > before.wealth;
  });
  check(
    'the processor-seated crew is paid per-worker by the distribution step',
    farmCrewAfter.length > 1 && payees.length === farmCrewAfter.length,
    `payees=${payees.length}/${farmCrewAfter.length}`
  );
}

console.log(
  `\n==== PAYROLL CREW RESULT: ${pass} passed, ${fail} failed ====`
);
if (failures.length > 0) {
  console.log(`failures: ${failures.join('; ')}`);
  process.exit(1);
}
