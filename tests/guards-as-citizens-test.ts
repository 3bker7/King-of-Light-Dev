// Noor Al-Shaab — GUARDS-AS-CITIZENS verification harness
// Run: bun tests/guards-as-citizens-test.ts
//
// Owner law (2026-12-06, cascade step 2): citizens are real people. The
// palace GUARDS were the last synthetic figures in the world — bodies
// with citizenId === null wearing the 'police' role, whose card was the
// honest-but-empty staff label. This suite pins the fix:
//
//  G1. Genesis honesty: the founding registry is UNCHANGED (no silently
//      added people), the satisfaction anchor stays exactly 85, and no
//      founding citizen is a guard yet — guard posts are filled by the
//      first regular hiring pass, not by genesis invention.
//  G2. Guard posts are REAL employment slots at the palace cube, filled
//      from the registry's unemployed through the EXISTING labor-office
//      matching (cvFiled + age >= 14 + competence ordering).
//  G3. Palace wages: a seated guard is a crown crew member at the palace
//      wage and is actually paid by payroll distribution.
//  G4. EMPTY-POST RULE: when no eligible registry citizen exists, the
//      post stands EMPTY — no synthetic body is spawned, ever.
//  G5. The guard's card is the FULL citizen profile: the rendered guard
//      figure carries the citizen's registry id, and his personal
//      satisfaction view + work section read from his real record.
//  G6. A guard keeps his home, household and spouse links — hiring him
//      changes his job fields only.
import { createFreshGameState } from '../src/game/gameState';
import { THEMES, WAGE_BY_THEME } from '../src/game/constants';
import { ageYears } from '../src/game/citizens';
import { computeStaffing } from '../src/game/production';
import {
  getStaffedWorkplaceSlots,
  getCrownCrewAssignments,
  runLaborMatching,
  scoreCitizenForTheme,
  distributePayrollToCitizens,
} from '../src/game/laborOffice';
import { citizenSatisfactionView } from '../src/game/needs';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import type { Cube } from '../src/game/types';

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

const T0 = 777000;
const seaCoordsOf = (cubes: Cube[]) =>
  cubes
    .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c) => cellToWorldCenter(c.row, c.col));

function syncManager(
  mgr: PeopleAgentsManager,
  s: ReturnType<typeof createFreshGameState>,
  citizens = s.citizens
) {
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    computeStaffing(s.cubes, s.population, citizens).staffedSlots,
    seaCoordsOf(s.cubes),
    undefined,
    citizens,
    12 * 3600,
    s.totalMonths,
    null,
    1
  );
}

// ===========================================================================
// G1. Genesis honesty — no added people, anchor 85, posts exist but empty
// ===========================================================================
{
  const s = createFreshGameState(T0);
  check(
    'G1 genesis: founding registry unchanged (10 classic citizens)',
    s.citizens.length === 10,
    `got ${s.citizens.length}`
  );
  check(
    'G1 genesis: satisfaction anchor is exactly 85',
    s.satisfaction === 85,
    `got ${s.satisfaction}`
  );
  check(
    'G1 genesis: nobody is a guard before the first hiring pass',
    s.citizens.every((c) => c.jobThemeId !== 'palace')
  );
  check(
    'G1 genesis: the palace declares real guard posts (workers > 0)',
    (THEMES.palace.workers ?? 0) > 0,
    `workers=${THEMES.palace.workers}`
  );
  const palaceCube = s.cubes.find((c) => c.themeId === 'palace');
  const slots = getStaffedWorkplaceSlots(s.cubes, s.population);
  const palaceSlot = slots.find((x) => x.themeId === 'palace');
  check(
    'G1 genesis: the palace is a staffed workplace slot at the palace cube',
    !!palaceCube && !!palaceSlot && palaceSlot.cubeId === palaceCube.id,
    `slot=${JSON.stringify(palaceSlot)}`
  );
  check(
    'G1 genesis: guard posts pay a real palace wage',
    (WAGE_BY_THEME.palace ?? 0) > 0 && !!palaceSlot && palaceSlot.wagePerWorker === WAGE_BY_THEME.palace,
    `wage=${WAGE_BY_THEME.palace}`
  );
}

// ===========================================================================
// G2 + G3 + G6. The first hiring pass seats real citizens as guards
// ===========================================================================
{
  const s = createFreshGameState(T0);
  const palaceCube = s.cubes.find((c) => c.themeId === 'palace')!;
  const before = new Map(s.citizens.map((c) => [c.id, c]));
  const matched = runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths);
  const guards = matched.citizens.filter((c) => c.jobThemeId === 'palace');

  check(
    'G2 hiring: the first labor matching seats at least one guard',
    guards.length >= 1,
    `guards=${guards.length}`
  );
  check(
    'G2 hiring: guard count never exceeds the declared posts',
    guards.length <= (THEMES.palace.workers ?? 0),
    `guards=${guards.length} posts=${THEMES.palace.workers}`
  );
  check(
    'G2 hiring: every guard sits at the palace cube as a crown employee',
    guards.every(
      (g) => g.jobCubeId === palaceCube.id && g.employerId === null && g.jobSinceMonth === s.totalMonths
    )
  );
  check(
    'G2 hiring: every guard was an unemployed CV-filer aged >= 14',
    guards.every((g) => {
      const b = before.get(g.id)!;
      return b.jobCubeId === null && b.cvFiled && ageYears(b, s.totalMonths) >= 14;
    })
  );
  // Competence ordering: no still-unemployed eligible citizen out-scores
  // the weakest seated guard for the palace theme.
  const guardIds = new Set(guards.map((g) => g.id));
  const weakestGuardScore = Math.min(
    ...guards.map((g) => scoreCitizenForTheme(before.get(g.id)!, 'palace', s.totalMonths))
  );
  const outscored = matched.citizens.filter((c) => {
    if (guardIds.has(c.id) || c.jobCubeId !== null) return false;
    const b = before.get(c.id)!;
    if (!b.cvFiled || ageYears(b, s.totalMonths) < 14) return false;
    return scoreCitizenForTheme(b, 'palace', s.totalMonths) > weakestGuardScore + 1e-9;
  });
  check(
    'G2 hiring: competence ordering — no passed-over eligible citizen out-scores the weakest guard',
    guards.length === 0 || outscored.length === 0,
    `outscored=${outscored.map((c) => c.id).join(',')}`
  );

  // G3 — wages: guards are crown crew at the palace wage and get paid.
  const crew = getCrownCrewAssignments(matched.citizens, s.cubes, s.population);
  const guardCrew = crew.crew.filter((m) => m.themeId === 'palace');
  check(
    'G3 wages: seated guards appear in the crown crew at the palace wage',
    guardCrew.length === guards.length &&
      guardCrew.every((m) => m.wagePerWorker === (WAGE_BY_THEME.palace ?? 0)),
    `crew=${guardCrew.length}/${guards.length}`
  );
  const paid = distributePayrollToCitizens(matched.citizens, s.cubes, s.population, 100000);
  const paidGuards = paid.citizens.filter((c) => c.jobThemeId === 'palace');
  check(
    'G3 wages: payroll distribution actually pays every seated guard',
    paidGuards.length === guards.length &&
      paidGuards.every((g) => g.wealth > (before.get(g.id)?.wealth ?? 0)),
    `paid=${paidGuards.map((g) => `${g.id}:${g.wealth}`).join(',')}`
  );

  // G6 — home / family survive hiring untouched.
  check(
    'G6 personhood: hiring changes no guard home, household or spouse link',
    guards.every((g) => {
      const b = before.get(g.id)!;
      return (
        g.homeCubeId === b.homeCubeId &&
        g.householdId === b.householdId &&
        g.spouseId === b.spouseId &&
        g.name === b.name
      );
    })
  );
}

// ===========================================================================
// G4. EMPTY-POST RULE — no eligible citizen => no guard body at all
// ===========================================================================
{
  const s = createFreshGameState(T0);
  // Nobody may be hired: every citizen's CV is withdrawn.
  const noCv = s.citizens.map((c) => ({ ...c, cvFiled: false, cvFiledMonth: null }));
  const matched = runLaborMatching(noCv, s.cubes, s.population, s.totalMonths);
  check(
    'G4 empty post: with no eligible CV-filers, matching seats zero guards',
    matched.citizens.every((c) => c.jobThemeId !== 'palace')
  );

  const mgr = new PeopleAgentsManager(null);
  syncManager(mgr, s, matched.citizens);
  const snaps = mgr.getAgentSnapshots();
  check(
    'G4 empty post: the world spawns NO police figure when the post is unfilled',
    snaps.every((a) => a.role !== 'police'),
    `police=${snaps.filter((a) => a.role === 'police').length}`
  );
  check(
    'G4 empty post: no figure in the world is citizen-less',
    snaps.every((a) => a.citizenId !== null),
    `nullCitizen=${snaps.filter((a) => a.citizenId === null).map((a) => a.role).join(',')}`
  );
  mgr.dispose();
}

// ===========================================================================
// G5. The rendered guard IS the citizen — full profile, real satisfaction
// ===========================================================================
{
  const s = createFreshGameState(T0);
  const matched = runLaborMatching(s.citizens, s.cubes, s.population, s.totalMonths);
  const guards = matched.citizens.filter((c) => c.jobThemeId === 'palace');
  const state = { ...s, citizens: matched.citizens };

  const mgr = new PeopleAgentsManager(null);
  syncManager(mgr, state, matched.citizens);
  const snaps = mgr.getAgentSnapshots();
  const guardSnaps = snaps.filter((a) => a.role === 'police');
  check(
    'G5 profile: every rendered guard figure is bound to a registry citizen',
    guardSnaps.length === guards.length && guardSnaps.every((a) => a.citizenId !== null),
    `snaps=${guardSnaps.length} guards=${guards.length} ids=${guardSnaps.map((a) => a.citizenId).join(',')}`
  );
  check(
    'G5 profile: no citizen-less figure remains anywhere in the world',
    snaps.every((a) => a.citizenId !== null),
    `nullCitizen=${snaps.filter((a) => a.citizenId === null).map((a) => a.role).join(',')}`
  );
  const infoOk = guardSnaps.every((a) => {
    const info = mgr.getAgentInfo(a.id);
    return (
      info !== null &&
      typeof info.citizenId === 'number' &&
      info.citizenId === a.citizenId &&
      guards.some((g) => g.id === info.citizenId)
    );
  });
  check(
    'G5 profile: tapping a guard resolves to his registry id (full CitizenCard path)',
    guardSnaps.length > 0 && infoOk
  );
  // His card data: real personal satisfaction + a real work section.
  const viewOk = guards.every((g) => {
    const v = citizenSatisfactionView(g, state);
    return typeof v.personalScore === 'number' && v.personalScore === 85;
  });
  check(
    'G5 profile: a guard has a real personal satisfaction score (85 at genesis conditions)',
    guards.length > 0 && viewOk,
    `scores=${guards.map((g) => citizenSatisfactionView(g, state).personalScore).join(',')}`
  );
  mgr.dispose();
}

console.log(`\n${pass} passed, ${fail} failed`);
if (failures.length > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
