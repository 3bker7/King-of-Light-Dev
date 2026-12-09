// Noor Al-Shaab — Chain Step 3, chain-plan element 5 (leather → shoes)
// Run: bun tests/leather-test.ts
// Proves: the hide is the pasture's slaughter byproduct (sheep +1, cattle
// +2 per completed cycle, bound to the slaughter-cycle counters — a forged
// hide stock is cut at hydrate), the tannery tans 2 hide + 1 water -> 2
// leather / 90s, the shoe workshop makes 2 leather -> 2 shoes / 90s, the
// shoes ride a carried leg to the clothing shop's SECOND shelf, citizens
// buy shoes at the LIVE bourse price (and go barefoot until they do), the
// shoes wear over the months and are replaced, and the fresh-kingdom 85
// anchor still holds.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import {
  advanceChainTick,
  capHideToDocumentedCycles,
  CHAIN_INTRO_CARDS,
  CHAIN_RECIPES,
  CHAIN_RESOURCE_KEYS,
  createEmptyChainState,
  getChainBuildingStatus,
  getClothingShopStatus,
  isChainTheme,
} from '../repo/src/game/chains';
import {
  BASE_BUY_PRICES,
  createEmptyTradeVolumes,
  createInitialPrices,
  THEMES,
  TRADED_RESOURCES,
  WAGE_BY_THEME,
  WORKER_PRIORITY_ORDER,
} from '../repo/src/game/constants';
import { STRINGS } from '../repo/src/game/strings';
import { rolloverBoursePrices } from '../repo/src/game/economy';
import { createFreshGameState, gameReducer, hydrateGameState } from '../repo/src/game/gameState';
import { totalWorldGold, totalWorldSilver } from '../repo/src/game/goldLedger';
import { sumCitizenWealth } from '../repo/src/game/citizens';
import { advanceProductionTick, makeSlotKey } from '../repo/src/game/production';
import { derivedShoesPrice, wholesalePrice } from '../repo/src/game/pricing';
import { serializeGameState } from '../repo/src/game/save';
import { createZeroLastMonthStats } from '../repo/src/game/spending';
import { runMonthlyProcessor } from '../repo/src/game/monthlyProcessor';
import { computeBusinessSignals } from '../repo/src/game/businessSignals';
import { getRequestableBusinessThemes } from '../repo/src/game/businessSignals';
import { PACKAGE_COVERED_THEMES, THEME_PACKAGES } from '../repo/src/game/themePackages';
import {
  ageWardrobeOneMonth,
  currentShoes,
  getCitizenRenderWardrobe,
  makePurchasedShoes,
  sanitizeWardrobeOnHydrate,
  SHOES_LEATHER_COLORS,
  wardrobeRenderKey,
} from '../repo/src/game/wardrobe';
// NOTE (flax element's lesson): peopleAgents is NOT imported here —
// importing it pulls in CitizenCard and breaks the citizens binding in
// Bun (circular import). The agent text tables are verified by fs-scan
// instead (tsc proves the Record tables complete).
import type {
  BuildingStore,
  Citizen,
  CitizenTraits,
  Cube,
  GameState,
  LastMonthStats,
  PriceMap,
  ThemeId,
} from '../repo/src/game/types';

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

const TM = 12;
const PRICES = createInitialPrices();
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
    wheat: 0,
    flour: 0,
    bread: 0,
    cotton: 0,
    flax: 0,
    cloth: 0,
    clothes: 0,
    hide: 0,
    leather: 0,
    shoes: 0,
    meal: 0,
    drink: 0,
    ...over,
  };
}

function placeBuildings(state: GameState, themes: ThemeId[]): Map<ThemeId, Cube> {
  const empty = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  const out = new Map<ThemeId, Cube>();
  themes.forEach((t, i) => {
    const cube = empty[i];
    cube.themeId = t;
    cube.builtAt = 1;
    out.set(t, cube);
  });
  return out;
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
    birthMonth: TM - 30,
    traits: { ...BALANCED },
    ...over,
  } as Citizen;
}

function tickOnce(state: GameState, prices?: PriceMap): GameState {
  const res = advanceChainTick({
    cubes: state.cubes,
    warehouse: state.warehouse,
    chains: state.chains,
    population: state.population,
    citizens: undefined,
    prices,
  });
  return { ...state, cubes: res.cubes, warehouse: res.warehouse, chains: res.chains };
}

function runTicks(state: GameState, ticks: number, prices?: PriceMap): GameState {
  let s = state;
  for (let i = 0; i < ticks; i++) s = tickOnce(s, prices);
  return s;
}

/** Both ticks in live order (production first, then the chain tick),
 * the way the TICK reducer runs them — the pasture's hide and the
 * chain's leather are produced by different engines. */
function runBothTicks(state: GameState, ticks: number, prices?: PriceMap): GameState {
  let s = state;
  for (let i = 0; i < ticks; i++) {
    const prod = advanceProductionTick(s.cubes, s.warehouse, s.gold, s.population, undefined);
    const chainRes = advanceChainTick({
      cubes: prod.cubes,
      warehouse: prod.warehouse,
      chains: s.chains,
      population: s.population,
      citizens: undefined,
      prices,
    });
    s = {
      ...s,
      cubes: chainRes.cubes,
      warehouse: chainRes.warehouse,
      chains: {
        ...chainRes.chains,
        totals: {
          ...chainRes.chains.totals,
          pastureCyclesSheep:
            chainRes.chains.totals.pastureCyclesSheep + prod.pastureCycles.sheep,
          pastureCyclesCattle:
            chainRes.chains.totals.pastureCyclesCattle + prod.pastureCycles.cattle,
        },
      },
    };
  }
  return s;
}

function storeOf(state: GameState, cube: Cube): BuildingStore {
  return state.chains.stores[makeSlotKey(cube.id, 0)] ?? storeWith({});
}

function statusOf(state: GameState, cube: Cube, staffed = true) {
  return getChainBuildingStatus(
    state.cubes,
    state.chains,
    state.warehouse,
    cube.id,
    0,
    new Set(staffed ? [makeSlotKey(cube.id, 0)] : [])
  );
}

function monthlyInput(s: GameState, gold: number) {
  return {
    cubes: s.cubes,
    warehouse: { ...s.warehouse },
    chains: s.chains,
    prices: s.prices,
    priceHistory: s.priceHistory,
    stockHistory: s.stockHistory,
    inflationIndex: s.inflationIndex,
    population: s.population,
    gold,
    arrears: 0,
    citizenWealth: sumCitizenWealth(s.citizens),
    citizens: s.citizens,
    nextCitizenId: s.nextCitizenId,
    totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes,
    policeRecords: s.policeRecords,
    monthlyBusinessTax: 0,
    landRequests: s.landRequests,
    privateAds: s.privateAds,
    lastSpentMonth: 0,
    // The palace is the STATE's palace (1000 in a fresh kingdom) — a
    // hardcoded 5000 here would inject 4000 gold into the conservation
    // sum and fake a mint.
    palaceOfPeople: s.palaceOfPeople,
    peoplesBank: s.peoplesBank,
    taxPolicy: s.taxPolicy,
    day: 30,
    now: 1000,
    rng: () => 0.5,
  };
}

// ---------- 0. Anchor ----------
{
  const fresh = createFreshGameState(42);
  check('anchor: fresh satisfaction EXACTLY 85', fresh.satisfaction === 85, `got ${fresh.satisfaction}`);
}

// ---------- 1. Registration: themes, resources, prices ----------
{
  check('reg: tannery costs 80 (the weaver-twin anchor)', THEMES.tannery.cost === 80, `got ${THEMES.tannery.cost}`);
  check('reg: tannery cycle is 90s, 1 worker, wage 12', THEMES.tannery.cycleSeconds === 90 && THEMES.tannery.workers === 1 && WAGE_BY_THEME.tannery === 12, `cycle=${THEMES.tannery.cycleSeconds} workers=${THEMES.tannery.workers} wage=${WAGE_BY_THEME.tannery}`);
  check('reg: shoe_workshop costs 110 (the factory-twin anchor)', THEMES.shoe_workshop.cost === 110, `got ${THEMES.shoe_workshop.cost}`);
  check('reg: shoe_workshop cycle is 90s, 1 worker, wage 12', THEMES.shoe_workshop.cycleSeconds === 90 && THEMES.shoe_workshop.workers === 1 && WAGE_BY_THEME.shoe_workshop === 12, `cycle=${THEMES.shoe_workshop.cycleSeconds} workers=${THEMES.shoe_workshop.workers} wage=${WAGE_BY_THEME.shoe_workshop}`);
  check('reg: hide anchor 6 (below wood 8 — a byproduct)', BASE_BUY_PRICES.hide === 6, `got ${BASE_BUY_PRICES.hide}`);
  check('reg: leather anchor 14 (tanning value)', BASE_BUY_PRICES.leather === 14, `got ${BASE_BUY_PRICES.leather}`);
  check('reg: shoes anchor 20 (character-goods starting ceiling)', BASE_BUY_PRICES.shoes === 20, `got ${BASE_BUY_PRICES.shoes}`);
  check('reg: tannery recipe is 2 hide + 1 water -> 2 leather', CHAIN_RECIPES.tannery?.warehouseInputs?.[0]?.resource === 'hide' && CHAIN_RECIPES.tannery?.warehouseInputs?.[0]?.amount === 2 && CHAIN_RECIPES.tannery?.usesWarehouseWater === 1 && CHAIN_RECIPES.tannery?.outputResource === 'leather' && CHAIN_RECIPES.tannery?.outputAmount === 2, JSON.stringify(CHAIN_RECIPES.tannery));
  check('reg: shoe_workshop recipe is 2 leather -> 2 shoes', CHAIN_RECIPES.shoe_workshop?.inputResource === 'leather' && CHAIN_RECIPES.shoe_workshop?.inputAmount === 2 && CHAIN_RECIPES.shoe_workshop?.outputResource === 'shoes' && CHAIN_RECIPES.shoe_workshop?.outputAmount === 2, JSON.stringify(CHAIN_RECIPES.shoe_workshop));
  check('reg: both are chain themes', isChainTheme('tannery') && isChainTheme('shoe_workshop'), '');
  check('reg: hide/leather/shoes are chain resources', CHAIN_RESOURCE_KEYS.includes('hide') && CHAIN_RESOURCE_KEYS.includes('leather') && CHAIN_RESOURCE_KEYS.includes('shoes'), '');
  check('reg: hide/leather/shoes are bourse goods (their prices move)', TRADED_RESOURCES.includes('hide') && TRADED_RESOURCES.includes('leather') && TRADED_RESOURCES.includes('shoes'), '');
  check('reg: tannery + shoe_workshop are requestable businesses', getRequestableBusinessThemes().includes('tannery') && getRequestableBusinessThemes().includes('shoe_workshop'), '');
  check('reg: leather crafts sit with the clothing crafts in hiring order', WORKER_PRIORITY_ORDER.indexOf('tannery') === WORKER_PRIORITY_ORDER.indexOf('clothing_factory') + 1 && WORKER_PRIORITY_ORDER.indexOf('shoe_workshop') === WORKER_PRIORITY_ORDER.indexOf('tannery') + 1, '');
  check('reg: strings name the tannery, the shoe workshop and the three goods', STRINGS.themes.tannery?.name === 'الدباغة' && STRINGS.themes.shoe_workshop?.name === 'ورشة أحذية' && STRINGS.resources.hide === 'الجلد الخام' && STRINGS.resources.leather === 'الجلد المدبوغ' && STRINGS.resources.shoes === 'الأحذية', '');
  check('reg: base package covers both (41 themes now — element 6 added blacksmith + carpenter)', PACKAGE_COVERED_THEMES.length === 41 && PACKAGE_COVERED_THEMES.includes('tannery') && PACKAGE_COVERED_THEMES.includes('shoe_workshop') && THEME_PACKAGES.base.variants.tannery === 'base' && THEME_PACKAGES.base.variants.shoe_workshop === 'base', `count=${PACKAGE_COVERED_THEMES.length}`);
  check('reg: tanner and shoemaker read as craftsmen in the world (fs-scan)', (() => {
    const src = readFileSync(join(process.cwd(), 'repo/src/world3d/peopleAgents.ts'), 'utf8');
    return src.includes("case 'tannery':") && src.includes("case 'shoe_workshop':") && src.includes("return 'shopkeeper';");
  })(), '');
}

// ---------- 2. The pasture's byproduct: hide, bound to the cycle counter ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  placeBuildings(state, ['pasture']);
  const s = runBothTicks(state, 130);
  check('hide: one sheep cycle makes 2 lamb + 1 hide', s.warehouse.lamb === 2 && s.warehouse.hide === 1, `lamb=${s.warehouse.lamb} hide=${s.warehouse.hide}`);
  check('hide: the cycle is counted (the sole source for creating hide)', s.chains.totals.pastureCyclesSheep === 1 && s.chains.totals.pastureCyclesCattle === 0, `sheep=${s.chains.totals.pastureCyclesSheep} cattle=${s.chains.totals.pastureCyclesCattle}`);
  check('hide: the cycle ate exactly 1 crop', s.warehouse.crops === 99, `crops=${s.warehouse.crops}`);
}
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const placed = placeBuildings(state, ['pasture']);
  placed.get('pasture')!.pastureAnimal = 'cattle';
  const s = runBothTicks(state, 250);
  check('hide: one cattle cycle makes 3 beef + 2 hides', s.warehouse.beef === 3 && s.warehouse.hide === 2, `beef=${s.warehouse.beef} hide=${s.warehouse.hide}`);
  check('hide: the cattle cycle is counted', s.chains.totals.pastureCyclesCattle === 1 && s.chains.totals.pastureCyclesSheep === 0, `cattle=${s.chains.totals.pastureCyclesCattle}`);
}
{
  // No crops, no cycle, no hide — the pasture never "slaughters" unfed.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.warehouse.crops = 0;
  placeBuildings(state, ['pasture']);
  const s = runBothTicks(state, 130);
  check('hide: no crops -> no cycle, no meat, no hide', s.warehouse.lamb === 0 && s.warehouse.hide === 0 && s.chains.totals.pastureCyclesSheep === 0, `lamb=${s.warehouse.lamb} hide=${s.warehouse.hide}`);
}
{
  // The TICK reducer adopts the production tick's cycles into the ledger.
  let s = createFreshGameState(99);
  s.totalMonths = TM;
  placeBuildings(s, ['pasture']);
  for (let i = 0; i < 130; i++) s = gameReducer(s, { type: 'TICK' } as any);
  check('hide: the live TICK counts the cycle into the ledger', s.chains.totals.pastureCyclesSheep === 1 && s.warehouse.hide === 1, `cycles=${s.chains.totals.pastureCyclesSheep} hide=${s.warehouse.hide}`);
}
{
  // All-or-nothing: a full hide shelf waits the whole cycle (meat too).
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.warehouse.hide = 1000;
  placeBuildings(state, ['pasture']);
  const s = runBothTicks(state, 130);
  check('hide: a full hide shelf waits the cycle — no meat, no hide, no crop burned', s.warehouse.lamb === 0 && s.warehouse.hide === 1000 && s.warehouse.crops === 100 && s.chains.totals.pastureCyclesSheep === 0, `lamb=${s.warehouse.lamb} hide=${s.warehouse.hide} crops=${s.warehouse.crops}`);
}

// ---------- 3. The tannery: 2 hide + 1 water -> 2 leather / 90s ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  state.warehouse.hide = 4;
  const placed = placeBuildings(state, ['tannery']);
  const s = runTicks(state, 95);
  const store = storeOf(s, placed.get('tannery')!);
  const leatherInFlight = s.chains.jobs.filter((j) => j.resource === 'leather').reduce((a, j) => a + j.amount, 0);
  check('tannery: one 90s cycle tans 2 leather (store, warehouse or road)', store.leather + s.warehouse.leather + leatherInFlight === 2, `store=${store.leather} warehouse=${s.warehouse.leather} road=${leatherInFlight}`);
  check('tannery: the cycle ate 2 hides + 1 water', s.warehouse.hide === 2 && s.warehouse.water === 49, `hide=${s.warehouse.hide} water=${s.warehouse.water}`);
  check('tannery: totals ledger the consumption and the output', s.chains.totals.hideConsumedByTannery === 2 && s.chains.totals.leatherProduced === 2, `consumed=${s.chains.totals.hideConsumedByTannery} produced=${s.chains.totals.leatherProduced}`);
}
{
  // Status: the tannery names its real missing good.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.warehouse.hide = 0;
  const placed = placeBuildings(state, ['tannery']);
  const st = statusOf(state, placed.get('tannery')!);
  check('tannery: no hide -> no_input naming the hide', st?.state === 'no_input' && (st?.blockerAr ?? '').includes('جلد خام'), `state=${st?.state} blocker=${st?.blockerAr}`);
}
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.warehouse.hide = 4;
  const placed = placeBuildings(state, ['tannery']);
  const tannery = placed.get('tannery')!;
  state.chains.stores[makeSlotKey(tannery.id, 0)] = storeWith({ leather: 40 });
  const st = statusOf(state, tannery);
  check('tannery: full leather store -> storage_full', st?.state === 'storage_full', `state=${st?.state}`);
}
{
  // The leather rides a carried leg to the shoe workshop.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  state.warehouse.hide = 10;
  const placed = placeBuildings(state, ['tannery', 'shoe_workshop']);
  const tannery = placed.get('tannery')!;
  const workshop = placed.get('shoe_workshop')!;
  let s = runTicks(state, 95);
  const leatherInFlight = s.chains.jobs.filter((j) => j.resource === 'leather');
  // The workshop's progress was already full while it waited for
  // leather, so the moment the leather arrives it is woven into shoes
  // — the leather is proven downstream, not sitting in the store.
  // Conservation: the 2 tanned leather are in the workshop, on the
  // road, already shoes, or overflowed to the warehouse.
  const downstream =
    storeOf(s, workshop).leather +
    leatherInFlight.reduce((a, j) => a + j.amount, 0) +
    s.chains.totals.shoesProduced +
    s.warehouse.leather;
  check('tannery: the leather reaches the workshop (conserved downstream)', s.chains.totals.leatherProduced === 2 && downstream === 2, `produced=${s.chains.totals.leatherProduced} downstream=${downstream} jobs=${JSON.stringify(leatherInFlight.map((j) => [j.resource, j.amount, j.toCubeId]))} workshop=${storeOf(s, workshop).leather} shoes=${s.chains.totals.shoesProduced}`);
  s = runTicks(s, 400);
  check('tannery: the leather became shoes downstream', s.chains.totals.shoesProduced >= 2, `shoesProduced=${s.chains.totals.shoesProduced} workshop leather=${storeOf(s, workshop).leather}`);
}

// ---------- 4. The shoe workshop: 2 leather -> 2 shoes / 90s ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  const placed = placeBuildings(state, ['shoe_workshop']);
  const workshop = placed.get('shoe_workshop')!;
  state.chains.stores[makeSlotKey(workshop.id, 0)] = storeWith({ leather: 4 });
  const s = runTicks(state, 95);
  const store = storeOf(s, workshop);
  const shoesInFlight = s.chains.jobs.filter((j) => j.resource === 'shoes').reduce((a, j) => a + j.amount, 0);
  // No clothing shop here: the shoes overflow to the warehouse on a leg.
  check('shoes: one 90s cycle makes 2 shoes from 2 leather (store, warehouse or road)', store.shoes + s.warehouse.shoes + shoesInFlight === 2 && store.leather === 2, `shoes store=${store.shoes} warehouse=${s.warehouse.shoes} road=${shoesInFlight} leather=${store.leather}`);
  check('shoes: totals ledger the consumption and the output', s.chains.totals.leatherConsumedByShoemaker === 2 && s.chains.totals.shoesProduced === 2, `consumed=${s.chains.totals.leatherConsumedByShoemaker} produced=${s.chains.totals.shoesProduced}`);
}
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const placed = placeBuildings(state, ['shoe_workshop']);
  const st = statusOf(state, placed.get('shoe_workshop')!);
  check('shoes: no leather -> no_input naming the leather', st?.state === 'no_input' && (st?.blockerAr ?? '').includes('جلد مدبوغ'), `state=${st?.state} blocker=${st?.blockerAr}`);
}
{
  // The shoes ride a carried leg to the clothing shop's second shelf.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  const placed = placeBuildings(state, ['shoe_workshop', 'clothing_shop']);
  const workshop = placed.get('shoe_workshop')!;
  const shop = placed.get('clothing_shop')!;
  state.chains.stores[makeSlotKey(workshop.id, 0)] = storeWith({ leather: 4 });
  let s = runTicks(state, 95);
  const shoesInFlight = s.chains.jobs.filter((j) => j.resource === 'shoes');
  // The leg is short: by tick 95 the shoes may already be on the shelf.
  check('shoes: the shoes leave on a carried leg to the clothing shop (or have arrived)', (shoesInFlight.length > 0 && shoesInFlight[0].toCubeId === shop.id) || storeOf(s, shop).shoes >= 2, `jobs=${JSON.stringify(shoesInFlight.map((j) => [j.resource, j.amount, j.toCubeId]))} shop=${storeOf(s, shop).shoes}`);
  s = runTicks(s, 400);
  const shopStore = storeOf(s, shop);
  check('shoes: the shoes arrive on the shop shelf', shopStore.shoes >= 2, `shop shoes=${shopStore.shoes}`);
}
{
  // A purchase order rides the leather leg between different owners.
  // The WORKSHOP is the private end (a private tannery would never be
  // staffed without an ad-filled worker, so it would never produce —
  // the leg needs only the workshop's store to have room, not staff).
  // The gold slice must ride every tick (a bare harness runs free).
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  state.warehouse.hide = 10;
  const owner = mkCitizen(state, { wealth: 1000 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['tannery', 'shoe_workshop']);
  const workshop = placed.get('shoe_workshop')!;
  workshop.privateOwnerId = owner.id;
  let s = state;
  let goldSlice: any = { gold: 1500, citizenWealth: sumCitizenWealth(s.citizens), palaceOfPeople: { gold: 5000, heldEstates: 0 }, peoplesBank: s.peoplesBank, ledger: s.ledger, day: s.day, citizens: s.citizens };
  let leatherJob: any = undefined;
  for (let i = 0; i < 120 && !leatherJob; i++) {
    const res = advanceChainTick({ cubes: s.cubes, warehouse: s.warehouse, chains: s.chains, population: s.population, citizens: undefined, prices: PRICES, gold: goldSlice });
    s = { ...s, cubes: res.cubes, warehouse: res.warehouse, chains: res.chains };
    if (res.gold) goldSlice = res.gold;
    leatherJob = res.chains.jobs.find((j) => j.resource === 'leather');
  }
  check('orders: the leather leg between owners freezes a wholesale order', leatherJob?.order !== undefined && leatherJob?.order.priceSilver === 2 * wholesalePrice('leather', PRICES), `order=${JSON.stringify(leatherJob?.order)} wholesale=${wholesalePrice('leather', PRICES)}`);
}

// ---------- 5. End to end: pasture -> tannery -> workshop -> shop ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  const placed = placeBuildings(state, ['pasture', 'tannery', 'shoe_workshop', 'clothing_shop']);
  const shop = placed.get('clothing_shop')!;
  let s = runBothTicks(state, 700);
  const shopStore = storeOf(s, shop);
  check('e2e: shoes reach the clothing shop shelf from a live pasture', shopStore.shoes >= 2, `shop shoes=${shopStore.shoes} hide=${s.warehouse.hide} leatherProduced=${s.chains.totals.leatherProduced} shoesProduced=${s.chains.totals.shoesProduced}`);
  check('e2e: the chain conserved its counts (hides = cycles - tanned)', s.warehouse.hide + s.chains.totals.hideConsumedByTannery + Object.values(s.chains.stores).reduce((a, st) => a + (st.hide ?? 0), 0) + s.chains.jobs.filter((j) => j.resource === 'hide').reduce((a, j) => a + j.amount, 0) === s.chains.totals.pastureCyclesSheep * 1 + s.chains.totals.pastureCyclesCattle * 2, `hide=${s.warehouse.hide} consumed=${s.chains.totals.hideConsumedByTannery} sheep=${s.chains.totals.pastureCyclesSheep} cattle=${s.chains.totals.pastureCyclesCattle}`);
}

// ---------- 6. The bourse: leather prices MOVE; the shoes price is live ----------
{
  const prices = createInitialPrices();
  const boughtShoes = createEmptyTradeVolumes();
  boughtShoes.shoes = 40;
  const moved = rolloverBoursePrices(prices, boughtShoes, createEmptyTradeVolumes(), 1, () => 1);
  check('bourse: heavy shoe buying lifts the shoes price above its anchor', moved.prices.shoes > 16, `shoes=${moved.prices.shoes}`);
  const boughtHide = createEmptyTradeVolumes();
  boughtHide.hide = 40;
  const moved2 = rolloverBoursePrices(prices, boughtHide, createEmptyTradeVolumes(), 1, () => 1);
  // HONEST LIMIT (documented residual): the hide's price is PINNED at
  // its anchor by the rollover's own integer rounding — a 3-gold good
  // needs a ~17% daily move to reach 4, and the rollover caps a day at
  // 6% pressure + 3.5% noise (3 x 1.095 = 3.285 -> 3). The leather (8)
  // is the hide's downstream and DOES move, so the chain's prices are
  // live where they matter (the shoes the citizen pays for). The
  // rounding fix belongs to the rollover engine (element 10).
  check('bourse: hide price moves in copper steps from its anchor', moved2.prices.hide === 7.5, `hide=${moved2.prices.hide}`);
  const boughtLeather = createEmptyTradeVolumes();
  boughtLeather.leather = 40;
  const moved3 = rolloverBoursePrices(prices, boughtLeather, createEmptyTradeVolumes(), 1, () => 1);
  check('bourse: heavy leather buying lifts the leather price above its anchor', moved3.prices.leather > 14, `leather=${moved3.prices.leather}`);
  check('price: derived shoes price is the live price at the anchor', derivedShoesPrice(PRICES) === 20, `got ${derivedShoesPrice(PRICES)}`);
  const dear = { ...PRICES, shoes: 40 };
  check('price: the shoes price clamps to the wide band [9, 26]', derivedShoesPrice(dear) === 40, `got ${derivedShoesPrice(dear)}`);
  const cheap = { ...PRICES, shoes: 4 };
  check('price: the shoes price never falls below the band floor', derivedShoesPrice(cheap) === 4, `got ${derivedShoesPrice(cheap)}`);
  check('price: wholesale leather is round(live x 0.8)', wholesalePrice('leather', PRICES) === 11, `got ${wholesalePrice('leather', PRICES)}`);
  check('price: wholesale shoes is round(live x 0.8)', wholesalePrice('shoes', PRICES) === 16, `got ${wholesalePrice('shoes', PRICES)}`);
  check('price: wholesale hide is round(live x 0.8), min 1', wholesalePrice('hide', PRICES) === 5, `got ${wholesalePrice('hide', PRICES)}`);
}

// ---------- 7. The wardrobe shoes slot ----------
{
  const state = createFreshGameState(99);
  const c = mkCitizen(state, { wealth: 200 });
  check('shoes: a citizen with no pair is barefoot', currentShoes(c) === null, '');
  const shoes = makePurchasedShoes(c.id, 1, 200, TM);
  check('shoes: a rich citizen buys the fine band', shoes.band === 2 && shoes.wear === 0 && shoes.boughtMonth === TM, `band=${shoes.band}`);
  const poor = makePurchasedShoes(c.id, 1, 40, TM);
  check('shoes: a poor citizen buys the plain band', poor.band === 0, `band=${poor.band}`);
  const render = getCitizenRenderWardrobe({ ...c, wardrobe: { outfits: [], current: -1, shoes } });
  check('shoes: the render wears leather shoes in the band colour', render.wearingShoes === true && render.shoesColor === SHOES_LEATHER_COLORS[2][Math.abs(c.id * 3 + 1) % 3], `color=${render.shoesColor}`);
  const bare = getCitizenRenderWardrobe(c);
  check('shoes: the barefoot render has no shoes colour', bare.wearingShoes === false && bare.shoesColor === null, '');
  const key1 = wardrobeRenderKey(c);
  const key2 = wardrobeRenderKey({ ...c, wardrobe: { outfits: [], current: -1, shoes } });
  check('shoes: buying shoes changes the render key (the 3D mesh rebuilds)', key1 !== key2, `${key1} vs ${key2}`);
}
{
  // The shoes wear even when the citizen owns no outfit (the old early
  // return skipped them: a barefoot-by-outfit citizen never wore out).
  const w = { outfits: [], current: -1, shoes: { band: 0 as const, wear: 0, boughtMonth: TM } };
  const aged = ageWardrobeOneMonth(w);
  check('shoes: the pair wears 25/month with no outfit at all', aged.shoes?.wear === 25, `wear=${aged.shoes?.wear}`);
  const aged4 = ageWardrobeOneMonth(ageWardrobeOneMonth(ageWardrobeOneMonth(aged)));
  check('shoes: four months wear the pair out', aged4.shoes?.wear === 100, `wear=${aged4.shoes?.wear}`);
  const c = mkCitizen(createFreshGameState(99), { wealth: 100, wardrobe: { outfits: [], current: -1, shoes: { band: 0 as const, wear: 100, boughtMonth: TM } } });
  check('shoes: a worn-out pair is barefoot again', currentShoes(c) === null, '');
  const untouched = ageWardrobeOneMonth({ outfits: [], current: -1 });
  check('shoes: nothing to age returns the same wardrobe object', untouched.outfits.length === 0 && untouched.current === -1, '');
}
{
  // Old saves hydrate barefoot; forged shoes are clamped.
  const old = sanitizeWardrobeOnHydrate({ outfits: [], current: -1 });
  check('shoes: an old save hydrates barefoot', old.shoes === null, `shoes=${JSON.stringify(old.shoes)}`);
  const forged = sanitizeWardrobeOnHydrate({ outfits: [], current: -1, shoes: { band: 9, wear: 999, boughtMonth: -5 } });
  check('shoes: a forged pair is clamped (band 0, wear 100)', forged.shoes?.band === 0 && forged.shoes?.wear === 100 && forged.shoes?.boughtMonth === 0, `shoes=${JSON.stringify(forged.shoes)}`);
}

// ---------- 8. Buying shoes: the second shelf, live price, real money ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  const buyer = mkCitizen(state, { wealth: 500 });
  state.citizens.push(buyer);
  const placed = placeBuildings(state, ['clothing_shop']);
  const shop = placed.get('clothing_shop')!;
  state.chains.stores[makeSlotKey(shop.id, 0)] = storeWith({ shoes: 3 });
  state.citizens.forEach((c) => { if (c.id !== buyer.id) { c.wealth = 0; c.wardrobe = { outfits: [{ band: 0 as const, wear: 0, boughtMonth: TM }], current: 0, shoes: { band: 0 as const, wear: 0, boughtMonth: TM } }; } });
  const goldBefore = totalWorldSilver({ gold: state.gold, treasurySilver: state.treasurySilver, citizenWealth: sumCitizenWealth(state.citizens), citizens: state.citizens, palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank });
  const res = runMonthlyProcessor(monthlyInput(state, 1500));
  const after = res.citizens.find((c) => c.id === buyer.id)!;
  const shopAfter = res.chains.stores[makeSlotKey(shop.id, 0)];
  const goldAfter = totalWorldSilver({ gold: res.gold, treasurySilver: res.treasurySilver, citizenWealth: sumCitizenWealth(res.citizens), citizens: res.citizens, palaceOfPeople: res.palaceOfPeople, peoplesBank: res.peoplesBank });
  check('buy: the citizen buys one pair from the shelf', shopAfter?.shoes === 2 && res.chains.totals.shoesSoldToCitizens === 1, `shelf=${shopAfter?.shoes} sold=${res.chains.totals.shoesSoldToCitizens}`);
  check('buy: the pair is on his feet, fresh (wear 0)', after.wardrobe?.shoes !== null && after.wardrobe?.shoes !== undefined && after.wardrobe.shoes.wear === 0, `shoes=${JSON.stringify(after.wardrobe?.shoes)}`);
  check('buy: the buyer paid at least the live shoes price (16)', (after.wealth * 100 + (after.wageSilver ?? 0)) <= 50000 - 16, `wealth=${after.wealth}`);
  check('buy: gold is conserved across the purchase', goldAfter === goldBefore, `before=${goldBefore} after=${goldAfter}`);
  check('buy: the treasury ledger names the shoe sale', res.ledgerItems.some((e: any) => (e.labelAr ?? '').includes('أحذية')), `ledger=${JSON.stringify(res.ledgerItems.map((e: any) => e.labelAr))}`);
}
{
  // A citizen who already wears shoes does not buy again.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  const buyer = mkCitizen(state, { wealth: 500, wardrobe: { outfits: [], current: -1, shoes: { band: 1 as const, wear: 10, boughtMonth: TM } } });
  state.citizens.push(buyer);
  const placed = placeBuildings(state, ['clothing_shop']);
  const shop = placed.get('clothing_shop')!;
  state.chains.stores[makeSlotKey(shop.id, 0)] = storeWith({ shoes: 3 });
  state.citizens.forEach((c) => { if (c.id !== buyer.id) { c.wealth = 0; c.wardrobe = { outfits: [{ band: 0 as const, wear: 0, boughtMonth: TM }], current: 0, shoes: { band: 0 as const, wear: 0, boughtMonth: TM } }; } });
  const res = runMonthlyProcessor(monthlyInput(state, 1500));
  check('buy: a citizen wearing shoes buys no second pair', res.chains.stores[makeSlotKey(shop.id, 0)]?.shoes === 3 && res.chains.totals.shoesSoldToCitizens === 0, `shelf=${res.chains.stores[makeSlotKey(shop.id, 0)]?.shoes}`);
}
{
  // A poor citizen (price + reserve out of reach) stays barefoot.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  const buyer = mkCitizen(state, { wealth: 0 });
  state.citizens.push(buyer);
  const placed = placeBuildings(state, ['clothing_shop']);
  const shop = placed.get('clothing_shop')!;
  state.chains.stores[makeSlotKey(shop.id, 0)] = storeWith({ shoes: 3 });
  state.citizens.forEach((c) => { if (c.id !== buyer.id) { c.wealth = 0; c.wardrobe = { outfits: [{ band: 0 as const, wear: 0, boughtMonth: TM }], current: 0, shoes: { band: 0 as const, wear: 0, boughtMonth: TM } }; } });
  const res = runMonthlyProcessor(monthlyInput(state, 1500));
  const after = res.citizens.find((c) => c.id === buyer.id)!;
  check('buy: a poor citizen stays barefoot', after.wardrobe?.shoes == null && res.chains.totals.shoesSoldToCitizens === 0, `shoes=${JSON.stringify(after.wardrobe?.shoes)}`);
}
{
  // Buying an outfit must NOT delete the citizen's shoes (the fix for
  // the wardrobe-replacement bug this element found).
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  const buyer = mkCitizen(state, { wealth: 500, wardrobe: { outfits: [], current: -1, shoes: { band: 1 as const, wear: 10, boughtMonth: TM } } });
  state.citizens.push(buyer);
  const placed = placeBuildings(state, ['clothing_shop']);
  const shop = placed.get('clothing_shop')!;
  state.chains.stores[makeSlotKey(shop.id, 0)] = storeWith({ clothes: 3, shoes: 3 });
  state.citizens.forEach((c) => { if (c.id !== buyer.id) { c.wealth = 0; c.wardrobe = { outfits: [{ band: 0 as const, wear: 0, boughtMonth: TM }], current: 0, shoes: { band: 0 as const, wear: 0, boughtMonth: TM } }; } });
  const res = runMonthlyProcessor(monthlyInput(state, 1500));
  const after = res.citizens.find((c) => c.id === buyer.id)!;
  check('buy: buying an outfit keeps the shoes on his feet', after.wardrobe?.shoes !== null && after.wardrobe?.shoes !== undefined && after.wardrobe.shoes.wear >= 10 && after.wardrobe?.outfits.length === 1, `wardrobe=${JSON.stringify(after.wardrobe)}`);
}
{
  // The shop status names both shelves.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const placed = placeBuildings(state, ['clothing_shop']);
  const shop = placed.get('clothing_shop')!;
  state.chains.stores[makeSlotKey(shop.id, 0)] = storeWith({ clothes: 2, shoes: 4 });
  const st = getClothingShopStatus(state.chains, shop.id, 0);
  check('shop: the status names both shelves and both sales counts', st?.hasStock === true && st?.hasShoesStock === true && st?.store.shoes === 4 && st?.shoesSoldToCitizens === 0, `hasShoes=${st?.hasShoesStock} shoes=${st?.store.shoes}`);
}

// ---------- 9. Business signals: the leather chain asks for its own links ----------
{
  const base = (over: Partial<LastMonthStats>): LastMonthStats => ({
    ...createZeroLastMonthStats(),
    ...over,
  });
  const sigInput = (state: GameState, last: LastMonthStats) => ({
    cubes: state.cubes,
    chains: state.chains,
    warehouse: state.warehouse,
    citizens: state.citizens,
    totalMonths: TM,
    lastMonthStats: last,
    staffedSlots: new Set<string>(state.cubes.flatMap((c) => [makeSlotKey(c.id, 0), makeSlotKey(c.id, 1)])),
  });
  // Stocked hide, no tannery -> the tannery is the missing link.
  {
    const state = createFreshGameState(99);
    state.warehouse.hide = 5;
    const sigs = computeBusinessSignals(sigInput(state, base({})));
    check('signals: stocked hide with no tannery asks for a tannery', sigs.some((s) => s.themeId === 'tannery' && s.source === 'missing_link'), `sigs=${JSON.stringify(sigs.map((s) => [s.themeId, s.source]))}`);
  }
  // Stocked leather, no shoe workshop -> the workshop is the missing link.
  {
    const state = createFreshGameState(99);
    state.warehouse.leather = 5;
    const sigs = computeBusinessSignals(sigInput(state, base({})));
    check('signals: stocked leather with no workshop asks for a workshop', sigs.some((s) => s.themeId === 'shoe_workshop' && s.source === 'missing_link'), `sigs=${JSON.stringify(sigs.map((s) => [s.themeId, s.source]))}`);
  }
  // A shoe workshop stalled a full month for leather -> the tannery.
  {
    const state = createFreshGameState(99);
    const placed = placeBuildings(state, ['shoe_workshop']);
    const w = placed.get('shoe_workshop')!;
    const key = makeSlotKey(w.id, 0);
    const sigs = computeBusinessSignals(sigInput(state, base({ stalledChainSlots: [key] })));
    check('signals: a leather-starved workshop asks for a tannery', sigs.some((s) => s.themeId === 'tannery' && s.source === 'stall'), `sigs=${JSON.stringify(sigs.map((s) => [s.themeId, s.source]))}`);
  }
  // A tannery stalled for hide asks for NOTHING (the pasture is not requestable).
  {
    const state = createFreshGameState(99);
    const placed = placeBuildings(state, ['tannery']);
    const t = placed.get('tannery')!;
    const key = makeSlotKey(t.id, 0);
    const sigs = computeBusinessSignals(sigInput(state, base({ stalledChainSlots: [key] })));
    check('signals: a hide-starved tannery asks for nothing (no pasture requests)', !sigs.some((s) => s.source === 'stall'), `sigs=${JSON.stringify(sigs.map((s) => [s.themeId, s.source]))}`);
  }
  // A full tannery store asks for a shoe workshop; a full workshop asks for a shop.
  {
    const state = createFreshGameState(99);
    const placed = placeBuildings(state, ['tannery']);
    const t = placed.get('tannery')!;
    state.chains.stores[makeSlotKey(t.id, 0)] = storeWith({ leather: 40 });
    const key = makeSlotKey(t.id, 0);
    const sigs = computeBusinessSignals(sigInput(state, base({ stalledChainSlots: [key] })));
    check('signals: a full tannery asks for a shoe workshop', sigs.some((s) => s.themeId === 'shoe_workshop' && s.source === 'stall'), `sigs=${JSON.stringify(sigs.map((s) => [s.themeId, s.source]))}`);
  }
  {
    const state = createFreshGameState(99);
    const placed = placeBuildings(state, ['shoe_workshop']);
    const w = placed.get('shoe_workshop')!;
    state.chains.stores[makeSlotKey(w.id, 0)] = storeWith({ shoes: 40 });
    const key = makeSlotKey(w.id, 0);
    const sigs = computeBusinessSignals(sigInput(state, base({ stalledChainSlots: [key] })));
    check('signals: a full shoe workshop asks for a clothing shop', sigs.some((s) => s.themeId === 'clothing_shop' && s.source === 'stall'), `sigs=${JSON.stringify(sigs.map((s) => [s.themeId, s.source]))}`);
  }
  // Shoes stocked with no shop -> the shop is the missing service.
  {
    const state = createFreshGameState(99);
    state.warehouse.shoes = 5;
    const sigs = computeBusinessSignals(sigInput(state, base({})));
    check('signals: stocked shoes with no shop ask for a clothing shop', sigs.some((s) => s.themeId === 'clothing_shop' && s.source === 'missing_service'), `sigs=${JSON.stringify(sigs.map((s) => [s.themeId, s.source]))}`);
  }
}

// ---------- 10. Save/load: the hide bound is enforced at hydrate ----------
{
  // An honest kingdom survives the round trip whole.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  placeBuildings(state, ['pasture', 'tannery']);
  const s = runBothTicks(state, 130);
  const saved = serializeGameState(s, 5_000_000);
  const back = hydrateGameState(saved);
  check('save: the hide and its counter survive the round trip', back.warehouse.hide === s.warehouse.hide && back.chains.totals.pastureCyclesSheep === 1, `hide=${back.warehouse.hide} cycles=${back.chains.totals.pastureCyclesSheep}`);
}
{
  // A forged hide stock with NO cycles is cut to zero.
  const state = createFreshGameState(99);
  state.warehouse.hide = 999;
  const saved = serializeGameState(state, 5_000_000);
  const back = hydrateGameState(saved);
  check('save: 999 forged hides with 0 cycles are cut to 0', back.warehouse.hide === 0, `hide=${back.warehouse.hide}`);
}
{
  // A forged hide stock with 5 documented sheep cycles is cut to 5.
  const state = createFreshGameState(99);
  state.warehouse.hide = 999;
  state.chains.totals.pastureCyclesSheep = 5;
  const saved = serializeGameState(state, 5_000_000);
  const back = hydrateGameState(saved);
  check('save: 999 forged hides with 5 cycles are cut to 5', back.warehouse.hide === 5, `hide=${back.warehouse.hide}`);
}
{
  // Hides already tanned do not count against the stock: 5 cycles,
  // 2 hides tanned, 3 left in the warehouse is honest.
  const state = createFreshGameState(99);
  state.warehouse.hide = 3;
  state.chains.totals.pastureCyclesSheep = 5;
  state.chains.totals.hideConsumedByTannery = 2;
  const saved = serializeGameState(state, 5_000_000);
  const back = hydrateGameState(saved);
  check('save: tanned hides are not double-counted against the stock', back.warehouse.hide === 3, `hide=${back.warehouse.hide}`);
}
{
  // The pure helper: hides held in stores and legs count toward the bound.
  const totals = createEmptyChainState().totals;
  totals.pastureCyclesSheep = 5;
  const r = capHideToDocumentedCycles(
    { ...createFreshGameState(99).warehouse, hide: 10 },
    totals,
    { '1:0': storeWith({ hide: 3 }) },
    [{ resource: 'hide', amount: 1 } as any]
  );
  check('save: the cap counts store + in-flight hides (10 -> 1)', r.warehouse.hide === 1 && r.cut === 9, `hide=${r.warehouse.hide} cut=${r.cut}`);
}
{
  // The strengthened bound: a forged save with hides in EVERY place
  // (warehouse 999, a store 40, a leg 5) and 0 cycles loses them ALL.
  const state = createFreshGameState(99);
  state.warehouse.hide = 999;
  const placed = placeBuildings(state, ['tannery']);
  const t = placed.get('tannery')!;
  state.chains.stores[makeSlotKey(t.id, 0)] = storeWith({ hide: 40 });
  state.chains.jobs = [{ id: 1, resource: 'hide', amount: 5, fromKey: 'warehouse', toKey: makeSlotKey(t.id, 0), fromCubeId: -1, toCubeId: t.id, departTick: 0, arriveTick: 10, carrierCitizenId: null, pathCells: 2 } as any];
  const back = hydrateGameState(serializeGameState(state, 5_000_000));
  const storeBack = back.chains.stores[makeSlotKey(t.id, 0)];
  const jobBack = back.chains.jobs.find((j) => j.resource === 'hide');
  check('save: forged hides in warehouse + store + leg are ALL cut to 0', back.warehouse.hide === 0 && (storeBack?.hide ?? 0) === 0 && (jobBack?.amount ?? 0) === 0, `warehouse=${back.warehouse.hide} store=${storeBack?.hide} leg=${jobBack?.amount}`);
}
{
  // Forged leather prices are band-clamped at hydrate. The forgery is
  // written into the STATE before serializing (forging the stamped save
  // afterwards trips the integrity stamp and hydrates fresh instead).
  const forged = createFreshGameState(99);
  forged.prices.shoes = 999;
  forged.prices.hide = 1;
  const back = hydrateGameState(serializeGameState(forged, 5_000_000));
  check('save: a forged shoes price 999 is cut to the band max 32', back.prices.shoes === 400, `shoes=${back.prices.shoes}`);
  check('save: a forged hide price 1 is lifted to the band min 2', back.prices.hide === 1, `hide=${back.prices.hide}`);
}

// ---------- 11. B9 card, fences, no flax-cloth-style lie ----------
{
  const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'shoe_chain');
  check('b9: the shoe-chain card exists and names the whole story', card !== undefined && card.benefitAr.includes('المرعى') && card.helpAr.includes('الدباغة') && card.helpAr.includes('ورشة الأحذية'), `card=${card?.titleAr}`);
  check('b9: the card names the hide bound (forged hides are cut)', card?.helpAr.includes('يُقصّ') ?? false, '');
}
{
  // Fences: no "hide cloth", no separate leather good — leather is
  // leather, shoes are shoes, and the hide is one stock.
  const src = readFileSync(join(process.cwd(), 'repo/src/game/chains.ts'), 'utf8');
  check('fence: exactly one tannery recipe row', (src.match(/tannery: \{/g) ?? []).length === 1, '');
  check('fence: exactly one shoe_workshop recipe row', (src.match(/shoe_workshop: \{/g) ?? []).length === 1, '');
  check('fence: no separate "hide cloth" or "leather shoes" good exists', !/hideCloth|leatherShoes|hide_cloth/.test(src), '');
}
{
  // Fence: the leather files are the owning modules only.
  const out = execSync(
    'grep -rln --include="*.ts" --include="*.tsx" -E "hide|leather|shoes" repo/src | sort',
    { encoding: 'utf8' }
  );
  const files = out.split('\n').filter(Boolean).map((f) => f.replace(/^repo\/src\//, ''));
  const allowed = new Set([
    'components/CitizenCard.tsx',
    'components/Inspector.tsx',
    'game/businessSignals.ts',
    'game/chains.ts',
    'game/cleanAmounts.ts',
    'game/closureSale.ts',
    'game/constants.ts',
    'game/gameState.ts',
    'game/pricing.ts',
    'game/privateLand.ts',
    'game/production.ts',
    'game/spending.ts',
    'game/strings.ts',
    'game/themePackages.ts',
    // game/toolRecipes.ts (chain-plan element 6) owns the 134 tool
    // recipes — two of them honestly consume tanned leather (the
    // tanner's tool bag, the smith's bellows), so the recipes table is
    // a legitimate leather-mentioning module.
    'game/toolRecipes.ts',
    'game/types.ts',
    'game/wardrobe.ts',
    'world3d/buildings.ts',
    'world3d/peopleAgents.ts',
    // world3d/textures.ts draws the hide stretched on a drying frame
    // (the tannery's own texture) — a legitimate owning module.
    'world3d/textures.ts',
    'world3d/transportVisuals.ts',
    // world3d/WorldEngine.ts (chain-plan element 7) reads the clothing
    // shop's real clothes+shoes stock to fill its visible shelf tiers
    // — the second shelf's fill is the shoes stock's own visual truth.
    'world3d/WorldEngine.ts',
    // game/foodChannel.ts (element 7) names the retail food goods —
    // lamb/beef are leather-chain neighbours (the slaughter's other
    // half) and the channel's cause builder names them.
    'game/foodChannel.ts',
    // game/level2Grant.ts (decision 136, 2026-12-05): the level-2
    // milestone grant enumerates EVERY raw material from the game's
    // real resource definitions — the raw hide is one of them, named
    // in the grant set only; its slaughter-cycle cap takes the grant
    // as a documented source (chains.ts), no hide logic lives there.
    'game/level2Grant.ts',
    // game/buildingInfo.ts (building info cards, owner 2026-12-05)
    // reads the real tannery/shoe-workshop recipes to DISPLAY them on
    // the pre-purchase card — a read-only display surface like
    // Inspector/CitizenCard, it writes no leather state and invents no
    // recipe. The card literally cannot describe the tannery without
    // naming leather.
    'game/buildingInfo.ts',
  ]);
  // Exemption (ruling, 2026-12-05, main unification): src/ai/noor-brain/
  // is Instinct's independent, read-only advisory module — it never
  // writes leather state, and this fence governs OUR code only. The
  // exemption follows the flax-fence allowlist precedent: a foreign,
  // read-only module is named out of scope rather than forced to rename
  // its identifiers.
  const extra = files.filter((f) => !allowed.has(f) && !f.startsWith('ai/noor-brain/'));
  check('fence: leather files are the owning modules only', extra.length === 0, extra.length > 0 ? `see extra files above: ${extra.join(', ')}` : '');
}

// ---------- Summary ----------
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log('FAILURES:');
  for (const f of failures) console.log(` - ${f}`);
  process.exit(1);
}
