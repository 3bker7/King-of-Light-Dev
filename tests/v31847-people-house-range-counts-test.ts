// V3.1847 — people-house range line printed filtered total and page
// count as bare ratios («عرض 1–2/3 — صفحة 1/2»); name citizens and
// pages via counted-noun helpers, under 12 words. Display only.
import { readFileSync } from 'node:fs';
import { peopleHouseView } from '../src/game/houses';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1847, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31847-people-house-range-counts-test.ts'"));

const citizen = (id: number): Citizen => ({
  id, name: `مواطن ${id}`, gender: 'm', birthMonth: -360, householdId: id,
  homeCubeId: 1, spouseId: null, parentIds: null, jobCubeId: null,
  jobThemeId: null, wealth: 10,
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  traits: {} as Citizen['traits'], memories: [], opinionOfKing: 0,
  needHistory7: [], preferredVenueCubeId: null, cvFiled: false,
  housingRequestMonth: null,
} as Citizen);

const cases: Array<[number, number, number, string]> = [
  [0, 20, 0, 'عرض 0–0 من 0 مواطن — صفحة 1 من 1 صفحة'],
  [3, 2, 0, 'عرض 1–2 من 3 مواطنين — صفحة 1 من 2 صفحتين'],
  [11, 20, 0, 'عرض 1–11 من 11 مواطنًا — صفحة 1 من 1 صفحة'],
  [73, 20, 3, 'عرض 61–73 من 73 مواطنًا — صفحة 4 من 4 صفحات'],
];
for (const [total, pageSize, page, want] of cases) {
  const people = Array.from({ length: total }, (_, i) => citizen(i + 1));
  const view = peopleHouseView(people, [],
    { query: '', filter: 'all', page, pageSize, totalMonths: 0 });
  ok(`range ${total} citizens page ${page}`, view.rangeAr === want, view.rangeAr);
  ok(`range ${total} under 12 words`, words(view.rangeAr) < 12, view.rangeAr);
}

const src = readFileSync('src/game/houses.ts', 'utf8');
ok('range names citizens and pages',
  src.includes('من ${citizensObjectCountAr(filtered.length)}')
  && src.includes('من ${pagesObjectCountAr(pageCount)}'));
ok('no bare range ratio', !src.includes('${to}/${filtered.length}'));
ok('no bare page ratio', !src.includes('${page + 1}/${pageCount}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
