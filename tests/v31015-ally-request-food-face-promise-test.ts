// V3.1015 — alliance/clothing + citizen-food face promises
// re-verified by execution. Embassies are bilateral only (no
// collective political alliance or shared defence), clothing
// purchase is monthly with no instant button and wear accrues
// only to the worn item, and a rich family's pantry is never
// raided for a poor family. But several faces still named a
// collective «التحالف» (inspector button, material card,
// market discount, alert hint, request messages, embassy
// fee/privilege title) although the only real channel is a
// request to one bilateral ally. No economy change, no
// Firebase publishing.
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
const inspector = src('src/components/Inspector.tsx');
check('inspector button names ally request / bilateral embassies',
  inspector.includes("'طلب من حليفك' : 'السفارات الثنائية'") &&
  !inspector.includes("'طلب من التحالف' : 'التحالف والسفارات'"));
const card = src('src/components/MaterialRequirementsCard.tsx');
check('material card names ally request',
  card.includes('طلب من حليفك') && !card.includes('طلب من التحالف') &&
  card.includes('طلب الحليف يفتح من المستوى 2'));
const market = src('src/components/MarketOverlay.tsx');
check('market discount names the ally',
  market.includes('بعد خصم الحليف:') && !market.includes('بعد خصم التحالف:'));
const alerts = src('src/game/buildingAlerts.ts');
check('alert hint names ally request, no alliance promise',
  alerts.includes('طلب الحليف عند حليفك') &&
  !alerts.includes('طلب التحالف عند حليفك') &&
  !alerts.includes('التحالف يفتح السفارات فقط'));
const requests = src('src/game/materialRequests.ts');
check('request message names ally request',
  requests.includes('اتسجل طلب الحليف') &&
  !requests.includes('اتسجل طلب التحالف'));
const requirements = src('src/game/materialRequirements.ts');
check('requirements line names ally request',
  requirements.includes('طلب الحليف مسجل، مستني الحليف') &&
  !requirements.includes('طلب التحالف مسجل'));
const embassies = src('src/net/worldEmbassies.ts');
check('embassy fee title names bilateral embassy',
  embassies.includes("titleAr: 'السفارة الثنائية — طلب ورسم وامتياز'") &&
  !embassies.includes("titleAr: 'السفارة والتحالف — طلب ورسم وامتياز'"));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.1015', !!ver && Number(ver[1]) >= 1015, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
