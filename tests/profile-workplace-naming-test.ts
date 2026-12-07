// Noor Al-Shaab — profile parity + workplace naming law (owner reports
// 2026-12-06 08:02 + amendment 08:03). Failing-first build:
//  Defect 1: the FULL LONG profile for EVERY tappable figure — employed
//    citizens identical in fullness to unemployed ones (same sections,
//    same depth; only the work section's content differs), and court
//    staff figures (palace guards / the advisor) no longer get the thin
//    name+mood-only card.
//  Defect 2: workplace references are OWNER-AWARE — never the possessive
//    («مزرعته») unless the workplace is the citizen's OWN private
//    project; otherwise owner + type + stable serial («مزرعة قمح الملك
//    رقم (4)»), the serial a real registry index, stable over a
//    serialize/hydrate round-trip.
// Run: bun tests/profile-workplace-naming-test.ts
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { CitizenCard, type CitizenInfo } from '../src/components/CitizenCard';
import { formatCitizenScheduleLineAr } from '../src/game/schedules';
// Defensive access (citizen-life pattern): on the pre-fix tree the
// naming helper does not exist, so these fall back to stubs and the
// naming checks FAIL as checks instead of crashing the suite.
const namingNs: Record<string, unknown> = await import(
  '../src/game/workplaceNaming'
).catch(() => ({}));
const formatWorkplaceNameAr =
  ((namingNs as Record<string, unknown>).formatWorkplaceNameAr as (
    citizen: GameState['citizens'][number],
    cube: Cube,
    cubes: Cube[],
    citizens: GameState['citizens']
  ) => string) ?? (() => '');
const formatHomeRefAr =
  ((namingNs as Record<string, unknown>).formatHomeRefAr as (
    citizen: GameState['citizens'][number]
  ) => string) ?? (() => '');
const workplaceSerial =
  ((namingNs as Record<string, unknown>).workplaceSerial as (
    cubes: Cube[],
    cube: Cube,
    slot: number,
    themeId: string
  ) => number) ?? (() => -1);
import type { Cube, GameState } from '../src/game/types';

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

// The full long profile's section headings (CitizenCard, registry path).
const CORE_SECTIONS = [
  'رضاه الشخصي',
  'غذاؤه هو',
  'الماء (على مستوى المملكة)',
  'السكن (على مستوى المملكة)',
  'الترفيه (على مستوى المملكة)',
  'مزاجه من ذكرياته',
  'الشخصية',
  'آخر ذكرى',
  'رأيه في الملك',
  'احتياجاته',
  'خزانة ملابسه',
  'طبقته الاقتصادية',
  'صحته',
  'لماذا يفعل ما يفعل؟',
  'الأسرة',
  'ماله',
  'جدوله اليوم',
];
const WORK_SECTIONS = ['مهنته', 'مكان عمله', 'يعمل لدى'];

function renderCard(info: CitizenInfo, state: GameState, staffedSlots: Set<string>): string {
  return renderToString(
    React.createElement(CitizenCard, {
      citizen: info,
      state,
      staffedSlots,
      isFollowing: false,
      onToggleFollow: () => {},
      onClose: () => {},
      onSelectCitizen: () => {},
    })
  );
}

function infoFor(citizen: GameState['citizens'][number]): CitizenInfo {
  return {
    id: citizen.id,
    citizenId: citizen.id,
    name: citizen.name,
    role: 'man',
    roleLabelAr: 'مواطن',
    destinationAr: 'في طريقه إلى ساحة قصر الحاكم',
    moodAr: 'عادي',
    moodTone: 'neutral',
    workThemeId: citizen.jobThemeId ?? null,
    x: 0,
    z: 0,
  };
}

// ---- Scenario: genesis + 4 crown wheat farms + 1 crown vegetable farm --
// + 1 private farm owned by citizen 6 employing citizen 7 + citizen 6
// employed at his OWN farm.
function buildScenario(): GameState {
  let s = createFreshGameState(99);
  // Farm-spacing gate-fix (2026-12-07): six farms cannot stand on
  // the six genesis plots under the farm law + 2.6 seam (the old
  // scan-order packing is refused plot by plot, and the suite then
  // crashed on the missing private cube). In play this kingdom has
  // bought land: grant the adjacent western block (rows 7-11,
  // cols 5-8, villages excluded), then place each farm through the
  // real reducer on the first plot that lawfully accepts it, in
  // ascending cube-id order so registry serials stay 1..4.
  s = {
    ...s,
    cubes: s.cubes.map((c) =>
      c.row >= 7 && c.col >= 5 && c.col <= 8 && !c.isVillage && c.themeId === null
        ? { ...c, owner: 'player' as const }
        : c
    ),
  };
  const themes = [
    'wheat_farm',
    'wheat_farm',
    'wheat_farm',
    'wheat_farm',
    'farm',
    'farm', // the private farm, stamped private below
  ] as const;
  const placedIds: number[] = [];
  for (const t of themes) {
    const empties = s.cubes
      .filter((c) => c.owner === 'player' && !c.themeId && !c.secondThemeId)
      .sort((a, b) => a.id - b.id);
    for (const c of empties) {
      const next = gameReducer(s, { type: 'PLACE_THEME', cubeId: c.id, themeId: t });
      if (next.cubes[c.id].themeId === t) {
        s = next;
        placedIds.push(c.id);
        break;
      }
    }
  }
  // Graceful, never a crash: a farm that could not be placed falls
  // back to the palace cube, so the naming checks FAIL as checks.
  const fallback = s.cubes.find((c) => c.themeId === 'palace') ?? s.cubes[0];
  const wheatCubes = themes
    .slice(0, 5)
    .map((_, i) => s.cubes.find((c) => c.id === placedIds[i]) ?? fallback);
  // private farm: a cube owned by citizen 6 (privateOwnerId), theme farm.
  const privCubeId = placedIds[5] ?? fallback.id;
  s = {
    ...s,
    cubes: s.cubes.map((c) =>
      c.id === privCubeId ? { ...c, privateOwnerId: 6 } : c
    ),
  };
  const privCube = s.cubes.find((c) => c.id === privCubeId)!;
  const employ = (
    st: GameState,
    id: number,
    cube: Cube,
    theme: string,
    employerId: number | null
  ): GameState => ({
    ...st,
    citizens: st.citizens.map((c) =>
      c.id === id
        ? {
            ...c,
            jobCubeId: cube.id,
            jobThemeId: theme as never,
            jobSlot: 0 as const,
            employerId,
          }
        : c
    ),
  });
  // citizen 2 -> crown wheat farm #1; citizen 1 -> crown wheat farm #4
  s = employ(s, 2, wheatCubes[0], 'wheat_farm', null);
  s = employ(s, 1, wheatCubes[3], 'wheat_farm', null);
  // citizen 7 -> citizen 6's private farm (NOT her own project)
  s = employ(s, 7, privCube, 'farm', 6);
  // citizen 6 -> his OWN private farm (employer = himself)
  s = employ(s, 6, privCube, 'farm', 6);
  // Guards-as-citizens migration (fix round 2026-12-07): the palace
  // guard is a REAL registry citizen seated at a palace post (the
  // labor office fills both posts at the first matching; this
  // scenario seats citizen 5 by hand like its other employments).
  // The old premise — a synthetic citizen-less 'police' figure with a
  // «طاقم القصر» staff card — is superseded by that design: an
  // unfilled post spawns no figure at all.
  const palaceCube = s.cubes.find((c) => c.themeId === 'palace')!;
  s = employ(s, 5, palaceCube, 'palace', null);
  return s;
}

const s = buildScenario();
const staffing = computeStaffing(s.cubes, s.population, s.citizens);
const byId = (id: number) => s.citizens.find((c) => c.id === id)!;

// =====================================================================
// Defect 1 — section-by-section parity, employed vs unemployed
// =====================================================================
{
  const employedHtml = renderCard(infoFor(byId(2)), s, staffing.staffedSlots);
  const unemployed = s.citizens.find((c) => c.jobCubeId === null && -c.birthMonth >= 14)!;
  const unemployedHtml = renderCard(infoFor(unemployed), s, staffing.staffedSlots);
  const missingEmployed = CORE_SECTIONS.filter((x) => !employedHtml.includes(x));
  const missingUnemployed = CORE_SECTIONS.filter((x) => !unemployedHtml.includes(x));
  check(
    'D1 parity: employed farmer card carries EVERY core section of the long profile',
    missingEmployed.length === 0,
    `missing: ${missingEmployed.join(', ')}`
  );
  check(
    'D1 parity: unemployed citizen card carries EVERY core section',
    missingUnemployed.length === 0,
    `missing: ${missingUnemployed.join(', ')}`
  );
  check(
    'D1 parity: employed and unemployed cards expose the IDENTICAL core section set',
    JSON.stringify(CORE_SECTIONS.filter((x) => employedHtml.includes(x))) ===
      JSON.stringify(CORE_SECTIONS.filter((x) => unemployedHtml.includes(x)))
  );
  check(
    'D1 parity: employed card adds the work section (profession / workplace / employer)',
    WORK_SECTIONS.every((x) => employedHtml.includes(x))
  );
  check(
    'D1 parity: unemployed card has no work section (the only legitimate difference)',
    !WORK_SECTIONS.every((x) => unemployedHtml.includes(x))
  );
  // Private-project employee: same fullness.
  const privHtml = renderCard(infoFor(byId(7)), s, staffing.staffedSlots);
  check(
    'D1 parity: citizen employed at another citizen\u2019s private project gets the identical full card + work section',
    CORE_SECTIONS.every((x) => privHtml.includes(x)) &&
      WORK_SECTIONS.every((x) => privHtml.includes(x)),
    `missing core: ${CORE_SECTIONS.filter((x) => !privHtml.includes(x)).join(', ')}`
  );
}

// =====================================================================
// Defect 1 — court staff (guard) through the game's own tap path
// =====================================================================
{
  const seaCoords = s.cubes
    .filter((c: Cube) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c: Cube) => cellToWorldCenter(c.row, c.col));
  const mgr = new PeopleAgentsManager(null);
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    staffing.staffedSlots,
    seaCoords,
    undefined,
    s.citizens,
    6 * 3600,
    s.totalMonths,
    null,
    5
  );
  const snaps = mgr.getAgentSnapshots();
  const guard = snaps.find((a) => a.role === 'police');
  check('D1 staff: a palace guard figure exists in the world', !!guard);
  if (guard) {
    const info = mgr.getAgentInfo(guard.id)!;
    const html = renderCard(info, s, staffing.staffedSlots);
    const staffSections = [
      'رضاه الشخصي',
      'الشخصية',
      'الأسرة',
      'ماله',
      'مهنته',
      'مكان عمله',
      'يعمل لدى',
      'جدوله اليوم',
    ];
    const missing = staffSections.filter((x) => !html.includes(x));
    check(
      'D1 staff: the guard\u2019s card is the FULL long profile (no thin name+mood card)',
      missing.length === 0,
      `missing: ${missing.join(', ')} htmlLen=${html.length}`
    );
    check(
      'D1 staff: guard figure is bound to his registry record (citizenId=5), no «طاقم القصر» staff card',
      info.citizenId === 5 && !html.includes('طاقم القصر'),
      `citizenId=${info.citizenId}`
    );
  }
  // The employed farmer through the same live tap path (agent -> info).
  const farmerAgentId = mgr.getAgentIdForCitizen(2);
  check('D1 live path: the employed farmer has a live figure', farmerAgentId !== null);
  if (farmerAgentId !== null) {
    const info = mgr.getAgentInfo(farmerAgentId)!;
    check(
      'D1 live path: farmer figure resolves to his registry record (citizenId=2)',
      info.citizenId === 2,
      `got citizenId=${info.citizenId}`
    );
    const html = renderCard(info, s, staffing.staffedSlots);
    check(
      'D1 live path: tapped farmer renders the full long profile + work section',
      CORE_SECTIONS.every((x) => html.includes(x)) &&
        WORK_SECTIONS.every((x) => html.includes(x)),
      `missing: ${[...CORE_SECTIONS, ...WORK_SECTIONS].filter((x) => !html.includes(x)).join(', ')}`
    );
    // Walk the morning forward until the farmer is heading to / at work,
    // then read the live destination line the card header would show.
    let workLine = '';
    for (let sec = 6 * 3600; sec <= 13 * 3600; sec += 300) {
      mgr.setClockSeconds(sec);
      mgr.update(1);
      const snap = mgr
        .getAgentSnapshots()
        .find((a) => a.citizenId === 2);
      if (snap && (snap.state === 'TO_WORK' || snap.state === 'WORKING')) {
        workLine = mgr.getAgentInfo(snap.id)?.destinationAr ?? '';
        break;
      }
    }
    check(
      'D2 live path: farmer\u2019s live work line names the crown workplace, never «مزرعته»',
      workLine !== '' &&
        !workLine.includes('مزرعته') &&
        workLine.includes('مزرعة قمح الملك رقم (1)'),
      `workLine=${workLine}`
    );
  }
  mgr.dispose();
}

// =====================================================================
// Defect 2 — owner-aware workplace naming
// =====================================================================
{
  const wheat1 = s.cubes.find((c) => c.id === byId(2).jobCubeId)!;
  const wheat4 = s.cubes.find((c) => c.id === byId(1).jobCubeId)!;
  const name1 = formatWorkplaceNameAr(byId(2), wheat1, s.cubes, s.citizens);
  check(
    'D2(a): crown-farm worker\u2019s workplace is crown-named + numbered, never «مزرعته»',
    name1 === 'مزرعة قمح الملك رقم (1)' && !name1.includes('مزرعته'),
    `got «${name1}»`
  );
  const name4 = formatWorkplaceNameAr(byId(1), wheat4, s.cubes, s.citizens);
  check(
    'D2(c): the 4th crown wheat farm reads رقم (4), matching registry order',
    name4 === 'مزرعة قمح الملك رقم (4)',
    `got «${name4}»`
  );
  check(
    'D2(c): serials are the real registry indices (1..4 in cube order)',
    [0, 1, 2, 3].every((i) => {
      const cube = s.cubes
        .filter((c) => c.themeId === 'wheat_farm' && (c.privateOwnerId ?? null) === null)
        .sort((a, b) => a.id - b.id)[i];
      return workplaceSerial(s.cubes, cube, 0, 'wheat_farm') === i + 1;
    })
  );
  const privCube = s.cubes.find((c) => c.id === byId(7).jobCubeId)!;
  const nameEmployee = formatWorkplaceNameAr(byId(7), privCube, s.cubes, s.citizens);
  check(
    'D2(a2): a citizen working at ANOTHER citizen\u2019s farm gets owner name + type + serial, never the possessive',
    !nameEmployee.includes('مزرعته') &&
      nameEmployee.includes(byId(6).name) &&
      nameEmployee.includes('رقم (1)'),
    `got «${nameEmployee}»`
  );
  const nameOwn = formatWorkplaceNameAr(byId(6), privCube, s.cubes, s.citizens);
  check(
    'D2(b): a citizen working at his OWN private project sees the possessive «مزرعته»',
    nameOwn === 'مزرعته',
    `got «${nameOwn}»`
  );
  // Rendered surfaces agree with the helper.
  const farmerHtml = renderCard(infoFor(byId(2)), s, staffing.staffedSlots);
  check(
    'D2 rendered: profile work section shows «مزرعة قمح الملك رقم (1)»',
    farmerHtml.includes('مزرعة قمح الملك رقم (1)')
  );
  const ownHtml = renderCard(infoFor(byId(6)), s, staffing.staffedSlots);
  check(
    'D2 rendered: own-project profile work section shows «مزرعته»',
    ownHtml.includes('مزرعته')
  );
  const sched = formatCitizenScheduleLineAr(byId(2), s, staffing.staffedSlots);
  check(
    'D2 rendered: the daily schedule line names the crown workplace too',
    sched.includes('مزرعة قمح الملك رقم (1)') && !sched.includes('مزرعته'),
    `got «${sched}»`
  );
  // Stability: serialize -> hydrate -> identical names.
  const revived: GameState = JSON.parse(JSON.stringify(s));
  const rName1 = formatWorkplaceNameAr(
    revived.citizens.find((c) => c.id === 2)!,
    revived.cubes.find((c) => c.id === wheat1.id)!,
    revived.cubes,
    revived.citizens
  );
  const rName4 = formatWorkplaceNameAr(
    revived.citizens.find((c) => c.id === 1)!,
    revived.cubes.find((c) => c.id === wheat4.id)!,
    revived.cubes,
    revived.citizens
  );
  check(
    'D2 stability: numbering survives a serialize/hydrate round-trip unchanged',
    rName1 === name1 && rName4 === name4,
    `before «${name1}»/«${name4}» after «${rName1}»/«${rName4}»`
  );
  // (d) home reference.
  const housed = s.citizens.find((c) => c.homeCubeId !== null);
  check(
    'D2(d): «منزله» is produced for a citizen\u2019s own home only',
    !!housed &&
      formatHomeRefAr(housed!) === 'منزله' &&
      formatHomeRefAr({ ...housed!, homeCubeId: null }) !== 'منزله'
  );
}

console.log(`\n==== PROFILE-WORKPLACE-NAMING RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length > 0) console.log('failures:', failures.join(' | '));
process.exit(fail === 0 ? 0 : 1);
