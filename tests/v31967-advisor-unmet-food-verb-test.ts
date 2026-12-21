// V3.1967 — the advisor briefing hunger headcount printed a
// fixed singular verb after every count («2 مواطنان لم يجد…»,
// «3 مواطنين لم يجد…»): the verb never agreed with the dual or
// the plural. Now countedVerbAr (V3.1812) carries it («لم يجدا»
// / «لم يجدوا»), the same forms businessSignals already uses.
// Display only; no hunger count or frozen-economy number moves.
import { readFileSync } from 'node:fs';
import { BASE_BUY_PRICES } from '../src/game/constants';
import { computeAdvisorBriefing } from '../src/game/advisor';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1967, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31967-advisor-unmet-food-verb-test.ts'"));

function headcountLine(unmetFood: number): string {
  const s = createFreshGameState();
  const b = computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood } as never,
    citizens: [], totalMonths: 1, peoplesBank: s.peoplesBank,
    cubes: s.cubes, prices: { ...BASE_BUY_PRICES }, gold: 0,
    citizenWealth: 0, population: 10, satisfaction: 85,
  });
  return b.lines.find((l) => l.textAr.includes('غذاءً كافياً'))?.textAr ?? '';
}

ok('singular verb kept', headcountLine(1)
  === '1 مواطن لم يجد غذاءً كافياً الشهر الماضي', headcountLine(1));
ok('dual verb agrees', headcountLine(2)
  === '2 مواطنان لم يجدا غذاءً كافياً الشهر الماضي', headcountLine(2));
ok('plural verb agrees', headcountLine(3)
  === '3 مواطنين لم يجدوا غذاءً كافياً الشهر الماضي', headcountLine(3));
ok('eleven back to singular', headcountLine(11)
  === '11 مواطنًا لم يجد غذاءً كافياً الشهر الماضي', headcountLine(11));
ok('headcount line under 12 words',
  [1, 2, 3, 11].every((n) =>
    headcountLine(n).split(/\s+/).filter(Boolean).length < 12));

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('source uses agreeing verb helper',
  src.includes("countedVerbAr(input.lastMonthStats.unmetFood, 'لم يجد', 'لم يجدا', 'لم يجدوا')"));
ok('no fixed singular verb after count',
  !src.includes('} لم يجد غذاءً كافياً'));

let t = createFreshGameState(Date.UTC(2026, 11, 21, 12), 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31967 OK ${pass}/${pass}` : `v31967 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
