// V3.1037 — alliance/clothing + citizen-food face promises
// re-verified by execution. Embassies are bilateral only (no
// collective alliance or shared defence), clothing purchase is
// monthly with no instant button and wear accrues only to the
// worn item, and a rich family's pantry is never raided for a
// poor family; no individual meal record or calories promised.
// Face defects fixed: the alliance challenge card title still
// ordered «انضم لتحالف» although no collective-alliance record
// exists and progress is not counted from bilateral embassies;
// the monthly-rewards alliance line was a bare equation with no
// confirmation limit beside it. Wording only, no economy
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

// Face defects: alliance goal must not promise a joinable
// collective alliance that does not exist.
const goals = src('src/game/openGoals.ts');
check('alliance card title declares not counted yet',
  goals.includes("'تحالف أكثر من 3 — لسه مش محسوب'") &&
  !goals.includes('انضم لتحالف فيه أكثر من 3 لاعبين'));
check('alliance rewards line names confirmation limit',
  goals.includes("'تحالف أكثر من 3: 3 ماس عند تأكيده.'") &&
  !goals.includes("'تحالف أكثر من 3 مرة = 3 ماس.'"));

const fixedLines = [
  'تحالف أكثر من 3 — لسه مش محسوب',
  'تحالف أكثر من 3: 3 ماس عند تأكيده.',
];
check('fixed face lines under 12 words',
  fixedLines.every((l) => words(l) < 12));

const ver = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1037', ver >= 1037, GAME_VERSION);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
