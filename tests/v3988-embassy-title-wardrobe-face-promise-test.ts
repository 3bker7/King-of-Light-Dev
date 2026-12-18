// V3.988 — embassy/clothing face promises re-verified by
// execution. Embassies are bilateral only: no collective
// political alliance or shared defence exists, and the panel
// declares it inside — yet the panel title, its sign-in line
// and the search label all promised «السفارات والتحالفات»
// (alliances to manage) with no bilateral qualifier.
// Clothing purchase is monthly with conditions and no instant
// button; wear accrues only to the worn outfit/shoes, never
// to what sits in the wardrobe — yet the wardrobe chain card
// promised «تبلى فيرجع يشتري» with no monthly or worn-only
// qualifier beside it.
// No economy change, no Firebase publishing.
import { embassyAllianceView } from '../src/net/worldEmbassies';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { ageWardrobeOneMonth } from '../src/game/wardrobe';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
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

// Embassy: bilateral only, declared inside the panel.
const view = embassyAllianceView([], null);
check('embassy declares no collective alliance or shared defence',
  view.doesNotWorkAr.includes('تحالف جماعي سياسي أو دفاع مشترك') &&
  segmentsUnder12(view.doesNotWorkAr), view.doesNotWorkAr);

// Face defect 1: panel title / sign-in line / search label must
// name bilateral embassies, not alliances to manage.
const overlay = readFileSync(
  new URL('../src/components/EmbassyOverlay.tsx', import.meta.url), 'utf8');
check('embassy panel title names bilateral embassies',
  overlay.includes('>السفارات الثنائية</h2>') &&
  overlay.includes('aria-label="السفارات الثنائية"') &&
  !overlay.includes('السفارات والتحالفات'),
  'EmbassyOverlay title');
check('embassy sign-in line names bilateral embassies',
  overlay.includes('لإدارة السفارات الثنائية') &&
  !overlay.includes('لإدارة السفارات والتحالفات'),
  'EmbassyOverlay sign-in line');
const search = readFileSync(
  new URL('../src/game/globalSearch.ts', import.meta.url), 'utf8');
check('search label names bilateral embassies, keys keep old words',
  search.includes("labelAr: 'السفارات الثنائية'") &&
  !search.includes("labelAr: 'السفارات والتحالفات'") &&
  search.includes('تحالفات حلفاء'),
  'globalSearch embassies label');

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

// Face defect 2: wardrobe chain card must declare monthly
// purchase and worn-only wear beside its benefit line.
const wardrobeCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'wardrobe');
check('wardrobe card stands', !!wardrobeCard);
check('wardrobe card declares monthly purchase',
  !!wardrobeCard && wardrobeCard.benefitAr.includes('شهريًا') &&
  !wardrobeCard.benefitAr.includes('تبلى فيرجع يشتري'),
  wardrobeCard?.benefitAr ?? 'no card');
check('wardrobe card declares worn-only wear',
  !!wardrobeCard && wardrobeCard.benefitAr.includes('للابسه بس') &&
  wardrobeCard.benefitAr.includes('اللي بالخزانة مش بيهتري'),
  wardrobeCard?.benefitAr ?? 'no card');
check('wardrobe card segments under 12 words',
  !!wardrobeCard && segmentsUnder12(wardrobeCard.benefitAr),
  wardrobeCard?.benefitAr ?? '');

// Version stamp for this slice.
const ver = /^V3\.(\d+)$/.exec(GAME_VERSION);
check('version at least V3.988', !!ver && Number(ver[1]) >= 988, GAME_VERSION);

console.log(`\n${pass} pass, ${fail} fail`);
if (fail > 0) process.exit(1);
