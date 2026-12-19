// V3.1345 — V3.1343/V3.1344 taught the advisor that staffed
// shelf food is real food, but the day-rollover food-guide
// toast still counted warehouse + pantry only. A full staffed
// shelf beside an empty warehouse re-issued the founding
// guidance as «مخزون الطعام الحالي يكفي نحو 0 أيام» while a
// month of food stood for sale. The guide counts the staffed
// shelf now; an unstaffed shelf still sells nobody.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1345, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31345-food-guide-shelf-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const foodKeys = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
const warehouse = { ...base.warehouse };
for (const k of foodKeys) warehouse[k] = 0;
// A few days of pantry bread keeps the founding crew fed and
// seated through the rollover (an empty pantry emigrates the
// bakery staff the same tick, and an unstaffed shelf honestly
// counts for nothing).
const citizens = base.citizens.map((c: any) => ({ ...c, foodPantry: { bread: 3 } }));

// One tick across midnight with a 30-day guide baseline: the
// guide re-issues only when the real figure halves or worse.
const atMidnight = (stores: any): any => ({
  ...base, warehouse, citizens, toasts: [],
  lastFoodGuideDays: 30,
  clock: { secondsOfDay: 86_390, totalGameSeconds: 57_590 },
  chains: { ...base.chains, stores },
});
// The guide baseline after the rollover is the figure the
// toast would print (the toast itself can be evicted by the
// 3-toast cap, so the baseline is the honest observable).
const guideDays = (s: any): number =>
  gameReducer(s, { type: 'TICK' }).lastFoodGuideDays;

// 142:1 is the founding bakery, staffed at genesis; the
// founding shop 129:0 holds no worker yet (V3.1343/V3.1344).
ok('full staffed shelf, guide does not collapse',
  guideDays(atMidnight({ '142:1': { bread: 3000 } })) >= 15,
  String(guideDays(atMidnight({ '142:1': { bread: 3000 } }))));
ok('empty shelf, guide honestly collapses',
  guideDays(atMidnight({})) < 15,
  String(guideDays(atMidnight({}))));
ok('unstaffed shelf does not count',
  guideDays(atMidnight({ '129:0': { crops: 3000 } })) < 15,
  String(guideDays(atMidnight({ '129:0': { crops: 3000 } }))));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31345 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
