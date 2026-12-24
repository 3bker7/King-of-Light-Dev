// V3.2575 — one unemployment count inside the advisor.
// Relayed live conflict: 1 vs 2 vs 4 jobless in the advisor.
// Root in source: the observatory («حال المملكة اليوم») counted
// every adult >=18 without a seat, pensioners included, while
// the briefing/first step read working age 18..64 only
// (V3.2573); and a stored monthly jobs line kept its old count
// while the share stayed >=34%, beside the live first step.
// Observatory now reads the one employment source, and a stored
// jobs line whose printed count no longer equals the live count
// is stale and drops (exact count kept).
import { readFileSync } from 'node:fs';
import { computeAdvisorBriefing, filterStaleAdvisorLines }
  from '../src/game/advisor';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { measureKingdom } from '../src/game/integrationAudit';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2575', num(GAME_VERSION) >= 2575,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32575-advisor-unemployment-one-count-test.ts'"));

const seed: any = createFreshGameState(Date.UTC(2026, 11, 24, 12), 4242);
let nextId = 1;
const person = (age: number, over: any = {}) => ({
  ...seed.citizens[0], id: nextId++, householdId: 1,
  wealth: 25, wealthClass: 'unemployed', birthMonth: 1 - age,
  jobCubeId: null, jobSlot: null, jobThemeId: null,
  employerId: null, cvFiled: true, spouseId: null, ...over,
});
const people = (n: number, age: number, over: any = {}) =>
  Array.from({ length: n }, () => person(age, over));

// 3 jobless + 3 seated working-age, 2 jobless pensioners,
// 2 children: working-age truth is 3 of 6; the old adult
// reading said 5 of 8.
nextId = 1;
const jobless = people(3, 30);
const seated = people(3, 30);
const citizens = [
  ...jobless, ...seated, ...people(2, 70), ...people(2, 10),
];
const cubes = seed.cubes.map((c: any) =>
  ['palace', 'house', 'well', 'mosque'].includes(c.themeId)
    ? { ...c, secondThemeId: c.themeId === 'house'
        ? c.secondThemeId : null }
    : { ...c, themeId: null, secondThemeId: null,
        degraded: false });
const shopIds: number[] = [];
for (const cube of cubes) {
  if (shopIds.length >= 3) break;
  if (cube.themeId !== null) continue;
  Object.assign(cube, { themeId: 'shop', secondThemeId: null,
    degraded: false, owner: 'player' });
  shopIds.push(cube.id);
}
seated.forEach((c: any, i: number) => {
  c.jobCubeId = shopIds[i];
  c.jobSlot = 0;
  c.jobThemeId = 'shop';
});

const m = measureKingdom({
  citizens, cubes, totalMonths: 1, gold: seed.gold, arrears: 0,
  landRequests: [], taxPolicy: seed.taxPolicy,
  satisfaction: seed.satisfaction, reputation: seed.reputation,
} as any);
ok('observatory numerator is working-age jobless only',
  m.unemployment.numerator === 3, JSON.stringify(m.unemployment));
ok('observatory denominator is working age only',
  m.unemployment.denominator === 6, JSON.stringify(m.unemployment));
ok('observatory line names working age',
  m.linesAr.some((l) => l ===
    'البطالة: 50٪ (3 مواطنين من 6 مواطنين من سن الشغل)'),
  m.linesAr.join(' | '));

const briefingLines = computeAdvisorBriefing({
  month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
  lastMonthStats: seed.lastMonthStats, citizens,
  totalMonths: 1, peoplesBank: seed.peoplesBank, cubes,
  prices: {}, gold: seed.gold, citizenWealth: 350,
  population: citizens.length, satisfaction: seed.satisfaction,
  warehouse: { ...seed.warehouse, wheat: 0, flour: 0, bread: 10 },
} as any).lines;
const jobsLine = briefingLines.find(
  (l: any) => l.textAr.startsWith('بلا عمل'));
ok('briefing and observatory agree 3 of 6',
  !!jobsLine && jobsLine.textAr.startsWith(
    'بلا عمل 3 مواطنين من 6 مواطنين من سن الشغل'),
  jobsLine?.textAr);

// Stored monthly line from an earlier count (2, then 4) must not
// stand beside the live 3; the exact live count is kept.
for (const stale of [1, 2, 4]) {
  const kept = filterStaleAdvisorLines(
    [{ severity: 'high',
       textAr: `بلا عمل ${stale} مواطنين من 6 مواطنين من سن الشغل\nمحل جديد يفتح مكان عمل.`,
       action: { type: 'arm_theme', themeId: 'shop' } } as any],
    cubes, citizens.length, citizens, { totalMonths: 1 });
  ok(`stored count ${stale} drops beside live 3`,
    kept.length === 0, JSON.stringify(kept));
}
const exactKept = filterStaleAdvisorLines(
  jobsLine ? [jobsLine] : [], cubes, citizens.length, citizens,
  { totalMonths: 1 });
ok('exact live count line kept', exactKept.length === 1,
  JSON.stringify(exactKept));
const staleDenominator = filterStaleAdvisorLines(
  [{ severity: 'high',
     textAr: 'بلا عمل 3 مواطنين من 8 مواطنين من سن الشغل\nمحل جديد يفتح مكان عمل.',
     action: { type: 'arm_theme', themeId: 'shop' } } as any],
  cubes, citizens.length, citizens, { totalMonths: 1 });
ok('stored denominator 8 drops beside live 6',
  staleDenominator.length === 0, JSON.stringify(staleDenominator));

// Pensioners alone: no working-age denominator, declared
// unmeasured, never pensioners-as-unemployed.
nextId = 1;
const eldersOnly = people(4, 70);
const elderMeasure = measureKingdom({
  citizens: eldersOnly, cubes, totalMonths: 1, gold: seed.gold,
  arrears: 0, landRequests: [], taxPolicy: seed.taxPolicy,
  satisfaction: seed.satisfaction, reputation: seed.reputation,
} as any);
ok('pensioners alone are not unemployment',
  elderMeasure.unemployment.numerator === 0 &&
  elderMeasure.unemployment.denominator === 0 &&
  elderMeasure.unemployment.share === null,
  JSON.stringify(elderMeasure.unemployment));

for (const line of m.linesAr) {
  for (const part of line.split('\n')) {
    ok(`line under 12 words: ${part.slice(0, 24)}`,
      part.trim().split(/\s+/).filter(Boolean).length < 12, part);
  }
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
