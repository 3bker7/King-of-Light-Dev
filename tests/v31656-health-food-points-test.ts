// V3.1656 — health score is 0..100 (constitution named «من 100»,
// card shows score/100) and food score is 0..100, but health
// factor drags and the food line printed bare numbers with no
// unit. Name «نقطة» / «من 100». Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeHealthView, DISEASES } from '../src/game/health';
import { formatCitizenCardNeeds } from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1656, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31656-health-food-points-test.ts'"));

const TM = 200;
const base = createFreshGameState(21);
const template = base.citizens[0];
const mk = (over: any): any => ({
  ...template, spouseId: null, parentIds: null, jobCubeId: null,
  jobSlot: null, jobThemeId: null, employerId: null,
  homeCubeId: 1, hotelCubeId: null, householdId: 1,
  memories: [], illness: null,
  needHistory7: [80, 80, 80, 80, 80, 80, 80],
  attrs: { ...template.attrs, health: 55 }, birthMonth: TM - 30,
  ...over,
});

const cases: Array<[string, any]> = [
  ['weak food', mk({ needHistory7: [20, 20, 20, 20, 20, 20, 20] })],
  ['old age', mk({ birthMonth: TM - 70 })],
  ['young age', mk({ birthMonth: TM - 4 })],
  ['roofless', mk({ homeCubeId: null })],
  ['ill', mk({ illness: { diseaseId: DISEASES[0].id, stage: 2, sinceMonth: TM } })],
];
for (const [name, citizen] of cases) {
  const view = computeHealthView(citizen, TM);
  const dragLines = view.factorsAr.filter((l) => l.includes('يخصم'));
  ok(`${name} drag line exists`, dragLines.length >= 1, view.factorsAr.join(' | '));
  ok(`${name} drag names points`,
    dragLines.every((l) => /يخصم \d+ (نقطة|نقاط)/.test(l)), dragLines.join(' | '));
  ok(`${name} lines under 12 words`,
    view.factorsAr.every((l) => words(l) < 12), view.factorsAr.join(' | '));
}
const weak = computeHealthView(cases[0][1], TM);
ok('weak food mean names scale',
  weak.factorsAr.some((l) => /متوسط \d+ من 100/.test(l)),
  weak.factorsAr.join(' | '));

const needs = formatCitizenCardNeeds(mk({}), {
  warehouse: base.warehouse, population: base.population,
  citizens: base.citizens, totalMonths: TM, cubes: base.cubes,
});
ok('food line names scale twice',
  /غذاؤه اليوم \d+ من 100/.test(needs.needsLineAr) &&
    /متوسط ٧ أيام \d+ من 100/.test(needs.needsLineAr),
  needs.needsLineAr);
ok('food line under 12 words', words(needs.needsLineAr) < 12, needs.needsLineAr);

let t = base;
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `${t.gold}/${t.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
