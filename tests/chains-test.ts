// Noor Al-Shaab — V5 Prompt 7 production-chains harness (real modules, no UI)
// Run: bun tests/chains-test.ts
// Proves: conservation (nothing from nothing), physical transport timing,
// street-path truth vs the REAL transit rule, staffing per the job-tools
// reference, save/hydrate roundtrip, and the fresh-kingdom 95 anchor.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import {
  advanceChainTick,
  createEmptyChainState,
  findChainPathCellList,
  getBuildingStore,
  getChainBuildingStatus,
  sanitizeChainStateOnHydrate,
  travelTicksForPath,
  CHAIN_INTRO_CARDS,
  CHAIN_RECIPES,
  PROFESSION_TOOL_SLOTS,
  STORE_CAPACITY_PER_GOOD,
} from '../src/game/chains';
import { sanitizeWarehouseOnHydrate } from '../src/game/cleanAmounts';
import { THEMES } from '../src/game/constants';
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../src/game/gameState';
import { computeStaffing, makeSlotKey, resolveCycleOutput } from '../src/game/production';
import { serializeGameState } from '../src/game/save';
import type {
  ChainState,
  Cube,
  GameState,
  Warehouse,
} from '../src/game/types';
import { isCellBlockedForTransit } from '../src/world3d/streetPathing';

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

/** Fresh kingdom, surgically placing chain buildings on owned empty cubes. */
function buildKingdom(opts: {
  farm?: boolean;
  mill?: boolean;
  bakery?: boolean;
  water?: number;
  population?: number;
}): { state: GameState; farm?: Cube; mill?: Cube; bakery?: Cube } {
  const state = createFreshGameState(1_000_000);
  // Current genesis board (2026-12-29): one empty owned plot plus ready
  // farm/wheat_farm/mill/shop, so the old scan-order packing cannot exist
  // and genesis chain buildings would pollute starved scenarios. Grant
  // the adjacent western block as bought land (as chains2 does) and
  // neutralise genesis chain buildings; scenario intent is the engine.
  const GENESIS_CHAIN_THEMES = ['farm', 'wheat_farm', 'mill', 'bakery', 'shop'];
  state.cubes = state.cubes.map((c) => {
    if (c.owner === 'player' && ((c.themeId && GENESIS_CHAIN_THEMES.includes(c.themeId)) ||
        (c.secondThemeId && GENESIS_CHAIN_THEMES.includes(c.secondThemeId))))
      return { ...c,
        themeId: c.themeId && GENESIS_CHAIN_THEMES.includes(c.themeId) ? null : c.themeId,
        secondThemeId: c.secondThemeId && GENESIS_CHAIN_THEMES.includes(c.secondThemeId) ? null : c.secondThemeId };
    if (c.row >= 7 && c.col >= 5 && c.col <= 8 && !c.isVillage && c.themeId === null)
      return { ...c, owner: 'player' as const };
    return c;
  });
  const empty = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  let i = 0;
  const place = (theme: 'wheat_farm' | 'mill' | 'bakery'): Cube => {
    const cube = empty[i * 2];
    i++;
    cube.themeId = theme;
    cube.builtAt = 1;
    return cube;
  };
  const out: { state: GameState; farm?: Cube; mill?: Cube; bakery?: Cube } = { state };
  if (opts.farm) out.farm = place('wheat_farm');
  if (opts.mill) out.mill = place('mill');
  if (opts.bakery) out.bakery = place('bakery');
  state.warehouse.water = opts.water ?? 500;
  state.population = opts.population ?? 30;
  return out;
}

function runTicks(state: GameState, ticks: number): GameState {
  let s = state;
  for (let i = 0; i < ticks; i++) {
    const res = advanceChainTick({
      cubes: s.cubes,
      warehouse: s.warehouse,
      chains: s.chains,
      population: s.population,
      citizens: undefined,
    });
    s = { ...s, cubes: res.cubes, warehouse: res.warehouse, chains: res.chains };
  }
  return s;
}

function sumStores(chains: ChainState): { wheat: number; flour: number; bread: number } {
  const total = { wheat: 0, flour: 0, bread: 0 };
  for (const store of Object.values(chains.stores)) {
    total.wheat += store.wheat;
    total.flour += store.flour;
    total.bread += store.bread;
  }
  return total;
}

function sumJobs(chains: ChainState): { wheat: number; flour: number; bread: number } {
  const total = { wheat: 0, flour: 0, bread: 0 };
  for (const job of chains.jobs) total[job.resource] += job.amount;
  return total;
}

// ---------- (g) Fresh-kingdom anchor: satisfaction exactly 95, chains inert ----------
{
  const fresh = createFreshGameState(123);
  check('anchor: fresh satisfaction === 95', fresh.satisfaction === 95, `got ${fresh.satisfaction}`);
  check('anchor: fresh chains empty', fresh.chains.jobs.length === 0 && Object.keys(fresh.chains.stores).length === 0);
  // Genesis now ships farm/wheat_farm/mill/shop, so a chain-less kingdom
  // is made by neutralising those themes; the engine must then be inert.
  const GENESIS_CHAIN_THEMES = ['farm', 'wheat_farm', 'mill', 'bakery', 'shop'];
  fresh.cubes = fresh.cubes.map((c) =>
    c.owner === 'player' && ((c.themeId && GENESIS_CHAIN_THEMES.includes(c.themeId)) ||
        (c.secondThemeId && GENESIS_CHAIN_THEMES.includes(c.secondThemeId)))
      ? { ...c,
          themeId: c.themeId && GENESIS_CHAIN_THEMES.includes(c.themeId) ? null : c.themeId,
          secondThemeId: c.secondThemeId && GENESIS_CHAIN_THEMES.includes(c.secondThemeId) ? null : c.secondThemeId }
      : c
  );
  const before: Warehouse = { ...fresh.warehouse };
  const after = runTicks(fresh, 50);
  check(
    'anchor: chain tick on a chain-less kingdom changes no stock',
    JSON.stringify(after.warehouse) === JSON.stringify(before),
    `before=${JSON.stringify(before)} after=${JSON.stringify(after.warehouse)}`
  );
}

// ---------- (b) Mill with zero wheat produces zero flour ----------
{
  const { state } = buildKingdom({ mill: true, bakery: true });
  const after = runTicks(state, 600);
  check('mill-starved: flourProduced === 0', after.chains.totals.flourProduced === 0);
  check('mill-starved: no flour anywhere', sumStores(after.chains).flour === 0 && after.warehouse.flour === 0);
  check('mill-starved: breadProduced === 0', after.chains.totals.breadProduced === 0);
}

// ---------- (c) Bakery with zero flour produces zero bread ----------
{
  const { state } = buildKingdom({ bakery: true });
  const after = runTicks(state, 600);
  check('bakery-starved: breadProduced === 0', after.chains.totals.breadProduced === 0);
  check('bakery-starved: warehouse bread stays 0', after.warehouse.bread === 0);
}

// ---------- (a)+(d) Long-run conservation + transport timing + path truth ----------
{
  const { state, farm, mill, bakery } = buildKingdom({ farm: true, mill: true, bakery: true });
  const startWarehouse = { ...state.warehouse };
  const after = runTicks(state, 4000);
  const t = after.chains.totals;
  const stores = sumStores(after.chains);
  const inFlight = sumJobs(after.chains);
  const whWheat = after.warehouse.wheat - startWarehouse.wheat;
  const whFlour = after.warehouse.flour - startWarehouse.flour;
  const whBread = after.warehouse.bread - startWarehouse.bread;

  check('long-run: wheat was harvested', t.wheatHarvested > 0, `harvested=${t.wheatHarvested}`);
  check('long-run: flour was produced', t.flourProduced > 0, `flour=${t.flourProduced}`);
  check('long-run: bread reached the warehouse (E4)', whBread > 0, `warehouse bread delta=${whBread}`);
  check(
    'conservation: flourProduced === wheatConsumedByMill (2 wheat -> 2 flour)',
    t.flourProduced === t.wheatConsumedByMill,
    `flour=${t.flourProduced} consumed=${t.wheatConsumedByMill}`
  );
  check(
    'conservation: breadProduced === 2 x flourConsumedByBakery',
    t.breadProduced === 2 * t.flourConsumedByBakery,
    `bread=${t.breadProduced} flourConsumed=${t.flourConsumedByBakery}`
  );
  check(
    'conservation: every harvested wheat unit is accounted for',
    t.wheatHarvested ===
      stores.wheat + inFlight.wheat + t.wheatConsumedByMill + whWheat + t.wheatToSeed,
    `harvested=${t.wheatHarvested} stores=${stores.wheat} flight=${inFlight.wheat} milled=${t.wheatConsumedByMill} warehouse=${whWheat}`
  );
  check(
    'conservation: every produced flour unit is accounted for',
    t.flourProduced ===
      stores.flour + inFlight.flour + t.flourConsumedByBakery + whFlour,
    `produced=${t.flourProduced} stores=${stores.flour} flight=${inFlight.flour} baked=${t.flourConsumedByBakery} warehouse=${whFlour}`
  );
  check(
    'conservation: every produced bread unit is accounted for',
    t.breadProduced === stores.bread + inFlight.bread + whBread,
    `produced=${t.breadProduced} stores=${stores.bread} flight=${inFlight.bread} warehouse=${whBread}`
  );
  check(
    'conservation: warehouse bread delta === delivered total',
    whBread === t.breadDeliveredToWarehouse,
    `delta=${whBread} delivered=${t.breadDeliveredToWarehouse}`
  );
  check(
    'capacity: no store ever exceeds capacity',
    Object.values(after.chains.stores).every(
      (s) => s.wheat <= STORE_CAPACITY_PER_GOOD && s.flour <= STORE_CAPACITY_PER_GOOD && s.bread <= STORE_CAPACITY_PER_GOOD
    )
  );
  check('farm exists for path checks', Boolean(farm && mill && bakery));
}

// ---------- (d) Transport: decrement at departure, increment only on arrival ----------
{
  const { state, farm, mill } = buildKingdom({ mill: true });
  // Preload the mill route: a farm is absent here, so inject a farm too.
  void farm;
  void mill;
  const k = buildKingdom({ farm: true, mill: true });
  const farmKey = makeSlotKey(k.farm!.id, 0);
  const millKey = makeSlotKey(k.mill!.id, 0);
  k.state.chains.stores[farmKey] = { wheat: 4, flour: 0, bread: 0 };

  const after1 = runTicks(k.state, 1);
  const job = after1.chains.jobs.find((j) => j.resource === 'wheat');
  check('transport: a wheat job was dispatched', Boolean(job));
  if (job) {
    check(
      'transport: source store decremented at departure',
      getBuildingStore(after1.chains, k.farm!.id, 0).wheat === 4 - job.amount,
      `store=${getBuildingStore(after1.chains, k.farm!.id, 0).wheat} amount=${job.amount}`
    );
    check(
      'transport: destination NOT incremented before arrival',
      getBuildingStore(after1.chains, k.mill!.id, 0).wheat === 0
    );
    check(
      'transport: travel time matches path (arrive-depart == travelTicksForPath)',
      job.arriveTick - job.departTick === travelTicksForPath(job.pathCells),
      `span=${job.arriveTick - job.departTick} path=${job.pathCells}`
    );
    const manhattan =
      Math.abs(k.farm!.row - k.mill!.row) + Math.abs(k.farm!.col - k.mill!.col);
    check('transport: pathCells >= Manhattan distance', job.pathCells >= manhattan, `path=${job.pathCells} manhattan=${manhattan}`);

    // Geometry truth: walk the actual route and test every intermediate
    // cell against the REAL transit rule from the 3D pathing module.
    const route = findChainPathCellList(after1.cubes, k.farm!, k.mill!);
    check('geometry: route exists', Boolean(route));
    if (route) {
      const cubeAt = (row: number, col: number) =>
        after1.cubes.find((c) => c.row === row && c.col === col);
      let allLegal = true;
      for (let idx = 1; idx < route.length - 1; idx++) {
        const cell = cubeAt(route[idx].row, route[idx].col);
        if (!cell || isCellBlockedForTransit(cell)) allLegal = false;
        if (cell && (cell.themeId === 'sea' || cell.secondThemeId === 'sea')) allLegal = false;
      }
      check('geometry: every intermediate route cell is transit-legal (no water/building crossing)', allLegal);
      check('geometry: route length equals job pathCells', route.length === job.pathCells, `route=${route.length} job=${job.pathCells}`);
    }

    // One tick before arrival: still nothing at the mill. At the arrival
    // tick the stock lands (and may be ground the same tick — deliveries
    // run before production — so store + already-milled must equal it).
    const travel = job.arriveTick - job.departTick;
    const justBefore = runTicks(after1, travel - 1);
    check(
      'transport: one tick before arrival the mill still has none of it',
      getBuildingStore(justBefore.chains, k.mill!.id, 0).wheat === 0 &&
        justBefore.chains.totals.wheatConsumedByMill === 0,
      `millStore=${getBuildingStore(justBefore.chains, k.mill!.id, 0).wheat}`
    );
    const atArrival = runTicks(after1, travel);
    check(
      'transport: destination incremented exactly on arrival tick',
      getBuildingStore(atArrival.chains, k.mill!.id, 0).wheat +
        atArrival.chains.totals.wheatConsumedByMill >=
        job.amount,
      `millStore=${getBuildingStore(atArrival.chains, k.mill!.id, 0).wheat} milled=${atArrival.chains.totals.wheatConsumedByMill} amount=${job.amount}`
    );
    void millKey;
  }
}

// ---------- (e) Staffing matches the job-tools reference ----------
{
  check('staffing: mill workers === 1 (one miller per mill)', THEMES.mill.workers === 1);
  check('staffing: bakery workers === 1 (one baker per oven)', THEMES.bakery.workers === 1);
  check(
    'staffing: mill recipe is 2 wheat -> 2 flour, bakery 1 flour + 1 water -> 2 bread',
    CHAIN_RECIPES.mill?.inputAmount === 2 &&
      CHAIN_RECIPES.mill?.outputAmount === 2 &&
      CHAIN_RECIPES.bakery?.inputAmount === 1 &&
      CHAIN_RECIPES.bakery?.usesWarehouseWater === 1 &&
      CHAIN_RECIPES.bakery?.outputAmount === 2
  );
  check(
    'tools: miller + baker tool slots exist in data (B3 foundation)',
    (PROFESSION_TOOL_SLOTS.mill?.length ?? 0) >= 3 &&
      (PROFESSION_TOOL_SLOTS.bakery?.length ?? 0) >= 3 &&
      Boolean(PROFESSION_TOOL_SLOTS.mill?.find((t) => t.toolId === 'millstone'))
  );
  // Unstaffed mill produces nothing even with wheat in store.
  const k = buildKingdom({ mill: true, population: 0 });
  const millKey = makeSlotKey(k.mill!.id, 0);
  k.state.chains.stores[millKey] = { wheat: 10, flour: 0, bread: 0 };
  const staffing = computeStaffing(k.state.cubes, 0);
  check('staffing: population 0 leaves the mill unstaffed', !staffing.staffedSlots.has(millKey));
  const after = runTicks(k.state, 300);
  check('staffing: unstaffed mill grinds nothing', after.chains.totals.flourProduced === 0);
}

// ---------- E7 status: idle mill tells the truth with a blocker sentence ----------
{
  const k = buildKingdom({ mill: true });
  const staffing = computeStaffing(k.state.cubes, k.state.population);
  const status = getChainBuildingStatus(
    k.state.cubes,
    k.state.chains,
    k.state.warehouse,
    k.mill!.id,
    0,
    staffing.staffedSlots
  );
  check('status: starved mill reports no_input', status?.state === 'no_input', `state=${status?.state}`);
  check('status: blocker sentence present', Boolean(status?.blockerAr && status.blockerAr.length > 10));
  check(
    'intro cards: mill + bread_chain cards exist with title + benefit (B9 data)',
    CHAIN_INTRO_CARDS.some((c) => c.id === 'mill' && c.titleAr.length > 0 && c.benefitAr.length > 0) &&
      CHAIN_INTRO_CARDS.some((c) => c.id === 'bread_chain')
  );
}

// ---------- Prayer parity: chain buildings earn the Prompt 2 bonus, ledgered ----------
{
  const k = buildKingdom({ mill: true });
  const millKey = makeSlotKey(k.mill!.id, 0);
  k.state.chains.stores[millKey] = { wheat: 40, flour: 0, bread: 0 };
  // One miller carrying an active prayer buff.
  const miller = {
    ...k.state.citizens[0],
    jobCubeId: k.mill!.id,
    jobSlot: 0 as const,
    prayerBuffUntil: 1_000_000,
  };
  const citizens = [miller, ...k.state.citizens.slice(1)];
  let s = k.state;
  let pool: Record<number, number> = {};
  for (let i = 0; i < 3000; i++) {
    const res = advanceChainTick({
      cubes: s.cubes,
      warehouse: s.warehouse,
      chains: s.chains,
      population: s.population,
      citizens,
      prayerBonusPool: pool,
      nowTotalGameMinutes: 100,
    });
    pool = res.prayerBonusPool;
    s = { ...s, cubes: res.cubes, warehouse: res.warehouse, chains: res.chains };
  }
  const t = s.chains.totals;
  const stores = sumStores(s.chains);
  const inFlight = sumJobs(s.chains);
  check('prayer: buffed miller earns bonus flour', t.prayerBonusFlour > 0, `bonus=${t.prayerBonusFlour}`);
  check(
    'prayer: flour identity holds including ledgered bonus',
    t.flourProduced + t.prayerBonusFlour ===
      stores.flour + inFlight.flour + t.flourConsumedByBakery + s.warehouse.flour,
    `produced=${t.flourProduced} bonus=${t.prayerBonusFlour} stores=${stores.flour} flight=${inFlight.flour} warehouse=${s.warehouse.flour}`
  );
  check(
    'prayer: bonus never exceeds the +28% efficiency envelope',
    t.prayerBonusFlour <= Math.ceil(t.flourProduced * 0.28),
    `bonus=${t.prayerBonusFlour} produced=${t.flourProduced}`
  );
}

// ---------- (f) Save/hydrate roundtrip + old-save safety ----------
{
  const { state } = buildKingdom({ farm: true, mill: true, bakery: true });
  const mid = runTicks(state, 500);
  const saved = serializeGameState(mid, 2_000_000);
  const hydrated = hydrateGameState(saved);
  check(
    'roundtrip: chain totals preserved',
    hydrated.chains.totals.wheatHarvested === mid.chains.totals.wheatHarvested &&
      hydrated.chains.totals.breadProduced === mid.chains.totals.breadProduced,
    `hydrated=${JSON.stringify(hydrated.chains.totals)} vs ${JSON.stringify(mid.chains.totals)}`
  );
  check(
    'roundtrip: stores preserved',
    JSON.stringify(hydrated.chains.stores) === JSON.stringify(mid.chains.stores)
  );
  check(
    'roundtrip: in-flight jobs preserved',
    hydrated.chains.jobs.length === mid.chains.jobs.length,
    `hydrated=${hydrated.chains.jobs.length} mid=${mid.chains.jobs.length}`
  );

  // Old save (pre-Prompt-7): no chains field at all.
  const oldSaved = serializeGameState(createFreshGameState(7), 3_000_000);
  delete (oldSaved as unknown as Record<string, unknown>).chains;
  const oldHydrated = hydrateGameState(oldSaved);
  check(
    'old-save: chains default safely (empty, tick 0)',
    oldHydrated.chains.tick === 0 && oldHydrated.chains.jobs.length === 0
  );
  check('old-save: satisfaction anchor intact after hydrate', oldHydrated.satisfaction === 95, `got ${oldHydrated.satisfaction}`);

  // Corrupt chain state cannot inject goods from nothing.
  const corrupt = sanitizeChainStateOnHydrate(
    { stores: { '999:0': { wheat: 5000, flour: -3, bread: 2 } }, jobs: [{ id: 1, resource: 'bread', amount: 999, fromKey: 'warehouse', toKey: 'warehouse', fromCubeId: 9999, toCubeId: 8888, departTick: 0, arriveTick: 1, carrierCitizenId: null, pathCells: 3 }] },
    createFreshGameState(9).cubes
  );
  check(
    'exploit: corrupt save cannot mint stock (unknown slots/jobs dropped)',
    Object.keys(corrupt.stores).length === 0 && corrupt.jobs.length === 0
  );
  const empty = createEmptyChainState();
  check('exploit: empty chain state has zero totals', empty.totals.wheatHarvested === 0 && empty.tick === 0);
}

// ---------- Chain Step 3, element 0: pasture split sheep/cattle ----------
{
  const mkPasture = (animal: 'sheep' | 'cattle' | undefined) => {
    const s = createFreshGameState(77);
    const empty = s.cubes.filter(
      (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
    );
    const cube = empty[0];
    cube.themeId = 'pasture';
    cube.builtAt = 1;
    if (animal !== undefined) cube.pastureAnimal = animal;
    return { state: s, cube };
  };
  // Sheep (legacy default): 1 crops -> 2 lamb per cycle, anchor price 9.
  {
    const { state, cube } = mkPasture(undefined);
    const wh = { ...state.warehouse, crops: 10, lamb: 0, beef: 0 };
    const res = resolveCycleOutput('pasture', cube, state.cubes, wh, 0, 30);
    check('pasture sheep: 1 crops -> 2 lamb', res.resourceProduced?.resource === 'lamb' && res.resourceProduced?.amount === 2, JSON.stringify(res.resourceProduced));
    check('pasture sheep: exactly 1 crop burned', wh.crops === 9 && wh.lamb === 2, `crops=${wh.crops} lamb=${wh.lamb}`);
  }
  // Cattle: 2 crops -> 3 beef per cycle (80s/unit-time vs sheep 60s -> anchor 12).
  {
    const { state, cube } = mkPasture('cattle');
    const wh = { ...state.warehouse, crops: 10, lamb: 0, beef: 0 };
    const res = resolveCycleOutput('pasture', cube, state.cubes, wh, 0, 30);
    check('pasture cattle: 2 crops -> 3 beef', res.resourceProduced?.resource === 'beef' && res.resourceProduced?.amount === 3, JSON.stringify(res.resourceProduced));
    check('pasture cattle: exactly 2 crops burned', wh.crops === 8 && wh.beef === 3, `crops=${wh.crops} beef=${wh.beef}`);
  }
  // Cattle with only 1 crop: no cycle, nothing consumed, shortage named.
  {
    const { state, cube } = mkPasture('cattle');
    const wh = { ...state.warehouse, crops: 1, lamb: 0, beef: 0 };
    const res = resolveCycleOutput('pasture', cube, state.cubes, wh, 0, 30);
    check('pasture cattle: 1 crop is not enough for a cattle cycle', res.resourceProduced == null, JSON.stringify(res.resourceProduced));
    check('pasture cattle: starved cycle burns nothing', wh.crops === 1 && wh.beef === 0, `crops=${wh.crops} beef=${wh.beef}`);
  }
  // Legacy save migration: pre-split meat stock becomes lamb 1:1, none created or lost.
  {
    const s = createFreshGameState(78);
    const legacy = { ...s.warehouse, meat: 7 } as unknown as Warehouse;
    const clean = sanitizeWarehouseOnHydrate(legacy);
    check('pasture migration: legacy meat stock becomes lamb 1:1', clean.lamb === 7 && clean.beef === 0, `lamb=${clean.lamb} beef=${clean.beef}`);
  }
  // Conversion action: the herd is a real player choice with a real cost.
  {
    const { state, cube } = mkPasture(undefined);
    const withProgress: GameState = {
      ...state,
      cubes: state.cubes.map((c) =>
        c.id === cube.id ? { ...c, progress: 50 } : c
      ),
    };
    const converted = gameReducer(withProgress, {
      type: 'SET_PASTURE_ANIMAL',
      cubeId: cube.id,
      animal: 'cattle',
    });
    const afterCube = converted.cubes.find((c) => c.id === cube.id)!;
    check('conversion: sheep pasture becomes cattle', afterCube.pastureAnimal === 'cattle');
    check('conversion: in-flight progress restarts from zero (the old herd leaves)', afterCube.progress === 0, `progress=${afterCube.progress}`);
    // Guards: same-animal, non-pasture, foreign and invalid conversions are silent no-ops.
    const sameAgain = gameReducer(converted, { type: 'SET_PASTURE_ANIMAL', cubeId: cube.id, animal: 'cattle' });
    check('conversion guard: same-animal conversion refused, cubes untouched, reason named', sameAgain.cubes === converted.cubes && sameAgain.toasts.length > converted.toasts.length);
    const farmCube = converted.cubes.find(
      (c) => c.owner === 'player' && c.themeId === 'house' && c.id !== cube.id
    )!;
    const notPasture = gameReducer(converted, { type: 'SET_PASTURE_ANIMAL', cubeId: farmCube.id, animal: 'cattle' });
    check('conversion guard: non-pasture cube untouched, refusal named', notPasture.cubes === converted.cubes && notPasture.toasts.length > converted.toasts.length);
    const foreign = converted.cubes.find((c) => c.owner !== 'player')!;
    const notOwned = gameReducer(converted, { type: 'SET_PASTURE_ANIMAL', cubeId: foreign.id, animal: 'cattle' });
    check('conversion guard: foreign cube untouched, refusal named', notOwned.cubes === converted.cubes && notOwned.toasts.length > converted.toasts.length);
    const invalid = gameReducer(converted, {
      type: 'SET_PASTURE_ANIMAL',
      cubeId: cube.id,
      animal: 'goat' as never,
    });
    check('conversion guard: invalid animal untouched, refusal named', invalid.cubes === converted.cubes && invalid.toasts.length > converted.toasts.length);
  }
  // Legacy totals migration: old meatConsumedByRestaurant folds into lamb.
  {
    const totals = sanitizeChainStateOnHydrate(
      { totals: { meatConsumedByRestaurant: 5, lambConsumedByRestaurant: 2, beefConsumedByRestaurant: 1 } },
      createFreshGameState(79).cubes
    ).totals;
    check('totals migration: legacy meat consumption folds into lamb', totals.lambConsumedByRestaurant === 7 && totals.beefConsumedByRestaurant === 1, `lamb=${totals.lambConsumedByRestaurant} beef=${totals.beefConsumedByRestaurant}`);
  }
  // Fs-scan fence (plan element 0 hardening): 'meat' is a banned live
  // resource name — it survives ONLY as the one legacy migration read in
  // cleanAmounts.ts (old saves' unnamed stock -> lamb) and as the legacy
  // totals field name in the chains.ts fold + its types.ts comment.
  // Any other quoted 'meat' key, .meat access, or totals-field mention
  // means the split regressed somewhere.
  {
    const srcDir = join(process.cwd(), 'src');
    const srcFiles: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const p = join(dir, entry);
        if (statSync(p).isDirectory()) walk(p);
        else if (p.endsWith('.ts') || p.endsWith('.tsx')) srcFiles.push(p);
      }
    };
    walk(srcDir);
    const liveMeatHits: string[] = [];
    const totalsFieldHits: string[] = [];
    for (const f of srcFiles) {
      const text = readFileSync(f, 'utf8');
      const rel = f.slice(srcDir.length + 1);
      const lines = text.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (/'meat'|"meat"|\.meat(?![A-Za-z0-9_])/.test(line)) {
          // Allowlist: legacy migration read + published Firestore
          // world-bourse shape, which carries one meat key until rules
          // are republished for lamb/beef separately.
          if (!((rel === join('game', 'cleanAmounts.ts') && line.includes("obj['meat']")) || rel === join('net', 'worldBourse.ts'))) {
            liveMeatHits.push(`${rel}:${i + 1}`);
          }
        }
        if (line.includes('meatConsumedByRestaurant')) {
          if (!(rel === join('game', 'chains.ts') || rel === join('game', 'types.ts'))) {
            totalsFieldHits.push(`${rel}:${i + 1}`);
          }
        }
      }
    }
    check("fence: no live 'meat' resource survives in src/ (only migration + published world-bourse shape)", liveMeatHits.length === 0, liveMeatHits.join(', '));
    check('fence: legacy meatConsumedByRestaurant is named only in chains.ts + types.ts', totalsFieldHits.length === 0, totalsFieldHits.join(', '));
  }
}

console.log(`\n==== CHAINS RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length) console.log('Failed:', failures.join(' | '));
process.exit(fail > 0 ? 1 : 0);
