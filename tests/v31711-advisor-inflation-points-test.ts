// V3.1711 — advisor inflation lines printed one fixed
// counted form for every index («203 نقطة»), while Arabic
// 3-10 tail takes the plural («203 نقاط») and 11-99 / 100+
// keep the singular («133 نقطة», «211 نقطة») via the
// V3.1689 pointsCountAr helper. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  computeAdvisorBriefing,
  computeDailyBriefing,
  type AdvisorBriefingInput,
  type DailyBriefingInput,
} from '../src/game/advisor';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1711, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31711-advisor-inflation-points-test.ts'"));

const s = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
const monthly = (inflationIndex: number): string =>
  computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex,
    lastMonthStats: { ...s.lastMonthStats }, citizens: s.citizens,
    totalMonths: 1, peoplesBank: s.peoplesBank, cubes: s.cubes,
    prices: s.prices, gold: s.gold, citizenWealth: s.citizenWealth,
    population: s.population, satisfaction: s.satisfaction,
    warehouse: { ...s.warehouse },
  } as AdvisorBriefingInput).lines.map((l) => l.textAr).join('\n');
const daily = (inflationIndex: number): string =>
  computeDailyBriefing({
    day: 5, snapshot: null, cubes: s.cubes, citizens: s.citizens,
    warehouse: s.warehouse, prices: s.prices, gold: s.gold,
    population: s.population, satisfaction: s.satisfaction,
    hungerFlag: false, taxPolicy: s.taxPolicy,
    citizenWealth: s.citizenWealth, ledger: [], marketStory: [],
    births: 0, arrivals: 0, emigrated: 0, villagesJoined: [],
    wagePaidGold: 0, wageDueGold: 0, wageWorkers: 0,
    monthPayrollPaid: 0, monthPayrollWorkers: 0, arrears: 0,
    bankLoans: [], inflationIndex, pendingArrivals: 0,
    totalMonths: 1, chains: s.chains, peoplesBank: s.peoplesBank,
    palaceGold: s.palaceOfPeople.gold, lastMonthStats: s.lastMonthStats,
  } as DailyBriefingInput).guidance.map((l) => l.textAr).join('\n');

for (const [index, phrase] of [
  [133, 'الغلاء 133 نقطة'],
  [203, 'الغلاء 203 نقاط'],
  [210, 'الغلاء 210 نقاط'],
  [211, 'الغلاء 211 نقطة'],
] as const) {
  ok(`monthly inflation ${index} counted form`,
    monthly(index).includes(phrase), monthly(index));
  ok(`daily inflation ${index} counted form`,
    daily(index).includes(`${phrase} — الأسعار تلتهم المرتبات`),
    daily(index));
}

const touched = [monthly(203), daily(203)]
  .flatMap((t) => t.split('\n'))
  .filter((l) => l.includes('الغلاء'));
ok('every touched line under 12 words',
  touched.length === 2 && touched.every((l) => words(l) < 12),
  touched.join(' | '));

// Source scan: no raw fixed-form inflation count remains.
const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('no raw inflation point count in advisor face',
  !src.includes('${input.inflationIndex} نقطة'), 'raw form remains');

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
