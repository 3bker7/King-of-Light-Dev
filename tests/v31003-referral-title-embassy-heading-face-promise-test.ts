// V3.1003 — investment/referral and embassy/clothing face
// promises re-verified by execution. Citizen-investment
// financing covers the land+project deficit only; reserve and
// working capital are never financed, and its face declares
// it. Referral gate is closed: no link for guest or signed-in
// — yet the settings card title promised «رابط دعوة وجائزة
// للطرفين» (a link and a prize for both) with no closed
// qualifier in the title itself. Embassies are bilateral
// only: no collective political alliance or shared defence —
// yet the rules notice heading promised «أثر التحالف»
// (alliance effect). Clothing purchase is monthly with no
// instant button; wear accrues only to the worn outfit/shoes,
// never to what sits in the wardrobe, and its face declares
// it. No economy change, no Firebase publishing.
import { investmentFundingView } from '../src/game/investmentFinance';
import { referralView, REFERRAL_RULES_PUBLISHED } from '../src/game/referral';
import { embassyAllianceView } from '../src/net/worldEmbassies';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { ageWardrobeOneMonth } from '../src/game/wardrobe';
import { createFreshGameState } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import type { CitizenWardrobe } from '../src/game/types';
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const check = (name: string, cond: boolean, detail = '') => {
  cond ? pass++ : fail++;
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : ` ${detail}`}`);
};
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
const segmentsUnder12 = (s: string) =>
  s.split('\n').every((seg) => words(seg) < 12);
const fresh = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);

// Investment: financing capped at land+project deficit by
// execution, even when the ask covers reserve + working capital.
const fund = investmentFundingView({
  landPrice: 100, projectCost: 200, workingCapitalGold: 90,
  reserveGold: 60, planTotal: 450, selfContribution: 0, grantAsk: 450,
} as never);
check('financing is land+project deficit only',
  (fund as any).financingGold === 300, String((fund as any).financingGold));

// Referral: gate closed by execution, no link either way.
check('referral gate closed', REFERRAL_RULES_PUBLISHED === false);
const guest = referralView({ signedIn: false, citizens: 36 });
const signed = referralView({
  signedIn: true, ownUid: 'u1', origin: 'https://x', citizens: 36,
});
check('no link for guest or signed-in while closed',
  guest.link === null && signed.link === null);
check('referral face declares closed, nothing registered now',
  guest.linesAr.includes('الرابط غير مفتوح: القواعد تنتظر النشر.') &&
  guest.linesAr.includes('لا رابط يُرسل ولا دعوة تُسجل الآن.'));

// Face defect 1: the card title itself must declare the gate
// is not open yet, not promise a link and a prize now.
check('referral title declares not open yet while closed',
  guest.titleAr.includes('لسه مش مفتوحة') &&
  !guest.titleAr.includes('رابط دعوة وجائزة للطرفين') &&
  segmentsUnder12(guest.titleAr), guest.titleAr);
const published = referralView({
  signedIn: true, ownUid: 'u1', origin: 'https://x', citizens: 36,
  rulesPublished: true,
} as never);
check('referral title keeps link promise only when published',
  published.titleAr.includes('رابط دعوة وجائزة للطرفين') &&
  published.link !== null, published.titleAr);

// Embassy: bilateral only, declared inside the panel.
const view = embassyAllianceView([], null);
check('embassy declares no collective alliance or shared defence',
  view.doesNotWorkAr.includes('تحالف جماعي سياسي أو دفاع مشترك') &&
  segmentsUnder12(view.doesNotWorkAr), view.doesNotWorkAr);

// Face defect 2: the rules notice heading must name the
// bilateral embassy, not an alliance effect.
const overlay = readFileSync(
  new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');
check('embassy rules heading names bilateral embassy',
  overlay.includes('أثر السفارة الثنائية وقواعدها') &&
  !overlay.includes('أثر التحالف وقواعد السفارات'),
  'EmbassyOverlay rules heading');
const search = readFileSync(
  new URL('../src/game/globalSearch.ts', import.meta.url), 'utf8');
check('search keys carry new heading, keep old words',
  search.includes('أثر السفارة الثنائية وقواعدها') &&
  search.includes('تحالفات حلفاء'),
  'globalSearch embassies keys');

// Clothing wear by execution: only worn outfit/shoes age.
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });
const aged = ageWardrobeOneMonth({
  outfits: [outfit(10), outfit(25)], current: 1,
  shoes: { band: 0, wear: 50, boughtMonth: 1 },
} as CitizenWardrobe);
check('worn outfit and shoes age, wardrobe spare does not',
  aged.outfits[1].wear === 50 && aged.shoes?.wear === 75 &&
  aged.outfits[0].wear === 10,
  `${aged.outfits[0].wear}/${aged.outfits[1].wear}/${aged.shoes?.wear}`);
const clothing = citizenClothingPurchaseWearView(fresh as never);
check('clothing declares monthly, no instant, stored does not wear',
  clothing.linesAr.includes('الشراء شهريًا، بلا زر فوري') &&
  clothing.linesAr.includes('اللي بالخزانة مش بيهتري'));

const num = Number(GAME_VERSION.replace('V3.', ''));
check('version at least V3.1003', num >= 1003, GAME_VERSION);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
