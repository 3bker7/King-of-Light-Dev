// V3.1839 — Advisor monthly housing line at 15+ queued
// families printed the count bare («أسر بلا بيوت: 15
// تنتظر»); name the counted noun via the existing
// familiesCountAr («15 أسرة بلا بيوت تنتظر»), like the
// sibling queue lines. Display only.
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
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1839, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31839-advisor-housing-families-count-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const cubes = base.cubes.map((c: any) =>
  ({ ...c, themeId: null, secondThemeId: null }));

const monthly = (n: number) => {
  const citizens = Array.from({ length: n }, (_, i) => ({
    ...base.citizens[0],
    id: 9000 + i,
    birthMonth: base.totalMonths - 70 * 12,
    homeCubeId: null, hotelCubeId: null, spouseId: null,
    illness: null, jobCubeId: null, jobThemeId: null,
    jobSlot: null, employerId: null,
    housingRequestMonth: base.totalMonths,
  }));
  return computeAdvisorBriefing({
    month: 1, arrears: 0, bankLoans: [], inflationIndex: 100,
    lastMonthStats: { unmetFood: 0 } as never,
    citizens, totalMonths: base.totalMonths, peoplesBank: base.peoplesBank,
    cubes, prices: createInitialPrices(), gold: 500,
    citizenWealth: 0, population: citizens.length, satisfaction: 85,
    warehouse: base.warehouse, pendingArrivals: 0,
  } as never).lines;
};

for (const n of [15, 21]) {
  const line: any = monthly(n).find((l: any) =>
    l.textAr.includes('بلا بيوت'));
  ok(`housing families named ${n}`,
    !!line?.textAr.includes(`${n} أسرة بلا بيوت تنتظر منذ شهور`),
    JSON.stringify(monthly(n).map((l: any) => l.textAr)));
  ok(`housing line no bare count ${n}`,
    !!line && !line.textAr.includes(`: ${n} تنتظر`), line?.textAr);
  if (line) {
    for (const seg of line.textAr.split('\n')) {
      ok(`segment under 12 words ${n}`, words(seg) < 12, seg);
    }
  }
}

const src = readFileSync('src/game/advisor.ts', 'utf8');
ok('no bare housing count in source',
  !src.includes('أسر بلا بيوت: ${housingQueue.length} تنتظر'));
ok('families helper used on the line',
  src.includes('${familiesCountAr(housingQueue.length)} بلا بيوت تنتظر'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
