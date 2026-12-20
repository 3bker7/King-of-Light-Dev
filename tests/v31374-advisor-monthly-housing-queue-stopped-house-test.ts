// V3.1374 — the daily housing-queue line names a maintenance-
// stopped house (V3.1371), but the MONTHLY housing-queue line
// still armed a new house beside one. It now names the stopped
// house and focuses it; no house keeps the build line/action.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1374, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31374-advisor-monthly-housing-queue-stopped-house-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const houseCube = base.cubes[0];
type House = 'none' | 'degraded' | 'degraded-second' | 'working';
const cubesFor = (house: House) =>
  base.cubes.map((c: any, i: number) => i === 0
    ? {
        ...c, owner: 'player',
        degraded: house === 'degraded' || house === 'degraded-second',
        themeId: house === 'degraded-second' || house === 'none' ? null : 'house',
        secondThemeId: house === 'degraded-second' ? 'house' : null,
      }
    : { ...c, themeId: null, secondThemeId: null });
// Six homeless pensioners: the monthly queue line fires at >= 5.
const citizens = Array.from({ length: 6 }, (_, i) => ({
  ...base.citizens[0],
  id: 9000 + i,
  birthMonth: base.totalMonths - 70 * 12,
  homeCubeId: null, hotelCubeId: null, spouseId: null,
  illness: null, jobCubeId: null, jobThemeId: null,
  jobSlot: null, employerId: null,
  housingRequestMonth: base.totalMonths,
}));

const monthly = (house: House) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens, totalMonths: base.totalMonths, peoplesBank: base.peoplesBank,
    cubes: cubesFor(house), prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: citizens.length, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0,
  } as never).lines;

const stopped = 'بيت واقف صيانة';
const queueLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes(stopped) ||
    l.textAr.includes('طابور الإسكان') || l.textAr.includes('أسر بلا بيوت'));

for (const name of ['degraded', 'degraded-second'] as const) {
  const lines = monthly(name);
  const line: any = queueLine(lines);
  ok(`monthly queue ${name} names stopped house`,
    !!line?.textAr.includes(stopped),
    JSON.stringify(lines.map((l: any) => l.textAr)));
  ok(`monthly queue ${name} focuses stopped house`,
    line?.action?.type === 'focus_cube' && line.action.cubeId === houseCube.id,
    JSON.stringify(line?.action));
  if (line) {
    for (const part of line.textAr.split('\n')) {
      ok(`monthly queue ${name} line under 12 words`,
        part.split(/\s+/).filter(Boolean).length < 12, part);
    }
  }
}

const noneLine: any = queueLine(monthly('none'));
ok('monthly queue no house keeps queue line', !!noneLine,
  JSON.stringify(monthly('none').map((l: any) => l.textAr)));
ok('monthly queue no house arms house build',
  noneLine?.action?.type === 'arm_theme' && noneLine.action.themeId === 'house',
  JSON.stringify(noneLine?.action));
ok('monthly queue working quiet',
  !monthly('working').some((l: any) => l.textAr.includes(stopped)));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);

console.log(`\n==== V31374 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
