// V3.1815 — business-signal reasons kept a fixed plural verb
// after a counted noun: «11 مواطنًا يعيشون ويشترون», «2 مواطنان
// يأكلون», «11 بالغًا ينتظرون عملًا», while 2 takes the dual
// verb and 11-99 the singular again (countedVerbAr, V3.1812).
// Display only.
import { readFileSync } from 'node:fs';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createEmptyChainState } from '../src/game/chains';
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

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1815, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31815-business-signals-verb-agreement-test.ts'"));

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

// Missing shop + missing wheat chain: verbs agree with the count.
for (const [n, shop, wheat] of [
  [1, '1 مواطن يعيش ويشتري بلا محل', '1 مواطن يأكل ولا توجد'],
  [2, '2 مواطنان يعيشان ويشتريان بلا محل', '2 مواطنان يأكلان ولا توجد'],
  [5, '5 مواطنين يعيشون ويشترون بلا محل', '5 مواطنين يأكلون ولا توجد'],
  [11, '11 مواطنًا يعيش ويشتري بلا محل', '11 مواطنًا يأكل ولا توجد'],
  [103, '103 مواطنين يعيشون ويشترون بلا محل', '103 مواطنين يأكلون ولا توجد'],
  [111, '111 مواطنًا يعيش ويشتري بلا محل', '111 مواطنًا يأكل ولا توجد'],
] as const) {
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  clearThemes(state, ['shop', 'wheat_farm', 'mill', 'bakery']);
  state.warehouse.crops = 10;
  const reasons = computeBusinessSignals({
    cubes: state.cubes,
    chains: state.chains,
    warehouse: state.warehouse,
    citizens: citizensOf(state, n),
    totalMonths: TM,
    lastMonthStats: { ...createZeroLastMonthStats(), foodRevenue: 50 },
    staffedSlots: new Set<string>(),
  }).map((s) => s.reasonAr);
  ok(`missing-shop verb agrees ${n}`,
    reasons.some((r) => r.includes(shop)), reasons.join(' | '));
  ok(`wheat-chain verb agrees ${n}`,
    reasons.some((r) => r.includes(wheat)), reasons.join(' | '));
  for (const r of reasons.filter((x) => x.includes('بلا محل وسيط')
    || x.includes('سلسلة قمح'))) {
    ok(`touched lines under 12 words ${n}`,
      r.split('\n').every((l) => words(l) < 12), r);
  }
}

// Depth signal: waiting adults verb agrees (v3133 setup).
const s = createFreshGameState(1767225600000, 11, createSeededRng(11));
const cubes = s.cubes.map((c) => ({ ...c }));
const empty = cubes.filter((c) => c.owner === 'player'
  && c.themeId !== 'palace' && c.themeId !== 'mosque');
['shop', 'hotel', 'cotton_farm', 'flax_farm', 'mill', 'bakery', 'weaver']
  .forEach((t, i) => { if (empty[i]) empty[i].themeId = t as never; });
empty.forEach((c) => { c.secondThemeId = 'wheat_farm' as never; });
const adult = s.citizens.find((c) => 6 - (c.birthMonth ?? 0) >= 18 * 12)
  ?? s.citizens[0];
const mk = (n: number) => Array.from({ length: n }, (_, i) => ({
  ...adult, id: 9500 + i, spouseId: null, parentIds: null,
  jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null,
  cvFiled: true, cvFiledMonth: 0,
}));
const base = {
  cubes, chains: createEmptyChainState(),
  warehouse: { ...s.warehouse, wheat: 50, flax: 50, cotton: 50 },
  totalMonths: 6, lastMonthStats: createZeroLastMonthStats(),
  staffedSlots: new Set<string>(),
  prices: { bread: 40, flour: 5, wheat: 3, cloth: 30, flax: 4, cotton: 4, clothes: 40 } as never,
  pathShares: { sustenance: 0.15, craft: 0.15, trade: 0.7 },
};
for (const [n, phrase] of [
  [2, '2 بالغان ينتظران عملًا'],
  [5, '5 بالغين ينتظرون عملًا'],
  [11, '11 بالغًا ينتظر عملًا'],
] as const) {
  const reasons = computeBusinessSignals({ ...base, citizens: mk(n) })
    .map((x) => x.reasonAr)
    .filter((r) => r.includes('طريق المملكة الغالب'));
  ok(`depth waiting verb agrees ${n}`,
    reasons.length > 0 && reasons.every((r) => r.includes(phrase)),
    reasons.join(' | ') || 'no depth signal');
  for (const r of reasons) {
    ok(`depth lines under 12 words ${n}`,
      r.split('\n').every((l) => words(l) < 12), r);
  }
}

const src = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('no fixed plural shop verb',
  !src.includes('يعيشون ويشترون بلا محل وسيط'));
ok('no fixed plural wheat verb',
  !src.includes('يأكلون ولا توجد سلسلة قمح'));
ok('no fixed plural waiting verb',
  !src.includes('ينتظرون عملًا وطريق المملكة'));

let sim = createFreshGameState(1_700_000_000_000, 4242, undefined, true, undefined, true);
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks sound',
  Number.isFinite(sim.gold) && sim.population > 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
