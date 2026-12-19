// V3.341 — citizen clothing purchase/wear/wear-out honesty: one
// live view over the same state the citizen card and the clothing
// shop panel read, costed with the monthly pass's own gates (age
// 15+, no wearable worn, household food, live price + 10-gold and
// wage reserve, staffed non-degraded stocked shop). Declared: no
// instant buy or reservation, id-order serving with no promised
// date, whole price to owner/treasury with palace zero, own-shop
// purchase moves no money, wear ages only what is worn, a wearable
// wardrobe outfit is not put on automatically, and a full wardrobe
// sheds worn-out or else the oldest even if wearable. Defect
// fixed: an empty shop's warning claimed all citizens could not
// buy / were barefoot kingdom-wide. No numbers changed.
import { readFileSync } from 'node:fs';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createEmptyChainState, normalizeStore } from '../src/game/chains';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { derivedClothingPrice, derivedShoesPrice } from '../src/game/pricing';
import { makeSlotKey } from '../src/game/production';
import { createSeededRng } from '../src/game/rng';
import { retailSellerShare, runCitizenSpending } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  ageWardrobeOneMonth,
  CLOTHING_BUY_RESERVE,
  CLOTHING_PURCHASE_RULES_AR,
  currentOutfit,
  currentShoes,
  MAX_OUTFITS_PER_CITIZEN,
  OUTFIT_WEAR_PER_MONTH,
  SHOES_WEAR_PER_MONTH,
  WEAR_MAX,
} from '../src/game/wardrobe';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.341 (${GAME_VERSION})`);
ok(CLOTHING_BUY_RESERVE === 10 && OUTFIT_WEAR_PER_MONTH === 25
  && SHOES_WEAR_PER_MONTH === 25 && WEAR_MAX === 100
  && MAX_OUTFITS_PER_CITIZEN === 4 && retailSellerShare(123) === 123,
  'clothing numbers unchanged, seller keeps the whole price');

const T = Date.UTC(2026, 11, 15, 12);
const MONTH = 100;
const outfit = (wear: number, boughtMonth = 1) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth });

// ── Live counts, shops, prices and this citizen's own costing ─────
const base = createFreshGameState(T, 11, createSeededRng(11));
const prices = createInitialPrices();
const outfitPrice = derivedClothingPrice(prices);
const shoesPrice = derivedShoesPrice(prices);
const mkCitizen = (
  id: number, age: number, wardrobe: Citizen['wardrobe'],
  wealth = 0, wageSilver = 0,
): Citizen => ({
  ...base.citizens[0], id, birthMonth: MONTH - age, householdId: id,
  wealth, wageSilver, wardrobe,
});
// Citizen 2 owes a wage reserve of 5 (3 filled + 2 unpaid), so his
// required reserve is 15 gold; his purse is 1 silver short of the
// outfit price above that reserve.
const purse2 = outfitPrice + 15 * 100 - 1;
const citizens = [
  mkCitizen(1, 30, {
    outfits: [outfit(25)], current: 0,
    shoes: { band: 0, wear: 50, boughtMonth: 1 },
  }),
  mkCitizen(2, 25, {
    outfits: [outfit(0)], current: -1, shoes: null,
  }, Math.floor(purse2 / 100), purse2 % 100),
  mkCitizen(3, 12, { outfits: [], current: -1, shoes: null }),
  mkCitizen(4, 40, {
    outfits: [outfit(100)], current: 0,
    shoes: { band: 1, wear: 100, boughtMonth: 1 },
  }),
];
const cubes = base.cubes.map((c) => ({
  ...c, themeId: null, secondThemeId: null, degraded: false,
  privateOwnerId: null,
}));
const playerCubes = cubes.filter((c) => c.owner === 'player');
const [sellingCube, degradedCube, unstaffedCube] = playerCubes;
sellingCube.themeId = 'clothing_shop';
sellingCube.privateOwnerId = 1;
degradedCube.themeId = 'clothing_shop';
degradedCube.degraded = true;
unstaffedCube.themeId = 'clothing_shop';
const sellingKey = makeSlotKey(sellingCube.id, 0);
const chains = createEmptyChainState();
chains.stores[sellingKey] = normalizeStore({ clothes: 5, shoes: 4 });
chains.stores[makeSlotKey(degradedCube.id, 0)] =
  normalizeStore({ clothes: 9, shoes: 9 });
chains.stores[makeSlotKey(unstaffedCube.id, 0)] =
  normalizeStore({ clothes: 7, shoes: 7 });
chains.jobs = [
  { toKey: sellingKey, resource: 'clothes', amount: 2 },
  { toKey: sellingKey, resource: 'shoes', amount: 1 },
] as typeof chains.jobs;
chains.totals.clothesSoldToCitizens = 11;
chains.totals.shoesSoldToCitizens = 13;
const state: GameState = {
  ...base, cubes, citizens, chains, prices,
  population: citizens.length, totalMonths: MONTH,
  privateAds: [{
    ownerId: 2, wage: 3, filledBy: 1, unpaidWage: 2,
  } as GameState['privateAds'][number]],
};
const view = citizenClothingPurchaseWearView(state, {
  citizenId: 2, cubeId: sellingCube.id, slot: 0,
  staffedSlots: new Set([sellingKey]),
});
ok(view.titleAr === 'ملابس المواطن — شراء ولبس واهتراء'
  && view.citizenCount === 4 && view.wearingOutfitCount === 1
  && view.wearingShoesCount === 1 && view.barefootCount === 3
  && view.adultCount === 3 && view.needingOutfitCount === 1
  && view.needingShoesCount === 2,
  'live counts: worn, barefoot, adults and needing (child excluded)');
ok(view.clothingShopCount === 3 && view.sellingShopCount === 1
  && view.sellingClothesStock === 5 && view.sellingShoesStock === 4
  && view.sellingInboundClothes === 2 && view.sellingInboundShoes === 1
  && view.outfitPriceSilver === outfitPrice
  && view.shoesPriceSilver === shoesPrice
  && view.soldOutfitsKingdom === 11 && view.soldShoesKingdom === 13
  && view.thisShopSelling === true && view.thisShopClothes === 5
  && view.thisShopShoes === 4 && view.thisShopOwnerIsCitizen === true,
  'only staffed non-degraded kingdom shop sells; degraded/unstaffed stock excluded');
ok(view.citizenAge === 25 && view.citizenPurseSilver === purse2
  && view.citizenWageReserveGold === 5
  && view.citizenRequiredReserveGold === 15
  && view.citizenNeedsOutfit === false && view.citizenNeedsShoes === true
  && view.citizenOutfitShortfallSilver === 1,
  'citizen costed live: wage reserve added, spare means no outfit need, shortfall still costed');
ok(view.linesAr.length === 6
  && view.linesAr[0].includes('بلا طقم صالح في خزانته يلبسه في معالجة الشهر قبل الشراء')
  && view.linesAr[1].includes('مش على الرف ومش بيتباع')
  && view.linesAr[1].includes('المحل ده مشغّل ببائع')
  && view.linesAr[2].includes('مفيش زر شراء فوري ولا حجز')
  && view.linesAr[2].includes('يقدر يشتري طقم وحذاء في نفس الشهر')
  && view.linesAr[2].includes('مفيش تاريخ مضمون')
  && view.linesAr[3].includes('قصر الشعب صفر')
  && view.linesAr[3].includes('لو اشترى من محله هو مفيش فلوس بتتحرك')
  && view.linesAr[3].includes('رقم المملكة مش محل واحد')
  && view.linesAr[4].includes('للابسه بس')
  && view.linesAr[4].includes('الشراء ما بيحصلش وفيه طقم صالح')
  && view.linesAr[5].includes('عنده طقم صالح في خزانته هيلبسه في معالجة الشهر قبل أي شراء')
  && view.linesAr[5].includes('مش وعد شراء'),
  'lines declare gates, money, wear and wardrobe limits');
const degradedView = citizenClothingPurchaseWearView(state, {
  cubeId: degradedCube.id, slot: 0, staffedSlots: new Set([sellingKey]),
});
ok(degradedView.thisShopSelling === false
  && degradedView.linesAr[1].includes('مش بيبيع دلوقتي (متدهور'),
  'degraded shop named not selling with its reason');
// V3.1060: a staffed shop with zero stock stays in the selling
// count by design (it is open and staffed); the purchase pass
// still sells nothing from it (engine check below).
const zeroChains = { ...chains, stores: { ...chains.stores,
  [sellingKey]: normalizeStore({ clothes: 0, shoes: 0 }) } };
const zeroView = citizenClothingPurchaseWearView(
  { ...state, chains: zeroChains },
  { cubeId: sellingCube.id, slot: 0, staffedSlots: new Set([sellingKey]) });
ok(zeroView.sellingShopCount === 1 && zeroView.sellingClothesStock === 0
  && zeroView.sellingShoesStock === 0 && zeroView.thisShopSelling === true
  && zeroView.thisShopClothes === 0 && zeroView.thisShopShoes === 0,
  'staffed zero-stock shop stays in selling count with zero stock');
ok(CLOTHING_PURCHASE_RULES_AR.includes('يقدر المواطن من 15 سنة يشتري الاتنين في نفس الشهر')
  && CLOTHING_PURCHASE_RULES_AR.includes('احتياطي 10 ذهب')
  && CLOTHING_PURCHASE_RULES_AR.includes('قصر الشعب صفر')
  && CLOTHING_PURCHASE_RULES_AR.includes('للابسه بس'),
  'purchase rules declare both-in-one-month, reserve, palace zero, worn-only wear');

// ── Engine: wear to 100 and replacement in the same monthly pass ──
const MONTH2 = 5;
const buildRun = (opts: {
  stock: number; ownerId: number | null;
  wardrobe: Citizen['wardrobe'];
}) => {
  const fresh = createFreshGameState(31);
  const shopCube = fresh.cubes.find((c) => c.owner === 'player')!;
  const runCubes = fresh.cubes.map((c) => c.id === shopCube.id
    ? { ...c, themeId: 'clothing_shop' as const, secondThemeId: null,
        degraded: false, privateOwnerId: opts.ownerId }
    : { ...c, themeId: null, secondThemeId: null });
  const shopKey = makeSlotKey(shopCube.id, 0);
  const runCitizens = fresh.citizens.map((c) => ({ ...c, wealth: 0, wageSilver: 0 }));
  const buyer: Citizen = {
    ...runCitizens[0], birthMonth: MONTH2 - 30, wealth: 100,
    wageSilver: 0, wardrobe: opts.wardrobe,
  };
  runCitizens[0] = buyer;
  const runChains = createEmptyChainState();
  runChains.stores[shopKey] =
    normalizeStore({ clothes: opts.stock, shoes: opts.stock });
  let seed = 1234567;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const res = runCitizenSpending({
    cubes: runCubes,
    warehouse: { ...fresh.warehouse, crops: 0, bread: 0, lamb: 0, beef: 0, fish: 0 },
    prices, citizens: runCitizens, population: runCitizens.length,
    gold: fresh.gold, citizenWealth: 100,
    palaceOfPeople: { gold: 0, heldEstates: 0 },
    totalMonths: MONTH2, lastSpentMonth: null,
    staffedSlots: new Set([shopKey]), chains: runChains, rng,
  });
  return { res, buyerId: buyer.id, shopKey };
};
const purseOf = (c?: Citizen) => (c?.wealth ?? 0) * 100 + (c?.wageSilver ?? 0);

const wornWardrobe: Citizen['wardrobe'] = {
  outfits: [outfit(75)], current: 0,
  shoes: { band: 0, wear: 75, boughtMonth: 1 },
};
const royal = buildRun({ stock: 3, ownerId: null, wardrobe: wornWardrobe });
const royalEmpty = buildRun({ stock: 0, ownerId: null, wardrobe: wornWardrobe });
const royalBuyer = royal.res.citizens?.find((c) => c.id === royal.buyerId);
const royalEmptyBuyer =
  royalEmpty.res.citizens?.find((c) => c.id === royalEmpty.buyerId);
ok(Boolean(royalBuyer && currentOutfit(royalBuyer)?.wear === 0
  && currentShoes(royalBuyer)?.wear === 0)
  && royal.res.chains?.stores[royal.shopKey]?.clothes === 2
  && royal.res.chains?.stores[royal.shopKey]?.shoes === 2
  && royal.res.chains?.totals.clothesSoldToCitizens === 1
  && royal.res.chains?.totals.shoesSoldToCitizens === 1,
  'engine: outfit+shoes age to 100 and both replaced same month, stock -1 each');
ok(purseOf(royalEmptyBuyer) - purseOf(royalBuyer) === outfitPrice + shoesPrice
  && royal.res.palaceOfPeople.gold === royalEmpty.res.palaceOfPeople.gold,
  'engine: buyer pays both live prices exactly, palace gets zero from the sale');
ok(Boolean(royalEmptyBuyer && !currentOutfit(royalEmptyBuyer)
  && !currentShoes(royalEmptyBuyer)),
  'engine: empty shelf creates no outfit or shoes');
ok(royalEmpty.res.chains?.stores[royalEmpty.shopKey]?.clothes === 0
  && royalEmpty.res.chains?.stores[royalEmpty.shopKey]?.shoes === 0
  && royalEmpty.res.chains?.totals.clothesSoldToCitizens === 0
  && royalEmpty.res.chains?.totals.shoesSoldToCitizens === 0,
  'engine: staffed zero-stock shop sells nothing');

// Own shop: stock falls and he wears it, but no money moves.
const own = buildRun({
  stock: 3, ownerId: royal.buyerId,
  wardrobe: { outfits: [], current: -1, shoes: null },
});
const ownEmpty = buildRun({
  stock: 0, ownerId: royal.buyerId,
  wardrobe: { outfits: [], current: -1, shoes: null },
});
const ownBuyer = own.res.citizens?.find((c) => c.id === own.buyerId);
const ownEmptyBuyer = ownEmpty.res.citizens?.find((c) => c.id === ownEmpty.buyerId);
ok(Boolean(ownBuyer && currentOutfit(ownBuyer) && currentShoes(ownBuyer))
  && own.res.chains?.stores[own.shopKey]?.clothes === 2
  && purseOf(ownBuyer) === purseOf(ownEmptyBuyer),
  'engine: buying from own shop wears it, stock falls, purse unmoved');

// Full wardrobe of wearable outfits, none worn (V3.353): the
// least-worn spare is put on and nothing is bought or shed.
const full = buildRun({
  stock: 3, ownerId: null,
  wardrobe: {
    outfits: [outfit(0, 1), outfit(25, 2), outfit(50, 3), outfit(75, 4)],
    current: -1, shoes: { band: 0, wear: 0, boughtMonth: 1 },
  },
});
const fullBuyer = full.res.citizens?.find((c) => c.id === full.buyerId);
ok(fullBuyer?.wardrobe?.outfits.length === MAX_OUTFITS_PER_CITIZEN
  && fullBuyer.wardrobe.outfits.some((o) => o.boughtMonth === 1)
  && currentOutfit(fullBuyer)?.boughtMonth === 1
  && full.res.chains?.totals.clothesSoldToCitizens === 0,
  'engine: full wearable wardrobe rewears the spare, buys nothing');
const aged = ageWardrobeOneMonth({
  outfits: [outfit(0), outfit(75)], current: 1,
  shoes: { band: 0, wear: 75, boughtMonth: 1 },
});
ok(aged.outfits[0].wear === 0 && aged.outfits[1].wear === 100
  && aged.shoes?.wear === 100,
  'wear ages only the worn outfit and the shoes');

// ── Wiring: citizen card and clothing shop read the one view ─────
const card = readFileSync('src/components/CitizenCard.tsx', 'utf8');
const inspector = readFileSync('src/components/Inspector.tsx', 'utf8');
ok(card.includes('citizenClothingPurchaseWearView(state, {')
  && card.includes('citizenId: registryCitizen.id')
  && card.includes('clothingPurchaseView.titleAr')
  && inspector.includes('citizenClothingPurchaseWearView(gameState, { cubeId: cube.id, slot })')
  && inspector.includes('clothingPurchaseView.linesAr.map'),
  'citizen card and clothing shop read the one clothing view');
ok(inspector.includes('المحل ده مفيهوش أحذية على الرف')
  && inspector.includes('المحل ده مفيهوش ملابس على الرف')
  && !inspector.includes('المواطنون حفاة لحد ما توصل')
  && !inspector.includes('المواطنون مش هيقدروا يشتروا لحد ما توصل'),
  'empty-shop warnings scoped to this shop, not the kingdom');
const spending = readFileSync('src/game/spending.ts', 'utf8');
ok(spending.includes('if (currentOutfit(citizen)) continue')
  && spending.includes('if (currentShoes(citizen)) continue')
  && spending.includes('store.clothes -= 1')
  && spending.includes('store.shoes -= 1')
  && spending.includes('else outfits.shift()'),
  'engine gates, stock decrement and wardrobe shed remain source of truth');

// One minute of real ticks: invariant holds, view stays truthful.
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
const simView = citizenClothingPurchaseWearView(sim, {
  citizenId: sim.citizens[0]?.id,
});
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold} lines=${simView.linesAr.length}`);
ok(sim.population === sim.citizens.length
  && simView.linesAr.length === 6
  && simView.titleAr === 'ملابس المواطن — شراء ولبس واهتراء'
  && simView.citizenCount === sim.citizens.length,
  '60 ticks keep population === citizens and view truthful');

console.log(`v3341-citizen-clothing-purchase-wear ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
