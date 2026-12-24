// V3.1830 — Advisor monthly unemployment lines printed both counts
// bare («بلا عمل 2 من 5», «البطالة تضرب المملكة: 2 من 5»);
// name the counted noun via citizensCountAr. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createInitialPrices } from '../src/game/constants';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { citizensCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1830, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31830-advisor-unemployment-counts-test.ts'"));

for (const [n, want] of [
  [1, '1 مواطن'], [2, '2 مواطنان'], [3, '3 مواطنين'],
  [6, '6 مواطنين'], [11, '11 مواطنًا'],
] as const) {
  ok(`citizens ${n}`, citizensCountAr(n) === want, citizensCountAr(n));
}

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const cubesFor = (degraded: boolean) =>
  base.cubes.map((c: any, i: number) => i === 0
    ? { ...c, owner: 'player', degraded, themeId: 'shop', secondThemeId: null }
    : { ...c, themeId: null, secondThemeId: null });
const citizens = base.citizens.slice(0, 6).map((c: any) => ({
  ...c,
  birthMonth: base.totalMonths - 30,
  illness: null, jobCubeId: null, jobThemeId: null,
  jobSlot: null, employerId: null, wealth: 0, silver: 0,
}));
const monthly = (degraded: boolean) =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens, totalMonths: base.totalMonths, peoplesBank: base.peoplesBank,
    cubes: cubesFor(degraded), prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: citizens.length, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0,
  } as never).lines;
const jobsLine = (lines: any[]) =>
  lines.find((l: any) => l.textAr.includes('بلا عمل') ||
    l.textAr.includes('البطالة'));

const buildLine: any = jobsLine(monthly(false));
ok('build line names both counts',
  buildLine?.textAr ===
    'بلا عمل 6 مواطنين من 6 مواطنين من سن الشغل\nمحل جديد يفتح مكان عمل.',
  buildLine?.textAr);
const stoppedLine: any = jobsLine(monthly(true));
ok('stopped line names both counts',
  stoppedLine?.textAr ===
    'بلا عمل 6 مواطنين من 6 مواطنين من سن الشغل\nمكان عمل واقف صيانة، ادفعها.',
  stoppedLine?.textAr);
for (const [name, line] of [['build', buildLine], ['stopped', stoppedLine]] as const) {
  for (const part of String(line?.textAr ?? '').split('\n')) {
    ok(`${name} line under 12 words`, words(part) < 12, part);
  }
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('no bare stopped/build counts',
  !src.includes('بلا عمل ${dist.unemployed} من ${totalCitizens}'));
ok('no bare unemployment counts',
  !src.includes('البطالة تضرب المملكة: ${dist.unemployed} من ${totalCitizens}'));
ok('unemployment names noun',
  src.includes('بلا عمل ${citizensCountAr(employment.unemployed)} من ${citizensObjectCountAr(employment.workingAge)} من سن الشغل'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
