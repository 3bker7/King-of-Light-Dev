// V3.1877 — citizen denominators after «من» printed the nominative
// dual («من 2 مواطنان») in advisor unemployment/rich lines, the
// people-house range, objective progress and monthly employment,
// while sibling counted faces use the oblique dual after a
// preposition («من 2 مواطنين» globalSearch, V3.1866). Now via
// existing citizensObjectCountAr: «من 2 مواطنين», «3 مواطنين»,
// «11 مواطنًا». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { peopleHouseView } from '../src/game/houses';
import { objectiveProgressAr } from '../src/game/objectiveDisplay';
import { citizensObjectCountAr } from '../src/game/countNounAr';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1877, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31877-citizens-oblique-denominator-test.ts'"));

ok('oblique dual', citizensObjectCountAr(2) === '2 مواطنين', citizensObjectCountAr(2));
ok('few named', citizensObjectCountAr(3) === '3 مواطنين', citizensObjectCountAr(3));
ok('many named', citizensObjectCountAr(11) === '11 مواطنًا', citizensObjectCountAr(11));

const citizen = (id: number): Citizen => ({
  id, name: `مواطن ${id}`, gender: 'm', birthMonth: -360, householdId: id,
  homeCubeId: 1, spouseId: null, parentIds: null, jobCubeId: null,
  jobThemeId: null, wealth: 10,
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  traits: {} as Citizen['traits'], memories: [], opinionOfKing: 0,
  needHistory7: [], preferredVenueCubeId: null, cvFiled: false,
  housingRequestMonth: null,
});
for (const [n, want] of [
  [2, 'عرض 1–2 من 2 مواطنين — صفحة 1 من 1 صفحة'],
  [3, 'عرض 1–3 من 3 مواطنين — صفحة 1 من 1 صفحة'],
  [11, 'عرض 1–11 من 11 مواطنًا — صفحة 1 من 1 صفحة'],
] as Array<[number, string]>) {
  const view = peopleHouseView(
    Array.from({ length: n }, (_, i) => citizen(i + 1)), [],
    { query: '', filter: 'all', page: 0, pageSize: 20, totalMonths: 0 });
  ok(`people range n=${n}`, view.rangeAr === want, view.rangeAr);
  ok(`people range under 12 words n=${n}`, words(view.rangeAr) < 12, view.rangeAr);
}

for (const [value, target, want] of [
  [1, 2, '1 مواطن من 2 مواطنين'],
  [2, 3, '2 مواطنان من 3 مواطنين'],
  [2, 11, '2 مواطنان من 11 مواطنًا'],
] as Array<[number, number, string]>) {
  const got = objectiveProgressAr('reach_25_pop', value, target);
  ok(`objective ${value}/${target}`, got === want, String(got));
  ok(`objective under 12 words ${value}/${target}`,
    got !== null && words(got) < 12, String(got));
}

for (const file of ['src/game/advisor.ts', 'src/game/houses.ts',
  'src/game/objectiveDisplay.ts', 'src/game/openGoals.ts']) {
  const src = readFileSync(file, 'utf8');
  ok(`no nominative citizen denominator in ${file}`,
    !src.includes('من ${citizensCountAr('));
  ok(`oblique citizen denominator in ${file}`,
    src.includes('من ${citizensObjectCountAr('));
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
