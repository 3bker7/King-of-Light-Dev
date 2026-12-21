// V3.1936 — the missing-link business signal printed the stocked
// quantity bare before the resource name («يوجد 2 صوف في المخزن»),
// while the sibling missing-service line names its counted noun
// («يوجد 2 طقمان... في المخزن»). The stocked quantity now names
// its unit via unitsCountAr. Display only; no signal threshold,
// theme, or frozen-economy number changed.
import { readFileSync } from 'node:fs';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { createSeededRng } from '../src/game/rng';
import { createZeroLastMonthStats } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (line: string) => line.split(/\s+/).filter(Boolean).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1936, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31936-missing-link-stock-units-test.ts'"));

const TM = 60;
const linkReason = (wool: number): string => {
  const state: GameState = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 30;
  // No weaver in a fresh kingdom; wool stocked -> missing-link weaver.
  for (const c of state.cubes) {
    if (c.themeId === 'weaver') c.themeId = null;
    if (c.secondThemeId === 'weaver') c.secondThemeId = null;
  }
  state.warehouse.cotton = 0;
  state.warehouse.flax = 0;
  state.warehouse.wool = wool;
  const signals = computeBusinessSignals({
    cubes: state.cubes,
    chains: state.chains,
    warehouse: state.warehouse,
    citizens: [],
    totalMonths: TM,
    lastMonthStats: createZeroLastMonthStats(),
    staffedSlots: new Set<string>(),
  });
  // The chain bottleneck may remap the theme (flax_farm first); the
  // stocked-wool reason is the face under test either way.
  const sig = signals.find(
    (s) => s.source === 'missing_link' && s.reasonAr.includes('صوف'));
  return sig?.reasonAr ?? '';
};

const two = linkReason(2);
ok('two stocked units named dual', two.includes('في المخزن 2 وحدتان صوف'),
  JSON.stringify(two));
ok('consumer line kept', two.includes('ولا توجد') && two.includes('تستهلكه'),
  JSON.stringify(two));
const one = linkReason(1);
ok('one stocked unit named singular', one.includes('في المخزن 1 وحدة صوف'),
  JSON.stringify(one));
const three = linkReason(3);
ok('three stocked units named plural', three.includes('في المخزن 3 وحدات صوف'),
  JSON.stringify(three));
const eleven = linkReason(11);
ok('eleven stocked units named many', eleven.includes('في المخزن 11 وحدة صوف'),
  JSON.stringify(eleven));
ok('every reason line under 12 words',
  [two, one, three, eleven].every((r) =>
    r.split('\n').every((l) => words(l) < 12)),
  JSON.stringify([two, one, three, eleven]));

const src = readFileSync('src/game/businessSignals.ts', 'utf8');
ok('no bare stocked template left',
  !src.includes('يوجد ${stocked} ${RESOURCE_AR[res]'));

// 60 ticks stay sound.
const T = Date.UTC(2026, 11, 15, 12);
let t = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i++) t = gameReducer(t, { type: 'TICK' } as never);
ok('60 ticks sound', Number.isFinite(t.gold) && t.population >= 0,
  `gold=${t.gold} pop=${t.population}`);

console.log(fail === 0 ? `v31936 OK ${pass}/${pass}` : `v31936 ${fail} FAILS`);
process.exit(fail === 0 ? 0 : 1);
