// V3.1766 — health age factor faces printed a fixed counted
// noun («صغر سنّه (1 أعوام) يخصم 5 نقطة», «تقدّم سنّه
// (103 عامًا)»); 1 singular, 2 dual, 3-10 plural, 11-99
// singular, compound counts by last two digits. Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeHealthView } from '../src/game/health';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1766, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31766-health-age-counted-noun-test.ts'"));

const TM = 400;
const base = createFreshGameState(21);
const template = base.citizens[0];
const mk = (age: number): any => ({
  ...template, spouseId: null, parentIds: null, jobCubeId: null,
  jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: 1, hotelCubeId: null, householdId: 1,
  memories: [], illness: null,
  needHistory7: [80, 80, 80, 80, 80, 80, 80],
  attrs: { ...template.attrs, health: 55 }, birthMonth: TM - age,
});
const ageLine = (age: number) =>
  computeHealthView(mk(age), TM).factorsAr
    .find((l) => l.includes('سنّه')) ?? '';

for (const [age, want] of [
  [0, 'صغر سنّه (0 سنة) يخصم 5 نقاط'],
  [1, 'صغر سنّه (1 سنة) يخصم 5 نقاط'],
  [2, 'صغر سنّه (2 سنتان) يخصم 5 نقاط'],
  [3, 'صغر سنّه (3 سنوات) يخصم 5 نقاط'],
  [5, 'صغر سنّه (5 سنوات) يخصم 5 نقاط'],
] as const) {
  ok(`young age ${age} counted noun`, ageLine(age) === want, ageLine(age));
}
for (const [age, wantAge] of [
  [60, '(60 سنة)'],
  [100, '(100 سنة)'],
  [103, '(103 سنوات)'],
  [111, '(111 سنة)'],
] as const) {
  ok(`old age ${age} counted noun`,
    ageLine(age).includes(`تقدّم سنّه ${wantAge} يخصم `), ageLine(age));
}
ok('age lines under 12 words',
  [0, 1, 2, 3, 5, 60, 100, 103, 111]
    .every((a) => words(ageLine(a)) < 12),
  [0, 2, 103].map(ageLine).join(' | '));

const health = readFileSync('src/game/health.ts', 'utf8');
ok('no fixed age counted noun in source',
  !health.includes('${age} عامًا') && !health.includes('${age} أعوام')
  && !health.includes('يخصم 5 نقطة`'));

let t: any = base;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
