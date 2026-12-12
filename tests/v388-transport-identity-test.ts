/**
 * V3.88 transport identity (dev only, over V3.87/0c301d8; built over V3.85/da34ea9).
 * Defect: the drawn carrier body was generic and unbound to
 * carrierCitizenId; findCarrier could return null and the leg still
 * dispatched/drew a fake worker; one citizen could carry many legs;
 * a bridge/road change never recomputed an in-flight route.
 * Law: every leg is carried by ONE real existing adult citizen,
 * reserved exclusively; no citizen = goods wait at source with an
 * Arabic reason (never a substitute body); bridge built/removed or
 * road blocked/opened recomputes pathCells + arrival, sealed route
 * freezes with a reason; identity + route survive save/hydrate;
 * the visual body IS that citizen (appearance), absent = not drawn.
 * Run: bun tests/v388-transport-identity-test.ts
 */
import {
  advanceChainTick, createEmptyChainState, sanitizeChainStateOnHydrate,
  transportRouteSignature, findChainPathCells,
} from '../src/game/chains';
import { createFreshGameState } from '../src/game/gameState';
import { makeSlotKey } from '../src/game/production';
import { citizenAppearance } from '../src/game/kingdomShape';
import { TransportVisualsManager } from '../src/world3d/transportVisuals';
import type { Bridge } from '../src/game/bridges';
import type { Citizen, Cube, ThemeId, TransportJob } from '../src/game/types';

let pass = 0, fail = 0;
const check = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'}  ${n} ${c ? '' : d}`);
};
const empty = {
  seeds: 0, wheat: 0, flour: 0, bread: 0, cotton: 0, flax: 0, cloth: 0,
  clothes: 0, hide: 0, leather: 0, shoes: 0, tools: 0, meal: 0, drink: 0,
  fish: 0, crops: 0, fruit: 0, lamb: 0, beef: 0,
};

function fixture() {
  const state = createFreshGameState(1_000_000);
  const place = (row: number, col: number, theme: ThemeId | null): Cube => {
    const c = state.cubes.find((x) => x.row === row && x.col === col)!;
    c.owner = 'player'; c.themeId = theme; c.secondThemeId = null;
    c.builtAt = 1; c.privateOwnerId = null;
    return c;
  };
  // Whole board owned land unless a test paints sea/buildings.
  for (const c of state.cubes) {
    if (!c.themeId) { c.owner = 'player'; }
  }
  const warehouse = { ...state.warehouse };
  for (const k of Object.keys(warehouse) as Array<keyof typeof warehouse>) {
    warehouse[k] = 0;
  }
  warehouse.water = 5000;
  const gold = {
    gold: state.gold, treasurySilver: 0, citizenWealth: state.citizenWealth,
    palaceOfPeople: state.palaceOfPeople, peoplesBank: state.peoplesBank,
    ledger: state.ledger, day: 1, citizens: state.citizens,
  };
  return { state, place, warehouse, gold };
}
const adults = (s: ReturnType<typeof createFreshGameState>): Citizen[] =>
  s.citizens.filter((c) => c.cvFiled);

// ── 1) Absence: no citizen -> no job, no fake, goods wait + reason ──
{
  const { state, place, warehouse, gold } = fixture();
  const bakery = place(9, 9, 'bakery');
  const shop = place(10, 9, 'shop');
  let ch = createEmptyChainState();
  ch.stores[makeSlotKey(bakery.id, 0)] = { ...empty, bread: 20 };
  const res = advanceChainTick({
    cubes: state.cubes, warehouse, chains: ch, population: 0,
    citizens: [], totalMonths: 0, prices: state.prices, gold,
  });
  ch = res.chains;
  check('no citizen: no transport job dispatched', ch.jobs.length === 0,
    JSON.stringify(ch.jobs));
  check('no citizen: bread stays at source (reserved nowhere fake)',
    (ch.stores[makeSlotKey(bakery.id, 0)]?.bread ?? 0) === 20);
  check('no citizen: Arabic wait reason recorded',
    !!ch.transportWait && /مواطن|عامل/.test(ch.transportWait.reasonAr),
    JSON.stringify(ch.transportWait));
  // A real citizen appears: the same goods now move, carried by him.
  const carrier = adults(state)[0];
  carrier.jobCubeId = shop.id; carrier.jobSlot = 0; carrier.jobThemeId = 'shop';
  const res2 = advanceChainTick({
    cubes: res.cubes, warehouse: res.warehouse, chains: ch, population: 10,
    citizens: [carrier], totalMonths: 0, prices: state.prices, gold,
  });
  const job = res2.chains.jobs.find((j) => j.resource === 'bread');
  check('citizen appears: leg dispatched to that real citizen',
    !!job && job.carrierCitizenId === carrier.id, JSON.stringify(res2.chains.jobs));
  check('citizen appears: wait reason cleared',
    !res2.chains.transportWait, JSON.stringify(res2.chains.transportWait));
}

// ── 2) Identity + exclusivity: one citizen, one leg at a time ──
{
  const { state, place, warehouse, gold } = fixture();
  const bakeryA = place(8, 8, 'bakery');
  const bakeryB = place(8, 10, 'bakery');
  const shop = place(10, 9, 'shop');
  const only = adults(state)[0];
  only.jobCubeId = shop.id; only.jobSlot = 0; only.jobThemeId = 'shop';
  let ch = createEmptyChainState();
  ch.stores[makeSlotKey(bakeryA.id, 0)] = { ...empty, bread: 20 };
  ch.stores[makeSlotKey(bakeryB.id, 0)] = { ...empty, bread: 20 };
  const res = advanceChainTick({
    cubes: state.cubes, warehouse, chains: ch, population: 10,
    citizens: [only], totalMonths: 0, prices: state.prices, gold,
  });
  ch = res.chains;
  const carriers = ch.jobs.map((j) => j.carrierCitizenId);
  check('one citizen carries at most one leg',
    carriers.filter((id) => id === only.id).length === 1
    && carriers.every((id) => id === only.id),
    JSON.stringify(ch.jobs.map((j) => [j.id, j.carrierCitizenId])));
  check('second leg waits with reason, stock not taken',
    !!ch.transportWait
    && ((ch.stores[makeSlotKey(bakeryA.id, 0)]?.bread ?? 0)
      + (ch.stores[makeSlotKey(bakeryB.id, 0)]?.bread ?? 0)) >= 36,
    JSON.stringify(ch.transportWait));
  // Child-only registry: never a child carrier.
  const child = state.citizens.find((c) => !c.cvFiled)!;
  const resChild = advanceChainTick({
    cubes: state.cubes, warehouse, chains: createEmptyChainState(),
    population: 10, citizens: [child], totalMonths: 0,
    prices: state.prices, gold,
  });
  check('child is never assigned as carrier',
    resChild.chains.jobs.every((j) => j.carrierCitizenId !== child.id));
}

// ── 3) Route recompute: bridge removed (detour / sealed / restored) ──
function seaFixture(detour: boolean) {
  const f = fixture();
  for (const c of f.state.cubes) {
    const sea = c.col === 6 && (!detour || c.row > 0);
    if (sea) { c.themeId = 'sea'; c.secondThemeId = null; }
    else if (c.themeId === 'sea') c.themeId = null;
  }
  const from = f.place(5, 3, 'bakery');
  const to = f.place(5, 9, 'shop');
  const carrier = adults(f.state)[0];
  carrier.jobCubeId = to.id; carrier.jobSlot = 0; carrier.jobThemeId = 'shop';
  const bridge: Bridge[] = [{ id: 1, kind: 'wooden', row: 5, col: 6, dir: 'E' }];
  const pathWith = findChainPathCells(f.state.cubes, from, to, bridge)!;
  const job: TransportJob = {
    id: 1, resource: 'bread', amount: 2,
    fromKey: makeSlotKey(from.id, 0), toKey: makeSlotKey(to.id, 0),
    fromCubeId: from.id, toCubeId: to.id,
    departTick: 0, arriveTick: 20, carrierCitizenId: carrier.id,
    pathCells: pathWith,
    routeSignature: transportRouteSignature(f.state.cubes, bridge),
  };
  const ch = createEmptyChainState();
  ch.jobs = [job]; ch.nextJobId = 2;
  return { ...f, from, to, carrier, bridge, pathWith, ch };
}
{
  // Detour exists: removal lengthens path + arrival, no sea crossing.
  const f = seaFixture(true);
  const res = advanceChainTick({
    cubes: f.state.cubes, warehouse: f.warehouse, chains: f.ch,
    population: 10, citizens: [f.carrier], totalMonths: 0,
    prices: f.state.prices, gold: f.gold, bridges: [],
  });
  const job = res.chains.jobs.find((j) => j.id === 1)!;
  check('bridge removed: pathCells recomputed to detour',
    !!job && job.pathCells > f.pathWith, `${f.pathWith} -> ${job?.pathCells}`);
  check('bridge removed: arrival pushed out, carrier unchanged',
    !!job && job.arriveTick > 20 && job.carrierCitizenId === f.carrier.id,
    JSON.stringify(job));
  check('bridge removed: no route-wait when detour exists',
    !!job && !job.routeWaitReasonAr);
  // Bridge built back: shortcut recomputed, arrival pulls in.
  const res2 = advanceChainTick({
    cubes: res.cubes, warehouse: res.warehouse, chains: res.chains,
    population: 10, citizens: [f.carrier], totalMonths: 0,
    prices: f.state.prices, gold: f.gold, bridges: f.bridge,
  });
  const job2 = res2.chains.jobs.find((j) => j.id === 1)!;
  check('bridge built: pathCells recomputed to shortcut',
    !!job2 && job2.pathCells === f.pathWith, `${job2?.pathCells} vs ${f.pathWith}`);
  check('bridge built: arrival earlier than detour arrival',
    !!job2 && job2.arriveTick < job.arriveTick,
    `${job.arriveTick} -> ${job2?.arriveTick}`);
}
{
  // Sealed sea: freeze with reason, never deliver, resume on restore.
  const f = seaFixture(false);
  let ch = f.ch, cubes = f.state.cubes, wh = f.warehouse;
  for (let t = 0; t < 25; t++) {
    const res = advanceChainTick({
      cubes, warehouse: wh, chains: ch, population: 10,
      citizens: [f.carrier], totalMonths: 0, prices: f.state.prices,
      gold: f.gold, bridges: [],
    });
    ch = res.chains; cubes = res.cubes; wh = res.warehouse;
  }
  const job = ch.jobs.find((j) => j.id === 1);
  check('sealed route: job held, not delivered, Arabic reason',
    !!job && !!job.routeWaitReasonAr && /جسر|طريق|مسار/.test(job.routeWaitReasonAr)
    && (ch.stores[makeSlotKey(f.to.id, 0)]?.bread ?? 0) === 0,
    JSON.stringify(job));
  let delivered = false;
  for (let t = 0; t < 60 && !delivered; t++) {
    const res = advanceChainTick({
      cubes, warehouse: wh, chains: ch, population: 10,
      citizens: [f.carrier], totalMonths: 0, prices: f.state.prices,
      gold: f.gold, bridges: f.bridge,
    });
    ch = res.chains; cubes = res.cubes; wh = res.warehouse;
    delivered = (ch.stores[makeSlotKey(f.to.id, 0)]?.bread ?? 0) >= 2;
  }
  check('bridge restored: held leg resumes and delivers', delivered);
}
{
  // Road change on land: a full building on the straight road reroutes.
  const f = fixture();
  const from = f.place(5, 3, 'bakery');
  const to = f.place(5, 9, 'shop');
  const carrier = adults(f.state)[0];
  const straight = findChainPathCells(f.state.cubes, from, to, [])!;
  const ch = createEmptyChainState();
  ch.jobs = [{
    id: 1, resource: 'bread', amount: 2,
    fromKey: makeSlotKey(from.id, 0), toKey: makeSlotKey(to.id, 0),
    fromCubeId: from.id, toCubeId: to.id, departTick: 0, arriveTick: 20,
    carrierCitizenId: carrier.id, pathCells: straight,
    routeSignature: transportRouteSignature(f.state.cubes, []),
  }];
  ch.nextJobId = 2;
  f.place(5, 6, 'mill'); // road blocked by a new full building
  const res = advanceChainTick({
    cubes: f.state.cubes, warehouse: f.warehouse, chains: ch,
    population: 10, citizens: [carrier], totalMonths: 0,
    prices: f.state.prices, gold: f.gold, bridges: [],
  });
  const job = res.chains.jobs.find((j) => j.id === 1)!;
  check('road blocked: pathCells recomputed around building',
    !!job && job.pathCells > straight, `${straight} -> ${job?.pathCells}`);
}

// ── 4) Save/hydrate: identity kept, forged/duplicate carrier waits ──
{
  const f = seaFixture(true);
  const saved = JSON.parse(JSON.stringify(f.ch));
  const restored = sanitizeChainStateOnHydrate(saved, f.state.cubes, [f.carrier]);
  check('hydrate: real carrier + route signature survive save',
    restored.jobs[0]?.carrierCitizenId === f.carrier.id
    && restored.jobs[0]?.routeSignature === f.ch.jobs[0].routeSignature,
    JSON.stringify(restored.jobs[0]));
  const forged = JSON.parse(JSON.stringify(f.ch));
  forged.jobs[0].carrierCitizenId = 999999;
  const cleaned = sanitizeChainStateOnHydrate(forged, f.state.cubes, [f.carrier]);
  check('hydrate: forged carrier becomes waiting, goods preserved',
    cleaned.jobs.length === 1 && cleaned.jobs[0].carrierCitizenId === null
    && !!cleaned.jobs[0].carrierWaitReasonAr && cleaned.jobs[0].amount === 2,
    JSON.stringify(cleaned.jobs[0]));
  const dup = JSON.parse(JSON.stringify(f.ch));
  dup.jobs.push({ ...dup.jobs[0], id: 2 });
  const deduped = sanitizeChainStateOnHydrate(dup, f.state.cubes, [f.carrier]);
  check('hydrate: duplicate carrier second leg waits, first keeps him',
    deduped.jobs[0].carrierCitizenId === f.carrier.id
    && deduped.jobs[1].carrierCitizenId === null
    && !!deduped.jobs[1].carrierWaitReasonAr,
    JSON.stringify(deduped.jobs.map((j) => j.carrierCitizenId)));
  // Waiting leg is taken over by a real free citizen on the next tick.
  const res = advanceChainTick({
    cubes: f.state.cubes, warehouse: f.warehouse, chains: cleaned,
    population: 10, citizens: [f.carrier], totalMonths: 0,
    prices: f.state.prices, gold: f.gold, bridges: f.bridge,
  });
  const job = res.chains.jobs.find((j) => j.id === 1);
  check('waiting leg reassigned to real citizen, wait cleared',
    !!job && job.carrierCitizenId === f.carrier.id && !job.carrierWaitReasonAr,
    JSON.stringify(job));
}

// ── 5) Visual: body IS the carrier citizen; absent = not drawn ──
{
  const f = seaFixture(true);
  const mgr = new TransportVisualsManager();
  const job = f.ch.jobs[0];
  mgr.sync([job], f.state.cubes, 1, f.bridge, [f.carrier], 0);
  const drawn = mgr.group.children[0] as unknown as {
    userData: Record<string, unknown>; name: string;
  } | undefined;
  const appearance = citizenAppearance(f.carrier, 0, false);
  check('visual drawn bound to carrierCitizenId + name',
    !!drawn && drawn.userData.carrierCitizenId === f.carrier.id
    && String(drawn.userData.carrierName) === f.carrier.name,
    JSON.stringify(drawn?.userData));
  check('visual body wears the citizen appearance (robe/skin)',
    !!drawn && drawn.userData.robeColor === appearance.robe
    && drawn.userData.skinColor === appearance.skin,
    `${JSON.stringify(drawn?.userData)} vs ${JSON.stringify(appearance)}`);
  const mgr2 = new TransportVisualsManager();
  mgr2.sync([job], f.state.cubes, 1, f.bridge, [], 0);
  check('visual: carrier absent from registry = no fake body',
    mgr2.group.children.length === 0);
  const mgr3 = new TransportVisualsManager();
  mgr3.sync([{ ...job, carrierCitizenId: null }], f.state.cubes, 1,
    f.bridge, [f.carrier], 0);
  check('visual: null carrier = no fake body',
    mgr3.group.children.length === 0);
  // Route rebuild on bridge removal: points leave the deck line.
  const before = JSON.stringify(
    (mgr as unknown as { visuals: Map<number, { points: Array<{ x: number; z: number }> }> })
      .visuals.get(1)?.points.map((p) => [p.x.toFixed(1), p.z.toFixed(1)]));
  mgr.sync([job], f.state.cubes, 2, [], [f.carrier], 0);
  const afterPts = (mgr as unknown as {
    visuals: Map<number, { points: Array<{ x: number; z: number }>; held?: boolean }>;
  }).visuals.get(1);
  const after = JSON.stringify(afterPts?.points.map(
    (p) => [p.x.toFixed(1), p.z.toFixed(1)]));
  check('visual: bridge removal rebuilds route (detour)',
    !!afterPts && before !== after && !afterPts.held);
}

console.log(`\n${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
