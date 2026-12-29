// V3.972 — embassy/clothing face promises verified by
// execution. Embassies are bilateral only: no collective
// political alliance or shared defence exists, and the face
// declares it. Yet two alert routes promised «شركاء وحلفاء من
// الخارج» / «طلب مساعدة من الحلفاء» although pressing only
// opens the embassies panel — no help is requested or
// guaranteed. Clothing purchase is monthly processing with
// conditions and no instant button; wear accrues only to the
// worn outfit/shoes, never to what sits in the wardrobe. Yet
// the citizen-card shoes line promised «يشتري غيره من محل
// مخزّن» with no monthly/conditions qualifier.
// No economy change, no Firebase publishing.
import { embassyAllianceView } from '../src/net/worldEmbassies';
import { alertRoutes } from '../src/game/buildingAlerts';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { ageWardrobeOneMonth, citizenClothingView } from '../src/game/wardrobe';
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
const fresh = createFreshGameState(
  1_700_000_000_000, 1_700_000_000_000, undefined, true, undefined, true);

// Embassy: bilateral only, declared; no collective promise.
const view = embassyAllianceView([], null);
check('embassy declares no collective alliance or shared defence',
  view.doesNotWorkAr.includes('تحالف جماعي سياسي أو دفاع مشترك') &&
  segmentsUnder12(view.doesNotWorkAr), view.doesNotWorkAr);

// Face defect 1: alert embassy routes must not promise partners
// or ally help; pressing only opens the panel.
for (const kind of ['land_request', 'project_waiting'] as const) {
  const routes = alertRoutes({ kind } as never, 2, false);
  const embassy = routes.find((r) => r.id === 'embassy');
  check(`${kind} embassy route stands`, !!embassy);
  check(`${kind} embassy hint promises no ally help`,
    !!embassy &&
    !embassy.hintAr.includes('شركاء وحلفاء') &&
    !embassy.hintAr.includes('طلب مساعدة من الحلفاء') &&
    embassy.hintAr.includes('بيفتح السفارات بس') &&
    embassy.hintAr.includes('من غير مساعدة مضمونة'),
    embassy?.hintAr ?? 'no route');
  check(`${kind} embassy hint segments under 12 words`,
    !!embassy && segmentsUnder12(embassy.hintAr), embassy?.hintAr ?? '');
}

// Clothing wear by execution: only the worn outfit and worn
// shoes age; the wardrobe spare does not.
const outfit = (wear: number) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth: 1 });
const aged = ageWardrobeOneMonth({
  outfits: [outfit(10), outfit(25)], current: 1,
  shoes: { band: 0, wear: 50, boughtMonth: 1 },
} as CitizenWardrobe);
check('worn outfit ages one month', aged.outfits[1].wear === 50,
  String(aged.outfits[1].wear));
check('wardrobe spare does not age', aged.outfits[0].wear === 10,
  String(aged.outfits[0].wear));
check('worn shoes age one month', aged.shoes?.wear === 75,
  String(aged.shoes?.wear));
const storedOnly = ageWardrobeOneMonth({
  outfits: [outfit(10)], current: -1, shoes: null,
} as CitizenWardrobe);
check('unworn stored outfit does not age',
  storedOnly.outfits[0].wear === 10, String(storedOnly.outfits[0].wear));

// Clothing face declares monthly, no instant button, stored
// items do not wear.
const clothing = citizenClothingPurchaseWearView(fresh as never);
check('clothing declares monthly, no instant button',
  clothing.linesAr.includes('الشراء شهريًا، بلا زر فوري'));
check('clothing declares stored items do not wear',
  clothing.linesAr.includes('اللي بالخزانة مش بيهتري'));

// Face defect 2: citizen-card shoes line must carry the
// monthly/conditions qualifier, not a bare purchase promise.
const wornOutShoes = citizenClothingView({
  id: 7,
  wardrobe: {
    outfits: [], current: -1,
    shoes: { band: 0, wear: 100, boughtMonth: 1 },
  } as CitizenWardrobe,
} as Citizen);
check('worn-out shoes line declares monthly conditional purchase',
  wornOutShoes.shoesAr.includes('الشراء شهريًا بشروطه، من محل مخزّن') &&
  !wornOutShoes.shoesAr.includes('يشتري غيره من محل مخزّن'),
  wornOutShoes.shoesAr);
const neverBoughtShoes = citizenClothingView({
  id: 8,
  wardrobe: { outfits: [], current: -1, shoes: null } as CitizenWardrobe,
} as Citizen);
check('never-bought shoes line declares monthly conditional purchase',
  neverBoughtShoes.shoesAr.includes('الشراء شهريًا بشروطه، من محل مخزّن') &&
  !neverBoughtShoes.shoesAr.includes('\nيشتري من محل مخزّن'),
  neverBoughtShoes.shoesAr);
check('shoes lines segments under 12 words',
  segmentsUnder12(wornOutShoes.shoesAr) &&
  segmentsUnder12(neverBoughtShoes.shoesAr),
  `${wornOutShoes.shoesAr} | ${neverBoughtShoes.shoesAr}`);

check('version at least V3.972', Number(GAME_VERSION.replace('V3.', '')) >= 972, GAME_VERSION);

console.log(`\nv3972: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
