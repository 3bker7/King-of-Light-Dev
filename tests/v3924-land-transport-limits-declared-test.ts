// V3.924 — land and transport limits declared on the face.
// Claims checked by execution: (1) no free sale/rent of the king's
// land, purchase is adjacent-only and the money settles into the
// People's Palace with no named seller; (2) no independent shipping
// company, transport is internal by citizen carriers. Both faces
// already declare this; the real defect was WarehouseShopCard
// rendering warehouse/shop lines without whitespace-pre-line, so
// explicit line breaks collapsed into assembled lines over the
// under-12-words law. No economy numbers changed.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { landOwnershipPricePurchaseView } from '../src/game/landView';
import { isPurchasableNeutralCube } from '../src/game/production';
import { warehouseShopShipmentCapacityTransportView } from '../src/game/warehouseShopView';
import { GAME_VERSION } from '../src/game/updateGuard';

let failures = 0;
function ok(cond: boolean, label: string, extra?: unknown): void {
  if (cond) console.log(`  ok — ${label}`);
  else { failures++; console.error(`  FAIL — ${label}`, extra ?? ''); }
}
const visualCounts = (blocks: string[]) => blocks.flatMap((block) =>
  block.split('\n').map((line) => line.trim()).filter(Boolean)
    .map((line) => line.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length));

ok(Number(GAME_VERSION.replace('V3.', '')) >= 924, `version at least V3.924 (${GAME_VERSION})`);

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);
const plain = fresh.cubes.find(
  (c) => isPurchasableNeutralCube(fresh.cubes, c) && !c.naturalFeature && !c.isRocky
)!;
const far = fresh.cubes.find(
  (c) => c.owner === 'neutral' && !c.isVillage &&
    !isPurchasableNeutralCube(fresh.cubes, c)
)!;
ok(Boolean(plain) && Boolean(far), 'adjacent and non-adjacent neutral plots exist');

// Execution: adjacent purchase pays the People's Palace exactly;
// non-adjacent purchase is refused with no deduction.
const price = landOwnershipPricePurchaseView(fresh, plain.id).purchasePrice;
const bought = gameReducer(fresh, { type: 'BUY_CUBE', cubeId: plain.id });
ok(bought.cubes[plain.id].owner === 'player' &&
  bought.gold === fresh.gold - price &&
  bought.palaceOfPeople.gold === fresh.palaceOfPeople.gold + price,
  'adjacent purchase settles into People\'s Palace, no seller',
  { price, gold: bought.gold, palace: bought.palaceOfPeople.gold });
const refusedFar = gameReducer(fresh, { type: 'BUY_CUBE', cubeId: far.id });
ok(refusedFar.cubes[far.id].owner === 'neutral' &&
  refusedFar.gold === fresh.gold &&
  refusedFar.palaceOfPeople.gold === fresh.palaceOfPeople.gold,
  'non-adjacent purchase refused, nothing deducted');

// Face: land view declares adjacency, palace settlement, no named
// seller, and no selling your land to a market nor renting it out.
const landText = landOwnershipPricePurchaseView(fresh, plain.id).linesAr.join('\n');
ok(landText.includes('ملاصقة لأرضك وقابلة للشراء'),
  'face: adjacency declared');
ok(landText.includes('والفلوس بتروح لقصر الشعب'),
  'face: money to People\'s Palace declared');
ok(landText.includes('مفيش بائع مسمى'), 'face: no named seller declared');
ok(landText.includes('ومفيش بيع أرضك لسوق') &&
  landText.includes('ولا تأجير أرض لحد'),
  'face: no land sale to a market, no rent declared');
const farText = landOwnershipPricePurchaseView(fresh, far.id).linesAr.join('\n');
ok(farText.includes('مش ملاصقة لأرضك'),
  'face: non-adjacent refusal reason declared');
ok(visualCounts(landOwnershipPricePurchaseView(fresh, plain.id).linesAr)
  .every((n) => n < 12), 'land visual lines under 12 words',
  visualCounts(landOwnershipPricePurchaseView(fresh, plain.id).linesAr));

// Face: warehouse/shop view declares citizen carriers and no
// independent shipping company; every visual line under 12 words.
const shop = fresh.cubes.find((c) => c.themeId === 'shop')!;
const shopView = warehouseShopShipmentCapacityTransportView(fresh, shop.id, 0);
const shopText = shopView.linesAr.join('\n');
ok(shopText.includes('الحمّال مواطن حقيقي محجوز للرحلة'),
  'face: citizen carrier declared');
ok(shopText.includes('ومفيش شركة شحن مستقلة في اللعبة دلوقتي'),
  'face: no independent shipping company declared');
ok(visualCounts(shopView.linesAr).every((n) => n < 12),
  'warehouse/shop visual lines under 12 words', visualCounts(shopView.linesAr));

// Defect: the card must preserve the explicit line breaks, or the
// segments collapse into assembled lines over the word law.
const housePanels = readFileSync(
  new URL('../src/components/HousePanels.tsx', import.meta.url), 'utf8');
ok(/view\.linesAr\.map\(\(line\) => \(\s*<div key=\{line\} className="whitespace-pre-line">/.test(housePanels),
  'warehouse/shop card preserves line breaks (whitespace-pre-line)');
const inspector = readFileSync(
  new URL('../src/components/Inspector.tsx', import.meta.url), 'utf8');
ok(inspector.includes('landView.linesAr.map') &&
  inspector.includes('className="whitespace-pre-line">{line}'),
  'land card renders lines with preserved breaks');

if (failures > 0) {
  console.error(`v3924: ${failures} failure(s)`);
  process.exit(1);
}
console.log('v3924: all ok');
