// V3.1747 — food/water faces printed a fixed counted noun
// for every count: «مخزون أكل المملكة 3 وحدة من 3 أنواع»,
// «يكفي حوالي 3 يوم», «المية المخزونة 2 وحدة», while
// 3-10 takes the plural, 2 the dual (oblique after من),
// and a fraction stays singular («0.6 وحدة»).
// Now via countedNounAr helpers (V3.1689 family).
// Display only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { foodWaterStockView } from '../src/game/needs';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const words = (s: string) =>
  s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1747, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list',
  runTests.includes("'tests/v31747-food-water-counted-noun-test.ts'"));

const base: any = createFreshGameState(1_700_000_000_000, 4242);
const foodKeys = ['fish', 'crops', 'fruit', 'dates', 'honey', 'lamb', 'beef', 'bread'];
const warehouse = { ...base.warehouse, water: 2 };
for (const k of foodKeys) warehouse[k] = 0;
warehouse.bread = 1; warehouse.crops = 1; warehouse.fish = 1;
const view: any = foodWaterStockView({
  ...base, warehouse, population: 1, citizens: [],
  chains: { ...base.chains, stores: {} },
});
const text = view.linesAr.join('\n');
ok('warehouse units plural', text.includes('مخزون أكل المملكة 3 وحدات من 3 أنواع'), text);
ok('food days plural', /يكفي حوالي 3 أيام/.test(text), text);
ok('water units dual', text.includes('المية المخزونة 2 وحدتان'), text);
ok('daily food singular', text.includes('بيتخصم 1 وحدة أكل'), text);
ok('no fixed unit noun', !/3 وحدة|2 وحدة|3 يوم/.test(text), text);
for (const line of view.linesAr) {
  for (const seg of String(line).split('\n')) {
    ok('line under 12 words', words(seg) < 12, seg);
  }
}

const src = readFileSync('src/game/needs.ts', 'utf8');
const needles = [
  '${needPerDay} وحدة', '${varietyBonus} نقطة',
  '${citizenNeedPerDay} وحدة', '${citizenReachablePerCitizen} وحدة',
  '${citizenHouseholdPantry} وحدة', '${citizenVarietyRaw} أنواع',
  '${citizenVarietyBonus} نقطة', '${detailedNeedTotal} وحدة',
  '${actualDailyUnits} وحدة', '${warehouseFood} وحدة',
  '${shelfFood} وحدة', '${warehouseTypes} أنواع',
  '${pantryTotal} وحدة', '${foodTypes} أنواع',
  '${dailyFoodUnits} وحدة', '${stockFoodDays} يوم',
  '${warehouseFoodDays} يوم', '${waterStock} وحدة',
  '${dailyWaterUnits} وحدة', '${Math.floor(waterDays)} يوم',
  '${HUNGER_AVG_SCORE_THRESHOLD} نقطة',
];
ok('food face counted', needles.every((n) => !src.includes(n)),
  needles.filter((n) => src.includes(n)).join(' | '));
ok('food face uses helpers',
  ['unitsOrFractionCountAr(', 'typesAfterMinCountAr(',
   'typesCountAr(', 'pointsCountAr(', 'daysCountAr(',
  ].every((n) => src.includes(n)));

let game = createFreshGameState(1_700_000_000_000, 1_700_000_000_000,
  undefined, true, undefined, true);
for (let i = 0; i < 60; i++) {
  game = gameReducer(game, { type: 'TICK' } as never);
}
ok('60 ticks sound',
  Number.isFinite(game.gold) && game.population > 0,
  `gold=${game.gold} pop=${game.population}`);

console.log(`\n${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
