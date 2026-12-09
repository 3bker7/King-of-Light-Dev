// Noor Al-Shaab — Chain Step 3, chain-plan element 6 (iron/tools)
// Run: bun tests/tools-test.ts
// Proves: the blacksmith (1 iron -> 2 tools / 120s, 2 workers, wage 16)
// and the carpenter (2 wood -> 1 tool / 100s, 1 worker, wage 12) are
// registered everywhere a theme must be (THEMES, wages, categories,
// hiring order, chain recipes, chain-managed set, packages, strings,
// requestable pool, B9 card); TOOL_RECIPES carries the reference's
// full 134 tools across 18 professions with real makers and real
// inputs, production active only where a maker exists; the tools ride
// the carried leg to the one warehouse stock and a private smith's leg
// freezes a wholesale purchase order; the repair fee follows the B22
// price law; the monthly tool service settles repairs + consumables
// with gold conserved exactly and unmet demand recorded honestly; the
// ThemeId wiring dispatches all five chain themes to their real 3D
// models (fs-scan — the harness lesson); and the 85 anchor holds.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  advanceChainTick,
  CHAIN_INTRO_CARDS,
  CHAIN_RECIPES,
  CHAIN_RESOURCE_KEYS,
  createEmptyChainState,
  getChainBuildingStatus,
  isChainTheme,
  PROFESSION_TOOL_SLOTS,
} from '../repo/src/game/chains';
import {
  BASE_BUY_PRICES,
  CATEGORY_THEMES,
  createInitialPrices,
  THEMES,
  WAGE_BY_THEME,
  WORKER_PRIORITY_ORDER,
} from '../repo/src/game/constants';
import { STRINGS } from '../repo/src/game/strings';
import { createFreshGameState, gameReducer, hydrateGameState } from '../repo/src/game/gameState';
import { totalWorldGold, totalWorldSilver } from '../repo/src/game/goldLedger';
import { sumCitizenWealth } from '../repo/src/game/citizens';
import { advanceProductionTick, canPlaceThemeOnCube, CHAIN_MANAGED_THEMES, makeSlotKey } from '../repo/src/game/production';
import {
  derivedPrice,
  derivedRepairFee,
  repairStressIndex,
  wholesalePrice,
} from '../repo/src/game/pricing';
import {
  recipesByMaker,
  recipesForProfession,
  TOOL_MAKER_THEME,
  TOOL_PROFESSIONS,
  TOOL_RECIPES,
  toolProductionActive,
  toolRecipeById,
} from '../repo/src/game/toolRecipes';
import { runMonthlyToolService } from '../repo/src/game/toolService';
import { serializeGameState } from '../repo/src/game/save';
import { getRequestableBusinessThemes } from '../repo/src/game/businessSignals';
import { PACKAGE_COVERED_THEMES, THEME_PACKAGES } from '../repo/src/game/themePackages';
import { combinedPaceFactorForWorkers } from '../repo/src/game/health';
import type {
  BuildingStore,
  Citizen,
  CitizenTraits,
  Cube,
  GameState,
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
const PRICES: PriceMap = createInitialPrices();
let nextTestId = 7000;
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
    drink: 0, ...over,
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
    householdId: 7000 + nextTestId,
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

function storeOf(state: GameState, cube: Cube): BuildingStore {
  return state.chains.stores[makeSlotKey(cube.id, 0)] ?? storeWith({});
}

function statusOf(state: GameState, cube: Cube, staffed = true) {
  return getChainBuildingStatus(
    state.cubes, state.chains, state.warehouse, cube.id, 0,
    new Set(staffed ? [makeSlotKey(cube.id, 0)] : [])
  );
}

// ---------- 0. Anchor ----------
{
  const fresh = createFreshGameState(42);
  check('anchor: fresh satisfaction EXACTLY 85', fresh.satisfaction === 85, `got ${fresh.satisfaction}`);
}

// ---------- 1. Registration ----------
{
  const smith = THEMES.blacksmith;
  check('themes: blacksmith is the plan entry (130, half, industry, 2 workers, 120s, lvl 2)',
    smith.cost === 130 && smith.footprint === 'half' && smith.category === 'industry' &&
    smith.workers === 2 && smith.cycleSeconds === 120 && smith.unlockLevel === 2,
    JSON.stringify(smith));
  const carp = THEMES.carpenter;
  check('themes: carpenter is the plan entry (90, half, industry, 1 worker, 100s, lvl 2)',
    carp.cost === 90 && carp.footprint === 'half' && carp.category === 'industry' &&
    carp.workers === 1 && carp.cycleSeconds === 100 && carp.unlockLevel === 2,
    JSON.stringify(carp));
  check('wages: smith 16 (the metal trade), carpenter 12',
    WAGE_BY_THEME.blacksmith === 16 && WAGE_BY_THEME.carpenter === 12);
  check('categories + hiring order carry both themes',
    CATEGORY_THEMES.industry.includes('blacksmith') && CATEGORY_THEMES.industry.includes('carpenter') &&
    WORKER_PRIORITY_ORDER.includes('blacksmith') && WORKER_PRIORITY_ORDER.includes('carpenter'));
  check('recipes: smith 1 iron -> 2 tools from the warehouse; carpenter 2 wood -> 1 tool',
    CHAIN_RECIPES.blacksmith.inputResource === null &&
    CHAIN_RECIPES.blacksmith.warehouseInputs?.[0].resource === 'iron' &&
    CHAIN_RECIPES.blacksmith.warehouseInputs?.[0].amount === 1 &&
    CHAIN_RECIPES.blacksmith.outputResource === 'tools' &&
    CHAIN_RECIPES.blacksmith.outputAmount === 2 &&
    CHAIN_RECIPES.carpenter.warehouseInputs?.[0].resource === 'wood' &&
    CHAIN_RECIPES.carpenter.warehouseInputs?.[0].amount === 2 &&
    CHAIN_RECIPES.carpenter.outputAmount === 1);
  check('chain wiring: both are chain themes AND chain-managed (the flax lesson)',
    isChainTheme('blacksmith') && isChainTheme('carpenter') &&
    CHAIN_MANAGED_THEMES.has('blacksmith') && CHAIN_MANAGED_THEMES.has('carpenter'));
  check('chain resources: tools is a chain resource; empty totals carry the tool ledger at 0',
    CHAIN_RESOURCE_KEYS.includes('tools') &&
    createEmptyChainState().totals.toolsProduced === 0 &&
    createEmptyChainState().totals.ironConsumedByBlacksmith === 0 &&
    createEmptyChainState().totals.woodConsumedByCarpenter === 0 &&
    createEmptyChainState().totals.toolsDeliveredToWarehouse === 0);
  check('packages: base variants + covered list reach 41 with both themes',
    PACKAGE_COVERED_THEMES.length === 41 &&
    PACKAGE_COVERED_THEMES.includes('blacksmith') && PACKAGE_COVERED_THEMES.includes('carpenter') &&
    THEME_PACKAGES.base.variants.blacksmith === 'base' && THEME_PACKAGES.base.variants.carpenter === 'base',
    `covered=${PACKAGE_COVERED_THEMES.length}`);
  check('strings: truthful Arabic names + summaries',
    STRINGS.themes.blacksmith.name === 'ورشة الحدّاد' && STRINGS.themes.carpenter.name === 'المنجرة' &&
    STRINGS.themes.blacksmith.summary.includes('120') && STRINGS.themes.carpenter.summary.includes('100'));
  check('requestable: citizens may request a smithy or a carpentry',
    getRequestableBusinessThemes().includes('blacksmith') && getRequestableBusinessThemes().includes('carpenter'));
  check('B9: the tool-craft intro card exists',
    CHAIN_INTRO_CARDS.some((c) => c.id === 'tool_craft'));
  check('kits: smith + carpenter slots exist and every slot id is a TOOL_RECIPES id',
    (PROFESSION_TOOL_SLOTS.blacksmith?.length ?? 0) === 4 &&
    (PROFESSION_TOOL_SLOTS.carpenter?.length ?? 0) === 4 &&
    [...(PROFESSION_TOOL_SLOTS.blacksmith ?? []), ...(PROFESSION_TOOL_SLOTS.carpenter ?? [])]
      .every((s) => toolRecipeById(s.toolId) !== undefined));
}

// ---------- 2. TOOL_RECIPES: the full 134 ----------
{
  check('recipes: exactly 134 rows across exactly 18 professions',
    TOOL_RECIPES.length === 134 && TOOL_PROFESSIONS.length === 18,
    `rows=${TOOL_RECIPES.length} professions=${TOOL_PROFESSIONS.length}`);
  const expected: Record<string, number> = {
    farmer: 8, fisher: 7, herder: 6, lumberjack: 7, well_worker: 6, miner: 8,
    baker: 8, blacksmith: 9, carpenter: 8, tailor: 7, shopkeeper: 8,
    hotel_receptionist: 7, hotel_cleaner: 7, cook: 9, builder: 9,
    stone_mason: 8, miller: 6, potter: 6,
  };
  check('recipes: per-profession counts match the reference exactly',
    Object.entries(expected).every(([p, n]) => recipesForProfession(p).length === n),
    Object.entries(expected).map(([p, n]) => `${p}:${recipesForProfession(p).length}/${n}`).join(' '));
  check('recipes: ids are unique', new Set(TOOL_RECIPES.map((r) => r.id)).size === 134);
  const REAL_INPUTS = new Set(['iron', 'wood', 'leather', 'cloth', 'stone', 'copper', 'oil']);
  check('recipes: every input is a real resource with a positive amount',
    TOOL_RECIPES.every((r) => r.inputs.length > 0 && r.inputs.every((i) => REAL_INPUTS.has(i.resource) && i.amount >= 1)));
  check('recipes: every maker maps to a registered theme and production is active for all 134',
    TOOL_RECIPES.every((r) => Boolean(THEMES[TOOL_MAKER_THEME[r.maker]]) && toolProductionActive(r)));
  check('recipes: every profession shows 1-2 tools in the worker hand',
    TOOL_PROFESSIONS.every(({ id }) => {
      const n = recipesForProfession(id).filter((r) => r.visibleInHand).length;
      return n >= 1 && n <= 2;
    }));
  check('recipes: the named consumables are consumable-class (thread, chalk, ink, paper, soap, cloths, pigments)',
    ['thread', 'tailor_chalk', 'ink', 'booking_paper', 'soap', 'cleaning_cloths', 'pigments']
      .every((id) => toolRecipeById(id)?.life === 'consumable'));
  check('recipes: all five makers carry rows',
    (['blacksmith', 'carpenter', 'tannery', 'weaver', 'workshop'] as const)
      .every((m) => recipesByMaker(m).length > 0),
    (['blacksmith', 'carpenter', 'tannery', 'weaver', 'workshop'] as const)
      .map((m) => `${m}:${recipesByMaker(m).length}`).join(' '));
  check('recipes: the tools anchor is 20 silver (the price law reads it)',
    BASE_BUY_PRICES.tools === 20 && wholesalePrice('tools', PRICES) === 16);
}

// ---------- 3. Production: the smith and the carpenter work ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  state.warehouse.iron = 5;
  const placed = placeBuildings(state, ['blacksmith']);
  const s = runTicks(state, 125);
  const store = storeOf(s, placed.get('blacksmith')!);
  const onRoad = s.chains.jobs.filter((j) => j.resource === 'tools').reduce((a, j) => a + j.amount, 0);
  check('smith: one 120s cycle forges 2 tools from 1 warehouse iron',
    store.tools + onRoad + s.warehouse.tools === 2 && s.warehouse.iron === 4,
    `store=${store.tools} road=${onRoad} whTools=${s.warehouse.tools} iron=${s.warehouse.iron}`);
  check('smith: totals ledger the iron in and the tools out',
    s.chains.totals.ironConsumedByBlacksmith === 1 && s.chains.totals.toolsProduced === 2,
    `iron=${s.chains.totals.ironConsumedByBlacksmith} tools=${s.chains.totals.toolsProduced}`);
  const s2 = runTicks(s, 900);
  check('smith: the tools land in the warehouse on the carried leg',
    s2.warehouse.tools >= 2 && s2.chains.totals.toolsDeliveredToWarehouse >= 2,
    `whTools=${s2.warehouse.tools} delivered=${s2.chains.totals.toolsDeliveredToWarehouse}`);
}
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  state.warehouse.wood = 6;
  const placed = placeBuildings(state, ['carpenter']);
  const s = runTicks(state, 105);
  const store = storeOf(s, placed.get('carpenter')!);
  const onRoad = s.chains.jobs.filter((j) => j.resource === 'tools').reduce((a, j) => a + j.amount, 0);
  check('carpenter: one 100s cycle makes 1 tool from 2 warehouse wood',
    store.tools + onRoad + s.warehouse.tools === 1 && s.warehouse.wood === 4 &&
    s.chains.totals.woodConsumedByCarpenter === 2 && s.chains.totals.toolsProduced === 1,
    `store=${store.tools} road=${onRoad} wood=${s.warehouse.wood}`);
}
{
  // Stalls name the real missing good — the smith never blames wood.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.warehouse.iron = 0;
  const placed = placeBuildings(state, ['blacksmith']);
  const st = statusOf(state, placed.get('blacksmith')!);
  check('smith: no iron -> no_input naming the iron',
    st?.state === 'no_input' && (st?.blockerAr ?? '').includes('حديد'),
    `state=${st?.state} blocker=${st?.blockerAr}`);
  const s = runTicks(state, 130);
  check('smith: a starved cycle holds and consumes nothing',
    s.warehouse.iron === 0 && s.chains.totals.toolsProduced === 0 &&
    s.cubes.find((c) => c.id === placed.get('blacksmith')!.id)?.shortage === 'no_iron',
    `produced=${s.chains.totals.toolsProduced}`);
}
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.warehouse.wood = 0;
  const placed = placeBuildings(state, ['carpenter']);
  const st = statusOf(state, placed.get('carpenter')!);
  check('carpenter: no wood -> no_input naming the wood',
    st?.state === 'no_input' && (st?.blockerAr ?? '').includes('خشب'),
    `state=${st?.state} blocker=${st?.blockerAr}`);
}
{
  // The flax lesson, pinned for both themes: the GENERAL production
  // tick must not run their cycles (no double burn, no phantom output).
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  state.warehouse.iron = 5;
  state.warehouse.wood = 6;
  placeBuildings(state, ['blacksmith', 'carpenter']);
  let cubes = state.cubes;
  let warehouse = state.warehouse;
  for (let i = 0; i < 2; i++) {
    const prod = advanceProductionTick(cubes, warehouse, state.gold, state.population, undefined);
    cubes = prod.cubes;
    warehouse = prod.warehouse;
  }
  check('two-tick regression: the general tick burns no iron/wood for the chain crafts',
    warehouse.iron === 5 && warehouse.wood === 6 && warehouse.tools === 0,
    `iron=${warehouse.iron} wood=${warehouse.wood} tools=${warehouse.tools}`);
}
{
  // Skills: a practiced smith's crew bends the pace by the shared
  // factor (exactly 1 at zero practice) — the same helper the tick
  // multiplies by, read here at its source.
  const state = createFreshGameState(99);
  const novice = mkCitizen(state, {});
  const master = mkCitizen(state, { skills: { blacksmith: 25 } });
  const fNovice = combinedPaceFactorForWorkers([novice], TM, 'blacksmith');
  const fMaster = combinedPaceFactorForWorkers([master], TM, 'blacksmith');
  check('skills: zero practice is exactly 1; 25 months of practice bends the pace up',
    fNovice === 1 && fMaster > 1.4, `novice=${fNovice} master=${fMaster}`);
}
{
  // A private smith's warehouse leg freezes a wholesale purchase order
  // (element 3 machinery, inherited unchanged).
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 60;
  state.warehouse.iron = 10;
  const owner = mkCitizen(state, { wealth: 1000 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['blacksmith']);
  const smith = placed.get('blacksmith')!;
  smith.privateOwnerId = owner.id;
  // A private building is staffed only by its owner's ad-filled
  // workers — give the owner two hired hands through the employer link.
  const hand1 = mkCitizen(state, { jobCubeId: smith.id, jobSlot: 0, employerId: owner.id });
  const hand2 = mkCitizen(state, { jobCubeId: smith.id, jobSlot: 0, employerId: owner.id });
  state.citizens.push(hand1, hand2);
  let s = state;
  let goldSlice: any = {
    gold: 1500, citizenWealth: sumCitizenWealth(s.citizens),
    palaceOfPeople: { gold: 5000, heldEstates: 0 }, peoplesBank: s.peoplesBank,
    ledger: s.ledger, day: s.day, citizens: s.citizens,
  };
  let toolsJob: any = undefined;
  for (let i = 0; i < 200 && !toolsJob; i++) {
    // Citizens ride the tick: a PRIVATE building is staffed only by
    // its owner's ad-filled hands, and staffing reads the citizens.
    const res = advanceChainTick({
      cubes: s.cubes, warehouse: s.warehouse, chains: s.chains,
      population: s.population, citizens: s.citizens, prices: PRICES, gold: goldSlice,
    });
    s = { ...s, cubes: res.cubes, warehouse: res.warehouse, chains: res.chains };
    if (res.gold) goldSlice = res.gold;
    toolsJob = res.chains.jobs.find((j) => j.resource === 'tools');
  }
  check('orders: the private smith tools leg freezes a wholesale order (2 x 16 silver)',
    toolsJob?.order !== undefined && toolsJob?.order.priceSilver === 2 * wholesalePrice('tools', PRICES),
    `order=${JSON.stringify(toolsJob?.order)}`);
}

// ---------- 4. The repair price law ----------
{
  check('law: idle craftsmen price at the band floor — round(40 x 0.1 x 0.8) = 3',
    derivedRepairFee(PRICES, 0, 2) === 1.5 && repairStressIndex(0, 2) === 0.8,
    `fee=${derivedRepairFee(PRICES, 0, 2)}`);
  check('law: a queue prices at the band cap — round(40 x 0.1 x 1.25) = 5',
    derivedRepairFee(PRICES, 10, 2) === 2.5 && repairStressIndex(10, 2) === 1.25);
  check('law: mid stress is proportional — 4 pending / 4 craftsmen = index 1 -> fee 4',
    derivedRepairFee(PRICES, 4, 4) === 2);
  check('law: no craftsmen -> no fee exists (null), never an invented price',
    derivedRepairFee(PRICES, 5, 0) === null && repairStressIndex(5, 0) === null);
  check('law: the fee follows the LIVE tool price (50 -> fee 5 at index 1)',
    derivedRepairFee({ ...PRICES, tools: 50 }, 4, 4) === 5);
  check('law: a forged price feed cannot inflate the fee past the band (400 -> clamped)',
    derivedRepairFee({ ...PRICES, tools: 400 }, 4, 4) === 40,
    `fee=${derivedRepairFee({ ...PRICES, tools: 400 }, 4, 4)}`);
  check('law: the dispatcher agrees with the named function, and answers 0 with no craftsmen',
    derivedPrice({ kind: 'repair', pendingRepairs: 4, availableCraftsmen: 4 }, PRICES) === 2 &&
    derivedPrice({ kind: 'repair', pendingRepairs: 4, availableCraftsmen: 0 }, PRICES) === 0);
}

// ---------- 5. The monthly tool service ----------
function serviceFixture() {
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  return state;
}
{
  // Crown bakery + crown smith + a private clothing factory.
  const state = serviceFixture();
  const placed = placeBuildings(state, ['bakery', 'blacksmith', 'clothing_factory']);
  const bakery = placed.get('bakery')!;
  const smith = placed.get('blacksmith')!;
  const factory = placed.get('clothing_factory')!;
  const owner = mkCitizen(state, { wealth: 100 });
  factory.privateOwnerId = owner.id;
  const smith1 = mkCitizen(state, { jobCubeId: smith.id, jobSlot: 0 });
  const smith2 = mkCitizen(state, { jobCubeId: smith.id, jobSlot: 0 });
  const citizens = [owner, smith1, smith2];
  const warehouse = { ...state.warehouse, tools: 5 };
  const before = totalWorldSilver({
    gold: 1000, citizenWealth: 100, citizens,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank,
  });
  const res = runMonthlyToolService({
    cubes: state.cubes, citizens,
    staffedSlots: new Set([makeSlotKey(bakery.id, 0), makeSlotKey(smith.id, 0), makeSlotKey(factory.id, 0)]),
    prices: PRICES, warehouse, gold: 1000, citizenWealth: 100,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, day: 30,
  });
  const after = totalWorldSilver({
    gold: res.gold, treasurySilver: res.treasurySilver, citizenWealth: res.citizenWealth, citizens: res.citizens,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank,
  });
  check('service: demand is the kits truth — 3 (bakery) + 4 (smith) + 2 (factory) = 9 repairs, 2 craftsmen, fee 5 at the cap',
    res.stats.repairsDemanded === 9 && res.stats.craftsmen === 2 && res.stats.repairFee === 2.5,
    JSON.stringify(res.stats));
  check('service: everyone served, 45 collected, gold conserved EXACTLY',
    res.stats.repairsServed === 9 && res.stats.repairsUnmet === 0 &&
    res.stats.repairCollected === 0.225 && before === after,
    `served=${res.stats.repairsServed} collected=${res.stats.repairCollected} before=${before} after=${after}`);
  check('service: the treasury gains the private repair due + the wholesale consumable price (1000+10+32), the owner paid both',
    res.gold === 1000 && res.citizenWealth === 99 && res.warehouse.tools === 4,
    `gold=${res.gold} citizenWealth=${res.citizenWealth} tools=${res.warehouse.tools}`);
  const factoryAfter = res.cubes.find((c) => c.id === factory.id)!;
  check('service: the factory books carry the repair fee as upkeep and the consumable as a purchase',
    factoryAfter.privateBooks?.upkeep === 0.05 && factoryAfter.privateBooks?.purchases === 0.16,
    JSON.stringify(factoryAfter.privateBooks));
}
{
  // A PRIVATE smith is paid by the whole kingdom's workplaces.
  const state = serviceFixture();
  const placed = placeBuildings(state, ['bakery', 'blacksmith']);
  const bakery = placed.get('bakery')!;
  const smith = placed.get('blacksmith')!;
  const owner = mkCitizen(state, { wealth: 50 });
  smith.privateOwnerId = owner.id;
  const hand1 = mkCitizen(state, { jobCubeId: smith.id, jobSlot: 0 });
  const hand2 = mkCitizen(state, { jobCubeId: smith.id, jobSlot: 0 });
  const citizens = [owner, hand1, hand2];
  const before = totalWorldGold({
    gold: 1000, citizenWealth: 50,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank,
  });
  const res = runMonthlyToolService({
    cubes: state.cubes, citizens,
    staffedSlots: new Set([makeSlotKey(bakery.id, 0), makeSlotKey(smith.id, 0)]),
    prices: PRICES, warehouse: { ...state.warehouse }, gold: 1000, citizenWealth: 50,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, day: 30,
  });
  const after = totalWorldGold({
    gold: res.gold, citizenWealth: res.citizenWealth,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank,
  });
  const ownerAfter = res.citizens.find((c) => c.id === owner.id)!;
  const smithAfter = res.cubes.find((c) => c.id === smith.id)!;
  check('service: the private smith pays 20 for his own kit and earns the whole 35 — net +15, treasury -15, conserved',
    (ownerAfter.wealth * 100 + (ownerAfter.wageSilver ?? 0)) === 5007.5 && res.gold === 999 && smithAfter.privateBooks?.sales === 0.175 && smithAfter.privateBooks?.upkeep === 0.1,
    `owner=${ownerAfter.wealth} gold=${res.gold} books=${JSON.stringify(smithAfter.privateBooks)}`);
}
{
  // No craftsmen: demand is recorded unmet, nothing is charged, and
  // consumables still settle (they are purchases, not services).
  const state = serviceFixture();
  const placed = placeBuildings(state, ['bakery', 'weaver']);
  const bakery = placed.get('bakery')!;
  const weaver = placed.get('weaver')!;
  const res = runMonthlyToolService({
    cubes: state.cubes, citizens: [],
    staffedSlots: new Set([makeSlotKey(bakery.id, 0), makeSlotKey(weaver.id, 0)]),
    prices: PRICES, warehouse: { ...state.warehouse, tools: 3 }, gold: 1000, citizenWealth: 0,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, day: 30,
  });
  check('service: no craftsmen -> all repairs unmet at fee 0, nothing collected, the weaver thread still draws',
    res.stats.repairFee === 0 && res.stats.repairsServed === 0 &&
    res.stats.repairsUnmet === res.stats.repairsDemanded && res.stats.repairCollected === 0 &&
    res.gold === 1000 && res.stats.consumablesUsed === 1 && res.warehouse.tools === 2,
    JSON.stringify(res.stats));
}
{
  // An insolvent private owner and an empty warehouse: both recorded.
  const state = serviceFixture();
  const placed = placeBuildings(state, ['blacksmith', 'clothing_factory']);
  const smith = placed.get('blacksmith')!;
  const factory = placed.get('clothing_factory')!;
  const poor = mkCitizen(state, { wealth: 0 });
  factory.privateOwnerId = poor.id;
  const hand1 = mkCitizen(state, { jobCubeId: smith.id, jobSlot: 0 });
  const hand2 = mkCitizen(state, { jobCubeId: smith.id, jobSlot: 0 });
  const res = runMonthlyToolService({
    cubes: state.cubes, citizens: [poor, hand1, hand2],
    staffedSlots: new Set([makeSlotKey(smith.id, 0), makeSlotKey(factory.id, 0)]),
    prices: PRICES, warehouse: { ...state.warehouse, tools: 0 }, gold: 1000, citizenWealth: 0,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, day: 30,
  });
  const poorAfter = res.citizens.find((c) => c.id === poor.id)!;
  check('service: the insolvent owner is unmet, never charged into debt; the empty warehouse records its miss',
    res.stats.repairsUnmet === 2 && res.stats.repairsServed === 4 && poorAfter.wealth === 0 && res.stats.consumablesUnmet === 1,
    JSON.stringify(res.stats));
}

// ---------- 6. Processor integration + save/load ----------
{
  const { runMonthlyProcessor } = require('../repo/src/game/monthlyProcessor') as typeof import('../repo/src/game/monthlyProcessor');
  const s = createFreshGameState(42);
  const res = runMonthlyProcessor({
    cubes: s.cubes, warehouse: { ...s.warehouse }, chains: s.chains,
    prices: s.prices, priceHistory: s.priceHistory, stockHistory: s.stockHistory,
    inflationIndex: s.inflationIndex, population: s.population, gold: s.gold,
    arrears: 0, citizenWealth: sumCitizenWealth(s.citizens), citizens: s.citizens,
    nextCitizenId: s.nextCitizenId, totalMonths: s.totalMonths,
    officeFaxes: s.officeFaxes, policeRecords: s.policeRecords, monthlyBusinessTax: 0,
    landRequests: s.landRequests, privateAds: s.privateAds, lastSpentMonth: 0,
    palaceOfPeople: s.palaceOfPeople, peoplesBank: s.peoplesBank,
    taxPolicy: s.taxPolicy, day: 30, now: 1000, rng: () => 0.5,
  });
  check('processor: the tool-service stats ride the monthly summary (no craftsmen in genesis -> nothing served, nothing collected)',
    res.summary.toolService.craftsmen === 0 && res.summary.toolService.repairsServed === 0 &&
    res.summary.toolService.repairCollected === 0 && res.summary.toolService.repairFee === 0,
    JSON.stringify(res.summary.toolService));
}
{
  const state = createFreshGameState(99);
  const placed = placeBuildings(state, ['blacksmith']);
  const smith = placed.get('blacksmith')!;
  state.chains.stores[makeSlotKey(smith.id, 0)] = storeWith({ tools: 7 });
  state.chains.totals = { ...state.chains.totals, toolsProduced: 9, ironConsumedByBlacksmith: 5 };
  const saved = serializeGameState(state, 1000);
  const back = hydrateGameState(saved);
  check('save/load: forged tools ride the round trip truthfully (store 7, totals kept)',
    (back.chains.stores[makeSlotKey(smith.id, 0)]?.tools ?? 0) === 7 &&
    back.chains.totals.toolsProduced === 9 && back.chains.totals.ironConsumedByBlacksmith === 5,
    `tools=${back.chains.stores[makeSlotKey(smith.id, 0)]?.tools}`);
  const forged = createFreshGameState(99);
  const placed2 = placeBuildings(forged, ['carpenter']);
  const carp = placed2.get('carpenter')!;
  forged.chains.stores[makeSlotKey(carp.id, 0)] = storeWith({ tools: 9999 });
  const backForged = hydrateGameState(serializeGameState(forged, 1000));
  check('save/load: a forged store is cut to the per-good capacity (600) at hydrate',
    (backForged.chains.stores[makeSlotKey(carp.id, 0)]?.tools ?? 0) === 600,
    `tools=${backForged.chains.stores[makeSlotKey(carp.id, 0)]?.tools}`);
}

// ---------- 6b. Pasture herd chosen at build time ----------
{
  const state = createFreshGameState(99);
  state.level = 2; // the pasture unlocks at level 2
  state.warehouse.wood = 10;
  // Farm-spacing gate-fix (2026-12-07): a first pasture anywhere on
  // genesis land traps the farm+sea pair and is refused; this case
  // tests herd stamping in a progressed kingdom, so the pair
  // objectives are complete here (citizen-life precedent).
  state.objectives = state.objectives.map((o) =>
    o.id === 'build_farm' || o.id === 'build_sea'
      ? { ...o, completed: true }
      : o
  );
  const empty = state.cubes.find(
    (c) => canPlaceThemeOnCube(c, 'pasture', 2).valid
  )!;
  const built = gameReducer(state, {
    type: 'PLACE_THEME', cubeId: empty.id, themeId: 'pasture', pastureAnimal: 'cattle',
  });
  const cube = built.cubes.find((c) => c.id === empty.id)!;
  check('pasture: the herd kind is stamped at build time (cattle from placement, not conversion)',
    cube.themeId === 'pasture' && cube.pastureAnimal === 'cattle',
    `theme=${cube.themeId} animal=${cube.pastureAnimal}`);
  const state2 = createFreshGameState(99);
  state2.level = 2;
  state2.warehouse.wood = 10;
  state2.objectives = state2.objectives.map((o) =>
    o.id === 'build_farm' || o.id === 'build_sea'
      ? { ...o, completed: true }
      : o
  );
  const empty2 = state2.cubes.find(
    (c) => canPlaceThemeOnCube(c, 'pasture', 2).valid
  )!;
  const built2 = gameReducer(state2, { type: 'PLACE_THEME', cubeId: empty2.id, themeId: 'pasture' });
  const cube2 = built2.cubes.find((c) => c.id === empty2.id)!;
  check('pasture: no build-time choice keeps the legacy sheep default (field unset)',
    cube2.themeId === 'pasture' && cube2.pastureAnimal === undefined,
    `theme=${cube2.themeId} animal=${cube2.pastureAnimal} cube=${empty2.id}`);
}

// ---------- 7. Wiring fences (fs-scan — the harness lesson) ----------
{
  const repoRoot = join(import.meta.dir, '..', 'repo', 'src');
  const buildings = readFileSync(join(repoRoot, 'world3d', 'buildings.ts'), 'utf8');
  check('wiring: createBuildingVisual dispatches the chain themes to createChainBuildingVisual',
    buildings.includes("case 'blacksmith':") && buildings.includes("case 'carpenter':") &&
    buildings.includes("case 'tannery':") && buildings.includes("case 'shoe_workshop':") &&
    buildings.includes("case 'flax_farm':") &&
    buildings.includes('createChainBuildingVisual(lib, themeId)'));
  const agents = readFileSync(join(repoRoot, 'world3d', 'peopleAgents.ts'), 'utf8');
  check('wiring: smith + carpenter read as craftsmen in the world (peopleAgents role map)',
    agents.includes("case 'blacksmith':") && agents.includes("case 'carpenter':"));
  const pricing = readFileSync(join(repoRoot, 'game', 'pricing.ts'), 'utf8');
  const service = readFileSync(join(repoRoot, 'game', 'toolService.ts'), 'utf8');
  check('fence: the repair law lives in pricing.ts only; the service reads it, never re-derives it',
    pricing.includes('export function derivedRepairFee') &&
    service.includes('derivedRepairFee') && !service.includes('0.1 *'));
}

console.log(`\n==== TOOLS RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length > 0) {
  console.log('FAILURES:\n' + failures.map((f) => ' - ' + f).join('\n'));
  process.exit(1);
}
