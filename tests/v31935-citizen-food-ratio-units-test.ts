// V3.1935 — the citizen food card printed two bare ratios:
// «بيتحسب 2 من 4 بسقف التنوع» and «سجل أكله 2 من آخر 7 أيام»,
// while the sibling lines name their counted noun («تنوعه الواصل
// 2 نوعان»). Both sides now name types/days with the oblique dual
// after «من»/the verb. Display only; no variety cap, history cap,
// food score, or frozen-economy number changed.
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1935, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31935-citizen-food-ratio-units-test.ts'"));

const T = Date.UTC(2026, 11, 15, 12);
const MONTH = 100;
const base = createFreshGameState(T, 11, createSeededRng(11));
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const shopCube = cubes.find((c) => c.owner === 'player')!;
shopCube.themeId = 'shop';

const mk = (patch: Partial<Citizen>): Citizen => ({
  ...base.citizens[0],
  birthMonth: MONTH - 30,
  jobCubeId: null, jobSlot: 0, jobThemeId: null,
  needHistory7: [], foodPantry: {},
  attrs: { physical: 50, professional: 50, social: 50, health: 50, intelligence: 50 },
  ...patch,
} as Citizen);

const warehouse = {
  ...base.warehouse,
  fish: 60, crops: 60, wheat: 0, fruit: 0, dates: 0, honey: 0,
  lamb: 0, beef: 0, bread: 0, water: 0,
} as Warehouse;

const viewFor = (historyDays: number) => {
  const citizens = [
    mk({ id: 1, householdId: 1, needHistory7: Array(historyDays).fill(80) }),
    mk({
      id: 2, householdId: 2, jobCubeId: shopCube.id, jobSlot: 0,
      jobThemeId: 'shop',
    }),
  ];
  const state = {
    ...base, cubes, citizens, warehouse,
    population: 2, totalMonths: MONTH, hungerFlag: false,
  } as GameState;
  return citizenFoodNeedVarietyEffectView(state, 1);
};

const two = viewFor(2);
ok('two reachable types counted as two', two.citizenVarietyRaw === 2
  && two.citizenVarietyCount === 2, `${two.citizenVarietyRaw}/${two.citizenVarietyCount}`);
ok('variety ratio names types both sides',
  two.linesAr.includes('بيتحسب 2 نوعان من 4 أنواع بسقف التنوع'),
  JSON.stringify(two.linesAr.filter((l) => l.includes('بيتحسب'))));
ok('history ratio names days, oblique dual',
  two.linesAr.includes('سجل أكله 2 يومين من آخر 7 أيام'),
  JSON.stringify(two.linesAr.filter((l) => l.includes('سجل أكله'))));

const one = viewFor(1);
ok('one history day named singular',
  one.linesAr.includes('سجل أكله 1 يوم من آخر 7 أيام'),
  JSON.stringify(one.linesAr.filter((l) => l.includes('سجل أكله'))));
const three = viewFor(3);
ok('three history days named plural',
  three.linesAr.includes('سجل أكله 3 أيام من آخر 7 أيام'),
  JSON.stringify(three.linesAr.filter((l) => l.includes('سجل أكله'))));
const seven = viewFor(7);
ok('seven history days named plural',
  seven.linesAr.includes('سجل أكله 7 أيام من آخر 7 أيام'),
  JSON.stringify(seven.linesAr.filter((l) => l.includes('سجل أكله'))));
ok('every food line under 12 words',
  seven.linesAr.every((l) => words(l) < 12),
  JSON.stringify(seven.linesAr.filter((l) => words(l) >= 12)));

const src = readFileSync('src/game/needs.ts', 'utf8');
ok('no bare variety ratio template left',
  !src.includes('بيتحسب ${citizenVarietyCount} من 4'));
ok('no bare history ratio template left',
  !src.includes('سجل أكله ${citizenHistoryDays} من آخر 7 أيام'));

// 60 ticks stay sound.
let t = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31935 OK ${pass}/${pass}` : `v31935 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
