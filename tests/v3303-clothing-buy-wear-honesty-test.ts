// V3.303 — clothing buy/wear/consume honesty: bought-and-worn,
// bought-but-worn-out, owned-but-not-currently-worn, and never bought
// are separate states. Purchase rules are shown from one view; no
// numbers or purchase logic changed.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, CitizenWardrobe } from '../src/game/types';
import {
  ageWardrobeOneMonth,
  citizenClothingView,
  CLOTHING_BUY_RESERVE,
  CLOTHING_PURCHASE_RULES_AR,
  MAX_OUTFITS_PER_CITIZEN,
  OUTFIT_WEAR_PER_MONTH,
  SHOES_WEAR_PER_MONTH,
  WEAR_MAX,
} from '../src/game/wardrobe';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : (fail++, console.log('FAIL', n)); };
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.303 (${GAME_VERSION})`);

const citizen = (wardrobe?: CitizenWardrobe): Citizen =>
  ({ id: 7, wardrobe } as Citizen);
const outfit = (wear: number) => ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });

const wearing = citizenClothingView(citizen({
  outfits: [outfit(100), outfit(25)], current: 1,
  shoes: { band: 0, wear: 75, boughtMonth: 1 },
}));
ok(wearing.wearingOwnedOutfit && wearing.wearingShoes
  && wearing.ownedOutfitCount === 2 && wearing.wornOutOutfitCount === 1
  && wearing.wearableOutfitCount === 1,
  'counts separate owned, worn-out and wearable outfits');
ok(wearing.outfitAr.includes('لابس طقم مشترى')
  && wearing.outfitAr.includes('اهتراء 25%')
  && wearing.outfitAr.includes('يهتري بعد 3 أشهر')
  && wearing.outfitAr.includes('منها 1 مهتري'),
  'worn outfit names purchase, wear, remaining months and worn-out count');
ok(wearing.shoesAr.includes('لابس حذاء مشترى')
  && wearing.shoesAr.includes('اهتراء 75%')
  && wearing.shoesAr.includes('يهتري بعد 1 شهر لبس'),
  'worn shoes name purchase, wear and remaining month');

const wornOut = citizenClothingView(citizen({
  outfits: [outfit(100)], current: 0,
  shoes: { band: 1, wear: 100, boughtMonth: 2 },
}));
ok(!wornOut.wearingOwnedOutfit && !wornOut.wearingShoes
  && wornOut.outfitAr.includes('أطقمه المشتراة اهترت')
  && !wornOut.outfitAr.includes('لم يشترِ ملابس بعد'),
  'worn-out outfit is not misreported as never bought');
ok(wornOut.shoesAr.includes('حذاؤه المشترى اهترى')
  && wornOut.shoesAr.includes('حافي دلوقتي')
  && !wornOut.shoesAr.includes('لم يشترِ حذاءً'),
  'worn-out shoes are not misreported as never bought');

const notCurrent = citizenClothingView(citizen({
  outfits: [outfit(0)], current: -1, shoes: null,
}));
ok(notCurrent.wearableOutfitCount === 1
  && notCurrent.outfitAr.includes('خزانته فيها صالح')
  && notCurrent.outfitAr.includes('هيلبسه شهريًا قبل أي شراء'),
  'owned-but-not-current outfit is named honestly');

const never = citizenClothingView(citizen());
ok(never.outfitAr.includes('لم يشترِ ملابس بعد')
  && never.outfitAr.includes('لبس عمل وثروة')
  && never.shoesAr.includes('لم يشترِ حذاءً'),
  'never-bought state and default dress are named honestly');

ok(CLOTHING_PURCHASE_RULES_AR.includes('الشراء شهريًا')
  && CLOTHING_PURCHASE_RULES_AR.includes('من 15 سنة')
  && CLOTHING_PURCHASE_RULES_AR.includes('أسرته مش ناقصها أكل')
  && CLOTHING_PURCHASE_RULES_AR.includes('بسعر بورصة يوم الشراء')
  && CLOTHING_PURCHASE_RULES_AR.includes('احتياطي 10 ذهب')
  && CLOTHING_PURCHASE_RULES_AR.includes('محل مشغّل بمخزون')
  && CLOTHING_PURCHASE_RULES_AR.includes('المخزون ينقص ويلبس فورًا')
  && CLOTHING_PURCHASE_RULES_AR.includes('اهتراء 25% شهريًا')
  && CLOTHING_PURCHASE_RULES_AR.includes('يعيش 4 شهور لبس'),
  'purchase rules name month, age, food, price, reserve, shop, stock and wear');

ok(CLOTHING_BUY_RESERVE === 10 && OUTFIT_WEAR_PER_MONTH === 25
  && SHOES_WEAR_PER_MONTH === 25 && WEAR_MAX === 100
  && MAX_OUTFITS_PER_CITIZEN === 4,
  'clothing numbers unchanged');
const aged = ageWardrobeOneMonth({
  outfits: [outfit(0), outfit(50)], current: 1,
  shoes: { band: 0, wear: 75, boughtMonth: 1 },
});
ok(aged.outfits[0].wear === 0 && aged.outfits[1].wear === 75
  && aged.shoes?.wear === 100,
  'monthly wear ages only the worn outfit and the shoes');

const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
ok(card.includes('citizenClothingView(registryCitizen)')
  && card.includes('wardrobeView.outfitAr')
  && card.includes('wardrobeView.shoesAr')
  && card.includes('CLOTHING_PURCHASE_RULES_AR')
  && !card.includes('لم يشترِ ملابس بعد — يرتدي ما يناسب عمله'),
  'citizen card reads the one honest clothing view');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok(inspector.includes('CLOTHING_PURCHASE_RULES_AR')
  && inspector.includes('اتباع في المملكة كلها: {clothingShopStatus.soldToCitizens}')
  && inspector.includes('اتباع في المملكة كلها: {clothingShopStatus.shoesSoldToCitizens}'),
  'clothing shop shows rules and kingdom-wide sales honestly');
const spending = readFileSync('src/game/spending.ts', 'utf8');
ok(spending.includes('ageYears(citizen, currentMonth) < 15')
  && spending.includes('if (currentOutfit(citizen)) continue')
  && spending.includes('if (currentShoes(citizen)) continue')
  && spending.includes('store.clothes -= 1')
  && spending.includes('store.shoes -= 1'),
  'engine purchase gates and stock decrement remain the source of truth');

console.log(`v3303-clothing-buy-wear-honesty ${pass}/${pass + fail}`);
if (fail) process.exit(1);
