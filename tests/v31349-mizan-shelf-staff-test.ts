// V3.1349 — V3.1343-V3.1348 taught the advisor, the food guide,
// the food/water card and the citizen-food view that only a
// staffed shelf sells anybody, but the bourse «ميزان المملكة»
// gauge «أكل المحلات والمخزن يكفي» still listed EVERY standing
// point of sale as staffed: a full shelf in a shop with no
// worker read as a month of reachable food while nobody could
// buy a unit. It also skipped dates and honey on a staffed
// shelf. The gauge now reads the one shared staffedShelfFood.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeMizanGauges } from '../src/game/mizanGauges';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1349, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31349-mizan-shelf-staff-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const foodKeys = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
const warehouse = { ...base.warehouse };
for (const k of foodKeys) warehouse[k] = 0;
// Last month sold 60 units => 2/day, so 3000 reachable units = 1500 days.
const gauge = (stores: any) => computeMizanGauges({
  ...base, warehouse,
  lastMonthStats: { ...base.lastMonthStats, shelfFoodUnitsSold: 60 },
  chains: { ...base.chains, stores },
} as any).basicsCoverageDays;

// 142:1 is the founding bakery, staffed at genesis; the
// founding shop 129:0 holds no worker yet (V3.1343-V3.1348).
ok('staffed shelf counts', gauge({ '142:1': { bread: 3000 } }) === 1500,
  String(gauge({ '142:1': { bread: 3000 } })));
ok('unstaffed shelf sells nobody', gauge({ '129:0': { crops: 3000 } }) === 0,
  String(gauge({ '129:0': { crops: 3000 } })));
ok('dates and honey on staffed shelf count',
  gauge({ '142:1': { dates: 1000, honey: 2000 } }) === 1500,
  String(gauge({ '142:1': { dates: 1000, honey: 2000 } })));
ok('clothes are not food', gauge({ '142:1': { clothes: 3000 } }) === 0,
  String(gauge({ '142:1': { clothes: 3000 } })));
ok('empty shelf honestly zero', gauge({}) === 0, String(gauge({})));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31349 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
