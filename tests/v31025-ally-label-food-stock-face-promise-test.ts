// V3.1025 — alliance/clothing + citizen-food face promises
// re-verified by execution. Embassies are bilateral only (no
// collective political alliance or shared defence), clothing
// purchase is monthly with no instant button and wear accrues
// only to the worn item (wardrobe spare does not wear), and a
// rich family's pantry is never raided for a poor family; no
// individual meal record or calories are promised. Face
// defects fixed: the open material-request row and the
// material-routes line still named a collective «طلب تحالف»
// although the channel is one bilateral ally; the supply
// rescue reason named «إنقاذ تحالف» although the counterparty
// is a citizen inside the kingdom; the non-operating food
// branch showed warehouse days with no family-stock limit
// beside it; the market scarcity line said bare «المخزون»
// readable as family food stock. Wording only, no economy
// numbers changed, no Firebase publishing.
import { embassyAllianceView } from '../src/net/worldEmbassies';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { ageWardrobeOneMonth } from '../src/game/wardrobe';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { processDayRolloverPeople } from '../src/game/people';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { CitizenWardrobe, GameState } from '../src/game/types';
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const src = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const fresh = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);

// Execution: embassies bilateral only, declared inside panel.
const view = embassyAllianceView([], null);
check('embassy declares no collective alliance or shared defence',
  view.doesNotWorkAr.includes('تحالف جماعي سياسي أو دفاع مشترك'));

// Execution: clothing wear only on the worn item.
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });
const aged = ageWardrobeOneMonth({
  outfits: [outfit(10), outfit(25)], current: 1,
  shoes: { band: 0, wear: 50, boughtMonth: 1 },
} as CitizenWardrobe);
check('worn outfit and shoes age, wardrobe spare does not',
  aged.outfits[1].wear === 50 && aged.shoes?.wear === 75 &&
  aged.outfits[0].wear === 10);
const clothing = citizenClothingPurchaseWearView(fresh as never);
check('clothing declares monthly, no instant, stored does not wear',
  clothing.linesAr.includes('الشراء شهريًا، بلا زر فوري') &&
  clothing.linesAr.includes('اللي بالخزانة مش بيهتري'));

// Execution: rich pantry never raided for a poor family.
const base = (fresh as never as { citizens: Record<string, unknown>[] }).citizens;
const rich = { ...base[0], householdId: 9001, foodPantry: { bread: 10 } };
const poor = { ...base[1], householdId: 9002, foodPantry: {} };
const day = processDayRolloverPeople(
  [], {} as never, 2, 50, 1, 0, [rich, poor] as never, 1);
const after = day.citizens as unknown as { foodPantry?: Record<string, number> }[];
check('rich family eats only its own stock', after[0].foodPantry?.bread === 9);
check('poor family gets nothing from rich pantry', !after[1].foodPantry?.bread);
const operating = {
  ...fresh, warehouse: { ...fresh.warehouse, bread: 50 },
} as GameState;
const food = citizenFoodNeedVarietyEffectView(operating as never);
check('food face declares no individual meal record, no calories',
  food.linesAr.some((l) => l.includes('مش سجل وجبة أكلها بنفسه')) &&
  !food.linesAr.some((l) => l.includes('سعرات')));
check('food face declares other family stock not counted',
  food.linesAr.includes('مخزون أسرة تانية مش بيتحسب لها'));

// Face defects: collective-alliance naming -> bilateral ally.
const card = src('src/components/MaterialRequirementsCard.tsx');
check('open request row names ally, not collective alliance',
  card.includes("'طلب حليف مسجل'") && !card.includes('طلب تحالف مسجل'));
const materials = src('src/game/materialRequirements.ts');
check('material routes line names ally request',
  materials.includes('طلب سوق بضمان، طلب حليف مسجل.') &&
  !materials.includes('طلب تحالف مسجل'));
const supply = src('src/game/supplyContracts.ts');
check('supply rescue reason names hunger, not alliance',
  supply.includes('`إنقاذ جوع: غذاء غير ملبّى') &&
  !supply.includes('`إنقاذ تحالف: غذاء غير ملبّى'));

// Face defects: food-stock limits beside the numbers.
const needs = src('src/game/needs.ts');
check('both warehouse-days branches declare family-stock limit',
  needs.split('مخزون البيوت مش محسوب هنا').length - 1 >= 2,
  `found ${needs.split('مخزون البيوت مش محسوب هنا').length - 1}`);
const strings = src('src/game/strings.ts');
check('market scarcity line names market stock',
  strings.includes('مخزون السوق يكفي ${coverDays} يوم بس') &&
  !strings.includes('قليل: المخزون يكفي'));

// Every fixed face line under 12 words.
const fixedLines = [
  'طلب حليف مسجل',
  'طلب سوق بضمان، طلب حليف مسجل.',
  'إنقاذ جوع: غذاء غير ملبّى',
  'مخزون البيوت مش محسوب هنا لأنه لكل أسرة لوحدها.',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1025', ver >= 1025, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
