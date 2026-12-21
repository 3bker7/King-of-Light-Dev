// V3.1994 — the citizen-food variety lines printed a fixed
// plural pronoun for every citizen count («عندهم نوع واحد:
// 1 مواطن» and «عندهم نوعين: 2 مواطنان»), while sibling
// pronoun lines agree through theyHaveAr (V3.1993). Now the
// pronoun agrees with each line's citizen count («عنده» at
// one, «عندهما» at two, «عندهم» at zero and plural counts).
// Display only; no food score, need, or frozen-economy
// number moves.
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
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1994, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31994-food-variety-they-have-test.ts'"));

const T = Date.UTC(2026, 11, 21, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const warehouse = {
  ...base.warehouse,
  fish: 0, crops: 0, wheat: 0, fruit: 0, dates: 0, honey: 0,
  lamb: 0, beef: 0, bread: 0,
} as Warehouse;

const mk = (id: number, pantry: Record<string, number>): Citizen => ({
  ...base.citizens[0],
  id, householdId: id,
  birthMonth: MONTH - 30,
  jobCubeId: null, jobSlot: 0, jobThemeId: null,
  needHistory7: [],
  foodPantry: pantry as Citizen['foodPantry'],
} as Citizen);

// varietyOne=1, varietyTwo=2, varietyThree=1, varietyFourPlus=2
const citizens = [
  mk(1, { fish: 1 }),
  mk(2, { fish: 1, wheat: 1 }),
  mk(3, { fish: 1, wheat: 1 }),
  mk(4, { fish: 1, wheat: 1, fruit: 1 }),
  mk(5, { fish: 1, wheat: 1, fruit: 1, dates: 1 }),
  mk(6, { fish: 1, wheat: 1, fruit: 1, dates: 1 }),
];
const state = {
  ...base, cubes, citizens, warehouse,
  population: citizens.length, totalMonths: MONTH, hungerFlag: false,
} as GameState;
const view = citizenFoodNeedVarietyEffectView(state, 1);

const expected = [
  'عنده نوع واحد: 1 مواطن',
  'عندهما نوعين: 2 مواطنان',
  'عنده تلاتة أنواع: 1 مواطن',
  'عندهما أربعة أنواع أو أكتر: 2 مواطنان',
];
for (const line of expected) {
  ok(`pronoun agrees: ${line}`, view.linesAr.includes(line),
    JSON.stringify(view.linesAr.filter((l) => l.includes('نوع'))));
  ok(`line under 12 words: ${line}`, words(line) < 12, line);
}

// Zero keeps the plural.
const empty = citizenFoodNeedVarietyEffectView(
  { ...state, citizens: [], population: 0 } as GameState, null);
ok('zero keeps plural pronoun',
  empty.linesAr.includes('عندهم نوع واحد: 0 مواطن'),
  JSON.stringify(empty.linesAr.filter((l) => l.includes('نوع'))));

const src = readFileSync('src/game/needs.ts', 'utf8');
for (const v of ['varietyOne', 'varietyTwo', 'varietyThree', 'varietyFourPlus'])
  ok(`source agrees pronoun with ${v}`, src.includes(`theyHaveAr(${v})`));
ok('no fixed plural pronoun in source', !src.includes('`عندهم نوع'));

let sim = createFreshGameState(T, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(fail === 0 ? `v31994 OK ${pass}/${pass}` : `v31994 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
