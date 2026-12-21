// Business-signal reasons printed one fixed counted form for
// every population («5 مواطنًا», «100 مواطنًا»), while Arabic
// 3-10 tail takes the plural («5 مواطنين»), 2 the dual and
// 100+ the singular («100 مواطن») via citizensCountAr; after
// the preposition لـ the dual/plural read «مواطنين».
// Display only.
import { readFileSync } from 'node:fs';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createZeroLastMonthStats } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, GameState, ThemeId } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1719, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31719-business-signals-counted-noun-test.ts'"));

const TM = 60;
const citizensOf = (state: GameState, n: number): Citizen[] =>
  Array.from({ length: n }, (_, i) => ({
    ...state.citizens[0],
    id: 9000 + i,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    cvFiled: false,
    cvFiledMonth: null,
    birthMonth: TM - 30,
  }));

const clearThemes = (state: GameState, themes: ThemeId[]) => {
  for (const cube of state.cubes) {
    if (cube.themeId && themes.includes(cube.themeId)) cube.themeId = null;
    if (cube.secondThemeId && themes.includes(cube.secondThemeId)) {
      cube.secondThemeId = null;
    }
  }
};
const place = (state: GameState, theme: ThemeId) => {
  const cube = state.cubes.find((c) => c.owner === 'player'
    && c.themeId === null && c.secondThemeId === null && !c.isRocky);
  if (!cube) throw new Error('no empty cube for ' + theme);
  cube.themeId = theme;
  cube.builtAt = 1;
};
const signalsFor = (state: GameState, citizens: Citizen[]) =>
  computeBusinessSignals({
    cubes: state.cubes,
    chains: state.chains,
    warehouse: state.warehouse,
    citizens,
    totalMonths: TM,
    lastMonthStats: { ...createZeroLastMonthStats(), foodRevenue: 50 },
    staffedSlots: new Set<string>(),
  });

// Missing shop + missing wheat chain: both reasons name the count.
for (const [n, phrase, liveVerb, eatVerb] of [
  [1, '1 مواطن', 'يعيش ويشتري', 'يأكل'],
  [2, '2 مواطنان', 'يعيشان ويشتريان', 'يأكلان'],
  [5, '5 مواطنين', 'يعيشون ويشترون', 'يأكلون'],
  [11, '11 مواطنًا', 'يعيش ويشتري', 'يأكل'],
  [100, '100 مواطن', 'يعيش ويشتري', 'يأكل'],
  [103, '103 مواطنين', 'يعيشون ويشترون', 'يأكلون'],
] as const) {
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  clearThemes(state, ['shop', 'wheat_farm', 'mill', 'bakery']);
  state.warehouse.crops = 10;
  const reasons = signalsFor(state, citizensOf(state, n))
    .map((s) => s.reasonAr);
  ok(`missing-shop reason ${n} counted form`,
    reasons.some((r) => r.includes(`${phrase} ${liveVerb} بلا محل وسيط`)),
    reasons.join(' | '));
  ok(`wheat-chain reason ${n} counted form`,
    reasons.some((r) => r.includes(`${phrase} ${eatVerb} ولا توجد سلسلة قمح`)),
    reasons.join(' | '));
}

// One shop only (>=20 citizens): monopoly reason names the count.
for (const [n, phrase] of [
  [100, '100 مواطن'], [103, '103 مواطنين'], [111, '111 مواطنًا'],
] as const) {
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  clearThemes(state, ['shop']);
  place(state, 'shop');
  const citizens = citizensOf(state, n);
  citizens[0] = { ...citizens[0], cvFiled: true, cvFiledMonth: TM - 2 };
  const reasons = signalsFor(state, citizens).map((s) => s.reasonAr);
  ok(`monopoly reason ${n} counted form`,
    reasons.some((r) => r.includes(`محل واحد فقط يخدم ${phrase} —`)),
    reasons.join(' | '));
}

// Chain continuation after لـ: dual/plural take «مواطنين».
for (const [n, phrase] of [
  [2, 'لـ2 مواطنين'], [5, 'لـ5 مواطنين'], [11, 'لـ11 مواطنًا'],
  [100, 'لـ100 مواطن'], [103, 'لـ103 مواطنين'],
] as const) {
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  clearThemes(state, ['wheat_farm', 'mill', 'bakery']);
  place(state, 'wheat_farm');
  const reasons = signalsFor(state, citizensOf(state, n))
    .map((s) => s.reasonAr);
  ok(`chain-continuation reason ${n} counted form`,
    reasons.some((r) => r.includes(`تكمل السلسلة ${phrase}\n`)),
    reasons.join(' | '));
}

const state = createFreshGameState(99);
state.totalMonths = TM;
clearThemes(state, ['shop', 'wheat_farm', 'mill', 'bakery']);
state.warehouse.crops = 10;
const touched = signalsFor(state, citizensOf(state, 5))
  .map((s) => s.reasonAr)
  .filter((r) => r.includes('مواطنين'));
ok('touched lines under 12 words',
  touched.length >= 2
    && touched.every((r) => r.split('\n').every((l) => words(l) < 12)),
  touched.join(' | '));

const src = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('no raw citizen count in business signals',
  !src.includes('${input.citizens.length} مواطنًا'), 'raw form remains');

let sim = createFreshGameState(Date.UTC(2026, 11, 20, 12), 7,
  createSeededRng(7));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60-tick simulation sound',
  Number.isFinite(sim.gold) && sim.citizens.length > 0,
  `gold=${sim.gold} pop=${sim.citizens.length}`);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
