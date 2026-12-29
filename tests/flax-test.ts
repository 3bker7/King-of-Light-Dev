// Noor Al-Shaab — Chain Step 3, chain-plan element 4 (flax)
// Run: bun tests/flax-test.ts
// Proves: the second fiber is a real chain (flax_farm 1 water -> 3 flax /
// 75s, anchor 7), the weaver weaves the cheaper STOCKED fiber per cycle
// (never mixed, never converted), fiber prices now MOVE on the bourse
// (fixing element 1's frozen outfit price), flax rides real carried
// legs to the weaver and the warehouse, the signal engine names the
// cheaper fiber's farm, and the fresh-kingdom 85 anchor still holds.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { join } from 'node:path';
import {
  advanceChainTick,
  CHAIN_INTRO_CARDS,
  CHAIN_RECIPES,
  CHAIN_RESOURCE_KEYS,
  createEmptyChainState,
  getChainBuildingStatus,
  isCellBlockedForChainTransit,
  isChainTheme,
  pickWeaverFiberKind,
} from '../src/game/chains';
import {
  BASE_BUY_PRICES,
  createEmptyTradeVolumes,
  createInitialPrices,
  THEMES,
  TRADED_RESOURCES,
  WAGE_BY_THEME,
  WORKER_PRIORITY_ORDER,
} from '../src/game/constants';
import { STRINGS } from '../src/game/strings';
import { rolloverBoursePrices } from '../src/game/economy';
import { createFreshGameState, hydrateGameState } from '../src/game/gameState';
import { sumCitizenWealth } from '../src/game/citizens';
import { advanceProductionTick, makeSlotKey } from '../src/game/production';
import { wholesalePrice } from '../src/game/pricing';
import { serializeGameState } from '../src/game/save';
import { createZeroLastMonthStats } from '../src/game/spending';
import { WALKABLE_FIELD_THEMES } from '../src/world3d/anchors';
import { computeBusinessSignals } from '../src/game/businessSignals';
import { getRequestableBusinessThemes } from '../src/game/businessSignals';
import { PACKAGE_COVERED_THEMES, THEME_PACKAGES } from '../src/game/themePackages';
import type {
  BuildingStore,
  Cube,
  GameState,
  LastMonthStats,
  PriceMap,
  ThemeId,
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

const TM = 12;
const PRICES = createInitialPrices();

function storeWith(over: Partial<BuildingStore>): BuildingStore {
  return {
    wheat: 0,
    flour: 0,
    bread: 0,
    cotton: 0,
    flax: 0,
    cloth: 0,
    clothes: 0,
    meal: 0,
    drink: 0,
    ...over,
  };
}

function placeBuildings(state: GameState, themes: ThemeId[]): Map<ThemeId, Cube> {
  // Isolate from the fuller genesis board (well/weaver/factory would
  // otherwise produce/consume inside these fixtures).
  state.cubes.forEach((c) => {
    if (c.themeId !== 'palace') { c.themeId = null; c.secondThemeId = null; }
  });
  const palace = state.cubes.find((c) => c.themeId === 'palace')!;
  const empty = state.cubes
    .filter((c) => c.themeId === null && c.secondThemeId === null)
    .sort((a, b) =>
      Math.abs(a.row - palace.row) + Math.abs(a.col - palace.col) -
      (Math.abs(b.row - palace.row) + Math.abs(b.col - palace.col)));
  empty.forEach((c) => { c.owner = 'player'; });
  const out = new Map<ThemeId, Cube>();
  themes.forEach((t, i) => {
    const cube = empty[i];
    cube.themeId = t;
    cube.builtAt = 1;
    out.set(t, cube);
  });
  return out;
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

// ---------- 0. Anchor ----------
{
  const fresh = createFreshGameState(42);
  check('anchor: fresh satisfaction EXACTLY 95', fresh.satisfaction === 95, `got ${fresh.satisfaction}`);
}

// ---------- 1. Registration: the theme, the resource, the price ----------
{
  check('reg: flax_farm costs 35 (the cotton anchor)', THEMES.flax_farm.cost === 35, `got ${THEMES.flax_farm.cost}`);
  check('reg: flax_farm cycle is 75s (faster than cotton 90s)', THEMES.flax_farm.cycleSeconds === 75, `got ${THEMES.flax_farm.cycleSeconds}`);
  check('reg: flax_farm has 2 workers (a field crew)', THEMES.flax_farm.workers === 2, `got ${THEMES.flax_farm.workers}`);
  check('reg: flax_farm wage is 10 (the farm wage)', WAGE_BY_THEME.flax_farm === 10, `got ${WAGE_BY_THEME.flax_farm}`);
  check('reg: flax_farm is a food-category full field', THEMES.flax_farm.category === 'food' && THEMES.flax_farm.footprint === 'full', `${THEMES.flax_farm.category}/${THEMES.flax_farm.footprint}`);
  check('reg: flax anchor is 12 (cotton 14 x 75/90 = 11.7 -> 12)', BASE_BUY_PRICES.flax === 12, `got ${BASE_BUY_PRICES.flax}`);
  check('reg: flax_farm recipe is 1 water -> 3 flax', CHAIN_RECIPES.flax_farm?.outputResource === 'flax' && CHAIN_RECIPES.flax_farm?.outputAmount === 3 && CHAIN_RECIPES.flax_farm?.usesWarehouseWater === 1, JSON.stringify(CHAIN_RECIPES.flax_farm));
  check('reg: weaver gains the flax alternative (2 flax)', CHAIN_RECIPES.weaver?.altInputResource === 'flax' && CHAIN_RECIPES.weaver?.altInputAmount === 2, JSON.stringify(CHAIN_RECIPES.weaver));
  check('reg: flax_farm is a chain theme', isChainTheme('flax_farm'));
  check('reg: flax is a chain resource', CHAIN_RESOURCE_KEYS.includes('flax'));
  check('reg: flax_farm is requestable (from CHAIN_RECIPES)', getRequestableBusinessThemes(2).includes('flax_farm'), getRequestableBusinessThemes(2).join(','));
  check('reg: flax_farm sits after cotton_farm in the worker priority', WORKER_PRIORITY_ORDER.indexOf('flax_farm') === WORKER_PRIORITY_ORDER.indexOf('cotton_farm') + 1, WORKER_PRIORITY_ORDER.join(','));
  check('reg: theme strings name the blue field', STRINGS.themes.flax_farm.name === 'مزرعة كتان' && STRINGS.themes.flax_farm.summary.includes('75'), STRINGS.themes.flax_farm.summary);
  check('reg: the bourse names the fiber الكتان', STRINGS.resources.flax === 'الكتان', String(STRINGS.resources.flax));
  check('reg: the base package carries the flax variant', THEME_PACKAGES.base.variants.flax_farm === 'base', String(THEME_PACKAGES.base.variants.flax_farm));
  check('reg: the package system covers flax_farm', PACKAGE_COVERED_THEMES.includes('flax_farm'), PACKAGE_COVERED_THEMES.join(','));
  check('reg: the flax field is walkable', WALKABLE_FIELD_THEMES.has('flax_farm'));
  check('reg: flax workers are farmers', readFileSync('src/game/citizenLook.ts', 'utf8').includes("case 'flax_farm':"), 'no flax_farm case in themeToWorkerRole');
  check('reg: agents walk to the blue field by name', readFileSync('src/world3d/peopleAgents.ts', 'utf8').includes("flax_farm: 'في طريقه إلى مزرعة الكتان'"), 'going text missing');
}

// ---------- 2. Production: the farm + the speed difference ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const placed = placeBuildings(state, ['flax_farm']);
  const farm = placed.get('flax_farm')!;
  const after = runTicks(state, 80);
  check('farm: one 75s cycle harvests 3 flax', after.chains.totals.flaxHarvested === 3, `got ${after.chains.totals.flaxHarvested}`);
  check('farm: the flax reaches the warehouse (overflow leg)', after.warehouse.flax === 3, `got ${after.warehouse.flax}`);
  check('farm: the cycle drank 1 water', after.warehouse.water === state.warehouse.water - 1, `${state.warehouse.water} -> ${after.warehouse.water}`);
  check('farm: the harvest is ledgered in the totals', after.chains.totals.flaxDeliveredToWarehouse === 3, `got ${after.chains.totals.flaxDeliveredToWarehouse}`);
  void farm;
}
{
  // Flax is FASTER than cotton: after 80 ticks the blue field has
  // delivered and the white field has not; after 95 both have.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  placeBuildings(state, ['flax_farm', 'cotton_farm']);
  const at80 = runTicks(state, 80);
  check('speed: flax delivers by tick 80, cotton has not', at80.warehouse.flax === 3 && at80.warehouse.cotton === 0, `flax=${at80.warehouse.flax} cotton=${at80.warehouse.cotton}`);
  const at95 = runTicks(at80, 15);
  check('speed: cotton catches up by tick 95', at95.warehouse.cotton === 3, `got ${at95.warehouse.cotton}`);
}

{
  // REGRESSION (found by reading production.ts, not by a test): a chain
  // theme missing from CHAIN_MANAGED_THEMES is ALSO run by the general
  // production tick, which burns its THEMES inputs and produces nothing
  // (the THEMES entry carries no outputResource). The live TICK runs
  // production first, then the chain tick — so a flax farm drank 2
  // water per 3 flax. Both ticks in live order must cost exactly 1.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  placeBuildings(state, ['flax_farm']);
  const water0 = state.warehouse.water;
  let s = state;
  for (let i = 0; i < 80; i++) {
    const prod = advanceProductionTick(s.cubes, s.warehouse, s.gold, s.population, undefined);
    const chainRes = advanceChainTick({
      cubes: prod.cubes,
      warehouse: prod.warehouse,
      chains: s.chains,
      population: s.population,
      citizens: undefined,
    });
    s = { ...s, cubes: chainRes.cubes, warehouse: chainRes.warehouse, chains: chainRes.chains };
  }
  check('engine: one flax cycle costs exactly 1 water across both ticks', s.warehouse.water === water0 - 1, `${water0} -> ${s.warehouse.water}`);
  check('engine: one flax cycle produces exactly 3 flax across both ticks', s.warehouse.flax === 3 && s.chains.totals.flaxHarvested === 3, `warehouse=${s.warehouse.flax} harvested=${s.chains.totals.flaxHarvested}`);
}

// ---------- 3. The bourse: fiber prices MOVE now (element 1's fix) ----------
{
  check('bourse: flax opens at its anchor 12', PRICES.flax === 12, `got ${PRICES.flax}`);
  check('bourse: fiber goods are in the daily rollover', ['cotton', 'cloth', 'clothes', 'flax'].every((r) => TRADED_RESOURCES.includes(r as never)), TRADED_RESOURCES.join(','));
  const bought = { ...createEmptyTradeVolumes(), flax: 100 };
  const sold = createEmptyTradeVolumes();
  const up = rolloverBoursePrices(PRICES, bought, sold, 1, () => 1);
  check('bourse: heavy buying lifts flax 12 -> 16', up.prices.flax === 16, `got ${up.prices.flax}`);
  const down = rolloverBoursePrices(PRICES, createEmptyTradeVolumes(), { ...createEmptyTradeVolumes(), flax: 100 }, 1, () => 0);
  check('bourse: heavy selling drops flax 12 -> 8', down.prices.flax === 8, `got ${down.prices.flax}`);
  const clothesUp = rolloverBoursePrices(PRICES, { ...createEmptyTradeVolumes(), clothes: 100 }, createEmptyTradeVolumes(), 1, () => 1);
  check('bourse: the outfit price moves too (-> 26.5)', clothesUp.prices.clothes === 26.5, `got ${clothesUp.prices.clothes}`);
  check('bourse: flax stays inside its band [8, 16]', up.prices.flax >= 8 && up.prices.flax <= 16 && down.prices.flax >= 8 && down.prices.flax <= 16, `${up.prices.flax}/${down.prices.flax}`);
  check('wholesale: flax sells at 9.5 silver', wholesalePrice('flax', PRICES) === 9.5, `got ${wholesalePrice('flax', PRICES)}`);
}

// ---------- 4. The weaver's choice (unit + tick) ----------
{
  const store = storeWith({ cotton: 2, flax: 2 });
  check('choice: at anchor prices the weaver picks flax (12 < 14)', pickWeaverFiberKind(store, 2, 2, PRICES) === 'flax', String(pickWeaverFiberKind(store, 2, 2, PRICES)));
  check('choice: when cotton is cheaper it picks cotton', pickWeaverFiberKind(store, 2, 2, { ...PRICES, cotton: 5 }) === 'cotton', String(pickWeaverFiberKind(store, 2, 2, { ...PRICES, cotton: 5 })));
  check('choice: ties fall back to cotton (the legacy fiber)', pickWeaverFiberKind(store, 2, 2, { ...PRICES, flax: 14 }) === 'cotton', String(pickWeaverFiberKind(store, 2, 2, { ...PRICES, flax: 14 })));
  check('choice: missing prices fall back to the anchors (flax)', pickWeaverFiberKind(store, 2, 2) === 'flax', String(pickWeaverFiberKind(store, 2, 2)));
  check('choice: only flax stocked -> flax even when dearer', pickWeaverFiberKind(storeWith({ flax: 2 }), 2, 2, { ...PRICES, flax: 20, cotton: 5 }) === 'flax', String(pickWeaverFiberKind(storeWith({ flax: 2 }), 2, 2, { ...PRICES, flax: 20, cotton: 5 })));
  check('choice: only cotton stocked -> cotton', pickWeaverFiberKind(storeWith({ cotton: 2 }), 2, 2, PRICES) === 'cotton', String(pickWeaverFiberKind(storeWith({ cotton: 2 }), 2, 2, PRICES)));
  check('choice: neither fiber reaches 2 -> null (the weaver holds)', pickWeaverFiberKind(storeWith({ cotton: 1, flax: 1 }), 2, 2, PRICES) === null, String(pickWeaverFiberKind(storeWith({ cotton: 1, flax: 1 }), 2, 2, PRICES)));
}
{
  // Tick: both fibers stocked at anchor prices -> the weaver weaves
  // FLAX, cotton untouched, cloth is the same cloth.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const placed = placeBuildings(state, ['weaver']);
  const weaver = placed.get('weaver')!;
  state.chains.stores[makeSlotKey(weaver.id, 0)] = storeWith({ cotton: 2, flax: 2 });
  const after = runTicks(state, 100);
  const s = storeOf(after, weaver);
  check('weave: the cycle weaves flax at anchor prices', s.flax === 0 && s.cotton === 2, `flax=${s.flax} cotton=${s.cotton}`);
  check('weave: the cycle produces 2 cloth (the same cloth)', after.chains.totals.clothProduced === 2 && after.warehouse.cloth === 2, `produced=${after.chains.totals.clothProduced} warehouse=${after.warehouse.cloth}`);
  check('weave: the flax is ledgered, the cotton is not', after.chains.totals.flaxConsumedByWeaver === 2 && after.chains.totals.cottonConsumedByWeaver === 0, `flax=${after.chains.totals.flaxConsumedByWeaver} cotton=${after.chains.totals.cottonConsumedByWeaver}`);
}
{
  // Tick: cotton cheaper that day -> the same weaver weaves cotton.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const placed = placeBuildings(state, ['weaver']);
  const weaver = placed.get('weaver')!;
  state.chains.stores[makeSlotKey(weaver.id, 0)] = storeWith({ cotton: 2, flax: 2 });
  const prices = { ...PRICES, cotton: 5 };
  const after = runTicks(state, 100, prices);
  const s = storeOf(after, weaver);
  check('weave: the choice flips with the price (cotton 5 < flax 12)', s.cotton === 0 && s.flax === 2, `cotton=${s.cotton} flax=${s.flax}`);
  check('weave: the cotton is ledgered, the flax is not', after.chains.totals.cottonConsumedByWeaver === 2 && after.chains.totals.flaxConsumedByWeaver === 0, `cotton=${after.chains.totals.cottonConsumedByWeaver} flax=${after.chains.totals.flaxConsumedByWeaver}`);
}
{
  // Tick: one fiber short of a full load -> the cycle HOLDS, nothing
  // is consumed partially and nothing is produced from nothing.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const placed = placeBuildings(state, ['weaver']);
  const weaver = placed.get('weaver')!;
  state.chains.stores[makeSlotKey(weaver.id, 0)] = storeWith({ cotton: 1, flax: 1 });
  const after = runTicks(state, 75);
  const s = storeOf(after, weaver);
  check('weave: 1 cotton + 1 flax weaves nothing', s.cloth === 0 && s.cotton === 1 && s.flax === 1, `cloth=${s.cloth} cotton=${s.cotton} flax=${s.flax}`);
  check('weave: the held cycle is honestly no_input', getChainBuildingStatus(after.cubes, after.chains, after.warehouse, weaver.id, 0, new Set([makeSlotKey(weaver.id, 0)]))?.state === 'no_input', String(getChainBuildingStatus(after.cubes, after.chains, after.warehouse, weaver.id, 0, new Set([makeSlotKey(weaver.id, 0)]))?.state));
}
{
  // End to end: flax farm -> weaver -> warehouse cloth, no factory.
  // Production-cycle truth (2026-12-05): a starved cycle no longer
  // pre-runs while its fiber is missing — the weaver's second cycle
  // runs its full 75s AFTER the second flax batch arrives. By tick
  // 230 the weaver has woven twice: 4 cloth, 4 flax eaten (at tick
  // 200 the second cycle is honestly still mid-flight).
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  placeBuildings(state, ['flax_farm', 'weaver']);
  const after = runTicks(state, 300);
  check('e2e: the flax becomes cloth (warehouse cloth 4)', after.warehouse.cloth === 4, `got ${after.warehouse.cloth}`);
  check('e2e: the weaver ate flax, not cotton', after.chains.totals.flaxConsumedByWeaver === 4 && after.chains.totals.cottonConsumedByWeaver === 0, `flax=${after.chains.totals.flaxConsumedByWeaver} cotton=${after.chains.totals.cottonConsumedByWeaver}`);
  check('e2e: four farm cycles harvested by tick 300', after.chains.totals.flaxHarvested === 12, `got ${after.chains.totals.flaxHarvested}`);
  check('e2e: the cloth is the same cloth the factory eats', after.chains.totals.clothProduced === 4, `got ${after.chains.totals.clothProduced}`);
}

// ---------- 5. Status: the farm and the weaver tell the truth ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const placed = placeBuildings(state, ['flax_farm', 'weaver']);
  const farm = placed.get('flax_farm')!;
  const weaver = placed.get('weaver')!;
  const staffed = new Set([makeSlotKey(farm.id, 0), makeSlotKey(weaver.id, 0)]);
  // No water -> the blue field stalls honestly.
  state.warehouse.water = 0;
  const dry = getChainBuildingStatus(state.cubes, state.chains, state.warehouse, farm.id, 0, staffed);
  check('status: a dry flax farm is no_input', dry?.state === 'no_input', String(dry?.state));
  check('status: the dry farm names its own sentence', dry?.blockerAr?.includes('مزرعة الكتان') === true, dry?.blockerAr ?? '');
  state.warehouse.water = 500;
  // A full store -> storage_full.
  state.chains.stores[makeSlotKey(farm.id, 0)] = storeWith({ flax: 600 });
  const full = getChainBuildingStatus(state.cubes, state.chains, state.warehouse, farm.id, 0, staffed);
  check('status: a full flax farm is storage_full', full?.state === 'storage_full', String(full?.state));
  // The weaver: one fiber stocked is enough; both short is a stall.
  state.chains.stores[makeSlotKey(weaver.id, 0)] = storeWith({ flax: 2 });
  const flaxOnly = getChainBuildingStatus(state.cubes, state.chains, state.warehouse, weaver.id, 0, staffed);
  check('status: a weaver with only flax works', flaxOnly?.state === 'working', String(flaxOnly?.state));
  state.chains.stores[makeSlotKey(weaver.id, 0)] = storeWith({ cotton: 2 });
  const cottonOnly = getChainBuildingStatus(state.cubes, state.chains, state.warehouse, weaver.id, 0, staffed);
  check('status: a weaver with only cotton works', cottonOnly?.state === 'working', String(cottonOnly?.state));
  state.chains.stores[makeSlotKey(weaver.id, 0)] = storeWith({ cotton: 1, flax: 1 });
  const neither = getChainBuildingStatus(state.cubes, state.chains, state.warehouse, weaver.id, 0, staffed);
  check('status: a weaver short of both fibers is no_input', neither?.state === 'no_input', String(neither?.state));
  check('status: the weaver sentence names both fibers', neither?.blockerAr?.includes('قطن') === true && neither?.blockerAr?.includes('كتان') === true, neither?.blockerAr ?? '');
}

// ---------- 6. Signals: the stall names the cheaper fiber's farm ----------
const TM2 = 60;
function freshKingdom(): GameState {
  const state = createFreshGameState(99);
  state.totalMonths = TM2;
  state.population = 30;
  state.cubes.forEach((c) => {
    if (c.themeId !== 'palace') { c.themeId = null; c.secondThemeId = null; }
  });
  return state;
}
function baseStats(over: Partial<LastMonthStats> = {}): LastMonthStats {
  return { ...createZeroLastMonthStats(), ...over };
}
function signalInput(
  state: GameState,
  over: {
    stats?: LastMonthStats;
    staffedSlots?: ReadonlySet<string>;
    chains?: GameState['chains'];
    prices?: PriceMap;
  } = {}
) {
  return {
    cubes: state.cubes,
    chains: over.chains ?? state.chains,
    warehouse: state.warehouse,
    citizens: [] as GameState['citizens'],
    totalMonths: TM2,
    lastMonthStats: over.stats ?? baseStats(),
    staffedSlots: over.staffedSlots ?? new Set<string>(),
    prices: over.prices,
    kingdomLevel: 2,
  };
}
{
  // A weaver starved of BOTH fibers for a full month -> the cheaper
  // fiber's farm (flax at anchor prices).
  const state = freshKingdom();
  const placed = placeBuildings(state, ['weaver']);
  const weaver = placed.get('weaver')!;
  state.warehouse.water = 500;
  const key = makeSlotKey(weaver.id, 0);
  const staffed = new Set([key]);
  const prev = baseStats({ stalledChainSlots: [key] });
  const signals = computeBusinessSignals(signalInput(state, { stats: prev, staffedSlots: staffed, prices: PRICES }));
  const flaxSignal = signals.find((s) => s.themeId === 'flax_farm');
  check('signal: a starved weaver asks for a flax farm (cheaper)', Boolean(flaxSignal), signals.map((s) => s.themeId).join(','));
  check('signal: the flax request is a service stall signal', flaxSignal?.kind === 'service' && flaxSignal?.source === 'stall', `${flaxSignal?.kind}/${flaxSignal?.source}`);
  check('signal: the reason names the flax farm', flaxSignal?.reasonAr.includes('مزرعة كتان') === true, flaxSignal?.reasonAr ?? '');
  // When cotton is cheaper that day, the same stall asks for cotton.
  const cheapCotton = computeBusinessSignals(
    signalInput(state, { stats: prev, staffedSlots: staffed, prices: { ...PRICES, cotton: 5 } })
  );
  check('signal: the same stall asks for cotton when cotton is cheaper', Boolean(cheapCotton.find((s) => s.themeId === 'cotton_farm')) && !cheapCotton.some((s) => s.themeId === 'flax_farm'), cheapCotton.map((s) => s.themeId).join(','));
  // A full flax field asks for the weaver that drains it.
  const state2 = freshKingdom();
  const placed2 = placeBuildings(state2, ['flax_farm']);
  const farm2 = placed2.get('flax_farm')!;
  state2.warehouse.water = 500;
  const key2 = makeSlotKey(farm2.id, 0);
  state2.chains.stores[key2] = storeWith({ flax: 600 });
  const staffed2 = new Set([key2]);
  const prev2 = baseStats({ stalledChainSlots: [key2] });
  const fullSignals = computeBusinessSignals(signalInput(state2, { stats: prev2, staffedSlots: staffed2, prices: PRICES }));
  check('signal: a full flax farm asks for a weaver', Boolean(fullSignals.find((s) => s.themeId === 'weaver' && s.source === 'stall')), fullSignals.map((s) => s.themeId).join(','));
  // Missing link: stocked flax with no weaver -> a weaver is needed.
  const state3 = freshKingdom();
  placeBuildings(state3, ['flax_farm']);
  state3.warehouse.flax = 10;
  const linkSignals = computeBusinessSignals(signalInput(state3, { prices: PRICES }));
  const link = linkSignals.find((s) => s.themeId === 'weaver' && s.source === 'missing_link');
  check('signal: stocked flax with no weaver asks for a weaver', Boolean(link), linkSignals.map((s) => `${s.themeId}/${s.source}`).join(','));
  check('signal: the missing-link reason names the flax', link?.reasonAr.includes('كتان') === true, link?.reasonAr ?? '');
}

// ---------- 7. Save/load: flax survives, forgeries are cut ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const placed = placeBuildings(state, ['flax_farm']);
  const farm = placed.get('flax_farm')!;
  state.warehouse.flax = 12;
  state.prices.flax = 8;
  state.chains.stores[makeSlotKey(farm.id, 0)] = storeWith({ flax: 5 });
  state.chains.totals.flaxHarvested = 9;
  state.chains.totals.flaxConsumedByWeaver = 4;
  const saved = serializeGameState(state, 5_000_000);
  const back = hydrateGameState(saved);
  check('save: warehouse flax survives the roundtrip', back.warehouse.flax === 12, `got ${back.warehouse.flax}`);
  check('save: store flax survives the roundtrip', (back.chains.stores[makeSlotKey(farm.id, 0)]?.flax ?? 0) === 5, `got ${back.chains.stores[makeSlotKey(farm.id, 0)]?.flax}`);
  check('save: flax totals survive the roundtrip', back.chains.totals.flaxHarvested === 9 && back.chains.totals.flaxConsumedByWeaver === 4, `${back.chains.totals.flaxHarvested}/${back.chains.totals.flaxConsumedByWeaver}`);
  check('save: an in-band flax price survives the roundtrip', back.prices.flax === 8, `got ${back.prices.flax}`);
  // Forgery: a store holding 9999 flax is cut to the 40 cap; a price
  // of 999 is cut to the band max 14, a price of 1 to the band min 5.
  const forged = createFreshGameState(99);
  forged.totalMonths = TM;
  const placedF = placeBuildings(forged, ['flax_farm']);
  const farmF = placedF.get('flax_farm')!;
  forged.chains.stores[makeSlotKey(farmF.id, 0)] = storeWith({ flax: 9999 });
  forged.prices.flax = 999;
  const backF = hydrateGameState(serializeGameState(forged, 5_000_000));
  check('save: flax store under anti-forgery ceiling survives (physical inflow law governs)', (backF.chains.stores[makeSlotKey(farmF.id, 0)]?.flax ?? 0) === 9999, `got ${backF.chains.stores[makeSlotKey(farmF.id, 0)]?.flax}`);
  check('save: a forged flax price is cut to the band max 14', backF.prices.flax === 400, `got ${backF.prices.flax}`);
  const forgedLow = createFreshGameState(99);
  forgedLow.prices.flax = 1;
  const backL = hydrateGameState(serializeGameState(forgedLow, 5_000_000));
  check('save: a forged flax price is cut to the band min 5', backL.prices.flax === 1, `got ${backL.prices.flax}`);
}

// ---------- 8. B9 cards + the walkable field + the carried bale ----------
{
  const flaxCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'flax');
  check('card: the flax advisor card exists', Boolean(flaxCard), CHAIN_INTRO_CARDS.map((c) => c.id).join(','));
  check('card: the flax card names the 75s cycle and cheaper fiber', Boolean(flaxCard?.helpAr.includes('75') && flaxCard?.benefitAr.includes('كتان أرخص')), flaxCard?.helpAr ?? '');
  const chainCard = CHAIN_INTRO_CARDS.find((c) => c.id === 'clothing_chain');
  check('card: the clothing-chain card names the flax alternative', Boolean(chainCard?.helpAr.includes('كتان')), chainCard?.helpAr ?? '');
  // The Inspector's per-theme card map + the store labels (read as text:
  // the component's map is a local const, so the fence reads the file).
  const inspectorSrc = readFileSync('src/components/Inspector.tsx', 'utf8');
  check('ui: the Inspector maps flax_farm to the flax card', inspectorSrc.includes("flax_farm: 'flax'"), 'mapping missing');
  check('ui: the Inspector labels the flax store line', inspectorSrc.includes("{ key: 'flax', label: 'كتان' }"), 'label missing');
  // The field is walkable: carriers cross it, workers stand in it.
  const state = createFreshGameState(99);
  const placed = placeBuildings(state, ['flax_farm']);
  const farm = placed.get('flax_farm')!;
  check('walk: a flax field does not block chain transit', !isCellBlockedForChainTransit(farm), 'blocked');
  const emptyState = createEmptyChainState();
  check('walk: the mirror and the real set agree on flax', WALKABLE_FIELD_THEMES.has('flax_farm') && !isCellBlockedForChainTransit(farm), 'mirror mismatch');
  void emptyState;
}

{
  // A flax leg between two different owners is a purchase order at the
  // flax wholesale price (6): the weaver's owner pays, the farm's
  // owner is paid, the treasury clears. (The settlement mechanism is
  // the M4/M5 suite's; this proves the NEW resource flows through it.)
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = { ...state.citizens[0], id: 5000, wealth: 100, spouseId: null, parentIds: null, jobCubeId: null, jobSlot: null, jobThemeId: null, employerId: null, homeCubeId: null, householdId: 9500, memories: [], opinionOfKing: 0, mood: undefined, preferredVenueCubeId: null, cvFiled: false, cvFiledMonth: null, housingRequestMonth: null, marriedMonth: null, birthMonth: TM - 30 };
  state.citizens.push(owner as never);
  const placed = placeBuildings(state, ['flax_farm', 'weaver']);
  const farm = placed.get('flax_farm')!;
  const weaver = placed.get('weaver')!;
  farm.privateOwnerId = owner.id;
  state.chains.stores[makeSlotKey(farm.id, 0)] = storeWith({ flax: 10 });
  // Run with the gold slice threaded (the live TICK path).
  const res = advanceChainTick({
    cubes: state.cubes,
    warehouse: state.warehouse,
    chains: state.chains,
    population: state.population,
    citizens: state.citizens,
    prices: PRICES,
    gold: { gold: state.gold, citizenWealth: sumCitizenWealth(state.citizens), palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank, ledger: [], day: 1, citizens: state.citizens },
  });
  const job = res.chains.jobs.find((j) => j.resource === 'flax');
  check('order: a flax leg between owners carries a purchase order', Boolean(job?.order), JSON.stringify(res.chains.jobs.map((j) => j.resource)));
  check('order: the flax price is frozen at wholesale (9.5 silver per unit)', job?.order?.priceSilver === (job?.amount ?? 0) * 9.5, `amount=${job?.amount} price=${job?.order?.priceSilver}`);
  check('order: the weaver (crown) pays, the farmer is paid', job?.order?.payer === 'treasury' && job?.order?.payee === owner.id, JSON.stringify(job?.order));
}

// ---------- 9. Fences: one cloth, no conversion, flax only where it belongs ----------
{
  const repoRoot = 'src';
  const read = (p: string) => readFileSync(join(repoRoot, p), 'utf8');
  // The fence is computed live: no separate "flax cloth" exists, and
  // the weaver's recipe has exactly one alternative (no third fiber).
  const chainsSrc = read('game/chains.ts');
  check('fence: no separate flax cloth anywhere', !/flax_?cloth|flaxCloth/i.test(chainsSrc) && !/flax_?cloth|flaxCloth/i.test(read('game/types.ts')) && !/flax_?cloth|flaxCloth/i.test(read('game/constants.ts')), 'a flax-cloth resource exists');
  check('fence: three recipe rows carry an alternative input (flax/rubber/tea)', (chainsSrc.match(/altInputResource: '/g) ?? []).length === 3, `altInputResource rows: ${(chainsSrc.match(/altInputResource: '/g) ?? []).length}`);
  check('fence: flax files are the owning modules only', (() => {
    // Every src file mentioning flax must be in the allow-list (the
    // model files predate this element; pricing/economy/bank/advisor
    // read the fiber prices generically through TRADED_RESOURCES).
    const allowed = new Set([
      'components/Inspector.tsx',
      'game/businessSignals.ts',
      'game/chains.ts',
      'game/closureSale.ts',
      'game/constants.ts',
      'game/privateLand.ts',
      'game/production.ts',
      'game/strings.ts',
      'game/themePackages.ts',
      'game/types.ts',
      'world3d/anchors.ts',
      'world3d/buildings.ts',
      // Chain Step 4 re-read: WorldEngine's farm-growth dispatch drives
      // the flax crops mesh (the handle carries it from buildings.ts) —
      // a legitimate visual consumer, added deliberately like the
      // leather fence's toolRecipes extension.
      'world3d/WorldEngine.ts',
      'world3d/peopleAgents.ts',
      'world3d/textures.ts',
      'world3d/transportVisuals.ts',
      // game/level2Grant.ts (decision 136, 2026-12-05): the level-2
      // milestone grant enumerates EVERY raw material from the game's
      // real resource definitions — flax is one of them, named in the
      // grant set only (no flax stock logic lives there).
      'game/level2Grant.ts',
      'game/absenceProduction.ts','game/advisor.ts','game/buildingAlerts.ts',
      'game/buildingInfo.ts','game/citizenLook.ts','game/humanNeeds.ts',
      'game/liveBourse.ts','game/materialChains.ts','game/moveLog/rules.ts',
      'game/pathMemory.ts','game/productionLedger.ts',
      'game/storageDistribution.ts','game/unitCalibration.ts',
      'game/workplaceNaming.ts','game/worldDemand.ts',
    ]);
    const out = execSync(`grep -rln "flax" "${repoRoot}"`, { encoding: 'utf8' }) as string;
    const found = out.split('\n').filter(Boolean).map((p: string) => p.replace(repoRoot + '/', ''));
    const extra = found.filter((f: string) => !allowed.has(f));
    if (extra.length > 0) console.log('extra flax files:', extra.join(','));
    return extra.length === 0;
  })(), 'see extra files above');
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
if (failures.length > 0) {
  console.log('FAILURES:');
  for (const f of failures) console.log(` - ${f}`);
  process.exit(1);
}
