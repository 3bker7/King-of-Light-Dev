// Noor Al-Shaab — Owner ruling R11 (2026-12-05, 22:17): staffing
// distribution law. Run: bun sandbox-tests/complaints-r11-staffing-test.ts
//
// Seats fill per-workplace CREW SLOTS exactly and spread across
// workplaces — never two farmers on one plot while another plot stands
// empty («ليه 2 مزارعين بيشتغلو في نفس الأرض — حط ع حسب الوظائف»).
// Empty workplaces are served before any workplace gets a surplus hand;
// a workplace at crew size takes no further hires.
//
// Failing-first: the spread checks MUST fail on b83eda7 (Pass 1 filled
// one slot completely before the next) and pass after R11. The cap
// checks are guards — they pass before and after.
import { createFreshGameState } from '../src/game/gameState';
import { runLaborMatching } from '../src/game/laborOffice';
import { runPrivateLaborMatching } from '../src/game/privateJobs';
import { runDailyLaborMatching } from '../src/game/dailyMatching';
import { THEMES } from '../src/game/constants';
import type { Citizen, Cube, GameState } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    console.log(`FAIL  ${name} ${detail}`);
  }
}

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const NOW = 1_700_000_000_000;
function fresh(): GameState {
  return createFreshGameState(NOW, 4242, lcg(777));
}
function cloneCitizens(cs: Citizen[]): Citizen[] {
  return cs.map((c) => ({
    ...c,
    attrs: { ...c.attrs },
    memories: Array.isArray(c.memories) ? [...c.memories] : [],
    parentIds: c.parentIds
      ? ([c.parentIds[0], c.parentIds[1]] as [number, number])
      : null,
  }));
}
function cloneCubes(cs: Cube[]): Cube[] {
  return cs.map((c) => ({ ...c }));
}
/** Two identical farm plots on owned bare cubes 118 + 119. */
function twoFarms(s: GameState): Cube[] {
  const cubes = cloneCubes(s.cubes);
  cubes[118].themeId = 'farm';
  cubes[118].builtAt = NOW;
  cubes[119].themeId = 'farm';
  cubes[119].builtAt = NOW;
  return cubes;
}
function seatedByCube(citizens: Citizen[], cubeId: number): number[] {
  return citizens
    .filter((c) => c.jobCubeId === cubeId)
    .map((c) => c.id)
    .sort((a, b) => a - b);
}

check('R11/setup: farm crew size is 2', THEMES.farm.workers === 2, `workers=${THEMES.farm.workers}`);

// --- Crown: two candidates, two plots -> one each (the owner's case) ---
{
  const s = fresh();
  const cubes = twoFarms(s);
  const citizens = cloneCitizens(s.citizens);
  // Only منصور (7) and ندى (8) may compete: every other adult's CV is unfiled.
  for (const c of citizens) {
    if (c.id !== 7 && c.id !== 8) c.cvFiled = false;
  }
  const res = runLaborMatching(citizens, cubes, s.population, 0);
  const on118 = seatedByCube(res.citizens, 118);
  const on119 = seatedByCube(res.citizens, 119);
  check(
    'R11/crown: second hire goes to the empty plot, never the staffed one',
    on118.length === 1 && on119.length === 1,
    `plot118=[${on118.join(',')}] plot119=[${on119.join(',')}]`
  );
}

// --- Crown: one candidate -> the first plot (lowest cube id) ---
{
  const s = fresh();
  const cubes = twoFarms(s);
  const citizens = cloneCitizens(s.citizens);
  for (const c of citizens) {
    if (c.id !== 7) c.cvFiled = false;
  }
  const res = runLaborMatching(citizens, cubes, s.population, 0);
  const on118 = seatedByCube(res.citizens, 118);
  const on119 = seatedByCube(res.citizens, 119);
  check(
    'R11/crown: a single hire goes to the first plot',
    on118.length === 1 && on119.length === 0,
    `plot118=[${on118.join(',')}] plot119=[${on119.join(',')}]`
  );
}

// --- Crown: five candidates, four seats -> exactly crew size each, none over ---
{
  const s = fresh();
  const cubes = twoFarms(s);
  const citizens = cloneCitizens(s.citizens);
  // Five adults with filed CVs (1,2,5,6,7); 8 stays unfiled.
  for (const c of citizens) {
    if (c.id === 8) c.cvFiled = false;
  }
  const res = runLaborMatching(citizens, cubes, s.population, 0);
  const on118 = seatedByCube(res.citizens, 118);
  const on119 = seatedByCube(res.citizens, 119);
  check(
    'R11/crown: a workplace at crew size takes no further hires',
    on118.length === 2 && on119.length === 2,
    `plot118=[${on118.join(',')}] plot119=[${on119.join(',')}]`
  );
  // Guards-as-citizens migration (fix round 2026-12-07): the palace's
  // two guard posts are crown seats in the same matching, so of the
  // five candidates four fill the farm crews and the fifth seats as a
  // palace guard (was: seated === 4 when the palace had no posts).
  // The no-two-jobs intent is asserted directly: seated ids unique.
  const seatedIds = res.citizens.filter((c) => c.jobCubeId !== null).map((c) => c.id);
  const palaceSeated = res.citizens.filter((c) => c.jobThemeId === 'palace').length;
  check(
    'R11/crown: no citizen holds two jobs (5 seated: 4 farm crew + 1 palace guard)',
    seatedIds.length === 5 && new Set(seatedIds).size === 5 && palaceSeated === 1,
    `seated=${seatedIds.length} palace=${palaceSeated}`
  );
}

// --- Private: two candidates, two private farm plots -> one each ---
{
  const s = fresh();
  const cubes = twoFarms(s);
  // Both plots privately owned by عمر (1); his spouse سلمى (2) is barred.
  cubes[118].privateOwnerId = 1;
  cubes[119].privateOwnerId = 1;
  const citizens = cloneCitizens(s.citizens);
  for (const c of citizens) {
    if (c.id !== 5 && c.id !== 6) c.cvFiled = false;
  }
  const res = runPrivateLaborMatching({
    cubes,
    citizens,
    privateAds: [],
    totalMonths: 0,
    minimumWageGold: s.minimumWageGold,
    wagePressure: s.wagePressure.factors,
  });
  const on118 = seatedByCube(res.citizens, 118);
  const on119 = seatedByCube(res.citizens, 119);
  check(
    'R11/private: second private hire goes to the empty plot',
    on118.length === 1 && on119.length === 1,
    `plot118=[${on118.join(',')}] plot119=[${on119.join(',')}]`
  );
  const privateSeated = res.citizens.filter(
    (c) => c.jobCubeId !== null && c.employerId === 1
  );
  check(
    'R11/private: both hires are the owner\'s employees, not crown',
    privateSeated.length === 2,
    `privateSeated=${privateSeated.length}`
  );
}

// --- Daily matching (FIX 5) inherits the spread ---
{
  const s = fresh();
  const cubes = twoFarms(s);
  const citizens = cloneCitizens(s.citizens);
  // Only منصور (7) and ندى (8) may compete. NOTE: merely clearing the
  // others' cvFiled would NOT do — the daily pass files CVs for every
  // unfiled adult (the aging rule), so they would compete again. Make
  // them under 14 instead, exactly as in the FIX 5 probe.
  for (const c of citizens) {
    if (c.id !== 7 && c.id !== 8) c.birthMonth = -10;
  }
  const res = runDailyLaborMatching({
    citizens,
    cubes,
    population: s.population,
    totalMonths: 0,
    privateAds: [],
    minimumWageGold: s.minimumWageGold,
    wagePressure: s.wagePressure.factors,
  });
  const on118 = seatedByCube(res.citizens, 118);
  const on119 = seatedByCube(res.citizens, 119);
  check(
    'R11/daily: the daily pass spreads the two hires across the plots',
    on118.length === 1 && on119.length === 1,
    `plot118=[${on118.join(',')}] plot119=[${on119.join(',')}]`
  );
}

console.log(`\n==== R11-STAFFING RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exitCode = 1;
