// V3.927 — clothing monthly-only purchase + household food limits.
// Claims checked by execution: (1) clothing is bought only in monthly
// processing (no instant button/reservation/guaranteed date) and wear
// accrues only to the worn outfit; (2) a family's food pantry is never
// raided to feed another family. Disproven as face defects: both faces
// already declare these limits literally, line by line. No economy
// numbers changed.
import { readFileSync } from 'node:fs';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { processDayRolloverPeople } from '../src/game/people';
import { ageWardrobeOneMonth, makePurchasedOutfit } from '../src/game/wardrobe';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const wordCount = (line: string) =>
  line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

ok(Number(GAME_VERSION.replace('V3.', '')) >= 927, `version at least V3.927 (${GAME_VERSION})`);

// Execution 1: wear accrues only to the worn outfit, spare untouched.
const worn = { ...makePurchasedOutfit(1, 1, 100, 1), wear: 10 };
const spare = { ...makePurchasedOutfit(1, 2, 100, 1), wear: 10 };
const aged = ageWardrobeOneMonth({ outfits: [worn, spare], current: 0, shoes: null });
ok(aged.outfits[0].wear === 35, 'worn outfit wears +25 in a month', aged.outfits);
ok(aged.outfits[1].wear === 10, 'wardrobe spare does not wear', aged.outfits);

// Execution 1b: clothing spending runs only from monthly processing.
const monthly = readFileSync('src/game/monthlyProcessor.ts', 'utf8');
ok(monthly.includes('runCitizenSpending({'), 'clothing purchase runs in monthly processing');
for (const file of ['src/components/Inspector.tsx', 'src/components/CitizenCard.tsx']) {
  const src = readFileSync(file, 'utf8');
  ok(!src.includes('runCitizenSpending'), `${file} has no instant clothing purchase call`);
}

// Execution 2: rich household pantry is not raided for a poor family.
const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const base = (fresh as never as { citizens: Record<string, unknown>[] }).citizens;
const rich = { ...base[0], householdId: 9001, foodPantry: { bread: 10 } };
const poor = { ...base[1], householdId: 9002, foodPantry: {} };
const day = processDayRolloverPeople(
  [], {} as never, 2, 50, 1, 0, [rich, poor] as never, 1,
);
const after = day.citizens as unknown as { foodPantry?: Record<string, number> }[];
ok(after[0].foodPantry?.bread === 9, 'rich family eats only its own 1 unit', after);
ok(!after[1].foodPantry?.bread, 'poor family gets nothing from rich pantry', after);

// Face: both limits declared literally, every line under 12 words.
const clothing = citizenClothingPurchaseWearView(fresh as never);
for (const line of [
  'الشراء شهريًا، بلا زر فوري',
  'المخزون ممكن يخلص، بلا تاريخ مضمون',
  'اللي بالخزانة مش بيهتري',
]) ok(clothing.linesAr.includes(line), `clothing face declares: ${line}`, clothing.linesAr);
ok(clothing.linesAr.some((l) => l.includes('شهريًا للابسه بس')),
  'clothing face declares wear only for the wearer', clothing.linesAr);
ok(clothing.linesAr.every((l) => wordCount(l) < 12),
  'all clothing face lines under 12 words',
  clothing.linesAr.filter((l) => wordCount(l) >= 12));

const food = citizenFoodNeedVarietyEffectView(fresh as never);
ok(
  food.linesAr.includes('مخزون أسرة تانية مش بيتحسب لها') ||
    food.linesAr.includes('كل أسرة من مخزونها هي بس'),
  'food face declares each family eats only its own stock', food.linesAr,
);
ok(food.linesAr.every((l) => wordCount(l) < 12),
  'all food face lines under 12 words',
  food.linesAr.filter((l) => wordCount(l) >= 12));

// Rendered line-by-line in their homes, not assembled into one block.
ok(readFileSync('src/components/Inspector.tsx', 'utf8')
  .includes('clothingPurchaseView.linesAr.map'),
  'Inspector renders clothing lines individually');
ok(readFileSync('src/components/HudDetailsPanel.tsx', 'utf8')
  .includes('citizenFood.linesAr.map'),
  'HudDetailsPanel renders food lines individually');

if (failures) { console.error(`v3927: ${failures} failure(s)`); process.exit(1); }
console.log('v3927: all ok');
