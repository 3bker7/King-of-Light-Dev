// V3.1937 — citizen-food people counters ended in bare numbers
// («عدد المواطنين المسجلين: 4», «مواطنون بلا تنوع: 0»,
// «عدد سكان المملكة: 4»), while sibling lines in the same view
// name their counted noun. Every people counter now names
// citizens/individuals/workers/souls via countNounAr. Display
// only; no food score, need, or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState, Warehouse } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1937, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31937-citizen-food-people-counts-test.ts'"));

const T = Date.UTC(2026, 11, 21, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const shopCube = cubes.find((c) => c.owner === 'player')!;
shopCube.themeId = 'shop';
shopCube.secondThemeId = 'well';
const quarryCube = cubes.find((c) => c.owner === 'player' && c.id !== shopCube.id)!;
quarryCube.themeId = 'quarry';

const mk = (patch: Partial<Citizen>): Citizen => ({
  ...base.citizens[0],
  birthMonth: MONTH - 30,
  jobCubeId: null, jobSlot: 0, jobThemeId: null,
  needHistory7: [], foodPantry: {},
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);

const citizens = [
  mk({
    id: 1, householdId: 1, jobCubeId: quarryCube.id, jobSlot: 0,
    jobThemeId: 'quarry',
    foodPantry: { fish: 2, crops: 2 } as Citizen['foodPantry'],
    needHistory7: [0, 0],
    attrs: { physical: 50, professional: 50, social: 50, health: 20, intelligence: 50 },
  }),
  mk({
    id: 2, householdId: 1, jobCubeId: shopCube.id, jobSlot: 0,
    jobThemeId: 'shop', needHistory7: [80],
  }),
  mk({
    id: 3, householdId: 2, birthMonth: MONTH - 10,
    foodPantry: { wheat: 1, fruit: 1, dates: 1, honey: 1, lamb: 1 } as Citizen['foodPantry'],
  }),
  mk({
    id: 4, householdId: 3, birthMonth: MONTH - 65,
    needHistory7: [100, 100, 100],
  }),
];
const warehouse = {
  ...base.warehouse,
  fish: 60, crops: 60, wheat: 60, fruit: 60, dates: 60, honey: 60,
  lamb: 0, beef: 0, bread: 0, water: 2,
} as Warehouse;
const state = {
  ...base, cubes, citizens, warehouse,
  population: 4, totalMonths: MONTH, hungerFlag: false,
} as GameState;

const view = citizenFoodNeedVarietyEffectView(state, 1);
const expected = [
  'أفراد أسرته: 2 فردان',
  'المواطنون المسجلون: 4 مواطنين',
  'تحت 25 نقطة: 0 مواطن',
  'من 25 لأقل من 60 نقطة: 0 مواطن',
  'من 60 لأقل من 90 نقطة: 0 مواطن',
  'من 90 نقطة: 4 مواطنين',
  'أصحاب الشغل التقيل: 1 عامل',
  'سكان المملكة: 4 نسمات',
  'بلا تنوع: 0 مواطن',
  'عندهم نوع واحد: 0 مواطن',
  'عندهم نوعين: 0 مواطن',
  'عندهم تلاتة أنواع: 0 مواطن',
  'عندهم أربعة أنواع أو أكتر: 4 مواطنين',
  'بلا سجل: 1 مواطن',
  'متوسطهم أقل من 60 نقطة: 1 مواطن',
  'متوسطهم من 60 لأقل من 90 نقطة: 1 مواطن',
  'متوسطهم من 90 نقطة: 1 مواطن',
];
for (const line of expected)
  ok(`people counter names its noun: ${line}`,
    view.linesAr.includes(line),
    JSON.stringify(view.linesAr.filter((l) => l.includes(':'))));
ok('every food line under 12 words',
  view.linesAr.every((l) => words(l) < 12),
  JSON.stringify(view.linesAr.filter((l) => words(l) >= 12)));

const src = readFileSync('src/game/needs.ts', 'utf8');
for (const bare of [
  'عدد أفراد أسرته: ${citizenHouseholdMembers}',
  'عدد المواطنين المسجلين: ${citizens.length}',
  'مواطنون تحت 25 نقطة: ${scoreBelow25}',
  'عدد أصحاب الشغل التقيل: ${heavyCount}',
  'عدد سكان المملكة: ${population}',
  'مواطنون بلا تنوع: ${varietyZero}',
  'مواطنون بلا سجل: ${historyNone}',
])
  ok(`no bare counter template left: ${bare}`, !src.includes(bare));

// 60 ticks stay sound.
let t = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31937 OK ${pass}/${pass}` : `v31937 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
