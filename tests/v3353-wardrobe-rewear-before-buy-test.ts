// V3.353 — wardrobe rewear before buy (proven by execution).
// Defect: a citizen whose worn outfit reached 100% in the monthly
// pass bought and paid for a brand-new outfit while a wearable
// spare sat in his wardrobe; with an empty shelf the spare stayed
// unworn. Fix: after monthly wear, before any purchase, he puts on
// the least-worn wearable spare (oldest breaks ties); no price,
// wear rate or wardrobe capacity changed.
import { readFileSync } from 'node:fs';
import { citizenClothingPurchaseWearView } from '../src/game/clothingView';
import { createEmptyChainState, normalizeStore } from '../src/game/chains';
import { createInitialPrices } from '../src/game/constants';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { derivedClothingPrice } from '../src/game/pricing';
import { makeSlotKey } from '../src/game/production';
import { createSeededRng } from '../src/game/rng';
import { runCitizenSpending } from '../src/game/spending';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  citizenClothingView,
  CLOTHING_PURCHASE_RULES_AR,
  currentOutfit,
  rewearWardrobeOutfit,
  wearableWardrobeOutfitIndex,
} from '../src/game/wardrobe';
import type { Citizen, GameState } from '../src/game/types';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string, d = '') => {
  c ? pass++ : (fail++, console.log('FAIL', n, d));
};
ok(/^V3\.\d+$/.test(GAME_VERSION), `version stamped V3.353 (${GAME_VERSION})`);

const outfit = (wear: number, boughtMonth = 1) =>
  ({ palette: 0, style: 0, band: 0 as const, wear, boughtMonth });

// Unit: least-worn wearable wins, oldest breaks ties, worn current stays.
ok(wearableWardrobeOutfitIndex({
  outfits: [outfit(50, 1), outfit(25, 3), outfit(25, 2), outfit(100, 1)],
  current: 3, shoes: null,
}) === 2, 'least-worn wearable spare, oldest breaks the tie');
const reworn = rewearWardrobeOutfit({
  outfits: [outfit(0, 1), outfit(100, 2)], current: 1, shoes: null,
});
ok(reworn.current === 0 && reworn.outfits[0].wear === 0,
  'worn-out current replaced by spare with no wear change');
const stillWearing = { outfits: [outfit(0, 1), outfit(50, 2)], current: 1, shoes: null };
ok(rewearWardrobeOutfit(stillWearing) === stillWearing,
  'wearable current outfit is never swapped');
ok(rewearWardrobeOutfit({ outfits: [outfit(100)], current: 0, shoes: null }).current === 0,
  'no wearable spare: nothing invented');

// Engine: same scenario that proved the defect.
const prices = createInitialPrices();
const outfitPrice = derivedClothingPrice(prices);
const MONTH = 5;
const buildRun = (stock: number, wardrobe: Citizen['wardrobe']) => {
  const fresh = createFreshGameState(31);
  const shopCube = fresh.cubes.find((c) => c.owner === 'player')!;
  const cubes = fresh.cubes.map((c) => c.id === shopCube.id
    ? { ...c, themeId: 'clothing_shop' as const, secondThemeId: null,
        degraded: false, privateOwnerId: null }
    : { ...c, themeId: null, secondThemeId: null });
  const shopKey = makeSlotKey(shopCube.id, 0);
  const citizens = fresh.citizens.map((c) => ({ ...c, wealth: 0, wageSilver: 0 }));
  citizens[0] = {
    ...citizens[0], birthMonth: MONTH - 30, wealth: 100, wageSilver: 0, wardrobe,
  };
  const chains = createEmptyChainState();
  chains.stores[shopKey] = normalizeStore({ clothes: stock, shoes: 0 });
  let seed = 1234567;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const res = runCitizenSpending({
    cubes, warehouse: { ...fresh.warehouse, crops: 0, bread: 0, lamb: 0, beef: 0, fish: 0 },
    prices, citizens, population: citizens.length,
    gold: fresh.gold, citizenWealth: 100,
    palaceOfPeople: { gold: 0, heldEstates: 0 },
    totalMonths: MONTH, lastSpentMonth: null,
    staffedSlots: new Set([shopKey]), chains, rng,
  });
  return { res, buyerId: citizens[0].id, shopKey };
};
const purseOf = (c?: Citizen) => (c?.wealth ?? 0) * 100 + (c?.wageSilver ?? 0);
// Worn outfit ages 75 -> 100 this pass; spare wear 0 sits in wardrobe.
const spareWardrobe: Citizen['wardrobe'] = {
  outfits: [outfit(0, 1), outfit(75, 2)], current: 1,
  shoes: { band: 0, wear: 0, boughtMonth: 1 },
};
const stocked = buildRun(3, JSON.parse(JSON.stringify(spareWardrobe)));
const empty = buildRun(0, JSON.parse(JSON.stringify(spareWardrobe)));
const stockedBuyer = stocked.res.citizens?.find((c) => c.id === stocked.buyerId);
const emptyBuyer = empty.res.citizens?.find((c) => c.id === empty.buyerId);
ok(Boolean(stockedBuyer && currentOutfit(stockedBuyer)?.boughtMonth === 1
  && currentOutfit(stockedBuyer)?.wear === 0)
  && stocked.res.chains?.stores[stocked.shopKey]?.clothes === 3
  && stocked.res.chains?.totals.clothesSoldToCitizens === 0,
  'engine: spare worn, shelf untouched, no sale recorded');
ok(purseOf(stockedBuyer) === purseOf(emptyBuyer),
  `engine: no payment while a wearable spare exists (price would be ${outfitPrice})`);
ok(Boolean(emptyBuyer && currentOutfit(emptyBuyer)?.boughtMonth === 1),
  'engine: empty shelf still wears the spare');
// No spare: purchase still happens exactly as before.
const noSpare = buildRun(3, {
  outfits: [outfit(75, 2)], current: 0,
  shoes: { band: 0, wear: 0, boughtMonth: 1 },
});
const noSpareBuyer = noSpare.res.citizens?.find((c) => c.id === noSpare.buyerId);
ok(Boolean(noSpareBuyer && currentOutfit(noSpareBuyer)?.wear === 0
  && currentOutfit(noSpareBuyer)?.boughtMonth === MONTH)
  && noSpare.res.chains?.stores[noSpare.shopKey]?.clothes === 2
  && purseOf(emptyBuyer) - purseOf(noSpareBuyer) === outfitPrice,
  'engine: without a spare the new outfit is bought at the live price');

// View: spare owner is not counted as needing, texts match the engine.
const T = Date.UTC(2026, 11, 15, 12);
const base = createFreshGameState(T, 11, createSeededRng(11));
const spareCitizen: Citizen = {
  ...base.citizens[0], id: 1, birthMonth: 100 - 30, householdId: 1,
  wealth: 100, wageSilver: 0,
  wardrobe: { outfits: [outfit(0, 1), outfit(100, 2)], current: 1, shoes: null },
};
const state: GameState = {
  ...base, citizens: [spareCitizen], population: 1, totalMonths: 100, prices,
};
const view = citizenClothingPurchaseWearView(state, { citizenId: 1 });
ok(view.needingOutfitCount === 0 && view.citizenNeedsOutfit === false
  && view.linesAr[0].includes('بلا طقم صالح في خزانته')
  && view.linesAr[5].includes('هيلبسه في معالجة الشهر قبل أي شراء')
  && view.linesAr[4].includes('الشراء ما بيحصلش وفيه طقم صالح'),
  'view: spare owner not needing, rewear declared');
const cardView = citizenClothingView(spareCitizen);
ok(cardView.outfitAr.includes('هيلبس الصالح من خزانته قبل أي شراء جديد')
  && CLOTHING_PURCHASE_RULES_AR.includes('مفيش طقم صالح في خزانته يلبسه الأول'),
  'citizen card and purchase rules declare rewear before buy');
const spending = readFileSync('src/game/spending.ts', 'utf8');
ok(spending.includes('rewearWardrobeOutfit(ageWardrobeOneMonth(c.wardrobe))'),
  'monthly pass rewears after wear, before purchase');

// One minute of real ticks.
let sim: GameState = createFreshGameState(T, 11, createSeededRng(11));
for (let i = 0; i < 60; i += 1) sim = gameReducer(sim, { type: 'TICK' });
console.log(`sim pop=${sim.population} citizens=${sim.citizens.length} satisfaction=${sim.satisfaction} gold=${sim.gold}`);
ok(sim.population === sim.citizens.length, '60 ticks keep population === citizens');

console.log(`v3353-wardrobe-rewear-before-buy ${pass}/${pass + fail}`);
if (fail > 0) process.exit(1);
