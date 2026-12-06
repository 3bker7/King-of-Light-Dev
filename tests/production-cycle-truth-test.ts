// Noor Al-Shaab — production-cycle truth probe (owner play 2026-12-05 22:23)
// Run: bun tests/production-cycle-truth-test.ts
// The owner's bakery panel showed BOTH «دورة الإنتاج: 38 ثانية متبقية»
// with an ADVANCING bar AND «المخبز واقف: لا يوجد دقيق في مخزنه» —
// «واقف وبيعمل دوره انتاج ؟؟؟»
// TRUTH LAW: the displayed cycle and the building's real state must AGREE.
// A cycle advances only when the run will actually produce (every operating
// condition holds); a stopped building shows an honestly stopped cycle (no
// advancing bar); when conditions return, the cycle (re)starts for real.
// UNIVERSAL LAW (owner generalization 22:25): the same gate holds for EVERY
// building — construction / inputs / staffing / storage — a cycle exists
// only while every condition holds, and halts the moment one breaks.
import {
  advanceChainTick,
  getBuildingStore,
  getChainBuildingStatus,
  CHAIN_RECIPES,
  STORE_CAPACITY_PER_GOOD,
} from '../repo/src/game/chains';
import { THEMES } from '../repo/src/game/constants';
import { createFreshGameState } from '../repo/src/game/gameState';
import {
  advanceProductionTick,
  computeStaffing,
  makeSlotKey,
} from '../repo/src/game/production';
import type { ChainState, Cube, GameState } from '../repo/src/game/types';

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

function buildKingdom(opts: {
  bakery?: boolean;
  mill?: boolean;
  farm?: boolean;
  water?: number;
  population?: number;
}): { state: GameState; bakery?: Cube; mill?: Cube; farm?: Cube } {
  const state = createFreshGameState(1_000_000);
  const empty = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  let i = 0;
  const place = (theme: 'bakery' | 'mill' | 'farm'): Cube => {
    const cube = empty[i++];
    cube.themeId = theme;
    cube.builtAt = 1;
    return cube;
  };
  const out: { state: GameState; bakery?: Cube; mill?: Cube; farm?: Cube } = { state };
  if (opts.bakery) out.bakery = place('bakery');
  if (opts.mill) out.mill = place('mill');
  if (opts.farm) out.farm = place('farm');
  state.warehouse.water = opts.water ?? 500;
  state.population = opts.population ?? 30;
  return out;
}

function runChainTicks(state: GameState, ticks: number): GameState {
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

/** Set one building store (getBuildingStore returns a normalized COPY). */
function setStore(state: GameState, cubeId: number, slot: 0 | 1, patch: Partial<ReturnType<typeof getBuildingStore>>) {
  const key = makeSlotKey(cubeId, slot);
  state.chains.stores[key] = { ...getBuildingStore(state.chains, cubeId, slot), ...patch };
}

function chainStatus(state: GameState, cubeId: number, slot: 0 | 1) {
  const staffing = computeStaffing(state.cubes, state.population);
  return getChainBuildingStatus(
    state.cubes,
    state.chains,
    state.warehouse,
    cubeId,
    slot,
    staffing.staffedSlots
  );
}

// ---------- Anchor (untouched by this fix) ----------
{
  const fresh = createFreshGameState(123);
  check('anchor: fresh satisfaction === 85', fresh.satisfaction === 85, `got ${fresh.satisfaction}`);
}

// ---------- Probe 1 (THE defect): bakery, zero flour ----------
// Bakery cycle is 60s (THEMES.bakery.cycleSeconds). Staffed, watered, but
// its store holds NO flour — the exact state the owner played.
{
  check('probe1: bakery cycle is 60s', THEMES.bakery.cycleSeconds === 60, `got ${THEMES.bakery.cycleSeconds}`);
  const k = buildKingdom({ bakery: true, water: 500 });
  const key = makeSlotKey(k.bakery!.id, 0);
  const staffing = computeStaffing(k.state.cubes, k.state.population);
  check('probe1: bakery is staffed', staffing.staffedSlots.has(key));
  check(
    'probe1: starved bakery reports no_input + the flour blocker',
    chainStatus(k.state, k.bakery!.id, 0)?.state === 'no_input' &&
      (chainStatus(k.state, k.bakery!.id, 0)?.blockerAr ?? '').includes('لا يوجد دقيق'),
    `state=${chainStatus(k.state, k.bakery!.id, 0)?.state}`
  );
  const before = k.state.chains.progress[key] ?? 0;
  const starved = runChainTicks(k.state, 30);
  const progressAfter30 = starved.chains.progress[key] ?? 0;
  check(
    'probe1: NO advancing cycle while input-starved (progress frozen)',
    progressAfter30 === before,
    `progress ${before} -> ${progressAfter30} over 30 starved ticks`
  );
  check(
    'probe1: starved bakery produces no bread',
    starved.chains.totals.breadProduced === 0,
    `bread=${starved.chains.totals.breadProduced}`
  );
  check(
    'probe1: starved bakery consumes no water',
    starved.warehouse.water === 500,
    `water=${starved.warehouse.water}`
  );
  // The owner's panel contradiction, stated as a check: a building whose
  // status is no_input must show progressPct 0 / no live countdown.
  const st = chainStatus(starved, k.bakery!.id, 0);
  check(
    'probe1: stopped bakery shows a stopped cycle (0% while starved from 0)',
    st?.progressPct === 0,
    `progressPct=${st?.progressPct}`
  );
  check(
    'probe1: panel names the unmet operating condition (flour)',
    (st?.conditionsAr ?? []).some((c) => c.includes('دقيق')),
    `conditions=${JSON.stringify(st?.conditionsAr)}`
  );

  // Legacy held progress (pre-fix saves let progress grow past the
  // cycle while starved): with flour it completes in one tick; starved
  // it is pulled back to the cycle, never beyond it, and bakes nothing.
  {
    const kLegacy = buildKingdom({ bakery: true, water: 500 });
    const legacyKey = makeSlotKey(kLegacy.bakery!.id, 0);
    kLegacy.state.chains.progress[legacyKey] = 999;
    setStore(kLegacy.state, kLegacy.bakery!.id, 0, { flour: 5 });
    const completed = runChainTicks(kLegacy.state, 1);
    check(
      'probe1-legacy: held progress + flour completes in one tick',
      completed.chains.totals.breadProduced >= 2 &&
        (completed.chains.progress[legacyKey] ?? -1) === 0,
      `bread=${completed.chains.totals.breadProduced} progress=${completed.chains.progress[legacyKey] ?? -1}`
    );
    const kHeld = buildKingdom({ bakery: true, water: 500 });
    const heldKey = makeSlotKey(kHeld.bakery!.id, 0);
    kHeld.state.chains.progress[heldKey] = 999;
    const held = runChainTicks(kHeld.state, 1);
    check(
      'probe1-legacy: held progress starved is pulled back to the cycle, never beyond it',
      (held.chains.progress[heldKey] ?? 9999) <= 60 &&
        held.chains.totals.breadProduced === 0,
      `progress=${held.chains.progress[heldKey] ?? -1} bread=${held.chains.totals.breadProduced}`
    );
  }

  // Flour actually arrives (a mill delivery lands in the store): the
  // cycle must now START for real and bake.
  setStore(starved, k.bakery!.id, 0, { flour: 5 });
  const baking = runChainTicks(starved, 60);
  check(
    'probe1: cycle starts when flour arrives and bakes bread',
    baking.chains.totals.breadProduced >= (CHAIN_RECIPES.bakery?.outputAmount ?? 2),
    `bread=${baking.chains.totals.breadProduced}`
  );
  check(
    'probe1: baking consumes the flour (1) and the water (1)',
    getBuildingStore(baking.chains, k.bakery!.id, 0).flour === 4 &&
      baking.warehouse.water === 499,
    `flour=${getBuildingStore(baking.chains, k.bakery!.id, 0).flour} water=${baking.warehouse.water}`
  );
  check(
    'probe1: running bakery reports working with no unmet conditions',
    chainStatus(baking, k.bakery!.id, 0)?.state === 'working' ||
      (chainStatus(baking, k.bakery!.id, 0)?.conditionsAr ?? []).length === 0,
    `state=${chainStatus(baking, k.bakery!.id, 0)?.state}`
  );
}

// ---------- Probe 2 (universal law): the mill ----------
// (a) Unstaffed mill, wheat stocked: no cycle at all — the already-true
// limb, pinned as a regression guard.
// (b) Staffed mill, wheat stocked, flour store FULL: the cycle must not
// run either — storage is an operating condition like any other.
{
  const k = buildKingdom({ mill: true, population: 0 });
  const key = makeSlotKey(k.mill!.id, 0);
  setStore(k.state, k.mill!.id, 0, { wheat: 10 });
  const staffing = computeStaffing(k.state.cubes, 0);
  check('probe2a: population 0 leaves the mill unstaffed', !staffing.staffedSlots.has(key));
  const after = runChainTicks(k.state, 30);
  check(
    'probe2a: unstaffed mill runs no cycle (progress frozen at 0)',
    (after.chains.progress[key] ?? 0) === 0,
    `progress=${after.chains.progress[key] ?? 0}`
  );
  check(
    'probe2a: unstaffed mill grinds nothing',
    after.chains.totals.flourProduced === 0
  );
  const st = chainStatus(after, k.mill!.id, 0);
  check('probe2a: panel reports no_workers', st?.state === 'no_workers', `state=${st?.state}`);
  check(
    'probe2a: panel names the unmet condition (workers)',
    (st?.conditionsAr ?? []).some((c) => c.includes('عمّال') || c.includes('طحّان')),
    `conditions=${JSON.stringify(st?.conditionsAr)}`
  );

  const k2 = buildKingdom({ mill: true, water: 500 });
  const key2 = makeSlotKey(k2.mill!.id, 0);
  setStore(k2.state, k2.mill!.id, 0, { wheat: 10, flour: STORE_CAPACITY_PER_GOOD });
  const st2 = chainStatus(k2.state, k2.mill!.id, 0);
  check('probe2b: full mill reports storage_full', st2?.state === 'storage_full', `state=${st2?.state}`);
  const oneTick = runChainTicks(k2.state, 1);
  check(
    'probe2b: NO advancing cycle while the output store is full',
    (oneTick.chains.progress[key2] ?? 0) === 0,
    `progress=${oneTick.chains.progress[key2] ?? 0} after 1 tick`
  );
  check(
    'probe2b: panel names the unmet condition (full store)',
    (st2?.conditionsAr ?? []).some((c) => c.includes('مخزن') && c.includes('ممتلئ')),
    `conditions=${JSON.stringify(st2?.conditionsAr)}`
  );
  // Room freed: the cycle runs and grinds.
  setStore(k2.state, k2.mill!.id, 0, { wheat: 10, flour: 0 });
  const grinding = runChainTicks(k2.state, 75);
  check(
    'probe2b: cycle starts when room frees and grinds flour',
    grinding.chains.totals.flourProduced >= 2,
    `flour=${grinding.chains.totals.flourProduced}`
  );
}

// ---------- Probe 3: the OTHER engine (production.ts) ----------
// A non-chain farm with NO water: the old production tick advanced its
// bar for a full 90s cycle and only then failed silently at completion.
// The same truth law governs it.
{
  const k = buildKingdom({ farm: true, water: 0 });
  const farmCube = k.state.cubes.find((c) => c.id === k.farm!.id)!;
  const staffing = computeStaffing(k.state.cubes, k.state.population);
  check('probe3: farm is staffed', staffing.staffedSlots.has(makeSlotKey(farmCube.id, 0)));
  const before = farmCube.progress;
  let s = k.state;
  for (let i = 0; i < 30; i++) {
    const res = advanceProductionTick(s.cubes, s.warehouse, s.gold, s.population, undefined);
    s = { ...s, cubes: res.cubes, warehouse: res.warehouse };
  }
  const farmAfter = s.cubes.find((c) => c.id === farmCube.id)!;
  check(
    'probe3: NO advancing cycle while water-starved (progress frozen)',
    farmAfter.progress === before,
    `progress ${before} -> ${farmAfter.progress} over 30 waterless ticks`
  );
  check(
    'probe3: waterless farm grows no crops',
    s.warehouse.crops === k.state.warehouse.crops,
    `crops ${k.state.warehouse.crops} -> ${s.warehouse.crops}`
  );
  // Water arrives: the cycle runs and harvests.
  s.warehouse = { ...s.warehouse, water: 500 };
  const cropsBefore = s.warehouse.crops;
  for (let i = 0; i < 90; i++) {
    const res = advanceProductionTick(s.cubes, s.warehouse, s.gold, s.population, undefined);
    s = { ...s, cubes: res.cubes, warehouse: res.warehouse };
  }
  check(
    'probe3: cycle starts when water arrives and harvests crops',
    s.warehouse.crops >= cropsBefore + 3,
    `crops ${cropsBefore} -> ${s.warehouse.crops}`
  );
}

console.log(`\nproduction-cycle-truth: ${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log(`FAILURES: ${failures.join(', ')}`);
  process.exit(1);
}
