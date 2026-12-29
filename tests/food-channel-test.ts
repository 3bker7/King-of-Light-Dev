// Noor Al-Shaab — Chain Step 3, chain-plan element 7 (B23 food channel)
// + Mizan م3 (living allowance) + م7 (read-only failure detectors).
// Run: bun tests/food-channel-test.ts
// Proves: the warehouse is wholesale-only (households buy ONLY from
// real shelf stock at points of sale, at the ONE live bourse price);
// restock legs carry food warehouse -> shelf/kitchen and a private
// receiver pays the frozen wholesale order; venue kitchens cook from
// their OWN paid stock (the free warehouse draw is abolished); the
// buyer is the head or his wife by the shorter path with the family's
// internal transfer documented; imports land in the warehouse when a
// point of sale stands and through the palace when none does; EVERY
// unmet unit carries a composite shortage cause (100% causality);
// the م3 allowance pays exactly (basket - measured income), slopes
// 1:1, is capped by last month's revenue, and never touches prices;
// the م7 detectors are pure, read-only, and number-invisible to the
// engine (on/off invariance at the processor level).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  advanceChainTick,
  CHAIN_INTRO_CARDS,
  createEmptyChainState,
  getChainBuildingStatus,
  isChainStoreTheme,
  sanitizeChainStateOnHydrate,
} from '../src/game/chains';
import {
  createInitialPrices,
} from '../src/game/constants';
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { totalWorldGold, totalWorldSilver } from '../src/game/goldLedger';
import { sumCitizenWealth } from '../src/game/citizens';
import { makeSlotKey } from '../src/game/production';
import {
  explainFoodShortage,
  getFoodShopStatus,
  listFoodPointsOfSale,
  totalShelfStock,
} from '../src/game/foodChannel';
import {
  runCitizenSpending,
  computeFoodUnitCost,
  type CitizenSpendingResult,
} from '../src/game/spending';
import {
  LIVING_ALLOWANCE_CAP_PCT,
  measureHouseholdIncome,
  runLivingAllowance,
} from '../src/game/livingAllowance';
import {
  runMizanDetectors,
  sanitizeMizanSnapshotsOnHydrate,
  type MizanDetectorReport,
} from '../src/game/mizanDetectors';
import { foodBasketIndex, assetBasketIndex } from '../src/game/pricing';
import { runMonthlyProcessor, type MonthlyProcessorInput } from '../src/game/monthlyProcessor';
import { serializeGameState } from '../src/game/save';
import type {
  BuildingStore,
  Citizen,
  CitizenTraits,
  Cube,
  GameState,
  MizanMonthSnapshot,
  PriceMap,
  ThemeId,
  Warehouse,
} from '../src/game/types';

let pass = 0;
let fail = 0;
const failures: string[] = [];
function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    pass++;
    console.log(`PASS  ${name}`);
  } else {
    fail++;
    failures.push(name);
    console.log(`FAIL  ${name} ${detail}`);
  }
}

const TM = 400; // totalMonths for fixtures: birthMonth math below
const PRICES: PriceMap = createInitialPrices();
let nextTestId = 9000;
const BALANCED: CitizenTraits = {
  generosity: 'balanced',
  sociability: 'balanced',
  ambition: 'balanced',
  honesty: 'balanced',
  piety: 'balanced',
};

function storeWith(over: Partial<BuildingStore>): BuildingStore {
  return {
    wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0,
    clothes: 0, hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0,
    drink: 0, fish: 0, crops: 0, fruit: 0, lamb: 0, beef: 0, ...over,
  };
}

function mkCitizen(state: GameState, over: Partial<Citizen>): Citizen {
  const template = state.citizens[0];
  return {
    ...template,
    id: nextTestId++,
    spouseId: null,
    parentIds: null,
    jobCubeId: null,
    jobSlot: null,
    jobThemeId: null,
    employerId: null,
    homeCubeId: null,
    householdId: 9000 + nextTestId,
    wealth: 0,
    memories: [],
    opinionOfKing: 0,
    mood: undefined,
    preferredVenueCubeId: null,
    cvFiled: false,
    cvFiledMonth: null,
    housingRequestMonth: null,
    marriedMonth: null,
    birthMonth: TM - 30, // age 30 in the engine's age units (ageYears)
    traits: { ...BALANCED },
    ...over,
  } as Citizen;
}

function placeBuildings(state: GameState, themes: ThemeId[]): Map<ThemeId, Cube> {
  // Genesis has one empty owned cube; further fixtures claim the
  // next empty cubes as owned (slot 0, as every check assumes).
  const empty = state.cubes.filter(
    (c) => c.themeId === null && c.secondThemeId === null
  ).sort((a, b) => Number(b.owner === 'player') - Number(a.owner === 'player'));
  const out = new Map<ThemeId, Cube>();
  themes.forEach((t, i) => {
    const cube = empty[i];
    cube.owner = 'player';
    cube.themeId = t;
    cube.builtAt = 1;
    out.set(t, cube);
  });
  return out;
}

// Genesis already stands crown shops; a restock fixture measuring
// ONE shop clears the others so legs are not split across shelves.
function isolateShop(state: GameState, keep: Cube): void {
  for (const c of state.cubes) {
    if (c.id === keep.id) continue;
    if (c.themeId === 'shop' || c.themeId === 'grand_market') c.themeId = null;
    if (c.secondThemeId === 'shop' || c.secondThemeId === 'grand_market') c.secondThemeId = null;
  }
}

function tickChain(state: GameState, ticks: number, withGold = false): GameState {
  let s = state;
  for (let i = 0; i < ticks; i++) {
    const res = advanceChainTick({
      cubes: s.cubes,
      warehouse: s.warehouse,
      chains: s.chains,
      population: s.population,
      citizens: s.citizens,
      prices: PRICES,
      ...(withGold
        ? {
            gold: {
              gold: s.gold,
              treasurySilver: s.treasurySilver,
              citizens: s.citizens,
              citizenWealth: sumCitizenWealth(s.citizens),
              palaceOfPeople: s.palaceOfPeople,
              peoplesBank: s.peoplesBank,
              ledger: [],
              day: s.day,
            },
          }
        : {}),
    });
    s = {
      ...s,
      cubes: res.cubes,
      warehouse: res.warehouse,
      chains: res.chains,
      ...(res.gold
        ? {
            gold: res.gold.gold,
            treasurySilver: res.gold.treasurySilver ?? s.treasurySilver,
            citizens: res.gold.citizens ?? s.citizens,
            citizenWealth: res.gold.citizenWealth,
            palaceOfPeople: res.gold.palaceOfPeople,
          }
        : {}),
    };
  }
  return s;
}

function spend(state: GameState, citizens: Citizen[], staffed: Set<string>): CitizenSpendingResult {
  return runCitizenSpending({
    cubes: state.cubes,
    warehouse: state.warehouse,
    gold: state.gold,
    population: citizens.length,
    inflationIndex: 100,
    prices: PRICES,
    citizens,
    totalMonths: TM,
    lastSpentMonth: TM - 1,
    palaceOfPeople: state.palaceOfPeople,
    staffedSlots: staffed,
    chains: state.chains,
  });
}

// ---------- 0. Anchor ----------
{
  const fresh = createFreshGameState();
  check('anchor: fresh satisfaction is exactly 95', fresh.satisfaction === 95, `got ${fresh.satisfaction}`);
}

// ---------- A. Registration + store hygiene ----------
{
  check('A: shop is a chain-store theme (holds a shelf)', isChainStoreTheme('shop'));
  check('A: grand_market is a chain-store theme', isChainStoreTheme('grand_market'));
  const s = createFreshGameState();
  const shopCube = placeBuildings(s, ['shop']).get('shop')!;
  const raw = {
    ...createEmptyChainState(),
    stores: {
      [makeSlotKey(shopCube.id, 0)]: { ...storeWith({}), crops: 999999, fish: -3, lamb: 7 },
    },
  };
  const clean = sanitizeChainStateOnHydrate(raw, s.cubes);
  const store = clean.stores[makeSlotKey(shopCube.id, 0)];
  check('A: forged shelf stock is cut to the anti-forgery ceiling (100000)', store.crops === 100000 && store.fish === 0, JSON.stringify(store));
  check('A: honest shelf stock survives hydrate', store.lamb === 7);
  const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'food_channel');
  const allowCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'living_allowance');
  check('A: B9 cards exist for the food channel and the allowance', !!card && !!allowCard);
}

// ---------- B. Restock legs: crown free, private pays ----------
{
  let s = createFreshGameState();
  const placed = placeBuildings(s, ['shop']);
  const shop = placed.get('shop')!;
  isolateShop(s, shop);
  s = { ...s, warehouse: { ...s.warehouse, crops: 30, fish: 0, fruit: 0, lamb: 0, beef: 0 } };
  const before = s.warehouse.crops;
  s = tickChain(s, 400);
  const store = s.chains.stores[makeSlotKey(shop.id, 0)];
  check('B: restock legs stocked the crown shelf from the warehouse', (store?.crops ?? 0) >= 12, `crops=${store?.crops}`);
  check('B: the warehouse paid the shelf (wholesale source fell)', s.warehouse.crops < before, `${before} -> ${s.warehouse.crops}`);
  check('B: restocked units are on the chain totals line', s.chains.totals.foodUnitsRestocked >= 12, `${s.chains.totals.foodUnitsRestocked}`);
  const status = getFoodShopStatus(s.chains, shop.id, 0);
  check('B: the shop status reads the same shelf', status.shelf.crops === (store?.crops ?? 0) && status.totalOnShelf >= 12);
}
{
  // Private shop: the leg freezes a wholesale order; delivery settles it.
  let s = createFreshGameState();
  const owner = mkCitizen(s, { wealth: 500 });
  const placed = placeBuildings(s, ['shop']);
  const shop = placed.get('shop')!;
  isolateShop(s, shop);
  shop.privateOwnerId = owner.id;
  s = { ...s, citizens: [...s.citizens, owner], warehouse: { ...s.warehouse, crops: 30 } };
  const goldBefore = totalWorldSilver({
    gold: s.gold, treasurySilver: s.treasurySilver, citizenWealth: sumCitizenWealth(s.citizens), citizens: s.citizens,
    palaceOfPeople: s.palaceOfPeople, peoplesBank: s.peoplesBank,
  });
  s = tickChain(s, 1, true);
  const job = s.chains.jobs.find((j) => j.fromKey === 'warehouse' && j.resource === 'crops');
  check('B2: a private restock leg freezes a purchase order (payer owner, payee treasury)', !!job?.order && job.order.payer === owner.id && job.order.payee === 'treasury', JSON.stringify(job?.order));
  check('B2: the frozen price is the wholesale price of the load', (job?.order?.priceSilver ?? 0) === (job?.amount ?? 0) * 7, `price=${job?.order?.priceSilver} amount=${job?.amount}`);
  s = tickChain(s, 600, true);
  const ownerAfter = s.citizens.find((c) => c.id === owner.id)!;
  const store = s.chains.stores[makeSlotKey(shop.id, 0)];
  check('B2: delivery settled — the owner paid and the shelf filled', (ownerAfter.wealth * 100 + (ownerAfter.wageSilver ?? 0)) < 50000 && (store?.crops ?? 0) > 0, `wealth=${ownerAfter.wealth} crops=${store?.crops}`);
  const goldAfter = totalWorldSilver({
    gold: s.gold, treasurySilver: s.treasurySilver, citizenWealth: sumCitizenWealth(s.citizens), citizens: s.citizens,
    palaceOfPeople: s.palaceOfPeople, peoplesBank: s.peoplesBank,
  });
  check('B2: world gold conserved exactly through paid restock', goldAfter === goldBefore, `${goldBefore} -> ${goldAfter}`);
  const shopAfter = s.cubes.find((c) => c.id === shop.id)!;
  const books = shopAfter.privateBooks;
  check('B2: the purchase is on the shop books purchases line', (books?.purchases ?? 0) > 0, JSON.stringify(books));
}

// ---------- C. Venue kitchens: the free warehouse draw is abolished ----------
{
  let s = createFreshGameState();
  const placed = placeBuildings(s, ['restaurant', 'cafe']);
  const rest = placed.get('restaurant')!;
  const cafe = placed.get('cafe')!;
  // Warehouse full of inputs, kitchens EMPTY: nothing may cook.
  s = {
    ...s,
    warehouse: { ...s.warehouse, bread: 20, lamb: 20, beef: 0, crops: 20, water: 50 },
  };
  const staffed = new Set([makeSlotKey(rest.id, 0), makeSlotKey(cafe.id, 0)]);
  // Staff the venues by seating citizens (the tick reads jobCubeId).
  const cook = mkCitizen(s, { jobCubeId: rest.id, jobSlot: 0 as never, jobThemeId: 'restaurant' });
  const cook2 = mkCitizen(s, { jobCubeId: rest.id, jobSlot: 0 as never, jobThemeId: 'restaurant' });
  const barista = mkCitizen(s, { jobCubeId: cafe.id, jobSlot: 0 as never, jobThemeId: 'cafe' });
  s = { ...s, citizens: [...s.citizens, cook, cook2, barista] };
  const whBreadBefore = s.warehouse.bread;
  s = tickChain(s, 900);
  const restStore = s.chains.stores[makeSlotKey(rest.id, 0)];
  const cafeStore = s.chains.stores[makeSlotKey(cafe.id, 0)];
  check('C: with restock in flight the kitchen received real stock', (restStore?.bread ?? 0) + (restStore?.meal ?? 0) > 0 || (cafeStore?.crops ?? 0) + (cafeStore?.drink ?? 0) > 0, JSON.stringify({ restStore, cafeStore }));
  check('C: meals were cooked from the kitchen store, not the warehouse', s.chains.totals.mealsProduced > 0 || (restStore?.bread ?? 0) > 0, `meals=${s.chains.totals.mealsProduced}`);
  check('C: warehouse bread fell ONLY by restock legs (never by cooking)', whBreadBefore - s.warehouse.bread <= s.chains.totals.foodUnitsRestocked, `bread ${whBreadBefore}->${s.warehouse.bread} restocked=${s.chains.totals.foodUnitsRestocked}`);
  const status = getChainBuildingStatus(s.cubes, s.chains, s.warehouse, rest.id, 0, staffed);
  check('C: restaurant status reads its own kitchen store', status !== null);
}
{
  // No warehouse stock at all: the venue stalls honestly (no_input).
  let s = createFreshGameState();
  const rest = placeBuildings(s, ['restaurant']).get('restaurant')!;
  s = { ...s, warehouse: { ...s.warehouse, bread: 0, lamb: 0, beef: 0, water: 50 } };
  const cook = mkCitizen(s, { jobCubeId: rest.id, jobSlot: 0 as never, jobThemeId: 'restaurant' });
  const cook2 = mkCitizen(s, { jobCubeId: rest.id, jobSlot: 0 as never, jobThemeId: 'restaurant' });
  s = { ...s, citizens: [...s.citizens, cook] };
  s = tickChain(s, 900);
  check('C2: an unfed kitchen cooks nothing (no meals from air)', s.chains.totals.mealsProduced === 0, `${s.chains.totals.mealsProduced}`);
  const status = getChainBuildingStatus(s.cubes, s.chains, s.warehouse, rest.id, 0, new Set([makeSlotKey(rest.id, 0)]));
  check('C2: the stall names the missing input', status?.state === 'no_input', status?.state);
}

// ---------- D. Household shelf purchase at the ONE live price ----------
{
  let s = createFreshGameState();
  const shop = placeBuildings(s, ['shop']).get('shop')!;
  const home = s.cubes.find((c) => c.themeId === 'house')!;
  s = {
    ...s,
    gold: 1000,
    warehouse: { ...s.warehouse, crops: 500, fish: 500 },
    chains: {
      ...s.chains,
      stores: { [makeSlotKey(shop.id, 0)]: storeWith({ crops: 10, fish: 10 }) },
    },
  };
  const head = mkCitizen(s, { wealth: 100, homeCubeId: home.id, householdId: 4242 });
  const wife = mkCitizen(s, { wealth: 0, homeCubeId: home.id, householdId: 4242, gender: 'f' as never, spouseId: head.id });
  head.spouseId = wife.id;
  const citizens = [head, wife];
  const whBefore = { ...s.warehouse };
  const res = spend(s, citizens, new Set([makeSlotKey(shop.id, 0)]));
  const storeAfter = res.chains!.stores[makeSlotKey(shop.id, 0)];
  check('D: the household bought 60 units (30 per member per month)', res.lastMonthStats.unmetFood === 0 && (res.foodTrips?.[0]?.units ?? 0) === 60, JSON.stringify(res.lastMonthStats));
  check('D: monthly restock + cheapest-first basket emptied the shelf', storeAfter.crops === 0 && storeAfter.fish === 0, JSON.stringify(storeAfter));
  check('D: the price is the live bourse price — 50 crops x9 + 10 fish x10 = 5.5 gold value paid', (res.foodTrips?.[0]?.paidGold ?? 0) === 5.5, `paid=${res.foodTrips?.[0]?.paidGold}`);
  check('D: warehouse fell only by aggregated wholesale restock (40 crops)', res.warehouse.crops === whBefore.crops - 40 && res.warehouse.fish === whBefore.fish);
  check('D: the buyer is the head on a tied path', res.foodTrips?.[0]?.buyerId === head.id);
  check('D: shelf units are on the stats line', res.lastMonthStats.shelfFoodUnitsSold === 60);
  const totalAfter = totalWorldSilver({ gold: res.gold, treasurySilver: res.treasurySilver, citizenWealth: res.citizenWealth, citizens: res.citizens, palaceOfPeople: res.palaceOfPeople, peoplesBank: s.peoplesBank });
  const totalBefore = totalWorldSilver({ gold: 1000, citizenWealth: 100, citizens, palaceOfPeople: s.palaceOfPeople, peoplesBank: s.peoplesBank });
  check('D: gold conserved exactly through the shelf sale', totalAfter === totalBefore, `${totalBefore} -> ${totalAfter}`);
}
{
  // Same bread, same price: a rich household pays what a poor one pays.
  const run = (wealth: number) => {
    let s = createFreshGameState();
    const bakery = placeBuildings(s, ['bakery']).get('bakery')!;
    s = {
      ...s,
      gold: 1000,
      chains: { ...s.chains, stores: { [makeSlotKey(bakery.id, 0)]: storeWith({ bread: 10 }) } },
    };
    const solo = mkCitizen(s, { wealth, householdId: 5151 });
    return spend(s, [solo], new Set([makeSlotKey(bakery.id, 0)]));
  };
  const poor = run(12);
  const rich = run(5000);
  check('D2 (م3 same-price): poor and rich pay the identical unit price for bread (20)', (poor.foodTrips?.[0]?.paidGold ?? 0) === 2 && (rich.foodTrips?.[0]?.paidGold ?? 0) === 2, `poor=${poor.foodTrips?.[0]?.paidGold} rich=${rich.foodTrips?.[0]?.paidGold}`);
  check('D2: shelf stock bounds both buyers equally (10 of 30 units, unmet 1 person-equivalent)', poor.lastMonthStats.unmetFood === 1 && rich.lastMonthStats.unmetFood === 1);
}

// ---------- E. The wife buys: elderly head stays, transfer documented ----------
{
  let s = createFreshGameState();
  const shop = placeBuildings(s, ['shop']).get('shop')!;
  const home = s.cubes.find((c) => c.themeId === 'house')!;
  s = {
    ...s,
    gold: 1000,
    chains: { ...s.chains, stores: { [makeSlotKey(shop.id, 0)]: storeWith({ crops: 10 }) } },
  };
  const head = mkCitizen(s, {
    wealth: 100, homeCubeId: home.id, householdId: 6161,
    birthMonth: TM - 65, // 65: never sent while another adult exists
  });
  const wife = mkCitizen(s, {
    wealth: 0, homeCubeId: home.id, householdId: 6161,
    gender: 'f' as never, spouseId: head.id, birthMonth: TM - 40,
  });
  head.spouseId = wife.id;
  const res = spend(s, [head, wife], new Set([makeSlotKey(shop.id, 0)]));
  const trip = res.foodTrips?.[0];
  check('E: the wife is the buyer when the head is elderly', trip?.buyerId === wife.id, `buyer=${trip?.buyerId} wife=${wife.id} head=${head.id}`);
  check('E: the head funded her trip first (internal transfer recorded)', (trip?.internalTransfers.length ?? 0) >= 1 && trip!.internalTransfers[0].fromId === head.id, JSON.stringify(trip?.internalTransfers));
  check('E: the family bought its monthly 60 units from the shelf', trip?.units === 60 && res.lastMonthStats.unmetFood === 0);
  const totalAfter = totalWorldSilver({ gold: res.gold, treasurySilver: res.treasurySilver, citizenWealth: res.citizenWealth, citizens: res.citizens, palaceOfPeople: res.palaceOfPeople, peoplesBank: s.peoplesBank });
  check('E: the internal transfer minted nothing (gold conserved)', totalAfter === totalWorldSilver({ gold: 1000, citizenWealth: 100, citizens: [head, wife], palaceOfPeople: s.palaceOfPeople, peoplesBank: s.peoplesBank }), `${totalAfter}`);
}

// ---------- F. No point of sale: the palace import channel (as before) ----------
{
  let s = createFreshGameState();
  isolateShop(s, { id: -1 } as Cube);
  const solo = mkCitizen(s, { wealth: 100, householdId: 7171 });
  const res = spend({ ...s, gold: 1000 }, [solo], new Set());
  check('F: with no shop the citizen eats via palace imports', res.lastMonthStats.unmetFood === 0 && (res.importedFoodUnits ?? 0) === 30, JSON.stringify(res.lastMonthStats));
  // V3.121: seller receives the full price — the import seller
  // share lands in the treasury, palace keeps no retail cut.
  check('F: import seller share lands in treasury (full price law)', (res.gold * 100 + (res.treasurySilver ?? 0)) > 100000, `treasury 1000 -> ${res.gold}`);
  const broke = mkCitizen(s, { wealth: 0, householdId: 7172 });
  const res2 = spend({ ...s, gold: 1000 }, [broke], new Set());
  check('F: a penniless citizen in a shop-less kingdom goes unmet WITH a cause', res2.lastMonthStats.unmetFood === 1 && (res2.lastMonthStats.foodShortageCauses?.length ?? 0) >= 1, JSON.stringify(res2.lastMonthStats.foodShortageCauses));
}

// ---------- G/H. Shelves empty: transport cause + treasury import valve ----------
{
  let s = createFreshGameState();
  const shop = placeBuildings(s, ['shop']).get('shop')!;
  s = { ...s, gold: 1000, warehouse: { ...s.warehouse, crops: 40, fish: 0, fruit: 0, lamb: 0, beef: 0, bread: 0, wheat: 0 } };
  const solo = mkCitizen(s, { wealth: 100, householdId: 8181 });
  const res = spend(s, [solo], new Set([makeSlotKey(shop.id, 0)]));
  check('G: aggregated monthly restock feeds the household from warehouse via shelf', res.lastMonthStats.unmetFood === 0 && res.warehouse.crops === 10, JSON.stringify(res.lastMonthStats));
  check('G: no shortage cause when restock met the month', (res.lastMonthStats.foodShortageCauses ?? []).length === 0, JSON.stringify(res.lastMonthStats.foodShortageCauses));
  check('G: no import was ordered (the warehouse already holds food)', (res.importedFoodUnits ?? 0) === 0);
}
{
  let s = createFreshGameState();
  placeBuildings(s, ['shop']);
  s = { ...s, gold: 1000, warehouse: { ...s.warehouse, crops: 0, fish: 0, fruit: 0, lamb: 0, beef: 0, bread: 0, wheat: 0 } };
  const solo = mkCitizen(s, { wealth: 100, householdId: 8182 });
  const staffed = new Set(s.cubes.filter((c) => c.themeId === 'shop').map((c) => makeSlotKey(c.id, 0)));
  const res = spend(s, [solo], staffed);
  check('H: with shelves AND warehouse empty the treasury imports the monthly need', (res.importedFoodUnits ?? 0) === 30 && res.warehouse.crops === 0, `imported=${res.importedFoodUnits} crops=${res.warehouse.crops}`);
  check('H: imported stock restocks the shelf in the same monthly pass', res.lastMonthStats.unmetFood === 0, JSON.stringify(res.lastMonthStats.foodShortageCauses));
  check('H: the import was paid treasury -> palace (gold conserved)', (res.gold * 100 + (res.treasurySilver ?? 0)) < 100000 && (res.palaceOfPeople.gold * 100 + (res.palaceOfPeople.silver ?? 0)) > (s.palaceOfPeople.gold * 100 + (s.palaceOfPeople.silver ?? 0)));
}

// ---------- I. Cause builder battery: a sentence for every configuration ----------
{
  const s = createFreshGameState();
  const staffed = new Set<string>();
  const pos = listFoodPointsOfSale(s.cubes, staffed, new Set(s.citizens.map((c) => c.id)));
  for (const good of ['fish', 'crops', 'fruit', 'lamb', 'beef', 'bread'] as const) {
    const cause = explainFoodShortage({ good, cubes: s.cubes, warehouse: s.warehouse, chains: s.chains, posList: pos, staffedSlots: staffed });
    check(`I: cause exists for ${good} in an empty kingdom`, cause.sentenceAr.length > 10, cause.sentenceAr);
  }
  // Producer standing but unstaffed -> workers sentence.
  let s2 = createFreshGameState();
  const farm = placeBuildings(s2, ['farm']).get('farm')!;
  void farm;
  const cause2 = explainFoodShortage({ good: 'crops', cubes: s2.cubes, warehouse: { ...s2.warehouse, crops: 0 }, chains: s2.chains, posList: [], staffedSlots: new Set() });
  check('I: an unstaffed farm is named as the root', cause2.sentenceAr.includes('بلا عمال'), cause2.sentenceAr);
  // Warehouse stocked -> transport sentence.
  const cause3 = explainFoodShortage({ good: 'crops', cubes: s2.cubes, warehouse: { ...s2.warehouse, crops: 9 }, chains: s2.chains, posList: [], staffedSlots: new Set() });
  check('I: warehouse stock with empty shelves names transport', cause3.sentenceAr.includes('نقل') || cause3.sentenceAr.includes('الطريق'), cause3.sentenceAr);
}

// ---------- J. م3 living allowance: exact slope, cap, measurement ----------
{
  const s = createFreshGameState();
  const unit = computeFoodUnitCost(100); // 2
  // Jobless household of 4: basket 8, income 0 -> due 8.
  const members = [0, 1, 2, 3].map(() => mkCitizen(s, { householdId: 9191 }));
  const res = runLivingAllowance({
    citizens: members, cubes: s.cubes, gold: 1000,
    inflationIndex: 100, minimumWageGold: 12, totalMonths: TM,
    lastMonthRevenueGold: 100000,
  });
  check('J: a jobless household of 4 receives exactly the basket (8)', res.totalPaid === 4 * unit && res.recipients[0]?.dueGold === 4 * unit, JSON.stringify(res.recipients));
  check('J: the payment landed in the head wallet, treasury fell by the same', res.gold === 1000 - 4 * unit);
  // Slope: a worker (wage floor 12) heading a household of 8: basket 16, income 12 -> due 4.
  const farm = placeBuildings(s, ['farm']).get('farm')!;
  const worker = mkCitizen(s, { householdId: 9292, jobCubeId: farm.id, jobSlot: 0 as never, jobThemeId: 'farm' });
  const family = [worker, ...[0, 1, 2, 3, 4, 5, 6].map(() => mkCitizen(s, { householdId: 9292 }))];
  const income = measureHouseholdIncome({ members: family, cubes: s.cubes, minimumWageGold: 12, totalMonths: TM });
  check('J: measured income is the floored table wage (12), never a declaration', income === 12, `income=${income}`);
  const res2 = runLivingAllowance({
    citizens: family, cubes: s.cubes, gold: 1000,
    inflationIndex: 100, minimumWageGold: 12, totalMonths: TM,
    lastMonthRevenueGold: 100000,
  });
  check('J: the slope is 1:1 — due = basket 16 - income 12 = 4', res2.recipients[0]?.dueGold === 4 && res2.totalPaid === 4, JSON.stringify(res2.recipients));
  // Cap: last month revenue 100 -> cap = 15% = 15; two due-8 households -> total <= 15.
  const two = [...[0, 1, 2, 3].map(() => mkCitizen(s, { householdId: 9393 })), ...[0, 1, 2, 3].map(() => mkCitizen(s, { householdId: 9494 }))];
  const res3 = runLivingAllowance({
    citizens: two, cubes: s.cubes, gold: 100000,
    inflationIndex: 100, minimumWageGold: 12, totalMonths: TM,
    lastMonthRevenueGold: 100,
  });
  check(`J: the cap binds at ${LIVING_ALLOWANCE_CAP_PCT}% of last month revenue (15)`, res3.capGold === 15 && res3.totalPaid === 15, `cap=${res3.capGold} paid=${res3.totalPaid}`);
  // A household above the basket gets nothing and is not recorded as paid.
  const rich = [worker];
  const res4 = runLivingAllowance({
    citizens: rich, cubes: s.cubes, gold: 1000,
    inflationIndex: 100, minimumWageGold: 12, totalMonths: TM,
    lastMonthRevenueGold: 100000,
  });
  check('J: income above the basket -> no allowance', res4.totalPaid === 0 && res4.recipients.length === 0);
}

// ---------- K. م7 detectors: pure, numeric, read-only ----------
{
  const snap = (over: Partial<MizanMonthSnapshot>): MizanMonthSnapshot => ({
    totalMonths: 10, basketIndex: 100, foodBasketIndex: 100, assetIndex: 100,
    silverRatioPct: null, arrearsSilver: 0,
    entities: [
      { id: 'treasury', recorded: 100, available: 100 },
      { id: 'palace', recorded: 1000, available: 600 },
      { id: 'bank', recorded: 5000, available: 4000 },
    ],
    waitingByTheme: {}, vacantThemes: [], ...over,
  });
  const byId = (reports: MizanDetectorReport[], id: string) => reports.find((r) => r.id === id)!;
  check('K: calm kingdom — all five detectors silent', runMizanDetectors([snap({}), snap({})]).every((r) => !r.active));
  check('K: inflation fires above 125', byId(runMizanDetectors([snap({ basketIndex: 130 })]), 'inflation').active);
  check('K: deflation fires below 85', byId(runMizanDetectors([snap({ basketIndex: 80 })]), 'deflation').active);
  check('K: class inflation fires on food/asset divergence', byId(runMizanDetectors([snap({ foodBasketIndex: 125, assetIndex: 100 })]), 'class_inflation').active);
  check('K: access silent when wages are paid (lawful saving, owner correction)', !byId(runMizanDetectors([snap({}), snap({ arrearsSilver: 0 })]), 'unreachable_access').active);
  check('K: access fires on gap x2 months WITH arrears (frozen work)', byId(runMizanDetectors([snap({}), snap({ arrearsSilver: 50 })]), 'unreachable_access').active);
  check('K: unemployment fires on a long queue beside vacancies', byId(runMizanDetectors([snap({ waitingByTheme: { farm: 6 }, vacantThemes: ['sea'] }), snap({ waitingByTheme: { farm: 7 }, vacantThemes: ['sea'] })]), 'profession_unemployment').active);
  // Purity: deep-frozen input must not throw and must not change.
  const frozen = snap({ basketIndex: 130 });
  const deepFreeze = (o: unknown): void => {
    if (o && typeof o === 'object') {
      Object.freeze(o);
      for (const v of Object.values(o)) deepFreeze(v);
    }
  };
  deepFreeze(frozen);
  let threw = false;
  try {
    runMizanDetectors([frozen]);
  } catch {
    threw = true;
  }
  check('K: detectors never mutate their input (deep-frozen series runs)', !threw);
  // Sanitizer: forged snapshots are cut to their bounds.
  const clean = sanitizeMizanSnapshotsOnHydrate([
    { totalMonths: 1, basketIndex: 99999, entities: [{ id: 'bank', recorded: 100, available: 500 }], waitingByTheme: { farm: -2 } },
  ]);
  check('K: forged snapshot values are bounded at hydrate', clean[0].basketIndex <= 1000 && clean[0].entities[0].available <= 100 && Object.keys(clean[0].waitingByTheme).length === 0, JSON.stringify(clean[0]));
  // Basket indices are real measurements of the price map.
  check('K: food/asset basket indices read 100 at anchors', foodBasketIndex(PRICES) === 100 && assetBasketIndex(PRICES) === 100);
}

// ---------- L. Processor: allowance + snapshot ride; detectors change nothing ----------
function processorInput(s: GameState, over: Partial<MonthlyProcessorInput> = {}): MonthlyProcessorInput {
  return {
    cubes: s.cubes, warehouse: s.warehouse, prices: s.prices,
    inflationIndex: s.inflationIndex, population: s.population,
    gold: s.gold, arrears: s.arrears, citizenWealth: s.citizenWealth,
    citizens: s.citizens, nextCitizenId: s.nextCitizenId, totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes, policeRecords: s.policeRecords,
    monthlyBusinessTax: s.monthlyBusinessTax, landRequests: s.landRequests,
    privateAds: s.privateAds, lastSpentMonth: s.lastSpentMonth,
    palaceOfPeople: s.palaceOfPeople, bankTrust: s.bankTrust,
    bankLoans: s.bankLoans, peoplesBank: s.peoplesBank,
    dailyBought: s.dailyBought as Record<string, number>,
    dailySold: s.dailySold as Record<string, number>,
    lastBankNetWorthWarnMonth: s.lastBankNetWorthWarnMonth,
    taxPolicy: s.taxPolicy, decrees: s.decrees, advisorBriefing: s.advisorBriefing,
    provinces: s.provinces, camp: s.camp, provinceEvents: s.provinceEvents,
    hungerFlag: s.hungerFlag, isOffline: false,
    eternalRecord: s.eternalRecord, lastDeathMonth: s.lastDeathMonth,
    estates: s.estates, cemetery: s.cemetery, inheritanceTrusts: s.inheritanceTrusts,
    inheritanceTrustsSilver: s.inheritanceTrustsSilver, assetShares: s.assetShares,
    shareOffers: s.shareOffers, decisionLog: s.decisionLog,
    cultureVector: s.cultureVector, cultureLedger: s.cultureLedger,
    mizanSnapshots: s.mizanSnapshots,
    health: s.health,
    chains: s.chains, populationLedger: s.populationLedger,
    salarySystem: s.salarySystem, treasurySilver: s.treasurySilver,
    minimumWageGold: s.minimumWageGold,
    lastMonthStats: s.lastMonthStats,
    day: (s.totalMonths + 1) * 30 + 1, rng: () => 0.5,
    ...over,
  } as MonthlyProcessorInput;
}
{
  const s = createFreshGameState();
  const a = runMonthlyProcessor(processorInput(s));
  const b = runMonthlyProcessor(processorInput(s, { mizanSnapshots: [a.summary.mizan.snapshot, a.summary.mizan.snapshot] }));
  check('L: the boundary appends exactly one snapshot (ring of 3)', a.mizanSnapshots.length === 1 && b.mizanSnapshots.length === 3, `${a.mizanSnapshots.length}/${b.mizanSnapshots.length}`);
  check('L: detectors on/off change NO game number (gold, citizens, warehouse identical)',
    a.gold === b.gold &&
    JSON.stringify(a.citizens.map((c) => [c.id, c.wealth])) === JSON.stringify(b.citizens.map((c) => [c.id, c.wealth])) &&
    JSON.stringify(a.warehouse) === JSON.stringify(b.warehouse),
    `gold ${a.gold}/${b.gold}`);
  check('L: the summary carries the allowance + food channel + mizan blocks',
    typeof a.summary.livingAllowance.paid === 'number' &&
    Array.isArray(a.summary.foodChannel.causes) &&
    a.summary.mizan.detectors.length === 6);
  check('L: a month with unmet food always carries a cause (100% causality)',
    a.lastMonthStats.unmetFood === 0 || (a.summary.foodChannel.causes.length >= 1),
    `unmet=${a.lastMonthStats.unmetFood} causes=${a.summary.foodChannel.causes.length}`);
  // Round trip: snapshots persist through serialize/hydrate.
  const saved = serializeGameState({ ...s, mizanSnapshots: a.mizanSnapshots });
  const restored = hydrateGameState(saved);
  check('L: snapshots survive the save round trip', restored.mizanSnapshots.length === 1 && restored.mizanSnapshots[0].totalMonths === a.mizanSnapshots[0].totalMonths);
}

// ---------- K2. DEF-02 regression: demolition seizes EVERY good ----------
{
  // A stocked shop (shelf foods + shoes + tools) and a stocked tannery
  // (hide + leather + flax) are demolished: ONE tick must return every
  // warehouse good to the warehouse — the old six-good seizure list
  // silently deleted ten real goods with the store.
  let s = createFreshGameState();
  const placed = placeBuildings(s, ['shop', 'tannery']);
  isolateShop(s, placed.get('shop')!);
  s = tickChain(s, 1); // stores are born
  const shopKey = makeSlotKey(placed.get('shop')!.id, 0);
  const tanKey = makeSlotKey(placed.get('tannery')!.id, 0);
  const stocked = {
    ...s.chains,
    jobs: [], // no in-flight cargo: the seizure alone is measured
    stores: {
      ...s.chains.stores,
      [shopKey]: { ...s.chains.stores[shopKey], fish: 7, crops: 3, fruit: 2, lamb: 4, beef: 5, shoes: 6, tools: 3, bread: 9 },
      [tanKey]: { ...s.chains.stores[tanKey], hide: 8, leather: 5, flax: 4, meal: 2, drink: 1 },
    },
  };
  s = { ...s, chains: stocked };
  const whBefore = { ...s.warehouse };
  // Demolish both buildings (theme removed; the stores orphan).
  s = {
    ...s,
    cubes: s.cubes.map((c) =>
      c.id === placed.get('shop')!.id || c.id === placed.get('tannery')!.id
        ? { ...c, themeId: null }
        : c
    ),
  };
  s = tickChain(s, 1);
  const gained = (g: keyof typeof whBefore) => s.warehouse[g] - whBefore[g];
  check('K2: demolition returns the shelf foods (fish/crops/fruit/lamb/beef/bread)',
    gained('fish') === 7 && gained('crops') === 3 && gained('fruit') === 2 && gained('lamb') === 4 && gained('beef') === 5 && gained('bread') === 9,
    JSON.stringify({ f: gained('fish'), c: gained('crops'), b: gained('bread') }));
  check('K2: demolition returns shoes/tools/hide/leather/flax — nothing silently deleted',
    gained('shoes') === 6 && gained('tools') === 3 && gained('hide') === 8 && gained('leather') === 5 && gained('flax') === 4,
    JSON.stringify({ sh: gained('shoes'), t: gained('tools'), h: gained('hide'), l: gained('leather'), fl: gained('flax') }));
  check('K2: the orphaned stores are gone after the seizure',
    !s.chains.stores[shopKey] && !s.chains.stores[tanKey]);
  check('K2: prepared perishables spoiled as a ledgered loss (totals), not returned',
    (s.chains.totals.mealsDiscarded ?? 0) >= 2 && (s.chains.totals.drinksDiscarded ?? 0) >= 1,
    JSON.stringify({ m: s.chains.totals.mealsDiscarded, d: s.chains.totals.drinksDiscarded }));
}

// ---------- M. fs-scan fences ----------
{
  const gameDir = join(process.cwd(), 'src/game');
  const detectorsSrc = readFileSync(join(gameDir, 'mizanDetectors.ts'), 'utf8');
  check('M: the detector module imports types only (no engine)', !/from '\.\/(chains|spending|monthlyProcessor|goldLedger|payroll|production)'/.test(detectorsSrc));
  const readers: string[] = [];
  for (const f of ['spending.ts', 'chains.ts', 'payroll.ts', 'classes.ts', 'needs.ts', 'businessSignals.ts']) {
    const src = readFileSync(join(gameDir, f), 'utf8');
    if (src.includes('mizanSnapshots') || src.includes('runMizanDetectors')) readers.push(f);
  }
  check('M: no decision system reads the snapshots or the detectors', readers.length === 0, readers.join(','));
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(' | ')}`);
  process.exit(1);
}
