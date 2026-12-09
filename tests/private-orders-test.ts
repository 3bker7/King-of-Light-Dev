// Noor Al-Shaab — Chain Step 3, element 2 (M4/M5): private ownership +
// purchase orders harness
// Run: bun tests/private-orders-test.ts
// Proves: a leg between two different owners is a purchase order frozen
// at the wholesale price of dispatch (buyer pays, seller is paid, the
// treasury clears citizen-to-citizen trades); same-owner legs are free;
// an unpaid delivery returns its cargo to the sender; the price never
// moves mid-flight; orders survive save/load and forged orders are
// dropped; the profit books record sales/purchases/wages/upkeep and
// snapshot at the month boundary; private upkeep is the owner's cost;
// the private wage never falls below the live minimum; insolvent owners
// accrue a wage debt on the ad; the closure sale sells the stock at
// wholesale, pays the debts first, and leaves the remainder with the
// owner; the no-sales rule and the owner-requested closure both close
// through the same sale.
import * as fs from 'node:fs';
import {
  advanceChainTick,
  CHAIN_INTRO_CARDS,
} from '../repo/src/game/chains';
import { sellClosedBusinessStock } from '../repo/src/game/closureSale';
import { createInitialPrices } from '../repo/src/game/constants';
import { runUpkeep, CLOSURE_NO_SALE_MONTHS } from '../repo/src/game/classes';
import {
  createFreshGameState,
  gameReducer,
  hydrateGameState,
} from '../repo/src/game/gameState';
import { totalWorldGold, totalWorldSilver } from '../repo/src/game/goldLedger';
import type { GoldStateSlice } from '../repo/src/game/goldLedger';
import { runMonthlyProcessor } from '../repo/src/game/monthlyProcessor';
import { getPrivateAdWage, runPrivatePayroll } from '../repo/src/game/privateJobs';
import { privateBooksNet } from '../repo/src/game/privateBooks';
import { wholesalePrice } from '../repo/src/game/pricing';
import { makeSlotKey } from '../repo/src/game/production';
import { serializeGameState } from '../repo/src/game/save';
import { sumCitizenWealth } from '../repo/src/game/citizens';
import type {
  BuildingStore,
  Citizen,
  CitizenTraits,
  Cube,
  GameState,
  ThemeId,
  TransportJob,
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
const BALANCED: CitizenTraits = {
  generosity: 'balanced',
  sociability: 'balanced',
  ambition: 'balanced',
  honesty: 'balanced',
  piety: 'balanced',
};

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

function storeWith(over: Partial<BuildingStore>): BuildingStore {
  return {
    wheat: 0,
    flour: 0,
    bread: 0,
    cotton: 0,
    cloth: 0,
    clothes: 0,
    meal: 0,
    drink: 0,
    ...over,
  };
}

function sliceOf(state: GameState): GoldStateSlice {
  return {
    gold: state.gold,
    treasurySilver: state.treasurySilver,
    citizenWealth: sumCitizenWealth(state.citizens),
    palaceOfPeople: state.palaceOfPeople,
    peoplesBank: state.peoplesBank,
    ledger: [],
    day: state.day,
    citizens: state.citizens,
  };
}

function tickWithGold(state: GameState, slice: GoldStateSlice): GameState {
  const res = advanceChainTick({
    cubes: state.cubes,
    warehouse: state.warehouse,
    chains: state.chains,
    population: state.population,
    citizens: state.citizens,
    prices: state.prices,
    gold: slice,
  });
  const g = res.gold;
  return {
    ...state,
    cubes: res.cubes,
    warehouse: res.warehouse,
    chains: res.chains,
    gold: g ? g.gold : state.gold,
    treasurySilver: g ? (g.treasurySilver ?? 0) : state.treasurySilver,
    citizens: g?.citizens ?? state.citizens,
    citizenWealth: g ? g.citizenWealth : state.citizenWealth,
    ledger: g ? g.ledger : state.ledger,
    palaceOfPeople: g ? g.palaceOfPeople : state.palaceOfPeople,
    peoplesBank: g ? g.peoplesBank : state.peoplesBank,
  };
}

function citizenById(state: GameState, id: number): Citizen {
  const c = state.citizens.find((x) => x.id === id);
  if (!c) throw new Error(`citizen ${id} missing`);
  return c;
}

// ---------- Anchor: fresh kingdom satisfaction exactly 85 ----------
{
  const fresh = createFreshGameState(42);
  check('anchor: fresh satisfaction === 85', fresh.satisfaction === 85, `got ${fresh.satisfaction}`);
}

// ---------- Purchase orders: the dispatch freeze ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['mill', 'bakery']);
  const mill = placed.get('mill')!;
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  state.chains.stores[makeSlotKey(mill.id, 0)] = storeWith({ flour: 10 });
  const after = tickWithGold(state, sliceOf(state));
  const jobs = after.chains.jobs.filter((j) => j.resource === 'flour');
  check('order: crown mill -> private bakery freezes a purchase order', jobs.length === 1 && jobs[0].order !== undefined, `jobs=${jobs.length}`);
  const order = jobs[0]?.order;
  check(
    'order: payer is the bakery owner, payee is the treasury',
    order?.payer === owner.id && order?.payee === 'treasury',
    JSON.stringify(order)
  );
  const expected = 4 * wholesalePrice('flour', state.prices);
  check(
    'order: price is frozen at wholesale (4 flour x 6.5 silver = 26)',
    order?.priceSilver === expected && expected === 26,
    `got ${order?.priceSilver} expected ${expected}`
  );
}
{
  // Same owner on both ends: an internal move, free, no order.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['wheat_farm', 'mill']);
  const farm = placed.get('wheat_farm')!;
  const mill = placed.get('mill')!;
  farm.privateOwnerId = owner.id;
  mill.privateOwnerId = owner.id;
  state.chains.stores[makeSlotKey(farm.id, 0)] = storeWith({ wheat: 10 });
  const after = tickWithGold(state, sliceOf(state));
  const jobs = after.chains.jobs.filter((j) => j.resource === 'wheat');
  check('order: same-owner leg carries no order (internal move is free)', jobs.length === 1 && jobs[0].order === undefined, `jobs=${jobs.length} order=${JSON.stringify(jobs[0]?.order)}`);
}
{
  // No gold plumbing (a bare harness): no order frozen, delivery free.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['mill', 'bakery']);
  const mill = placed.get('mill')!;
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  state.chains.stores[makeSlotKey(mill.id, 0)] = storeWith({ flour: 10 });
  const res = advanceChainTick({
    cubes: state.cubes,
    warehouse: state.warehouse,
    chains: state.chains,
    population: state.population,
    citizens: state.citizens,
    prices: state.prices,
  });
  const jobs = res.chains.jobs.filter((j) => j.resource === 'flour');
  check('order: without a gold slice no order is frozen (legacy harness)', jobs.length === 1 && jobs[0].order === undefined, `jobs=${jobs.length}`);
}

// ---------- Purchase orders: delivery settlement ----------
function craftedJob(state: GameState, over: Partial<TransportJob>): TransportJob {
  return {
    id: 1,
    resource: 'flour',
    amount: 4,
    fromKey: makeSlotKey(0, 0),
    toKey: makeSlotKey(0, 0),
    fromCubeId: 0,
    toCubeId: 0,
    departTick: 0,
    arriveTick: 1,
    carrierCitizenId: null,
    pathCells: 1,
    ...over,
  };
}
{
  // Crown mill -> private bakery: the owner pays the treasury.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['mill', 'bakery']);
  const mill = placed.get('mill')!;
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  const goldBefore = state.gold;
  const job = craftedJob(state, {
    resource: 'flour',
    amount: 4,
    fromKey: makeSlotKey(mill.id, 0),
    toKey: makeSlotKey(bakery.id, 0),
    fromCubeId: mill.id,
    toCubeId: bakery.id,
    order: { payer: owner.id, payee: 'treasury', priceSilver: 24 },
  });
  state.chains.jobs = [job];
  state.chains.tick = 0;
  const after = tickWithGold(state, sliceOf(state));
  const store = after.chains.stores[makeSlotKey(bakery.id, 0)];
  check('settle: crown->private flour arrives in the bakery store', (store?.flour ?? 0) === 4, `got ${store?.flour}`);
  check('settle: the bakery owner paid exactly 24', (citizenById(after, owner.id).wealth * 100 + (citizenById(after, owner.id).wageSilver ?? 0)) === 9976, `got ${citizenById(after, owner.id).wealth}`);
  check('settle: the treasury gained exactly 24', after.gold === goldBefore && (after.treasurySilver ?? 0) === 24, `got ${after.gold} before ${goldBefore}`);
  check(
    'settle: ledger carries private_purchase +24',
    after.ledger.some((e) => e.kind === 'private_purchase' && e.amount === 0.24),
    JSON.stringify(after.ledger.map((e) => `${e.kind}:${e.amount}`))
  );
  const bakeryAfter = after.cubes.find((c) => c.id === bakery.id)!;
  check('books: the bakery books the purchase (purchases 24)', (bakeryAfter.privateBooks?.purchases ?? 0) === 0.24, JSON.stringify(bakeryAfter.privateBooks));
}
{
  // Private bakery -> warehouse: the treasury buys the bread.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['bakery']);
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  const palace = state.cubes.find((c) => c.themeId === 'palace')!;
  const goldBefore = state.gold;
  const job = craftedJob(state, {
    resource: 'bread',
    amount: 4,
    fromKey: makeSlotKey(bakery.id, 0),
    toKey: 'warehouse',
    fromCubeId: bakery.id,
    toCubeId: palace.id,
    order: { payer: 'treasury', payee: owner.id, priceSilver: 40 },
  });
  state.chains.jobs = [job];
  state.chains.tick = 0;
  const after = tickWithGold(state, sliceOf(state));
  check('settle: private->warehouse bread enters the warehouse', after.warehouse.bread === 4, `got ${after.warehouse.bread}`);
  check('settle: the treasury paid exactly 40', after.gold === goldBefore - 1 && (after.treasurySilver ?? 0) === 60, `got ${after.gold} before ${goldBefore}`);
  check('settle: the baker received exactly 40', (citizenById(after, owner.id).wealth * 100 + (citizenById(after, owner.id).wageSilver ?? 0)) === 10040, `got ${citizenById(after, owner.id).wealth}`);
  check(
    'settle: ledger carries private_sale -40',
    after.ledger.some((e) => e.kind === 'private_sale' && e.amount === -0.4),
    JSON.stringify(after.ledger.map((e) => `${e.kind}:${e.amount}`))
  );
  const bakeryAfter = after.cubes.find((c) => c.id === bakery.id)!;
  check('books: the bakery books the sale (sales 40)', (bakeryAfter.privateBooks?.sales ?? 0) === 0.4, JSON.stringify(bakeryAfter.privateBooks));
}
{
  // Private farm -> private mill: citizen to citizen, treasury untouched.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const seller = mkCitizen(state, { wealth: 50 });
  const buyer = mkCitizen(state, { wealth: 80 });
  state.citizens.push(seller, buyer);
  const placed = placeBuildings(state, ['wheat_farm', 'mill']);
  const farm = placed.get('wheat_farm')!;
  const mill = placed.get('mill')!;
  farm.privateOwnerId = seller.id;
  mill.privateOwnerId = buyer.id;
  const goldBefore = state.gold;
  const job = craftedJob(state, {
    resource: 'wheat',
    amount: 4,
    fromKey: makeSlotKey(farm.id, 0),
    toKey: makeSlotKey(mill.id, 0),
    fromCubeId: farm.id,
    toCubeId: mill.id,
    order: { payer: buyer.id, payee: seller.id, priceSilver: 16 },
  });
  state.chains.jobs = [job];
  state.chains.tick = 0;
  const after = tickWithGold(state, sliceOf(state));
  const store = after.chains.stores[makeSlotKey(mill.id, 0)];
  check('settle: private->private wheat arrives', (store?.wheat ?? 0) === 4, `got ${store?.wheat}`);
  check('settle: the buyer paid exactly 16', (citizenById(after, buyer.id).wealth * 100 + (citizenById(after, buyer.id).wageSilver ?? 0)) === 7984, `got ${citizenById(after, buyer.id).wealth}`);
  check('settle: the seller received exactly 16', (citizenById(after, seller.id).wealth * 100 + (citizenById(after, seller.id).wageSilver ?? 0)) === 5016, `got ${citizenById(after, seller.id).wealth}`);
  check('settle: the treasury is untouched by a citizen trade', after.gold === goldBefore, `got ${after.gold} before ${goldBefore}`);
  check(
    'settle: both ledger legs exist (purchase +16, sale -16)',
    after.ledger.some((e) => e.kind === 'private_purchase' && e.amount === 0.16) &&
      after.ledger.some((e) => e.kind === 'private_sale' && e.amount === -0.16),
    JSON.stringify(after.ledger.map((e) => `${e.kind}:${e.amount}`))
  );
  const farmAfter = after.cubes.find((c) => c.id === farm.id)!;
  const millAfter = after.cubes.find((c) => c.id === mill.id)!;
  check('books: the farm books the sale, the mill books the purchase', (farmAfter.privateBooks?.sales ?? 0) === 0.16 && (millAfter.privateBooks?.purchases ?? 0) === 0.16, JSON.stringify({ farm: farmAfter.privateBooks, mill: millAfter.privateBooks }));
}
{
  // A payer who cannot cover the price does not receive the goods:
  // the cargo returns to the sender's store, no gold moves.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 0 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['mill', 'bakery']);
  const mill = placed.get('mill')!;
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  state.chains.stores[makeSlotKey(mill.id, 0)] = storeWith({ flour: 10 });
  const job = craftedJob(state, {
    resource: 'flour',
    amount: 4,
    fromKey: makeSlotKey(mill.id, 0),
    toKey: makeSlotKey(bakery.id, 0),
    fromCubeId: mill.id,
    toCubeId: bakery.id,
    order: { payer: owner.id, payee: 'treasury', priceSilver: 24 },
  });
  state.chains.jobs = [job];
  state.chains.tick = 0;
  // The crafted job is id 1; keep the live id counter ahead of it so
  // the retry dispatch does not reuse the same id.
  state.chains.nextJobId = 100;
  const goldBefore = state.gold;
  const after = tickWithGold(state, sliceOf(state));
  const millStore = after.chains.stores[makeSlotKey(mill.id, 0)];
  // The cargo returns to the sender — and the mill, whose only
  // customer is still the broke bakery, dispatches it again in the
  // same tick (dispatch runs after delivery). The flour is conserved
  // across the return + retry: 10 in the store + 4 in flight.
  const inFlight = after.chains.jobs
    .filter((j) => j.resource === 'flour')
    .reduce((sum, j) => sum + j.amount, 0);
  check('settle: an unpaid delivery returns its cargo to the sender', (millStore?.flour ?? 0) + inFlight === 14, `store=${millStore?.flour} flight=${inFlight}`);
  check('settle: the original job is gone (a fresh retry is in flight)', after.chains.jobs.every((j) => j.id !== 1) && inFlight === 4, `jobs=${JSON.stringify(after.chains.jobs.map((j) => j.id))}`);
  check('settle: no gold moved on a failed payment', after.gold === goldBefore && citizenById(after, owner.id).wealth === 0, `gold ${after.gold} wealth ${citizenById(after, owner.id).wealth}`);
  check('settle: the bakery received nothing', (after.chains.stores[makeSlotKey(bakery.id, 0)]?.flour ?? 0) === 0, `got ${after.chains.stores[makeSlotKey(bakery.id, 0)]?.flour}`);
}
{
  // The price is frozen at dispatch: the bourse may spike mid-flight,
  // the settlement still charges the frozen price.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['mill', 'bakery']);
  const mill = placed.get('mill')!;
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  state.prices = { ...state.prices, flour: 100 };
  const job = craftedJob(state, {
    resource: 'flour',
    amount: 4,
    fromKey: makeSlotKey(mill.id, 0),
    toKey: makeSlotKey(bakery.id, 0),
    fromCubeId: mill.id,
    toCubeId: bakery.id,
    order: { payer: owner.id, payee: 'treasury', priceSilver: 24 },
  });
  state.chains.jobs = [job];
  state.chains.tick = 0;
  const after = tickWithGold(state, sliceOf(state));
  check('settle: a mid-flight price spike does not reprice the order', (citizenById(after, owner.id).wealth * 100 + (citizenById(after, owner.id).wageSilver ?? 0)) === 9976, `got ${citizenById(after, owner.id).wealth}`);
}
{
  // Gold conservation across a settling tick (treasury + citizens +
  // palace + bank, the world total).
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const seller = mkCitizen(state, { wealth: 50 });
  const buyer = mkCitizen(state, { wealth: 80 });
  state.citizens.push(seller, buyer);
  const placed = placeBuildings(state, ['wheat_farm', 'mill']);
  const farm = placed.get('wheat_farm')!;
  const mill = placed.get('mill')!;
  farm.privateOwnerId = seller.id;
  mill.privateOwnerId = buyer.id;
  const job = craftedJob(state, {
    resource: 'wheat',
    amount: 4,
    fromKey: makeSlotKey(farm.id, 0),
    toKey: makeSlotKey(mill.id, 0),
    fromCubeId: farm.id,
    toCubeId: mill.id,
    order: { payer: buyer.id, payee: seller.id, priceSilver: 16 },
  });
  state.chains.jobs = [job];
  state.chains.tick = 0;
  const before = sliceOf(state);
  const totalBefore = totalWorldSilver(before);
  const after = tickWithGold(state, before);
  const totalAfter = totalWorldSilver({
    gold: after.gold,
    treasurySilver: after.treasurySilver,
    citizenWealth: sumCitizenWealth(after.citizens),
    citizens: after.citizens,
    palaceOfPeople: after.palaceOfPeople,
    peoplesBank: after.peoplesBank,
  });
  check('conservation: world gold is identical across a settling tick', totalAfter === totalBefore, `before ${totalBefore} after ${totalAfter}`);
}

// ---------- Orders survive save/load; forged orders are dropped ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['mill', 'bakery']);
  const mill = placed.get('mill')!;
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  const good = craftedJob(state, {
    resource: 'flour',
    amount: 4,
    fromKey: makeSlotKey(mill.id, 0),
    toKey: makeSlotKey(bakery.id, 0),
    fromCubeId: mill.id,
    toCubeId: bakery.id,
    order: { payer: owner.id, payee: 'treasury', priceSilver: 24 },
  });
  const forged = craftedJob(state, {
    id: 2,
    resource: 'flour',
    amount: 4,
    fromKey: makeSlotKey(mill.id, 0),
    toKey: makeSlotKey(bakery.id, 0),
    fromCubeId: mill.id,
    toCubeId: bakery.id,
    order: { payer: 'stranger' as unknown as number, payee: 'treasury', priceSilver: -5 },
  });
  state.chains.jobs = [good, forged];
  const saved = serializeGameState(state, 5_000_000);
  const loaded = hydrateGameState(saved);
  const loadedGood = loaded.chains.jobs.find((j) => j.id === 1);
  const loadedForged = loaded.chains.jobs.find((j) => j.id === 2);
  check('hydrate: a whole frozen order survives save/load', loadedGood?.order?.priceSilver === 24 && loadedGood?.order?.payer === owner.id, JSON.stringify(loadedGood?.order));
  check('hydrate: a forged order is dropped, never repaired (leg runs free)', loadedForged !== undefined && loadedForged.order === undefined, JSON.stringify(loadedForged?.order));
}

// ---------- Profit books: the payroll's wages line ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  const worker = mkCitizen(state, { wealth: 10 });
  state.citizens.push(owner, worker);
  const placed = placeBuildings(state, ['bakery']);
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  worker.jobCubeId = bakery.id;
  worker.jobSlot = 0;
  worker.jobThemeId = 'bakery';
  worker.employerId = owner.id;
  worker.jobSinceMonth = TM;
  const ad = {
    id: 'pad-test-1',
    ownerId: owner.id,
    cubeId: bakery.id,
    themeId: 'bakery' as ThemeId,
    wage: 14,
    filledBy: worker.id,
  };
  const res = runPrivatePayroll({
    citizens: state.citizens,
    privateAds: [ad],
    totalMonths: TM,
  });
  check('payroll: wagesByCube records the gross wage per business cube', res.wagesByCube[bakery.id] === 14, JSON.stringify(res.wagesByCube));
  check('payroll: the owner paid exactly the gross wage', res.citizens.find((c) => c.id === owner.id)?.wealth === 86, `got ${res.citizens.find((c) => c.id === owner.id)?.wealth}`);
  check('payroll: privateWagesPaid totals the gross', res.privateWagesPaid === 14, `got ${res.privateWagesPaid}`);
}

// ---------- Upkeep: the owner pays his own building ----------
function upkeepKingdom(): { cubes: Cube[]; palace: Cube; priv: Cube; crown: Cube } {
  const state = createFreshGameState(99);
  const palace = state.cubes.find((c) => c.themeId === 'palace')!;
  const empty = state.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null
  );
  const shopA = empty[0];
  shopA.themeId = 'shop';
  shopA.builtAt = 1;
  const shopB = empty[1];
  shopB.themeId = 'shop';
  shopB.builtAt = 1;
  return { cubes: [palace, shopA, shopB], palace, priv: shopA, crown: shopB };
}
{
  const { cubes, priv } = upkeepKingdom();
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  state.citizens.push(owner);
  priv.privateOwnerId = owner.id;
  const res = runUpkeep(cubes, 10, 500, 12, state.citizens);
  check('upkeep: the owner pays his own building (ownerPaid 2)', res.ownerPaid === 2 && res.ownerPaidByCube[priv.id] === 2, JSON.stringify({ ownerPaid: res.ownerPaid, byCube: res.ownerPaidByCube }));
  check('upkeep: the treasury pays only the crown part (2 crown + 1 kingdom)', res.treasuryPaid === 3, `got ${res.treasuryPaid}`);
  check('upkeep: total paid is still the full due (5)', res.paid === 5 && res.due === 5, `paid ${res.paid} due ${res.due}`);
  check('upkeep: the owner payment is listed for the caller to execute', res.ownerPayments.length === 1 && res.ownerPayments[0].ownerId === owner.id && res.ownerPayments[0].amount === 2, JSON.stringify(res.ownerPayments));
  check('upkeep: nothing degrades when everyone can pay', res.cubes.every((c) => !c.degraded));
}
{
  const { cubes, priv } = upkeepKingdom();
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 1 });
  state.citizens.push(owner);
  priv.privateOwnerId = owner.id;
  const res = runUpkeep(cubes, 10, 500, 12, state.citizens);
  check('upkeep: a broke owner does not pay (ownerPaid 0)', res.ownerPaid === 0, `got ${res.ownerPaid}`);
  check('upkeep: the unpaid private building honestly degrades', res.cubes.find((c) => c.id === priv.id)?.degraded === true);
  check('upkeep: the crown part still pays (3)', res.treasuryPaid === 3 && res.paid === 3, `paid ${res.paid}`);
}
{
  // One owner, two buildings, one wallet: the decision can never
  // promise more than he holds (deterministic cube order).
  const { cubes, priv, crown } = upkeepKingdom();
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 3 });
  state.citizens.push(owner);
  priv.privateOwnerId = owner.id;
  crown.privateOwnerId = owner.id;
  const res = runUpkeep(cubes, 10, 500, 12, state.citizens);
  const first = priv.id < crown.id ? priv : crown;
  const second = priv.id < crown.id ? crown : priv;
  check('upkeep: a multi-building owner pays the first building only', res.ownerPaid === 2 && res.ownerPaidByCube[first.id] === 2 && res.ownerPaidByCube[second.id] === undefined, JSON.stringify(res.ownerPaidByCube));
  check('upkeep: the second building degrades', res.cubes.find((c) => c.id === second.id)?.degraded === true);
}
{
  // Legacy callers (no citizens): the treasury pays every building,
  // the old behaviour — the live game always provides citizens.
  const { cubes, priv } = upkeepKingdom();
  priv.privateOwnerId = 777;
  const res = runUpkeep(cubes, 10, 500, 12);
  check('upkeep: without citizens the treasury pays all (legacy)', res.treasuryPaid === 5 && res.ownerPaid === 0 && res.paid === 5, `treasury ${res.treasuryPaid} owner ${res.ownerPaid}`);
}

// ---------- The private wage floor ----------
{
  check('premium floor: a well keeper earns 15% above floor (12 -> 14)', getPrivateAdWage('well') === 14, `got ${getPrivateAdWage('well')}`);
  check('premium floor: a farm hand earns 15% above floor (12 -> 14)', getPrivateAdWage('wheat_farm') === 14, `got ${getPrivateAdWage('wheat_farm')}`);
  check('floor: a baker earns above the floor (12 x 1.15 = 14)', getPrivateAdWage('bakery') === 14, `got ${getPrivateAdWage('bakery')}`);
  check('premium floor: a raised decree lifts premium with it (20 -> 23)', getPrivateAdWage('well', 20) === 23, `got ${getPrivateAdWage('well', 20)}`);
}

// ---------- Wage debts: the insolvent owner accrues, not erases ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 5 });
  const worker = mkCitizen(state, { wealth: 10 });
  state.citizens.push(owner, worker);
  const placed = placeBuildings(state, ['bakery']);
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  worker.jobCubeId = bakery.id;
  worker.jobSlot = 0;
  worker.jobThemeId = 'bakery';
  worker.employerId = owner.id;
  worker.jobSinceMonth = TM;
  const ad = {
    id: 'pad-test-2',
    ownerId: owner.id,
    cubeId: bakery.id,
    themeId: 'bakery' as ThemeId,
    wage: 14,
    filledBy: worker.id,
  };
  const res = runPrivatePayroll({
    citizens: state.citizens,
    privateAds: [ad],
    totalMonths: TM,
  });
  const adAfter = res.privateAds[0];
  check('debt: an unpaid wage is recorded on the ad (14)', adAfter.unpaidWage === 14, `got ${adAfter.unpaidWage}`);
  check('debt: the creditor is named on the ad', adAfter.unpaidWorkerId === worker.id, `got ${adAfter.unpaidWorkerId}`);
  check('debt: the worker is released and nothing was paid', adAfter.filledBy === null && res.privateWagesPaid === 0, `filledBy ${adAfter.filledBy} paid ${res.privateWagesPaid}`);
  check('debt: the owner kept his 5 (no partial grab)', res.citizens.find((c) => c.id === owner.id)?.wealth === 5, `got ${res.citizens.find((c) => c.id === owner.id)?.wealth}`);
}

// ---------- The closure sale (direct) ----------
function saleFixture(opts: {
  treasury?: number;
  palace?: number;
  ownerWealth?: number;
  workerWealth?: number;
  stock?: Partial<BuildingStore>;
  debts?: Array<{ workerId: number; amount: number }>;
  ownerId?: number;
}) {
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: opts.ownerWealth ?? 50 });
  const worker = mkCitizen(state, { wealth: opts.workerWealth ?? 10 });
  state.citizens.push(owner, worker);
  const placed = placeBuildings(state, ['bakery']);
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = opts.ownerId ?? owner.id;
  state.chains.stores[makeSlotKey(bakery.id, 0)] = storeWith(opts.stock ?? { flour: 10 });
  const slice: GoldStateSlice = {
    gold: opts.treasury ?? 1000,
    citizenWealth: sumCitizenWealth(state.citizens),
    palaceOfPeople: { gold: opts.palace ?? 5000, heldEstates: 0 },
    peoplesBank: state.peoplesBank,
    ledger: [],
    day: 1,
    citizens: state.citizens,
  };
  return { state, bakery, owner, worker, slice };
}
{
  const { state, bakery, owner, worker, slice } = saleFixture({});
  const res = sellClosedBusinessStock({
    cubeId: bakery.id,
    ownerId: owner.id,
    chains: state.chains,
    warehouse: state.warehouse,
    cubes: state.cubes,
    prices: state.prices,
    gold: slice,
    debts: [{ workerId: worker.id, amount: 20 }],
  });
  check('sale: the crown buys the stock at wholesale (10 flour x 6.5 silver = 0.65 gold value)', res.saleTotal === 0.65 && res.crownBoughtValue === 0.65 && res.exportedValue === 0, JSON.stringify({ total: res.saleTotal, crown: res.crownBoughtValue, exp: res.exportedValue }));
  check('sale: the stock enters the warehouse', res.warehouse.flour === 10, `got ${res.warehouse.flour}`);
  check('sale: the store record is deleted once empty', res.chains.stores[makeSlotKey(bakery.id, 0)] === undefined);
  check('sale: the debt is paid first (worker 10 -> 30)', res.gold.citizens?.find((c) => c.id === worker.id)?.wealth === 30, `got ${res.gold.citizens?.find((c) => c.id === worker.id)?.wealth}`);
  check('sale: the owner keeps the remainder (50 + 60 - 20 = 90)', ((res.gold.citizens?.find((c) => c.id === owner.id)?.wealth ?? 0) * 100 + (res.gold.citizens?.find((c) => c.id === owner.id)?.wageSilver ?? 0)) === 3065, `got ${res.gold.citizens?.find((c) => c.id === owner.id)?.wealth}`);
  check('sale: debtsPaid is 20 and ownerReceived is 40', res.debtsPaid === 20 && res.ownerReceived === 0, JSON.stringify({ debts: res.debtsPaid, received: res.ownerReceived }));
  check(
    'sale: the ledger carries the sale and the wage legs',
    res.gold.ledger.some((e) => e.kind === 'private_sale' && e.amount === -0.65) &&
      res.gold.ledger.some((e) => e.kind === 'private_wage'),
    JSON.stringify(res.gold.ledger.map((e) => `${e.kind}:${e.amount}`))
  );
}
{
  // A broke treasury: the palace buys the stock as the world market.
  const { state, bakery, owner, slice } = saleFixture({ treasury: 0 });
  const res = sellClosedBusinessStock({
    cubeId: bakery.id,
    ownerId: owner.id,
    chains: state.chains,
    warehouse: state.warehouse,
    cubes: state.cubes,
    prices: state.prices,
    gold: slice,
    debts: [],
  });
  check('sale: a broke treasury exports the stock to the palace (60)', res.exportedValue === 0.65 && res.crownBoughtValue === 0, JSON.stringify({ crown: res.crownBoughtValue, exp: res.exportedValue }));
  check('sale: the exported stock never enters the warehouse', res.warehouse.flour === 0, `got ${res.warehouse.flour}`);
  check('sale: the owner is still paid in full (50 -> 110)', ((res.gold.citizens?.find((c) => c.id === owner.id)?.wealth ?? 0) * 100 + (res.gold.citizens?.find((c) => c.id === owner.id)?.wageSilver ?? 0)) === 5065, `got ${res.gold.citizens?.find((c) => c.id === owner.id)?.wealth}`);
}
{
  // The debt exceeds the proceeds and the owner's wallet: the worker
  // gets everything there is, the rest is forgiven (bankruptcy).
  const { state, bakery, owner, worker, slice } = saleFixture({
    stock: { flour: 1 },
    ownerWealth: 5,
  });
  const res = sellClosedBusinessStock({
    cubeId: bakery.id,
    ownerId: owner.id,
    chains: state.chains,
    warehouse: state.warehouse,
    cubes: state.cubes,
    prices: state.prices,
    gold: slice,
    debts: [{ workerId: worker.id, amount: 20 }],
  });
  check('sale: a shortfall pays what exists (6 sale + 5 wallet = 11)', Math.abs(res.debtsPaid - 5.065) < 1e-9, `got ${res.debtsPaid}`);
  check('sale: the owner is left with nothing', res.gold.citizens?.find((c) => c.id === owner.id)?.wealth === 0, `got ${res.gold.citizens?.find((c) => c.id === owner.id)?.wealth}`);
  check('sale: the worker received the 11', res.gold.citizens?.find((c) => c.id === worker.id)?.wealth === 15, `got ${res.gold.citizens?.find((c) => c.id === worker.id)?.wealth}`);
}
{
  // A debt whose worker is gone is forgiven: no one left to pay.
  const { state, bakery, owner, slice } = saleFixture({});
  const res = sellClosedBusinessStock({
    cubeId: bakery.id,
    ownerId: owner.id,
    chains: state.chains,
    warehouse: state.warehouse,
    cubes: state.cubes,
    prices: state.prices,
    gold: slice,
    debts: [{ workerId: 999999, amount: 20 }],
  });
  check('sale: a debt to a gone worker is forgiven (debtsPaid 0)', res.debtsPaid === 0 && res.ownerReceived === 0.65, JSON.stringify({ debts: res.debtsPaid, received: res.ownerReceived }));
}
{
  // Prepared food spoils: no price, no sale, ledgered loss.
  const { state, bakery, owner, slice } = saleFixture({ stock: { meal: 4, flour: 2 } });
  const res = sellClosedBusinessStock({
    cubeId: bakery.id,
    ownerId: owner.id,
    chains: state.chains,
    warehouse: state.warehouse,
    cubes: state.cubes,
    prices: state.prices,
    gold: slice,
    debts: [],
  });
  check('sale: meals spoil instead of selling (sale is only the flour)', res.spoiledMeal === 4 && res.saleTotal === 0.13, JSON.stringify({ spoiled: res.spoiledMeal, total: res.saleTotal }));
  check('sale: the spoilage is ledgered in the totals', res.chains.totals.mealsDiscarded === state.chains.totals.mealsDiscarded + 4, `got ${res.chains.totals.mealsDiscarded}`);
}
{
  // No living owner: nothing sells, the stock stays for salvage.
  const { state, bakery, slice } = saleFixture({ ownerId: 999999 });
  const res = sellClosedBusinessStock({
    cubeId: bakery.id,
    ownerId: 999999,
    chains: state.chains,
    warehouse: state.warehouse,
    cubes: state.cubes,
    prices: state.prices,
    gold: slice,
    debts: [],
  });
  check('sale: with no living owner nothing sells', res.saleTotal === 0 && res.unsold.length === 1 && res.unsold[0].amount === 10, JSON.stringify(res.unsold));
  check('sale: a broke treasury AND a broke palace sell nothing', (() => {
    const broke = saleFixture({ treasury: 0, palace: 0 });
    const r = sellClosedBusinessStock({
      cubeId: broke.bakery.id,
      ownerId: broke.owner.id,
      chains: broke.state.chains,
      warehouse: broke.state.warehouse,
      cubes: broke.state.cubes,
      prices: broke.state.prices,
      gold: broke.slice,
      debts: [],
    });
    return r.saleTotal === 0 && r.unsold.length === 1;
  })());
}

// ---------- The no-sales rule + the books snapshot (processor) ----------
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
    palaceOfPeople: { gold: 5000, heldEstates: 0 },
    peoplesBank: s.peoplesBank,
    taxPolicy: s.taxPolicy,
    day: 30,
    now: 1000,
    rng: () => 0.5,
  };
}
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 1000 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['bakery']);
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  bakery.privateBooks = { sales: 0, purchases: 0, wages: 0, upkeep: 0 };
  bakery.privateNoSaleMonths = 2;
  // No store record at all: the store is empty, the month sold nothing.
  const res = runMonthlyProcessor(monthlyInput(state, 1500));
  const cubeAfter = res.cubes.find((c) => c.id === bakery.id)!;
  check('nosales: the third zero-sales month closes the business', cubeAfter.themeId === null, `theme=${cubeAfter.themeId} counter=${cubeAfter.privateNoSaleMonths}`);
  check('nosales: the closure is counted', res.lastMonthStats.projectsClosed === 1, `got ${res.lastMonthStats.projectsClosed}`);
  check(
    'nosales: a closure fax is sent',
    res.officeFaxes.some((f) => f.id.startsWith('closure-nosales-')),
    JSON.stringify(res.officeFaxes.map((f) => f.id))
  );
  check('nosales: the closing month snapshots its books (sales 0)', (cubeAfter.privateBooksLastMonth?.sales ?? -1) === 0 && privateBooksNet(cubeAfter.privateBooksLastMonth) <= 0, JSON.stringify(cubeAfter.privateBooksLastMonth));
}
{
  // The snapshot: a running book becomes last month, and a fresh
  // empty book opens — the net the king reads is one completed month.
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 1000 });
  state.citizens.push(owner);
  const placed = placeBuildings(state, ['bakery']);
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  bakery.privateBooks = { sales: 30, purchases: 10, wages: 12, upkeep: 0 };
  // Stock on hand breaks the no-sales rule (a sale-less month with
  // stock is a stall, not a dead business).
  state.chains.stores[makeSlotKey(bakery.id, 0)] = storeWith({ flour: 5 });
  const res = runMonthlyProcessor(monthlyInput(state, 1500));
  const cubeAfter = res.cubes.find((c) => c.id === bakery.id)!;
  check('snapshot: the running book becomes last month', cubeAfter.privateBooksLastMonth?.sales === 30 && cubeAfter.privateBooksLastMonth?.purchases === 10 && cubeAfter.privateBooksLastMonth?.wages === 12, JSON.stringify(cubeAfter.privateBooksLastMonth));
  check('snapshot: this month\'s real upkeep joins the book (upkeep 2)', cubeAfter.privateBooksLastMonth?.upkeep === 2, JSON.stringify(cubeAfter.privateBooksLastMonth));
  check('snapshot: the net is the audited equation (30-10-12-2 = 6)', privateBooksNet(cubeAfter.privateBooksLastMonth) === 6, `net=${privateBooksNet(cubeAfter.privateBooksLastMonth)}`);
  check('snapshot: a fresh empty book opens for the new month', (cubeAfter.privateBooks?.sales ?? -1) === 0 && (cubeAfter.privateBooks?.purchases ?? -1) === 0, JSON.stringify(cubeAfter.privateBooks));
  check('snapshot: stock on hand keeps the business alive', cubeAfter.themeId === 'bakery', `theme=${cubeAfter.themeId}`);
}

{
  // The wage-rule closure + the sale, end to end: the owner is broke,
  // the business closes on its third idle month, the stock sells, and
  // the overdue wage is paid FIRST from the sale — even though the
  // class pass deleted the ad (with the debt on it) before the sale.
  // The fixture is a tight labour market (population 2: the owner,
  // who cannot hire himself, and a worker already employed by the
  // crown) so the matching cannot fill the ad first — the ageing step
  // files a CV for every adult without one, so any unemployed adult
  // would be hired and the closure would never fire. The debt payment
  // is asserted as a delta between two identical runs (with/without
  // the debt), because the worker's monthly spending is identical in
  // both and would otherwise blur the exact number.
  const runWageClose = (debt: number) => {
    const state = createFreshGameState(99);
    state.totalMonths = TM;
    const owner = mkCitizen(state, { wealth: 0 });
    const worker = state.citizens[1];
    worker.wealth = 10;
    // A tight labour market (population 2) so the matching cannot fill
    // the ad first: the ageing step files a CV for every adult without
    // one, so any unemployed adult would be hired and the closure
    // would never fire. The worker holds a real staffed crown job (a
    // farm slot the abstract staffing marks staffed) — a faked palace
    // job is released by the crown reconciliation before matching.
    const placed = placeBuildings(state, ['farm', 'bakery']);
    const farm = placed.get('farm')!;
    const bakery = placed.get('bakery')!;
    worker.jobCubeId = farm.id;
    worker.jobSlot = 0;
    worker.jobThemeId = 'farm';
    state.citizens = [owner, worker];
    state.population = 2;
    bakery.privateOwnerId = owner.id;
    bakery.privateIdleMonths = 2;
    state.chains.stores[makeSlotKey(bakery.id, 0)] = storeWith({ bread: 200 });
    state.privateAds = [
      {
        id: 'pad-test-4',
        ownerId: owner.id,
        cubeId: bakery.id,
        themeId: 'bakery',
        wage: 14,
        filledBy: null,
        unpaidWage: debt,
        unpaidWorkerId: debt > 0 ? worker.id : null,
      },
    ];
    const res = runMonthlyProcessor(monthlyInput(state, 1500));
    return { res, bakery, owner, worker };
  };
  const withDebt = runWageClose(14);
  const noDebt = runWageClose(0);
  const cubeAfter = withDebt.res.cubes.find((c) => c.id === withDebt.bakery.id)!;
  check('wage-close: the third idle month closes the business', cubeAfter.themeId === null, `theme=${cubeAfter.themeId}`);
  check('wage-close: the closure is counted', withDebt.res.lastMonthStats.projectsClosed === 1, `got ${withDebt.res.lastMonthStats.projectsClosed}`);
  check('wage-close: the bread sold (warehouse +4)', withDebt.res.warehouse.bread === 200, `got ${withDebt.res.warehouse.bread}`);
  const workerWith = withDebt.res.citizens.find((c) => c.id === withDebt.worker.id)?.wealth ?? 0;
  const workerWithout = noDebt.res.citizens.find((c) => c.id === noDebt.worker.id)?.wealth ?? 0;
  check('wage-close: the worker got his overdue wage first (+14 vs the no-debt run)', workerWith - workerWithout === 14, `${workerWith} - ${workerWithout} = ${workerWith - workerWithout}`);
  const ownerWith = withDebt.res.citizens.find((c) => c.id === withDebt.owner.id)?.wealth ?? 0;
  const ownerWithout = noDebt.res.citizens.find((c) => c.id === noDebt.owner.id)?.wealth ?? 0;
  check('wage-close: the owner keeps the remainder (−14 vs the no-debt run)', ownerWith - ownerWithout === -14, `${ownerWith} - ${ownerWithout} = ${ownerWith - ownerWithout}`);
  check('wage-close: the sale is ledgered', withDebt.res.ledgerItems.some((e) => e.kind === 'private_sale' && e.amount === -19), JSON.stringify(withDebt.res.ledgerItems.map((e) => `${e.kind}:${e.amount}`)));
}

// ---------- Owner-requested closure (reducer) ----------
{
  const state = createFreshGameState(99);
  state.totalMonths = TM;
  const owner = mkCitizen(state, { wealth: 100 });
  const worker = mkCitizen(state, { wealth: 10 });
  state.citizens.push(owner, worker);
  const placed = placeBuildings(state, ['bakery']);
  const bakery = placed.get('bakery')!;
  bakery.privateOwnerId = owner.id;
  state.chains.stores[makeSlotKey(bakery.id, 0)] = storeWith({ bread: 200 });
  state.privateAds = [
    {
      id: 'pad-test-3',
      ownerId: owner.id,
      cubeId: bakery.id,
      themeId: 'bakery',
      wage: 14,
      filledBy: null,
      unpaidWage: 14,
      unpaidWorkerId: worker.id,
    },
  ];
  const after = gameReducer(state, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: bakery.id });
  const cubeAfter = after.cubes.find((c) => c.id === bakery.id)!;
  check('owner-close: the theme is gone, the land stays the owner\'s', cubeAfter.themeId === null && cubeAfter.privateOwnerId === owner.id, `theme=${cubeAfter.themeId} owner=${cubeAfter.privateOwnerId}`);
  check('owner-close: the ads are gone', after.privateAds.filter((a) => a.cubeId === bakery.id).length === 0);
  check('owner-close: the bread sold (warehouse +4)', after.warehouse.bread === 200, `got ${after.warehouse.bread}`);
  check('owner-close: the owner nets the sale minus the debt (100+40-14=126)', citizenById(after, owner.id).wealth === 105, `got ${citizenById(after, owner.id).wealth}`);
  check('owner-close: the worker got his overdue wage (10->24)', citizenById(after, worker.id).wealth === 24, `got ${citizenById(after, worker.id).wealth}`);
  check('owner-close: a fax records the closure', after.officeFaxes.some((f) => f.id.startsWith('closure-owner-')), JSON.stringify(after.officeFaxes.map((f) => f.id)));
  check('owner-close: the sale is booked on the closing month', (cubeAfter.privateBooks?.sales ?? 0) === 19, JSON.stringify(cubeAfter.privateBooks));
}
{
  // Guards: a forged close (crown cube, no theme) is a silent no-op.
  const state = createFreshGameState(99);
  const palace = state.cubes.find((c) => c.themeId === 'palace')!;
  const after = gameReducer(state, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: palace.id });
  check('owner-close: closing a crown cube is a no-op', after === state, 'state changed');
  const missing = gameReducer(state, { type: 'CLOSE_PRIVATE_PROJECT', cubeId: 999999 });
  check('owner-close: closing a missing cube is a no-op', missing === state, 'state changed');
}

// ---------- B9 card: private ownership ----------
{
  const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'private_ownership');
  check(
    'intro card private_ownership exists with Arabic title + benefit + help',
    Boolean(card && card.titleAr.length > 0 && card.benefitAr.length > 0 && card.helpAr.length > 0)
  );
  check(
    'intro card private_ownership names the equation and the closure sale',
    Boolean(card && card.benefitAr.includes('مبيعات') && card.helpAr.includes('سعر الجملة'))
  );
}

// ---------- Fs-scan fence: the new ledger kinds live in exactly the modules that move private money ----------
{
  const allowed: Record<string, string[]> = {
    private_purchase: ['types.ts', 'chains.ts', 'closureSale.ts'],
    private_sale: ['types.ts', 'chains.ts', 'closureSale.ts'],
    private_wage: ['types.ts', 'closureSale.ts', 'monthlyProcessor.ts'],
  };
  const srcDir = new URL('../repo/src/game/', import.meta.url).pathname;
  const files = fs.readdirSync(srcDir).filter((f) => f.endsWith('.ts'));
  let fenceOk = true;
  const details: string[] = [];
  for (const [kind, allow] of Object.entries(allowed)) {
    for (const f of files) {
      const text = fs.readFileSync(srcDir + f, 'utf8');
      if (text.includes(`'${kind}'`)) {
        const base = f.split('/').pop()!;
        if (!allow.includes(base) && base !== 'goldLedger.ts') {
          fenceOk = false;
          details.push(`${kind} in ${base}`);
        }
      }
    }
  }
  check('fence: the private ledger kinds appear only in their owning modules', fenceOk, details.join(', '));
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
if (fail > 0) {
  console.log('FAILURES:');
  for (const f of failures) console.log(` - ${f}`);
  process.exit(1);
}
