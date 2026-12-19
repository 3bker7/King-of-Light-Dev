// V3.1350 — V3.1349 taught the bourse «ميزان المملكة» gauge
// «أكل المحلات والمخزن يكفي» that only a staffed shelf sells
// anybody, but the warehouse half still counted unconditionally:
// a full warehouse with NO standing food source at all read as
// 1500 days of reachable food while the food card itself says
// «أكل المخزن مقفل ومش واصل لحد» (V3.192 law). Warehouse food
// now counts only when reachable — a real operating food source
// (seated crew, hasRealFoodSource) or a staffed point of sale
// whose shelf the warehouse can restock.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeMizanGauges } from '../src/game/mizanGauges';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1350, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31350-mizan-locked-warehouse-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const foodKeys = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
const warehouse = { ...base.warehouse };
for (const k of foodKeys) warehouse[k] = 0;
warehouse.crops = 3000;
// Last month sold 60 units => 2/day, so 3000 reachable units = 1500 days.
const gauge = (over: any) => computeMizanGauges({
  ...base, warehouse,
  lastMonthStats: { ...base.lastMonthStats, shelfFoodUnitsSold: 60 },
  chains: { ...base.chains, stores: {} },
  ...over,
} as any).basicsCoverageDays;

// Genesis has seated farm + bakery crews: warehouse is reachable.
ok('reachable warehouse counts', gauge({}) === 1500, String(gauge({})));

// No building at all: the warehouse is a locked storehouse.
const noBuildings = base.cubes.map((c: any) => ({
  ...c, themeId: null, secondThemeId: null,
}));
ok('locked warehouse sells nobody', gauge({ cubes: noBuildings }) === 0,
  String(gauge({ cubes: noBuildings })));

// Standing shop with nobody seated and no eligible pool: still locked.
const shopOnly = base.cubes.map((c: any) => ({
  ...c,
  themeId: c.id === 129 ? 'shop' : null,
  secondThemeId: null,
}));
const noCrew = base.citizens.map((c: any) => ({
  ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: false,
}));
ok('unstaffed shop keeps warehouse locked',
  gauge({ cubes: shopOnly, citizens: noCrew }) === 0,
  String(gauge({ cubes: shopOnly, citizens: noCrew })));

// Same shop, eligible adults in the pool staff it (selling law):
// the warehouse can restock its shelf, so its food is reachable.
const poolCrew = base.citizens.map((c: any) => ({
  ...c, jobCubeId: null, jobSlot: null, jobThemeId: null, cvFiled: true,
}));
ok('staffed point of sale reaches warehouse',
  gauge({ cubes: shopOnly, citizens: poolCrew }) === 1500,
  String(gauge({ cubes: shopOnly, citizens: poolCrew })));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31350 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
