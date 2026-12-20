// V3.1393 — the monthly advisor summary's food-shortage cause
// lines always armed a NEW building of the cause's root theme,
// even beside a maintenance-stopped building of that same theme
// ready to serve again once its upkeep is paid — against the
// stopped-building law the rest of the advisor follows (open the
// stopped one, never replace it). The legacy headcount line did
// the same with a new farm beside a stopped farm. Cause lines now
// open the stopped root building (either half); with none stopped
// they arm the build as before, rootless causes stay buttonless,
// and no hunger stays silent.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1393, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31393-advisor-food-cause-stopped-test.ts'"));

const s: any = createFreshGameState(1_700_000_000_000, 4242);
const emptyCubes = s.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null, degraded: false }));

const causes = ['مصدر الغذاء واقف ومش بيطعم حد', 'مفيش فلوس لشراء الأكل'];
const monthly = (over: any = {}) =>
  computeAdvisorBriefing({
    month: 3, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: {
      unmetFood: 4,
      foodShortageCauses: causes,
      foodShortageCauseRoots: ['wheat_farm', null],
    },
    citizens: s.citizens, totalMonths: 24,
    peoplesBank: s.peoplesBank, cubes: emptyCubes,
    prices: createInitialPrices(), gold: 1000,
    palaceGold: 0, palaceSilver: 0, treasurySilver: 0,
    citizenWealth: 0, population: s.population, satisfaction: 85,
    warehouse: s.warehouse, pendingArrivals: 0, playerLevel: 3,
    provinces: [], provinceEvents: [],
    ...over,
  } as never).lines;

const causeLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr === causes[0]);
const rootlessLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr === causes[1]);
const headcountLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('لم يجد غذاءً'));

// Nothing standing: arm the root build, as before; rootless
// cause stays buttonless.
const missing: any = causeLine(monthly());
ok('cause line named', !!missing,
  JSON.stringify(monthly().map((l: any) => l.textAr)));
ok('missing root armed',
  missing?.action?.type === 'arm_theme' &&
    missing.action.themeId === 'wheat_farm',
  JSON.stringify(missing?.action));
ok('rootless cause buttonless',
  rootlessLine(monthly())?.action?.type === 'none',
  JSON.stringify(rootlessLine(monthly())?.action));

// Stopped wheat farm (second half): opened, never replaced.
const stopped = emptyCubes.map((c: any, i: number) =>
  i === 5 ? { ...c, owner: 'player', secondThemeId: 'wheat_farm', degraded: true }
  : c);
const stoppedCause: any = causeLine(monthly({ cubes: stopped }));
ok('stopped root focused',
  stoppedCause?.action?.type === 'focus_cube' &&
    stoppedCause.action.cubeId === stopped[5].id,
  JSON.stringify(stoppedCause?.action));

// Working wheat farm: still arms (shortage is quantity, not lock).
const working = emptyCubes.map((c: any, i: number) =>
  i === 5 ? { ...c, owner: 'player', themeId: 'wheat_farm', degraded: false }
  : c);
ok('working root still armed',
  causeLine(monthly({ cubes: working }))?.action?.type === 'arm_theme',
  JSON.stringify(causeLine(monthly({ cubes: working }))?.action));

// Legacy headcount (no recorded causes): stopped farm opened,
// missing farm armed.
const legacyStats = { unmetFood: 4 };
const stoppedFarm = emptyCubes.map((c: any, i: number) =>
  i === 7 ? { ...c, owner: 'player', themeId: 'farm', degraded: true }
  : c);
ok('legacy stopped farm focused',
  headcountLine(monthly({ cubes: stoppedFarm, lastMonthStats: legacyStats }))
    ?.action?.type === 'focus_cube' &&
  headcountLine(monthly({ cubes: stoppedFarm, lastMonthStats: legacyStats }))
    ?.action?.cubeId === stoppedFarm[7].id,
  JSON.stringify(headcountLine(monthly({
    cubes: stoppedFarm, lastMonthStats: legacyStats }))?.action));
ok('legacy missing farm armed',
  headcountLine(monthly({ lastMonthStats: legacyStats }))
    ?.action?.type === 'arm_theme',
  JSON.stringify(headcountLine(monthly({ lastMonthStats: legacyStats }))?.action));

// No hunger: silent as before.
const quiet = monthly({
  cubes: stopped,
  lastMonthStats: { unmetFood: 0, foodShortageCauses: causes,
    foodShortageCauseRoots: ['wheat_farm', null] },
});
ok('no hunger cause silent', !causeLine(quiet));
ok('no hunger headcount silent', !headcountLine(quiet));

for (const line of [missing, stoppedCause]) {
  if (!line) continue;
  for (const part of line.textAr.split('\n')) {
    ok('cause line under 12 words',
      part.split(/\s+/).filter(Boolean).length < 12, part);
  }
  ok('no English on face', !/[A-Za-z]/.test(line.textAr), line.textAr);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31393 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
