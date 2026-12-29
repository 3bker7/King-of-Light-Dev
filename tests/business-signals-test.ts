// Noor Al-Shaab — Chain Step 3, element 2 (B20 business-requests engine)
// Run: bun tests/business-signals-test.ts
// Proves: every land request is born from a NAMED real shortage signal
// (unemployment / stalled chain / unmet food / missing link / missing
// service / leisure) — never from a generic rich/smart motive; the
// 50% self-contribution rule; skill-first ordering; per-theme denial
// cooldown with a recorded reason; flood limits; legacy hydrate.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CHAIN_INTRO_CARDS,
  createEmptyChainState,
  getChainBuildingStatus,
} from '../src/game/chains';
import {
  computeBusinessSignals,
  getRequestableBusinessThemes,
  snapshotStalledChainSlots,
} from '../src/game/businessSignals';
import { THEMES, createInitialPrices } from '../src/game/constants';
import {
  createFreshGameState,
  hydrateGameState,
} from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import {
  resolveLandRequest,
  runMonthlyLandRequests,
  sanitizePrivateLandOnHydrate,
  selfContributionThreshold,
  meetsBusinessRequesterTraits,
} from '../src/game/privateLand';
import { serializeGameState } from '../src/game/save';
import { createZeroLastMonthStats } from '../src/game/spending';
import type {
  Citizen,
  CitizenTraits,
  Cube,
  GameState,
  LandRequest,
  LastMonthStats,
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

const TM = 60; // current month for every scenario (age = TM - birthMonth)
const PRICES = createInitialPrices();
const BALANCED: CitizenTraits = {
  generosity: 'balanced',
  sociability: 'balanced',
  ambition: 'balanced',
  honesty: 'balanced',
  piety: 'balanced',
};

function freshKingdom(): GameState {
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  state.population = 30;
  // Current genesis board ships farm/wheat_farm/mill/shop (both slots)
  // and one empty owned plot; those buildings generate their own
  // signals and pollute every sterile scenario. Neutralise genesis
  // signal buildings and grant the western block as bought land.
  const GENESIS_SIGNAL_THEMES = ['farm', 'wheat_farm', 'mill', 'bakery', 'shop'];
  state.cubes = state.cubes.map((c) => {
    if (c.owner === 'player' && ((c.themeId && GENESIS_SIGNAL_THEMES.includes(c.themeId)) ||
        (c.secondThemeId && GENESIS_SIGNAL_THEMES.includes(c.secondThemeId))))
      return { ...c,
        themeId: c.themeId && GENESIS_SIGNAL_THEMES.includes(c.themeId) ? null : c.themeId,
        secondThemeId: c.secondThemeId && GENESIS_SIGNAL_THEMES.includes(c.secondThemeId) ? null : c.secondThemeId };
    if (c.row >= 7 && c.col >= 5 && c.col <= 8 && !c.isVillage && c.themeId === null)
      return { ...c, owner: 'player' as const };
    return c;
  });
  // Sterile warehouse: genesis endowment (crops/seeds) would fire
  // missing-link/service signals into every scenario.
  for (const k of Object.keys(state.warehouse) as Array<keyof typeof state.warehouse>)
    state.warehouse[k] = 0;
  // Standing broker shop: a missing shop with citizens is itself a
  // deliberate missing-service signal, not sterility.
  const shopPlot = state.cubes.find(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null && !c.isRocky
  );
  if (shopPlot) { shopPlot.themeId = 'shop'; shopPlot.builtAt = 1; }
  return state;
}

let nextTestId = 5000;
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
  };
}

/** Place a chain building on an empty player cube; returns it. */
function placeBuilding(state: GameState, theme: ThemeId): Cube {
  const cube = state.cubes.find(
    (c) =>
      c.owner === 'player' &&
      c.themeId === null &&
      c.secondThemeId === null &&
      !c.isRocky
  );
  if (!cube) throw new Error('no empty cube to place ' + theme);
  cube.themeId = theme;
  cube.builtAt = 1;
  return cube;
}

function emptyCubeNearPalace(state: GameState): Cube {
  const cube = state.cubes.find(
    (c) =>
      c.owner === 'player' &&
      c.themeId === null &&
      c.secondThemeId === null &&
      !c.isRocky
  );
  if (!cube) throw new Error('no empty cube');
  return cube;
}

function baseStats(over: Partial<LastMonthStats> = {}): LastMonthStats {
  return { ...createZeroLastMonthStats(), ...over };
}

/** Zero the goods the food-signal theme mapping reads, so the signal
 * theme is deterministic (wheat_farm) instead of endowment-dependent. */
function zeroFoodWarehouse(state: GameState): void {
  state.warehouse.wheat = 0;
  state.warehouse.flour = 0;
  state.warehouse.bread = 0;
  state.warehouse.cotton = 0;
  state.warehouse.cloth = 0;
  state.warehouse.clothes = 0;
}

function signalInput(
  state: GameState,
  citizens: Citizen[],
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
    citizens,
    totalMonths: TM,
    lastMonthStats: over.stats ?? baseStats(),
    staffedSlots: over.staffedSlots ?? new Set<string>(),
    prices: over.prices,
    kingdomLevel: 2,
  };
}

// ============================================================================
// 0. Anchor
// ============================================================================
{
  const fresh = freshKingdom();
  check('anchor: fresh satisfaction EXACTLY 95', fresh.satisfaction === 95, `got ${fresh.satisfaction}`);
  const pool = getRequestableBusinessThemes(2);
  check(
    'pool: chain producers + shop + hotel are requestable',
    ['mill', 'bakery', 'weaver', 'clothing_factory', 'cafe', 'restaurant', 'shop', 'hotel'].every((t) => pool.includes(t as ThemeId)),
    pool.join(',')
  );
}

// ============================================================================
// 1. Unemployment signal (CV waitlist)
// ============================================================================
{
  const state = freshKingdom();
  const waiter = mkCitizen(state, { cvFiled: true, cvFiledMonth: TM - 2 });
  const fresh2 = freshKingdom();
  const oneMonth = mkCitizen(fresh2, { cvFiled: true, cvFiledMonth: TM - 1 });
  const fresh3 = freshKingdom();
  const teen = mkCitizen(fresh3, { cvFiled: true, cvFiledMonth: TM - 5, birthMonth: TM - 16 });

  const none = computeBusinessSignals(signalInput(state, []));
  check('work: no CVs -> no work signal', !none.some((s) => s.kind === 'work'));

  const one = computeBusinessSignals(signalInput(fresh2, [oneMonth]));
  check('work: waiting 1 month -> no work signal', !one.some((s) => s.kind === 'work'));

  const two = computeBusinessSignals(signalInput(state, [waiter]));
  const work = two.find((s) => s.kind === 'work');
  check('work: waiting 2 months -> work signal', Boolean(work));
  check('work: source is unemployment', work?.source === 'unemployment', String(work?.source));
  check('work: waitingAdults counted', work?.waitingAdults === 1, String(work?.waitingAdults));
  check('work: theme is requestable', work ? getRequestableBusinessThemes(2).includes(work.themeId) : false, String(work?.themeId));
  check('work: reason names the wait', Boolean(work?.reasonAr.includes('شهرين')));

  const teenOnly = computeBusinessSignals(signalInput(fresh3, [teen]));
  check('work: under-18 waiter does not count', !teenOnly.some((s) => s.kind === 'work'));

  const state4 = freshKingdom();
  const w1 = mkCitizen(state4, { cvFiled: true, cvFiledMonth: TM - 4 });
  const w2 = mkCitizen(state4, { cvFiled: true, cvFiledMonth: TM - 2 });
  const twoWaiters = computeBusinessSignals(signalInput(state4, [w1, w2]));
  const work2 = twoWaiters.find((s) => s.kind === 'work');
  check('work: two waiters counted, longest named', work2?.waitingAdults === 2 && Boolean(work2?.reasonAr.includes('4 أشهر')), work2?.reasonAr ?? '');
}

// ============================================================================
// 2. Stalled-chain signal (a full month: stalled at two month ends)
// ============================================================================
{
  const state = freshKingdom();
  placeBuilding(state, 'wheat_farm');
  const bakery = placeBuilding(state, 'bakery');
  state.warehouse.water = 500;
  state.warehouse.flour = 0;
  const staffed = new Set([makeSlotKey(bakery.id, 0)]);
  const prev = baseStats({ stalledChainSlots: [makeSlotKey(bakery.id, 0)] });

  const status = getChainBuildingStatus(state.cubes, state.chains, state.warehouse, bakery.id, 0, staffed);
  check('stall: bakery with no flour is no_input', status?.state === 'no_input', String(status?.state));

  const signals = computeBusinessSignals(signalInput(state, [], { stats: prev, staffedSlots: staffed }));
  const mill = signals.find((s) => s.themeId === 'mill');
  check('stall: stalled bakery (flour) -> mill signal', Boolean(mill), signals.map((s) => `${s.kind}:${s.themeId}`).join(','));
  check('stall: mill signal is food + stall source', mill?.kind === 'food' && mill?.source === 'stall', `${mill?.kind}/${mill?.source}`);
  check('stall: reason names the stalled bakery', Boolean(mill?.reasonAr.includes('مخبز')), mill?.reasonAr ?? '');
  check('stall: stalledCubeId is the bakery', mill?.stalledCubeId === bakery.id, String(mill?.stalledCubeId));

  // Not stalled last month -> no signal yet (the month is not full).
  const noPrev = computeBusinessSignals(signalInput(state, [], { stats: baseStats(), staffedSlots: staffed }));
  check('stall: stalled only this month -> no signal', !noPrev.some((s) => s.themeId === 'mill'));

  // Water-only stall has no business answer (sea/wells are the king's).
  const state2 = freshKingdom();
  const bakery2 = placeBuilding(state2, 'bakery');
  state2.warehouse.water = 0;
  state2.warehouse.flour = 5;
  // The BUILDING's own store holds flour — only the water is missing.
  const key2 = makeSlotKey(bakery2.id, 0);
  const chains2 = createEmptyChainState();
  chains2.stores[key2] = { wheat: 0, flour: 5, bread: 0, cotton: 0, cloth: 0, clothes: 0, meal: 0, drink: 0 };
  const staffed2 = new Set([key2]);
  const prev2 = baseStats({ stalledChainSlots: [key2] });
  const waterOnly = computeBusinessSignals(signalInput(state2, [], { stats: prev2, staffedSlots: staffed2, chains: chains2 }));
  check('stall: water-only bakery stall -> no business signal', !waterOnly.some((s) => s.source === 'stall'), waterOnly.map((s) => s.themeId).join(','));

  // no_workers is a labour failure, not a missing business.
  const state3 = freshKingdom();
  const bakery3 = placeBuilding(state3, 'bakery');
  state3.warehouse.water = 500;
  const prev3 = baseStats({ stalledChainSlots: [makeSlotKey(bakery3.id, 0)] });
  const unstaffed = computeBusinessSignals(signalInput(state3, [], { stats: prev3, staffedSlots: new Set() }));
  check('stall: no_workers -> no business signal', !unstaffed.some((s) => s.source === 'stall'));

  // storage_full mill -> bakery (a downstream consumer is missing).
  const state4 = freshKingdom();
  placeBuilding(state4, 'wheat_farm');
  placeBuilding(state4, 'wheat_farm');
  placeBuilding(state4, 'mill');
  const mill4 = placeBuilding(state4, 'mill');
  state4.warehouse.water = 500;
  const key4 = makeSlotKey(mill4.id, 0);
  const chains4 = createEmptyChainState();
  chains4.stores[key4] = { wheat: 40, flour: 600, bread: 0, cotton: 0, cloth: 0, clothes: 0, meal: 0, drink: 0 };
  const staffed4 = new Set([key4]);
  const prev4 = baseStats({ stalledChainSlots: [key4] });
  const full = computeBusinessSignals(signalInput(state4, [], { stats: prev4, staffedSlots: staffed4, chains: chains4, prices: { ...PRICES, bread: 90, flour: 1 } }));
  check('stall: full mill store -> bakery signal', full.some((s) => s.themeId === 'bakery' && s.source === 'stall'), full.map((s) => s.themeId).join(','));

  // weaver with no fiber at all -> the CHEAPER fiber's farm (service,
  // not food). Chain-plan element 4 (flax): at anchor prices flax (7)
  // is cheaper than cotton (8), so the stall asks for a flax farm;
  // when cotton is cheaper that day it asks for a cotton farm.
  const state5 = freshKingdom();
  const weaver = placeBuilding(state5, 'weaver');
  const key5 = makeSlotKey(weaver.id, 0);
  const chains5 = createEmptyChainState();
  chains5.stores[key5] = { wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0, clothes: 0, meal: 0, drink: 0 };
  const staffed5 = new Set([key5]);
  const prev5 = baseStats({ stalledChainSlots: [key5] });
  const flax = computeBusinessSignals(signalInput(state5, [], { stats: prev5, staffedSlots: staffed5, chains: chains5 }));
  const farmSig = flax.find((s) => s.themeId === 'flax_farm');
  check('stall: stalled weaver -> flax_farm at anchor prices (service)', farmSig?.kind === 'service' && farmSig?.source === 'stall', `${farmSig?.kind}/${farmSig?.source}`);
  const cheapCotton = computeBusinessSignals(signalInput(state5, [], { stats: prev5, staffedSlots: staffed5, chains: chains5, prices: { ...PRICES, cotton: 5 } }));
  const cottonSig = cheapCotton.find((s) => s.themeId === 'cotton_farm');
  check('stall: stalled weaver -> cotton_farm when cotton is cheaper', cottonSig?.kind === 'service' && cottonSig?.source === 'stall' && !cheapCotton.some((s) => s.themeId === 'flax_farm'), cheapCotton.map((s) => s.themeId).join(','));

  // Snapshot helper: no_input in, no_workers out, working out.
  const snap = snapshotStalledChainSlots(state.cubes, state.chains, state.warehouse, staffed);
  check('snapshot: stalled bakery key recorded', snap.includes(makeSlotKey(bakery.id, 0)), snap.join(','));
  const snapUnstaffed = snapshotStalledChainSlots(state3.cubes, state3.chains, state3.warehouse, new Set());
  check('snapshot: unstaffed building NOT recorded', !snapUnstaffed.includes(makeSlotKey(bakery3.id, 0)));

  // Defense in depth: malformed stall keys in the LIVE input are
  // ignored by the engine itself (not only by the hydrators).
  const dirtyPrev = baseStats({ stalledChainSlots: ['garbage', makeSlotKey(bakery.id, 0), '9:9'] });
  const dirty = computeBusinessSignals(signalInput(state, [], { stats: dirtyPrev, staffedSlots: staffed }));
  check('stall: malformed live stall keys ignored, real one still fires', dirty.some((s) => s.themeId === 'mill' && s.source === 'stall'), dirty.map((s) => s.themeId).join(','));
}

// ============================================================================
// 3. Unmet-demand signal (unmetFood)
// ============================================================================
{
  const mk = (over: Partial<LastMonthStats>, wh: Partial<Record<string, number>>, upstream: ThemeId[] = ['wheat_farm']) => {
    const state = freshKingdom();
    for (const t of upstream) placeBuilding(state, t);
    Object.assign(state.warehouse, { wheat: 0, flour: 0, bread: 0, ...wh });
    return computeBusinessSignals(signalInput(state, [], { stats: baseStats(over), prices: { ...PRICES, meal: 90, drink: 90, bread: 90 } }));
  };
  const m1 = mk({ unmetFood: 3 }, { wheat: 5 });
  check('food: unmet + flour 0 + wheat stocked -> mill', m1.some((s) => s.themeId === 'mill' && s.source === 'unmet_demand'), m1.map((s) => s.themeId).join(','));
  const m2 = mk({ unmetFood: 3 }, { flour: 5 }, ['wheat_farm', 'mill']);
  check('food: unmet + bread 0 + flour stocked -> bakery', m2.some((s) => s.themeId === 'bakery' && s.source === 'unmet_demand'));
  const m3 = mk({ unmetFood: 3 }, {}, []);
  check('food: unmet + nothing stocked -> wheat_farm', m3.some((s) => s.themeId === 'wheat_farm' && s.source === 'unmet_demand'));
  const m4 = mk({ unmetFood: 3 }, { wheat: 5, flour: 5, bread: 5 }, ['wheat_farm', 'mill', 'bakery']);
  check('food: unmet + everything stocked -> restaurant', m4.some((s) => s.themeId === 'restaurant' && s.source === 'unmet_demand'));
  const m5 = mk({ unmetFood: 0 }, { wheat: 5 });
  check('food: unmetFood 0 -> no demand signal', !m5.some((s) => s.source === 'unmet_demand'));
  const m1sig = m1.find((s) => s.source === 'unmet_demand');
  check('food: demand signal kind is food', m1sig?.kind === 'food');
  check('food: reason names the unmet count', Boolean(m1sig?.reasonAr.includes('3')));
}

// ============================================================================
// 4. Missing link / missing service / leisure
// ============================================================================
{
  const state = freshKingdom();
  placeBuilding(state, 'wheat_farm');
  state.warehouse.wheat = 5;
  const link = computeBusinessSignals(signalInput(state, []));
  check('link: stocked wheat, no mill -> mill signal', link.some((s) => s.themeId === 'mill' && s.source === 'missing_link'), link.map((s) => s.themeId).join(','));

  const state2 = freshKingdom();
  placeBuilding(state2, 'mill');
  state2.warehouse.wheat = 5;
  const link2 = computeBusinessSignals(signalInput(state2, []));
  check('link: mill exists -> no missing-link mill signal', !link2.some((s) => s.themeId === 'mill' && s.source === 'missing_link'));

  const state3 = freshKingdom();
  state3.warehouse.clothes = 5;
  const svc = computeBusinessSignals(signalInput(state3, []));
  check('service: clothes stocked, no shop -> clothing_shop signal', svc.some((s) => s.themeId === 'clothing_shop' && s.source === 'missing_service'), svc.map((s) => s.themeId).join(','));

  const state4 = freshKingdom();
  placeBuilding(state4, 'clothing_factory');
  const svc2 = computeBusinessSignals(signalInput(state4, []));
  check('service: factory runs, no shop -> clothing_shop signal', svc2.some((s) => s.themeId === 'clothing_shop'));

  const state5 = freshKingdom();
  placeBuilding(state5, 'tea_farm');
  placeBuilding(state5, 'tea_farm');
  placeBuilding(state5, 'tea_farm');
  const lei = computeBusinessSignals(signalInput(state5, [], { stats: baseStats({ leisureRevenue: 40 }), prices: { ...PRICES, drink: 90 } }));
  check('leisure: revenue with no venue -> cafe signal', lei.some((s) => s.themeId === 'cafe' && s.kind === 'leisure'), lei.map((s) => s.themeId).join(','));
  const state6 = freshKingdom();
  placeBuilding(state6, 'cafe');
  const lei2 = computeBusinessSignals(signalInput(state6, [], { stats: baseStats({ leisureRevenue: 40 }) }));
  check('leisure: cafe exists -> no leisure signal', !lei2.some((s) => s.kind === 'leisure'));
  const lei3 = computeBusinessSignals(signalInput(freshKingdom(), [], { stats: baseStats({ leisureRevenue: 0 }) }));
  check('leisure: no revenue -> no leisure signal', !lei3.some((s) => s.kind === 'leisure'));

  // Priority: food beats work beats service beats leisure.
  const state7 = freshKingdom();
  state7.warehouse.wheat = 5;
  const waiter = mkCitizen(state7, { cvFiled: true, cvFiledMonth: TM - 3 });
  const all = computeBusinessSignals(signalInput(state7, [waiter], { stats: baseStats({ unmetFood: 2, leisureRevenue: 10 }) }));
  const kinds = all.map((s) => s.kind);
  const sorted = [...kinds].sort((a, b) => ({ food: 0, work: 1, service: 2, leisure: 3 })[a] - ({ food: 0, work: 1, service: 2, leisure: 3 })[b]);
  check('priority: signals arrive food > work > service > leisure', kinds.join(',') === sorted.join(','), kinds.join(','));
}

// ============================================================================
// 5. Eligibility + matching (runMonthlyLandRequests)
// ============================================================================
function landReqInput(
  state: GameState,
  citizens: Citizen[],
  over: Partial<Parameters<typeof runMonthlyLandRequests>[0]> = {}
) {
  return {
    cubes: state.cubes,
    citizens,
    landRequests: [],
    totalMonths: TM,
    population: 30,
    prices: PRICES,
    chains: state.chains,
    warehouse: state.warehouse,
    lastMonthStats: baseStats({ unmetFood: 3, leisureRevenue: 0 }),
    staffedSlots: new Set<string>(),
    ...over,
  };
}

{
  // No signal at all -> no request, however rich and clever.
  const state = freshKingdom();
  zeroFoodWarehouse(state);
  emptyCubeNearPalace(state);
  const rich = mkCitizen(state, { wealth: 100000, attrs: { ...state.citizens[0].attrs, intelligence: 99 }, traits: { ...BALANCED, ambition: 'ambitious' } });
  check('engine: control — zero signals in a sterile kingdom', computeBusinessSignals(signalInput(state, [rich])).length === 0, computeBusinessSignals(signalInput(state, [rich])).map((s) => s.themeId).join(','));
  const res = runMonthlyLandRequests(landReqInput(state, [rich], { lastMonthStats: baseStats() }));
  check('engine: no signal -> NO request for a rich genius', res.generated.length === 0 && res.landRequests.length === 0, `generated ${res.generated.length}`);

  // Unmet food + eligible ambitious citizen -> one request, full payload.
  const state2 = freshKingdom();
  zeroFoodWarehouse(state2);
  emptyCubeNearPalace(state2);
  const applicant = mkCitizen(state2, { wealth: 5000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const res2 = runMonthlyLandRequests(landReqInput(state2, [applicant]));
  check('engine: food signal + eligible citizen -> 1 request', res2.generated.length === 1, `generated ${res2.generated.length}`);
  const req = res2.generated[0];
  check('engine: request carries signal kind food', req?.signal === 'food', String(req?.signal));
  check('engine: request carries source unmet_demand', req?.source === 'unmet_demand', String(req?.source));
  check('engine: reasonAr is a real sentence', Boolean(req?.reasonAr && req.reasonAr.length > 10), req?.reasonAr ?? '');
  check('engine: selfContribution is the citizen wealth', req?.selfContribution === 5000, String(req?.selfContribution));
  check('engine: totalCost = land price + derived project cost', req?.totalCost === req.price + (req.projectCost ?? -1), `${req?.totalCost} vs ${req?.price}+${req?.projectCost}`);
  check('engine: crewNeeded is the theme workers', req?.crewNeeded === (THEMES[req.businessThemeId]?.workers ?? 1), String(req?.crewNeeded));
  check('engine: request month is current', req?.month === TM, String(req?.month));

  // 50% threshold: one gold below -> no request; exactly at -> request.
  const state3 = freshKingdom();
  zeroFoodWarehouse(state3);
  emptyCubeNearPalace(state3);
  // Compute the real threshold for the signal theme on this kingdom by
  // running once with a rich citizen, then re-test at the boundary.
  const probe = mkCitizen(state3, { wealth: 100000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const probeRes = runMonthlyLandRequests(landReqInput(state3, [probe]));
  const probeReq = probeRes.generated[0];
  check('engine: probe request generated for threshold math', Boolean(probeReq), `generated ${probeRes.generated.length}`);
  if (probeReq) {
    const threshold = (probeReq.reserveGold ?? 0) +
      Math.ceil(0.65 * (probeReq.price + (probeReq.projectCost ?? 0)));
    const poor = mkCitizen(state3, { wealth: threshold - 1, traits: { ...BALANCED, ambition: 'ambitious' } });
    const poorRes = runMonthlyLandRequests(landReqInput(state3, [poor]));
    check('engine: wealth 1 below reserve+65% gate -> no request', poorRes.generated.length === 0, `generated ${poorRes.generated.length}`);
    const exact = mkCitizen(state3, { wealth: threshold, traits: { ...BALANCED, ambition: 'ambitious' } });
    const exactRes = runMonthlyLandRequests(landReqInput(state3, [exact]));
    check('engine: wealth exactly at reserve+65% gate -> request', exactRes.generated.length === 1, `generated ${exactRes.generated.length}`);
  }

  // Traits: easygoing + no skill -> out; easygoing + skill -> in.
  // (Warehouse zeroed, so the food signal theme is wheat_farm.)
  const state4 = freshKingdom();
  zeroFoodWarehouse(state4);
  const lazy = mkCitizen(state4, { wealth: 5000, traits: { ...BALANCED, ambition: 'easygoing' } });
  const lazyRes = runMonthlyLandRequests(landReqInput(state4, [lazy]));
  check('engine: easygoing + no skill -> no request', lazyRes.generated.length === 0, `generated ${lazyRes.generated.length}`);
  const skilledLazy2 = mkCitizen(state4, {
    wealth: 5000,
    traits: { ...BALANCED, ambition: 'easygoing' },
    skills: { wheat_farm: 12 },
  });
  const skilledRes = runMonthlyLandRequests(landReqInput(state4, [skilledLazy2]));
  check('engine: easygoing + real skill in the theme -> request', skilledRes.generated.length === 1, `generated ${skilledRes.generated.length}`);
  check('traits: meetsBusinessRequesterTraits gates on skill', meetsBusinessRequesterTraits(skilledLazy2, 'wheat_farm') === true && meetsBusinessRequesterTraits(lazy, 'wheat_farm') === false);

  // Under-18 -> out.
  const state5 = freshKingdom();
  const teen = mkCitizen(state5, { wealth: 5000, birthMonth: TM - 17, traits: { ...BALANCED, ambition: 'ambitious' } });
  const teenRes = runMonthlyLandRequests(landReqInput(state5, [teen]));
  check('engine: under-18 -> no request', teenRes.generated.length === 0);

  // Skilled unemployed outranks rich unskilled for the same signal.
  const state6 = freshKingdom();
  zeroFoodWarehouse(state6);
  const richUnskilled = mkCitizen(state6, { wealth: 50000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const skilledPoor = mkCitizen(state6, {
    wealth: 5000,
    traits: { ...BALANCED, ambition: 'easygoing' },
    skills: { wheat_farm: 24 },
  });
  const race = runMonthlyLandRequests(landReqInput(state6, [richUnskilled, skilledPoor]));
  check('engine: skilled poor beats rich unskilled', race.generated.length === 1 && race.generated[0].citizenId === skilledPoor.id, `winner ${race.generated[0]?.citizenId} vs skilled ${skilledPoor.id}`);

  // Seated in a FULL crown crew -> out; seated in a partial crew -> in.
  const state7 = freshKingdom();
  const farm = placeBuilding(state7, 'wheat_farm');
  const workerA = mkCitizen(state7, { wealth: 5000, jobCubeId: farm.id, jobSlot: 0, jobThemeId: 'wheat_farm', traits: { ...BALANCED, ambition: 'ambitious' } });
  const workerB = mkCitizen(state7, { wealth: 5000, jobCubeId: farm.id, jobSlot: 0, jobThemeId: 'wheat_farm', traits: { ...BALANCED, ambition: 'ambitious' } });
  const fullRes = runMonthlyLandRequests(landReqInput(state7, [workerA, workerB]));
  check('engine: both seats of a full 2-crew -> may request (no full-crew exclusion)', fullRes.generated.some((r) => r.citizenId === workerA.id || r.citizenId === workerB.id), `generated ${fullRes.generated.length}`);
  const state8 = freshKingdom();
  const farm8 = placeBuilding(state8, 'wheat_farm');
  const soloWorker = mkCitizen(state8, { wealth: 5000, jobCubeId: farm8.id, jobSlot: 0, jobThemeId: 'wheat_farm', traits: { ...BALANCED, ambition: 'ambitious' } });
  const partialRes = runMonthlyLandRequests(landReqInput(state8, [soloWorker]));
  check('engine: employed in a NON-full crew -> may request', partialRes.generated.length === 1, `generated ${partialRes.generated.length}`);

  // Work signal: only the jobless may answer it.
  const state9 = freshKingdom();
  zeroFoodWarehouse(state9);
  const waiter9 = mkCitizen(state9, { cvFiled: true, cvFiledMonth: TM - 3, wealth: 5000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const workOnly = runMonthlyLandRequests(
    landReqInput(state9, [waiter9], { lastMonthStats: baseStats({ unmetFood: 0 }) })
  );
  check('engine: work signal answered by the jobless waiter', workOnly.generated.length === 1 && workOnly.generated[0].citizenId === waiter9.id, `generated ${workOnly.generated.length}`);
}

// ============================================================================
// 6. Flood limits, expiry, cap, gold stillness at creation
// ============================================================================
{
  // Max 2 per theme per month.
  const state = freshKingdom();
  zeroFoodWarehouse(state);
  const emptyCubes = state.cubes.filter(
    (c) =>
      c.owner === 'player' &&
      c.themeId === null &&
      c.secondThemeId === null &&
      !c.isRocky
  );
  const mkReq = (citizenId: number, cubeId: number): LandRequest => ({
    id: `seed-${citizenId}`,
    citizenId,
    cubeId,
    price: 100,
    month: TM,
    businessThemeId: 'wheat_farm',
    signal: 'food',
    source: 'unmet_demand',
    reasonAr: 'seed',
    selfContribution: 5000,
    totalCost: 200,
    crewNeeded: 2,
  });
  const c1 = mkCitizen(state, { wealth: 5000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const c2 = mkCitizen(state, { wealth: 5000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const c3 = mkCitizen(state, { wealth: 5000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const seeded = [mkReq(c1.id, emptyCubes[0].id), mkReq(c2.id, emptyCubes[1].id)];
  const res = runMonthlyLandRequests(landReqInput(state, [c1, c2, c3], { landRequests: seeded }));
  check('flood: 2 wheat_farm requests this month already -> no third', !res.generated.some((r) => r.businessThemeId === 'wheat_farm'), res.generated.map((r) => r.businessThemeId).join(','));
  check('flood: kept requests survive', res.landRequests.length >= 2);

  // One pending per citizen.
  const state2 = freshKingdom();
  zeroFoodWarehouse(state2);
  const holder = mkCitizen(state2, { wealth: 5000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const holderCube = emptyCubeNearPalace(state2);
  const pending = mkReq(holder.id, holderCube.id);
  const res2 = runMonthlyLandRequests(landReqInput(state2, [holder], { landRequests: [pending] }));
  check('flood: citizen with a pending request gets no second', res2.generated.length === 0, `generated ${res2.generated.length}`);

  // Expiry at 6 months (a real citizen's real request, aged).
  const state3 = freshKingdom();
  zeroFoodWarehouse(state3);
  const aged = mkCitizen(state3, { wealth: 5000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const oldCube = emptyCubeNearPalace(state3);
  const old = { ...mkReq(aged.id, oldCube.id), id: 'old-1', month: TM - 6 };
  const res3 = runMonthlyLandRequests(landReqInput(state3, [aged], { landRequests: [old] }));
  check('lifecycle: 6-month-old request expires', res3.expiredCount === 1 && !res3.landRequests.some((r) => r.id === 'old-1'), `expired ${res3.expiredCount}, kept ${res3.landRequests.map((r) => r.id).join(',')}`);
  check('lifecycle: expiry frees the citizen to request again', res3.generated.some((r) => r.citizenId === aged.id), `generated ${res3.generated.length}`);

  // Creation moves no gold.
  const state4 = freshKingdom();
  zeroFoodWarehouse(state4);
  const goldBefore = state4.gold;
  const applicant = mkCitizen(state4, { wealth: 5000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const res4 = runMonthlyLandRequests(landReqInput(state4, [applicant]));
  check('gold: generation moves no gold', state4.gold === goldBefore && res4.generated.length === 1);
}

// ============================================================================
// 7. Rejection: recorded reason + per-theme cooldown; approval clears
// ============================================================================
{
  const state = freshKingdom();
  zeroFoodWarehouse(state);
  const applicant = mkCitizen(state, { wealth: 5000, traits: { ...BALANCED, ambition: 'ambitious' } });
  const gen = runMonthlyLandRequests(landReqInput(state, [applicant]));
  const req = gen.generated[0];
  check('resolve: request generated for the rejection tests', Boolean(req));
  if (req) {
    const theme = req.businessThemeId;
    const denied = resolveLandRequest({
      cubes: state.cubes,
      citizens: [applicant],
      landRequests: [req],
      policeRecords: [],
      gold: state.gold,
      totalMonths: TM,
      requestId: req.id,
      approve: false,
      rejectReason: 'land_reserved',
    });
    const cit = denied.citizens.find((c) => c.id === applicant.id)!;
    check('resolve: rejection records the theme', cit.deniedLandTheme === theme, String(cit.deniedLandTheme));
    check('resolve: rejection records the reason', cit.deniedLandReason === 'land_reserved', String(cit.deniedLandReason));
    check('resolve: rejection records the month', cit.deniedLandMonth === TM, String(cit.deniedLandMonth));
    check('resolve: rejected request is gone', denied.landRequests.length === 0);

    // Forged / absent reason -> 'not_needed', never reason-less.
    const req2 = { ...req, id: 'req-2' };
    const forged = resolveLandRequest({
      cubes: state.cubes,
      citizens: [applicant],
      landRequests: [req2],
      policeRecords: [],
      gold: state.gold,
      totalMonths: TM,
      requestId: req2.id,
      approve: false,
      rejectReason: 'because_i_said_so',
    });
    const cit2 = forged.citizens.find((c) => c.id === applicant.id)!;
    check('resolve: forged reason defaults to not_needed', cit2.deniedLandReason === 'not_needed', String(cit2.deniedLandReason));

    // Per-theme cooldown: denied for THIS theme 2 months ago -> no new
    // request for it; a different theme is still open.
    const state2 = freshKingdom();
    zeroFoodWarehouse(state2);
    const deniedCitizen = mkCitizen(state2, {
      wealth: 5000,
      traits: { ...BALANCED, ambition: 'ambitious' },
      deniedLandMonth: TM - 1,
      deniedLandTheme: 'wheat_farm',
      deniedLandReason: 'not_needed',
    });
    const blocked = runMonthlyLandRequests(landReqInput(state2, [deniedCitizen]));
    check('cooldown: denied wheat_farm 1 month ago -> no wheat_farm request', !blocked.generated.some((r) => r.businessThemeId === 'wheat_farm'), blocked.generated.map((r) => r.businessThemeId).join(','));
    const state3 = freshKingdom();
    zeroFoodWarehouse(state3);
    const deniedOther = mkCitizen(state3, {
      wealth: 5000,
      traits: { ...BALANCED, ambition: 'ambitious' },
      deniedLandMonth: TM - 1,
      deniedLandTheme: 'mill',
      deniedLandReason: 'not_needed',
    });
    const open = runMonthlyLandRequests(landReqInput(state3, [deniedOther]));
    check('cooldown: denial for another theme does not block', open.generated.length === 1, `generated ${open.generated.length}`);
    const state4 = freshKingdom();
    zeroFoodWarehouse(state4);
    const stale = mkCitizen(state4, {
      wealth: 5000,
      traits: { ...BALANCED, ambition: 'ambitious' },
      deniedLandMonth: TM - 4,
      deniedLandTheme: 'wheat_farm',
      deniedLandReason: 'not_needed',
    });
    const staleRes = runMonthlyLandRequests(landReqInput(state4, [stale]));
    check('cooldown: denial 4 months ago is spent', staleRes.generated.length === 1, `generated ${staleRes.generated.length}`);

    // Approval: gold moves exactly by the price, denial cleared, plot owned.
    const state5 = freshKingdom();
    zeroFoodWarehouse(state5);
    const buyer = mkCitizen(state5, {
      wealth: 5000,
      traits: { ...BALANCED, ambition: 'ambitious' },
      deniedLandMonth: TM - 5,
      deniedLandTheme: 'mill',
      deniedLandReason: 'cost_too_high',
    });
    const gen5 = runMonthlyLandRequests(landReqInput(state5, [buyer]));
    const req5 = gen5.generated[0];
    check('resolve: request generated for the approval test', Boolean(req5));
    if (req5) {
      const goldBefore = state5.gold;
      const wealthBefore = 5000;
      const ok = resolveLandRequest({
        cubes: state5.cubes,
        citizens: [buyer],
        landRequests: [req5],
        policeRecords: [],
        gold: goldBefore,
        totalMonths: TM,
        requestId: req5.id,
        approve: true,
      });
      check('resolve: approval succeeds', ok.approved === true && ok.resolved === true);
      check('resolve: treasury gains exactly the land price', ok.gold === goldBefore + req5.price, `${ok.gold} vs ${goldBefore}+${req5.price}`);
      const buyerAfter = ok.citizens.find((c) => c.id === buyer.id)!;
      check('resolve: buyer wealth drops exactly by the price', buyerAfter.wealth === wealthBefore - req5.price, `${buyerAfter.wealth} vs ${wealthBefore - req5.price}`);
      check('resolve: approval clears the denial', buyerAfter.deniedLandMonth === null && buyerAfter.deniedLandTheme === null && buyerAfter.deniedLandReason === null);
      check('resolve: plot is owned by the buyer', ok.cubes[req5.cubeId].privateOwnerId === buyer.id);
    }
  }
}

// ============================================================================
// 8. Hydrate: legacy requests + forged stats; B9 card; fences
// ============================================================================
{
  // Legacy request (no signal fields) -> neutral defaults.
  const state = freshKingdom();
  const target = emptyCubeNearPalace(state);
  const legacy = sanitizePrivateLandOnHydrate(state.cubes, state.citizens, [
    {
      id: 'legacy-1',
      citizenId: state.citizens[0].id,
      cubeId: target.id,
      price: 120,
      month: TM - 1,
      businessThemeId: 'shop',
    } as LandRequest,
  ]);
  const got = legacy.landRequests[0];
  check('hydrate: legacy request survives', Boolean(got));
  check('hydrate: legacy signal defaults to work', got?.signal === 'work', String(got?.signal));
  check('hydrate: legacy source is legacy', got?.source === 'legacy', String(got?.source));
  check('hydrate: legacy reason says it predates signals', Boolean(got?.reasonAr.includes('قبل ربط الطلبات')), got?.reasonAr ?? '');
  check('hydrate: legacy totalCost = price + anchor build', got?.totalCost === 120 + (THEMES.shop?.cost ?? 0), `${got?.totalCost} vs ${120 + (THEMES.shop?.cost ?? 0)}`);
  check('hydrate: legacy crewNeeded is the theme workers', got?.crewNeeded === (THEMES.shop?.workers ?? 1), String(got?.crewNeeded));

  // Forged signal value -> legacy default, not trusted.
  const forged = sanitizePrivateLandOnHydrate(state.cubes, state.citizens, [
    {
      id: 'forged-1',
      citizenId: state.citizens[1].id,
      cubeId: target.id,
      price: 120,
      month: TM - 1,
      businessThemeId: 'shop',
      signal: 'divine_right',
      source: 'whim',
      reasonAr: '   ',
      selfContribution: -50,
      totalCost: -9,
      crewNeeded: -2,
    } as unknown as LandRequest,
  ]);
  const f = forged.landRequests[0];
  check('hydrate: forged signal falls back to work', f?.signal === 'work', String(f?.signal));
  check('hydrate: forged source falls back to legacy', f?.source === 'legacy', String(f?.source));
  check('hydrate: blank reason replaced', Boolean(f?.reasonAr && f.reasonAr.length > 0 && !f.reasonAr.includes('divine')));
  check('hydrate: negative numbers clamped to >= 0', (f?.selfContribution ?? -1) >= 0 && (f?.totalCost ?? -1) >= 0 && (f?.crewNeeded ?? -1) >= 0, `${f?.selfContribution}/${f?.totalCost}/${f?.crewNeeded}`);

  // Save roundtrip: forged stall keys are dropped, real ones survive.
  const state2 = freshKingdom();
  state2.lastMonthStats = {
    ...createZeroLastMonthStats(),
    stalledChainSlots: ['bad-key', '1:0', '3:9', '12:1'],
  };
  const saved = serializeGameState(state2, Date.now());
  const back = hydrateGameState(saved);
  check(
    'hydrate: stalledChainSlots keeps only cubeId:slot keys',
    JSON.stringify(back.lastMonthStats.stalledChainSlots) === JSON.stringify(['1:0', '12:1']),
    JSON.stringify(back.lastMonthStats.stalledChainSlots)
  );

  // B9 advisor card for business requests.
  const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'business_requests');
  check('ux: B9 business-requests card exists with title + benefit + help', Boolean(card && card.titleAr.length > 0 && card.benefitAr.length > 0 && card.helpAr.length > 0));

  // Citizen hydrate: forged denial theme/reason are dropped, real ones kept
  // (through the real serialize -> hydrate roundtrip).
  const state3 = freshKingdom();
  const realDenied = state3.citizens[0];
  realDenied.deniedLandMonth = TM - 1;
  realDenied.deniedLandTheme = 'mill';
  realDenied.deniedLandReason = 'land_reserved';
  const forgedDenied = state3.citizens[1];
  (forgedDenied as unknown as Record<string, unknown>).deniedLandTheme = 'atlantis';
  (forgedDenied as unknown as Record<string, unknown>).deniedLandReason = 'because_i_said_so';
  forgedDenied.deniedLandMonth = TM - 1;
  const back3 = hydrateGameState(serializeGameState(state3, Date.now()));
  const keptDenial = back3.citizens.find((c) => c.id === realDenied.id);
  const forgedDenial = back3.citizens.find((c) => c.id === forgedDenied.id);
  check('hydrate: real denial theme+reason survive', keptDenial?.deniedLandTheme === 'mill' && keptDenial?.deniedLandReason === 'land_reserved', `${keptDenial?.deniedLandTheme}/${keptDenial?.deniedLandReason}`);
  check('hydrate: forged denial theme+reason dropped', forgedDenial?.deniedLandTheme === null && forgedDenial?.deniedLandReason === null, `${forgedDenial?.deniedLandTheme}/${forgedDenial?.deniedLandReason}`);

  // Fence: the old generic motive (wealth x intelligence, intelligence
  // gate) is gone from the engine — no request without a signal.
  const src = readFileSync(join(process.cwd(), 'src', 'game', 'privateLand.ts'), 'utf8');
  check('fence: no wealth x intelligence scoring remains', !src.includes('wealth * c.attrs.intelligence') && !src.includes('wealth * citizen.attrs.intelligence'));
  check('fence: no intelligence >= 50 gate remains', !src.includes('intelligence < 50'));
}

console.log(`\n==== BUSINESS SIGNALS RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log('FAILURES:', failures.join(' | '));
  process.exit(1);
}
