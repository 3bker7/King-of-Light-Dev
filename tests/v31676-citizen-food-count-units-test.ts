// V3.1676 — citizen-food counts and score scales printed bare:
// registered citizens, score/variety/history buckets, heavy
// workers and population ended in naked numbers, the citizen
// household size and history average named no unit/scale, the
// locked-pantry total dropped its «وحدة», and the neighbouring
// food/water view left its average, hunger threshold and water
// score bare while other faces name «من 100» / «نقطة». Name
// every unit/scale. Display only, no economy number changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  citizenFoodNeedVarietyEffectView,
  foodWaterStockView,
} from '../src/game/needs';
import { createSeededRng } from '../src/game/rng';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState, Warehouse } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1676, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31676-citizen-food-count-units-test.ts'"));

const T = Date.UTC(2026, 11, 20, 12);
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
    id: 1, householdId: 1, jobCubeId: quarryCube.id, jobSlot: 0, jobThemeId: 'quarry',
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
const text = view.linesAr.join('\n');
const expected = [
  'عدد أفراد أسرته: 2',
  'متوسطه 0 من 100',
  'أقل من 60 نقطة',
  'عدد المواطنين المسجلين: 4',
  'مواطنون تحت 25 نقطة: 0',
  'مواطنون من 25 لأقل من 60 نقطة: 0',
  'مواطنون من 60 لأقل من 90 نقطة: 0',
  'مواطنون من 90 نقطة: 4',
  'عدد أصحاب الشغل التقيل: 1',
  'عدد سكان المملكة: 4',
  'مواطنون بلا تنوع: 0',
  'مواطنون عندهم نوع واحد: 0',
  'مواطنون عندهم نوعين: 0',
  'مواطنون عندهم تلاتة أنواع: 0',
  'مواطنون عندهم أربعة أنواع أو أكتر: 4',
  'مواطنون بلا سجل: 1',
  'مواطنون متوسطهم أقل من 60 نقطة: 1',
  'مواطنون متوسطهم من 60 لأقل من 90 نقطة: 1',
  'مواطنون متوسطهم من 90 نقطة: 1',
  'لو المتوسط نزل تحت 25 نقطة',
];
for (const line of expected)
  ok(`citizen-food line names its unit: ${line}`, text.includes(line), text);

const lockedCubes = cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null,
}));
const locked = citizenFoodNeedVarietyEffectView(
  { ...state, cubes: lockedCubes } as GameState, 4,
);
ok('locked pantry total names units',
  locked.linesAr.join('\n').includes('اللي بيأكل الناس مخزون بيوتهم 9 وحدة'),
  locked.linesAr.join(' | '));

const foodWater = foodWaterStockView(state);
const foodWaterText = foodWater.linesAr.join('\n');
ok('food average names its scale',
  foodWaterText.includes('متوسط درجة الغذاء 100 من 100'), foodWaterText);
ok('hunger threshold names points',
  foodWaterText.includes('لو نزل تحت 25 نقطة'), foodWaterText);
ok('water score names its scale',
  foodWaterText.includes('درجة المية 50 من 100'), foodWaterText);

const allLines = [...view.linesAr, ...locked.linesAr, ...foodWater.linesAr]
  .flatMap((line) => line.split('\n').filter(Boolean));
for (const line of allLines)
  ok(`line under 12 words: ${line}`,
    line.trim().split(/\s+/).filter(Boolean).length < 12, line);

let sim = createFreshGameState(T, 7, createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`v31676-citizen-food-count-units: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
