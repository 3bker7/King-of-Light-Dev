// V3.2025 — the advisor wealthy line printed a fixed plural
// «الأغنياء والمستثمرون» before every count («الأغنياء
// والمستثمرون 2 مواطنان من 8 مواطنين»), while counted headers
// beside it agree through countedVerbAr (V3.2013–V3.2024).
// The share gate (>= 25% of >= 5) makes 2 the smallest real
// count. Now the label agrees («الغنيان والمستثمران 2
// مواطنان», plural kept at 3, singular at 11). Display
// only; no class rule or frozen-economy number moves.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 2025, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v32025-advisor-wealthy-agreement-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
function wealthyLine(rich: number, total: number): string {
  const citizens = Array.from({ length: total }, (_, i) => ({
    ...base.citizens[i % base.citizens.length],
    id: 100 + i,
    birthMonth: base.totalMonths - 30,
    illness: null, jobCubeId: null, jobThemeId: null,
    jobSlot: null, employerId: null,
    wealth: i < rich ? 500 : 100, silver: 0,
    wealthClass: undefined, classHistory: [],
  }));
  const lines = computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens, totalMonths: base.totalMonths,
    peoplesBank: base.peoplesBank, cubes: base.cubes,
    prices: createInitialPrices(), gold: 500, citizenWealth: 0,
    population: citizens.length, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0,
  } as never).lines;
  return lines.map((l: any) => l.textAr)
    .find((t: string) => t.includes('مستثمر')) ?? '';
}

ok('two wealthy dual label',
  wealthyLine(2, 8) === 'الغنيان والمستثمران 2 مواطنان من 8 مواطنين.',
  wealthyLine(2, 8));
ok('three wealthy plural label',
  wealthyLine(3, 12) === 'الأغنياء والمستثمرون 3 مواطنين من 12 مواطنًا.',
  wealthyLine(3, 12));
ok('eleven wealthy singular label',
  wealthyLine(11, 44) === 'الغني والمستثمر 11 مواطنًا من 44 مواطنًا.',
  wealthyLine(11, 44));
ok('lines each under 12 words',
  [[2, 8], [3, 12], [11, 44]].every(([r, t]) =>
    wealthyLine(r, t).split(/\s+/)
      .filter((w) => /[\p{L}\p{N}]/u.test(w)).length < 12));

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source uses agreeing wealthy label',
  src.includes("countedVerbAr(dist.rich + dist.investor, 'الغني والمستثمر', 'الغنيان والمستثمران', 'الأغنياء والمستثمرون')"));
ok('no fixed plural wealthy label left',
  !src.includes('`الأغنياء والمستثمرون ${citizensCountAr(dist.rich + dist.investor)}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound', Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v32025 OK ${pass}/${pass}` : `v32025 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
