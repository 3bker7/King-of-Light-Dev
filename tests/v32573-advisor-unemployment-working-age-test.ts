// V3.2573 — advisor unemployment counts working age only.
// Class distribution inherits «unemployed» to children and can
// include pensioners; the jobs line must read the one employment
// source (18..64, real working seats) instead.
import { readFileSync } from 'node:fs';
import { computeAdvisorBriefing, filterStaleAdvisorLines }
  from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2573', num(GAME_VERSION) >= 2573, GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8').includes(
  "'tests/v32573-advisor-unemployment-working-age-test.ts'"));

const briefing = (citizens: any[], mutateCubes?: (cubes: any[]) => void) => {
  const s: any = createFreshGameState(Date.UTC(2026, 11, 24, 12), 4242);
  const cubes = s.cubes.map((c: any) =>
    ['palace', 'house', 'well', 'mosque'].includes(c.themeId)
      ? { ...c, secondThemeId: c.themeId === 'house'
          ? c.secondThemeId : null }
      : { ...c, themeId: null, secondThemeId: null,
          degraded: false });
  mutateCubes?.(cubes);
  const input: any = {
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: s.lastMonthStats, citizens,
    totalMonths: 1, peoplesBank: s.peoplesBank, cubes,
    prices: {}, gold: s.gold, citizenWealth: 350,
    population: citizens.length, satisfaction: s.satisfaction,
    warehouse: { ...s.warehouse, wheat: 0, flour: 0, bread: 10 },
  };
  return { input, lines: computeAdvisorBriefing(input).lines };
};
const seed: any = createFreshGameState(Date.UTC(2026, 11, 24, 12), 4242);
let nextId = 1;
const person = (age: number, over: any = {}) => ({
  ...seed.citizens[0], id: nextId++, householdId: 1,
  wealth: 25, wealthClass: 'unemployed', birthMonth: 1 - age,
  jobCubeId: null, jobSlot: null, jobThemeId: null,
  employerId: null, cvFiled: true, ...over,
});
const people = (n: number, age: number, over: any = {}) =>
  Array.from({ length: n }, () => person(age, over));
const jobsLine = (lines: any[]) =>
  lines.find((l) => l.textAr.startsWith('بلا عمل'));

nextId = 1;
const withChildren = jobsLine(briefing([
  ...people(6, 30), ...people(8, 10),
]).lines);
ok('children not counted unemployed',
  withChildren?.textAr.startsWith(
    'بلا عمل 6 مواطنين من 6 مواطنين من سن الشغل'),
  withChildren?.textAr);

nextId = 1;
const withElders = jobsLine(briefing([
  ...people(6, 30), ...people(8, 70),
]).lines);
ok('pensioners not counted unemployed',
  withElders?.textAr.startsWith(
    'بلا عمل 6 مواطنين من 6 مواطنين من سن الشغل'),
  withElders?.textAr);

nextId = 1;
const employed = people(6, 30);
const shopCubeIds: number[] = [];
const employedBrief = briefing([
  ...employed, ...people(8, 10, { householdId: 999, wealth: 0 }),
], (cubes) => {
  for (const cube of cubes) {
    if (shopCubeIds.length >= 6) break;
    if (cube.themeId !== null) continue;
    Object.assign(cube, { themeId: 'shop', secondThemeId: null,
      degraded: false, owner: 'player' });
    shopCubeIds.push(cube.id);
  }
  employed.forEach((c: any, i: number) => {
    c.jobCubeId = shopCubeIds[i];
    c.jobSlot = 0;
    c.jobThemeId = 'shop';
  });
});
ok('orphan children alone raise no jobs line',
  !jobsLine(employedBrief.lines),
  jobsLine(employedBrief.lines)?.textAr);

nextId = 1;
const richIdle = jobsLine(briefing(
  people(6, 30, { wealth: 500, wealthClass: 'rich' }),
).lines);
ok('rich but jobless adults are truly unemployed',
  richIdle?.textAr.startsWith(
    'بلا عمل 6 مواطنين من 6 مواطنين من سن الشغل'),
  richIdle?.textAr);

nextId = 1;
const tinySample = jobsLine(briefing([
  ...people(1, 30), ...people(8, 10),
]).lines);
ok('one working-age adult is too small a sample',
  !tinySample, tinySample?.textAr);

nextId = 1;
const mixed = [
  ...people(3, 30), ...people(3, 30), ...people(8, 10),
];
const mixedBrief = briefing(mixed, (cubes) => {
  const ids: number[] = [];
  for (const cube of cubes) {
    if (ids.length >= 3) break;
    if (cube.themeId !== null) continue;
    Object.assign(cube, { themeId: 'shop', secondThemeId: null,
      degraded: false, owner: 'player' });
    ids.push(cube.id);
  }
  mixed.slice(3, 6).forEach((c: any, i: number) => {
    c.jobCubeId = ids[i];
    c.jobSlot = 0;
    c.jobThemeId = 'shop';
  });
});
const mixedLine = jobsLine(mixedBrief.lines);
ok('half of working age jobless raises line',
  mixedLine?.textAr.startsWith(
    'بلا عمل 3 مواطنين من 6 مواطنين من سن الشغل'),
  mixedLine?.textAr);
const kept = filterStaleAdvisorLines(
  mixedLine ? [mixedLine] : [], mixedBrief.input.cubes,
  mixed.length, mixed, { totalMonths: 1 });
ok('stale filter uses same working-age share',
  kept.length === 1, JSON.stringify(kept));
nextId = 1;
const boundaries = jobsLine(briefing([
  person(17), person(18), person(64), person(65),
  ...people(3, 30),
]).lines);
ok('age boundaries 18 and 64 in, 17 and 65 out',
  boundaries?.textAr.startsWith(
    'بلا عمل 5 مواطنين من 5 مواطنين من سن الشغل'),
  boundaries?.textAr);

nextId = 1;
const tinyCitizens = [...people(1, 30), ...people(8, 10)];
const tinyBrief = briefing(tinyCitizens);
const dropped = filterStaleAdvisorLines(
  [{ severity: 'high', textAr: 'بلا عمل قديم',
     action: { type: 'none' } } as any],
  tinyBrief.input.cubes, tinyCitizens.length, tinyCitizens,
  { totalMonths: 1 });
ok('stale line drops below five working-age',
  dropped.length === 0, JSON.stringify(dropped));
ok('line under 12 words', !!mixedLine && mixedLine.textAr
  .split('\n').every((x: string) =>
    x.trim().split(/\s+/).length < 12), mixedLine?.textAr);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
