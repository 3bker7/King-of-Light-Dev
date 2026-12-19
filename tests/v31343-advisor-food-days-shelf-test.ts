// V3.1343 — the advisor's food-days count read warehouse +
// pantry only, never the shop shelf people actually buy from
// (spending.ts shelf channel; mizanGauges already counts
// shelf + warehouse). A full shelf beside an empty warehouse
// read «الأكل يكفي 0 يوم — ابنِ مزرعة» while a month of food
// stood for sale. Shelf food counts now; clothes on the same
// shelf are not food, forged quantities are refused, and an
// unknown shelf (no stores passed) keeps the old reading.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { advisorFoodDaysLeft, deriveFirstStep } from '../src/game/advisor';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1343, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31343-advisor-food-days-shelf-test.ts'"));

ok('shelf food counts, clothes do not',
  (advisorFoodDaysLeft as any)({}, 10, [],
    { '1:0': { crops: 300, clothes: 50 } }) === 30,
  String((advisorFoodDaysLeft as any)({}, 10, [],
    { '1:0': { crops: 300, clothes: 50 } })));
ok('shelf bread and fish count',
  (advisorFoodDaysLeft as any)({}, 10, [],
    { '1:0': { bread: 100 }, '2:1': { fish: 50 } }) === 15);
ok('forged shelf quantities refused',
  (advisorFoodDaysLeft as any)({}, 10, [],
    { '1:0': { crops: -300, bread: Number.NaN } }) === 0);
ok('unknown shelf keeps old reading',
  advisorFoodDaysLeft({} as any, 10, []) === 0);
ok('warehouse still counts beside shelf',
  (advisorFoodDaysLeft as any)({ bread: 30 }, 10, [],
    { '1:0': { crops: 300 } }) === 33);

// Whole step: empty warehouse and pantry, a month of food on
// the working shop's shelf — no «0 يوم» farm step.
const base: any = createFreshGameState(1_700_000_000_000, 4242);
const foodKeys = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
const warehouse = { ...base.warehouse };
for (const k of foodKeys) warehouse[k] = 0;
const shelfFull: any = {
  ...base,
  warehouse,
  citizens: base.citizens.map((c: any) => ({ ...c, foodPantry: {} })),
  chains: {
    ...base.chains,
    // 142:1 is the founding bakery, staffed at genesis; the
    // founding shops (119:1, 129:0) hold no worker yet.
    stores: { ...base.chains.stores, '142:1': { bread: 3000 } },
  },
};
const step: any = deriveFirstStep(shelfFull, 2);
ok('full shelf: no false zero-days farm step',
  step.id !== 'food_stock', JSON.stringify(step));

// A full shelf in an unstaffed shop sells nobody — not counted.
const unstaffedShelf: any = {
  ...shelfFull,
  chains: {
    ...shelfFull.chains,
    stores: { '129:0': { crops: 3000 } },
  },
};
ok('unstaffed shop shelf does not count',
  deriveFirstStep(unstaffedShelf, 2).id === 'food_stock',
  JSON.stringify(deriveFirstStep(unstaffedShelf, 2)));

// Empty shelf too: the honest low-food step still fires.
const shelfEmpty: any = {
  ...shelfFull,
  chains: { ...shelfFull.chains, stores: {} },
};
const emptyStep: any = deriveFirstStep(shelfEmpty, 2);
ok('empty shelf and warehouse: low-food step stands',
  emptyStep.id === 'food_stock', JSON.stringify(emptyStep));
ok('low-food lines under 12 words',
  [emptyStep.titleAr, emptyStep.buttonAr]
    .every((s: string) => s.split(/\s+/).length < 12) &&
  emptyStep.reasonAr.split('\n')
    .every((s: string) => s.split(/\s+/).length < 12));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31343 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
