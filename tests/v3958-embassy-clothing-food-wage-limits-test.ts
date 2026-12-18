// V3.958 — embassy/clothing + food/wage claims verified by
// execution: embassy is bilateral only with no collective
// alliance declared; clothing purchase is monthly with no
// instant button declared; food is household-stock only with
// no calorie/meal-record promise; saving is a protected
// reserve inside own wealth, no separate bank account.
// Face defects: (1) the live-embassy price/fee line assembled
// a 13+ word visual block; (2) CitizenCard rendered the
// wardrobe outfit/shoes lines without whitespace-pre-line,
// swallowing their explicit breaks. No economy change.
import { readFileSync } from 'node:fs';
import { embassyAllianceView } from '../src/net/worldEmbassies';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { citizenClothingView } from '../src/game/wardrobe';
import { citizenFoodNeedVarietyEffectView } from '../src/game/needs';
import { citizenWageAmbitionView } from '../src/game/payroll';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { Citizen, CitizenWardrobe } from '../src/game/types';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);

const T0 = 1_700_000_000_000;
const fresh = createFreshGameState(T0, T0, undefined, true, undefined, true);

// Embassy: bilateral only, no collective alliance promised.
const view = embassyAllianceView([], null);
check('embassy declares no collective alliance',
  view.doesNotWorkAr.includes('تحالف جماعي سياسي أو دفاع مشترك') &&
  segmentsUnder12(view.doesNotWorkAr), view.doesNotWorkAr);
const overlay = readFileSync('src/components/EmbassyOverlay.tsx', 'utf8');
check('no collective-alliance promise on embassy face',
  !overlay.includes('تحالف جماعي شغال') &&
  !overlay.includes('دفاع مشترك شغال'));
// Face defect 1: live price/fee facts each own visual block.
check('embassy price and fee are separate blocks',
  overlay.includes('className="block">\n                        مقابل التخصيص والاستضافة:') &&
  overlay.includes('className="block">'),
  'price/fee assembled in one visual block');

// Clothing: monthly, no instant button; wardrobe lines carry
// explicit breaks that must survive rendering.
const clothing = citizenClothingPurchaseWearView(fresh as never);
check('clothing declares monthly, no instant button',
  clothing.linesAr.includes('الشراء شهريًا، بلا زر فوري'));
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });
const wearing = citizenClothingView({
  id: 7,
  wardrobe: {
    outfits: [outfit(100), outfit(25)], current: 1,
    shoes: { band: 0, wear: 75, boughtMonth: 1 },
  } as CitizenWardrobe,
} as Citizen);
check('outfit line segments under 12 words',
  segmentsUnder12(wearing.outfitAr), wearing.outfitAr);
check('outfit line assembled reaches 12 words',
  words(wearing.outfitAr) >= 12, wearing.outfitAr);
check('shoes line segments under 12 words',
  segmentsUnder12(wearing.shoesAr), wearing.shoesAr);
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
// Face defect 2: outfit/shoes breaks preserved where rendered.
check('outfit line breaks preserved in render',
  /whitespace-pre-line">\s*\{wardrobeView\.outfitAr\}/.test(card),
  'outfitAr rendered without whitespace-pre-line');
check('shoes line breaks preserved in render',
  /whitespace-pre-line">\s*\{wardrobeView\.shoesAr\}/.test(card),
  'shoesAr rendered without whitespace-pre-line');

// Food: household stock only, no meal record / calories.
const food = citizenFoodNeedVarietyEffectView(fresh as never);
check('food declares household stock only',
  food.linesAr.includes('مخزون أسرة تانية مش بيتحسب لها') &&
  food.linesAr.includes('مش سجل وجبة أكلها بنفسه'),
  food.linesAr.join(' | '));
check('no calories promise on food face',
  !food.linesAr.some((l) => l.includes('سعرات')));

// Wages/saving: protected reserve inside own wealth.
const citizen = (fresh as never as { citizens: Citizen[] }).citizens[0];
const wage = citizenWageAmbitionView(citizen, fresh as never);
check('wage lines segments under 12 words',
  wage.linesAr.every((l) => segmentsUnder12(l)),
  wage.linesAr.join(' | '));
check('no separate bank account promise',
  !wage.linesAr.some((l) => l.includes('حساب بنكي مستقل') &&
    !l.includes('مش حساب بنكي مستقل')));

const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.958', !!ver && Number(ver[1]) >= 958, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
