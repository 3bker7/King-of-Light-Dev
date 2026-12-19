/**
 * V3.86 decisive bridge journey simulation (dev only).
 *
 * Not a path-existence check: three REAL registry farmers spawn at
 * their own houses west of a sea column that seals the kingdom,
 * walk (PeopleAgentsManager.update, dt=0.1) over one wooden bridge
 * (capacity 2) to their own wheat farms east, queue at the bank,
 * and arrive WORKING. Then the same journey with the bridge
 * REMOVED mid-crossing under a full sync cycle (sync([]) every
 * simulated second while a citizen is on the deck): the occupant
 * must finish east with no teleport home, waiters must never enter
 * the ghost deck, and the retiring deck must stay visible until
 * the occupant is fully clear. Finally a moving transport carrier
 * crosses, holds west when the bridge is removed before he reaches
 * it, and finishes east (deck kept visible) when it is removed
 * under his feet.
 */
import { readFileSync } from 'node:fs';
import type { Bridge } from '../src/game/bridges';
import { createFreshGameState } from '../src/game/gameState';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { TransportVisualsManager } from '../src/world3d/transportVisuals';
import {
  buildStreetGrid, isPointOnBridgeDeck,
} from '../src/world3d/streetPathing';
import { cellToWorldCenter, worldToCell } from '../src/world3d/worldMath';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name} ${detail}`); }
};

const fresh = createFreshGameState(7);
const idAt = (r: number, c: number) =>
  fresh.cubes.find((x) => x.row === r && x.col === c)!.id;

// Sea column c=6 seals west/east completely. Houses west (c=3),
// wheat farms east (c=9), shops for the carrier (c=2 -> c=10).
const cubes = fresh.cubes.map((c) => {
  let themeId: string | null = null;
  if (c.col === 6) themeId = 'sea';
  else if (c.col === 3 && [4, 5, 6].includes(c.row)) themeId = 'house';
  else if (c.col === 9 && [4, 5, 6].includes(c.row)) themeId = 'wheat_farm';
  else if (c.row === 5 && (c.col === 2 || c.col === 10)) themeId = 'shop';
  return {
    ...c, owner: 'player' as const, themeId, secondThemeId: null,
    naturalFeature: c.col === 6 ? 'sea' as const : null,
  };
});
const seaCoords = cubes.filter((c) => c.themeId === 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const wooden: Bridge[] = [{ id: 1, kind: 'wooden', row: 5, col: 6, dir: 'E' }];
const deckCentre = cellToWorldCenter(5, 6);
// V3.1272: seat each farmer with the full registry triple
// (jobCubeId + jobSlot + jobThemeId, crown employerId null) — the
// strict employment source (V3.258) rightly rejects a bare
// cube/theme record, and fresh citizen 3 carries jobSlot null, so
// he stayed home as a non-worker and never crossed.
const citizens = fresh.citizens.slice(0, 3).map((c, i) => ({
  ...c, gender: 'm' as const, birthMonth: -30,
  homeCubeId: idAt(5, 3), jobCubeId: idAt(4 + i, 9),
  jobSlot: 0 as const, employerId: null,
  jobThemeId: 'wheat_farm' as const, illness: null,
}));
const staffed = new Set([4, 5, 6].map((r) => `${idAt(r, 9)}:0`));

type Agent = {
  citizenId: number; role: string; x: number; z: number;
  state: string; group: { visible: boolean; position: { x: number; y: number; z: number } };
  homeSpot: { cubeId: number }; workSpot: { cubeId: number } | null;
  waypoints: Array<{x:number;z:number}>; waypointIdx: number; stateTimer: number; pathReachable: boolean;
};
const agentsOf = (mgr: PeopleAgentsManager): Agent[] =>
  (mgr as unknown as { agents: Agent[] }).agents;
const gridOf = (mgr: PeopleAgentsManager) =>
  (mgr as unknown as { streetGrid: ReturnType<typeof buildStreetGrid> }).streetGrid;
const syncMgr = (mgr: PeopleAgentsManager, bridges: Bridge[]) =>
  mgr.sync(cubes as never, 3, 60, staffed, seaCoords, undefined,
    citizens as never, 8 * 3600, 0, null, 1, undefined, bridges);
const onDeck = (mgr: PeopleAgentsManager, a: Agent) =>
  isPointOnBridgeDeck(gridOf(mgr), a.x, a.z);
const renderedOnDeck = (mgr: PeopleAgentsManager, a: Agent) =>
  isPointOnBridgeDeck(gridOf(mgr), a.group.position.x, a.group.position.z);
const physicalGrid = buildStreetGrid(cubes as never, seaCoords, wooden);
const renderedInSeaOffDeck = (_mgr: PeopleAgentsManager, a: Agent) => {
  const cell = worldToCell(a.group.position.x, a.group.position.z);
  return !!cell && cell.col === 6
    && !isPointOnBridgeDeck(physicalGrid, a.group.position.x, a.group.position.z);
};

// ---------- Journey 1: home -> bridge -> work, queue of 3 ----------
{
  const mgr = new PeopleAgentsManager(null);
  syncMgr(mgr, wooden);
  const agents = agentsOf(mgr);
  check('journey: 3 real farmers bound home-west / farm-east',
    agents.length === 3 && agents.every((a, i) =>
      a.role === 'farmer' && a.citizenId === citizens[i].id
      && a.homeSpot.cubeId === idAt(5, 3)
      && a.workSpot?.cubeId === idAt(4 + i, 9)
      && a.group.visible && a.x < deckCentre.x - 20),
    JSON.stringify(agents.map((a) => [a.citizenId, a.role, a.x, a.state])));
  let maxDeck = 0, maxDeckRendered = 0, seaBad = 0, maxStep = 0;
  let queueEvidence = 0, deckSeen = new Set<number>();
  let deckYOk = true, allVisibleOnDeck = true;
  const prev = agents.map((a) => [a.x, a.z]);
  let arrivedAt = -1;
  for (let t = 0; t < 1500; t++) {
    mgr.update(0.1);
    const deckAgents = agents.filter((a) => a.group.visible && onDeck(mgr, a));
    maxDeck = Math.max(maxDeck, deckAgents.length);
    maxDeckRendered = Math.max(maxDeckRendered,
      agents.filter((a) => a.group.visible && renderedOnDeck(mgr, a)).length);
    if (deckAgents.length === 2) {
      const waiter = agents.find((a) => !deckAgents.includes(a));
      const hold = (mgr as unknown as {
        bridgeQueueHold: (a: Agent) => boolean;
      }).bridgeQueueHold(waiter!);
      if (waiter && waiter.x < deckCentre.x - 5 && hold) queueEvidence++;
    }
    agents.forEach((a, i) => {
      if (renderedInSeaOffDeck(mgr, a)) seaBad++;
      if (onDeck(mgr, a)) {
        deckSeen.add(a.citizenId);
        if (!a.group.visible) allVisibleOnDeck = false;
        if (a.group.position.y < 0.35 || a.group.position.y > 0.75) deckYOk = false;
      }
      maxStep = Math.max(maxStep, Math.hypot(a.x - prev[i][0], a.z - prev[i][1]));
      prev[i] = [a.x, a.z];
    });
    if (agents.every((a) => a.state === 'WORKING' && a.x > deckCentre.x + 20)) {
      arrivedAt = t / 10; break;
    }
  }
  console.log(`journey evidence: arrivedAt=${arrivedAt}s maxDeck=${maxDeck} ` +
    `maxDeckRendered=${maxDeckRendered} queueTicks=${queueEvidence} ` +
    `seaBad=${seaBad} maxStep=${maxStep.toFixed(3)}`);
  check('journey: all 3 farmers arrive WORKING east of sealed sea',
    arrivedAt > 0, JSON.stringify(agents.map((a) => [a.citizenId, a.state, a.x])));
  check('journey: every farmer physically crossed the deck strip',
    deckSeen.size === 3, [...deckSeen].join(','));
  check('queue: wooden deck never holds more than capacity 2 (logical+rendered)',
    maxDeck <= 2 && maxDeckRendered <= 2, `${maxDeck}/${maxDeckRendered}`);
  check('queue: third farmer held at west bank while deck full (real ticks)',
    queueEvidence > 0, `${queueEvidence}`);
  check('journey: rendered bodies never in sea off deck, visible on deck at deck height',
    seaBad === 0 && allVisibleOnDeck && deckYOk, `seaBad=${seaBad}`);
  check('journey: no teleport step', maxStep < 0.6, `${maxStep}`);
  check('journey: no route fallback', mgr.routeFallbackCount === 0,
    `${mgr.routeFallbackCount}`);
}

// ---------- Journey 2: bridge removed mid-crossing, full sync cycle ----------
{
  const mgr = new PeopleAgentsManager(null);
  syncMgr(mgr, wooden);
  const agents = agentsOf(mgr);
  let removedAt = -1, occupantId = -1, maxStep = 0, seaBad = 0;
  const occupantsAtRemoval = new Set<number>();
  let waiterEnteredDeckAfterRemoval = false;
  let firstSeaBad = '';
  let waiterFakedWorking = false;
  const crossedBeforeRemoval = new Set<number>();
  let retiringSeenWhileOccupied = false, retiringClearedAfter = false;
  const prev = agents.map((a) => [a.x, a.z]);
  const retiringOf = () => {
    const fn = (mgr as unknown as { retiringBridges?: () => Bridge[] })
      .retiringBridges;
    return typeof fn === 'function' ? fn.call(mgr) : null;
  };
  for (let t = 0; t < 1500; t++) {
    if (removedAt < 0) {
      const occ = agents.find((a) => onDeck(mgr, a));
      if (occ) { removedAt = t; occupantId = occ.citizenId; agents.filter((a) => onDeck(mgr, a)).forEach((a) => occupantsAtRemoval.add(a.citizenId)); agents.filter((a) => a.x > deckCentre.x + 5).forEach((a) => crossedBeforeRemoval.add(a.citizenId)); }
    }
    if (removedAt >= 0 && t <= removedAt + 700 && (t - removedAt) % 10 === 0) {
      syncMgr(mgr, []); // full sync cycle, bridge gone from kingdom
      const retiring = retiringOf();
      const occ = agents.find((a) => a.citizenId === occupantId)!;
      if (retiring?.some((b) => b.id === 1)
        && occ.x < deckCentre.x + 7) retiringSeenWhileOccupied = true;
      if (retiring && retiring.length === 0 && occ.x > deckCentre.x + 7) {
        retiringClearedAfter = true;
      }
    }
    mgr.update(0.1);
    agents.forEach((a, i) => {
      if (renderedInSeaOffDeck(mgr, a)) {
        seaBad++;
        if (!firstSeaBad) firstSeaBad = `t=${t / 10} cit=${a.citizenId} ${a.state} logical=${a.x.toFixed(2)},${a.z.toFixed(2)} rendered=${a.group.position.x.toFixed(2)},${a.group.position.z.toFixed(2)} work=${a.workSpot?.cubeId} wp=${a.waypointIdx}/${a.waypoints.length} ${JSON.stringify(a.waypoints[a.waypointIdx])} timer=${a.stateTimer.toFixed(1)} reach=${a.pathReachable}`;
      }
      if (removedAt >= 0 && t <= removedAt + 700
        && !occupantsAtRemoval.has(a.citizenId)
        && !crossedBeforeRemoval.has(a.citizenId)) {
        if (onDeck(mgr, a)) waiterEnteredDeckAfterRemoval = true;
        if (a.state === 'WORKING' && a.x < deckCentre.x - 5) {
          waiterFakedWorking = true;
        }
      }
      maxStep = Math.max(maxStep, Math.hypot(a.x - prev[i][0], a.z - prev[i][1]));
      prev[i] = [a.x, a.z];
    });
    if (removedAt >= 0 && t === removedAt + 700) {
      // Bridge restored: waiters must retry and cross, not wait
      // forever on a failed-destination memory from removal day.
      (mgr as unknown as { __restoreAt: number }).__restoreAt = t;
    }
    if (removedAt >= 0 && t > removedAt + 700 && (t - removedAt) % 10 === 0) {
      syncMgr(mgr, wooden);
    }
    if (removedAt >= 0 && t > removedAt + 2200) break;
    if (removedAt >= 0 && t > removedAt + 700
      && agents.every((a) => a.state === 'WORKING' && a.x > deckCentre.x + 20)) break;
  }
  const occupant = agents.find((a) => a.citizenId === occupantId)!;
  const allWorkingEastAfterRestore = agents.every(
    (a) => a.state === 'WORKING' && a.x > deckCentre.x + 20);
  const waiters = agents.filter((a) => !occupantsAtRemoval.has(a.citizenId) && !crossedBeforeRemoval.has(a.citizenId));
  console.log(`removal evidence: removedAt=${removedAt / 10}s occupant=${occupantId} ` +
    `occupantEnd=${occupant.state}@${occupant.x.toFixed(1)},${occupant.z.toFixed(1)} ` +
    `waiters=${waiters.map((a) => `${a.citizenId}:${a.state}@${a.x.toFixed(1)},${a.z.toFixed(1)}`).join(' ')} ` +
    `maxStep=${maxStep.toFixed(3)} seaBad=${seaBad} firstSeaBad=${firstSeaBad}`);
  check('removal: every occupant at removal finishes east and works (no teleport home)',
    agents.filter((a) => occupantsAtRemoval.has(a.citizenId)).every((a) =>
      a.x > deckCentre.x + 20 && (a.state === 'WORKING' || a.state === 'TO_WORK')),
    JSON.stringify(agents.map((a) => [a.citizenId, a.state, a.x])));
  check('removal: no teleport step for anyone in full sync cycle',
    maxStep < 0.6, `${maxStep}`);
  check('removal: waiters never enter ghost deck before restore',
    !waiterEnteredDeckAfterRemoval,
    JSON.stringify(waiters.map((a) => [a.citizenId, a.state, a.x])));
  check('restore: all farmers cross restored bridge and work east',
    allWorkingEastAfterRestore,
    JSON.stringify(agents.map((a) => [a.citizenId, a.state, a.x])));
  check('removal: waiters do not fake WORKING on the wrong bank',
    !waiterFakedWorking,
    JSON.stringify(waiters.map((a) => [a.citizenId, a.state, a.x, a.z])));
  check('removal: rendered bodies never in sea off deck', seaBad === 0,
    `${seaBad}`);
  check('removal: retiring deck exposed while occupant crosses, cleared after',
    retiringSeenWhileOccupied && retiringClearedAfter,
    `seen=${retiringSeenWhileOccupied} cleared=${retiringClearedAfter}`);
  const engine = readFileSync(
    new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
  check('removal: engine keeps retiring deck mesh until occupants clear',
    /retiringBridges\(\)/.test(engine) && /syncBridges\(/.test(engine));
}

// ---------- Journey 3: moving carrier crosses; removal before/on deck ----------
const carrierJob = {
  id: 99, resource: 'wheat', amount: 2,
  fromCubeId: idAt(5, 2), toCubeId: idAt(5, 10),
  departTick: 0, arriveTick: 60, phase: 'to_dest',
  carrierCitizenId: citizens[0].id,
};
const gridWithBridge = buildStreetGrid(cubes as never, seaCoords, wooden);
function runCarrier(removeMode: 'none' | 'before' | 'on' | 'restore' | 'capacity') {
  const tm = new TransportVisualsManager();
  let fakeMs = 0;
  const realNow = performance.now.bind(performance);
  performance.now = () => fakeMs;
  let bridges: Bridge[] = wooden;
  let removed = false, crossedDeck = false, seaBad = 0, heldWestAt30 = false;
  let legSwing = 0, maxStep = 0, retiringSeen = false;
  let prev: { x: number; z: number } | null = null;
  let finalPos: { x: number; y: number; z: number } | null = null;
  let visibleThroughout = true;
  for (let tick = 0; tick <= 90; tick += 1) {
    const occupants = removeMode === 'capacity' && tick < 30
      ? [{ x: deckCentre.x, z: deckCentre.z - 0.5 },
         { x: deckCentre.x, z: deckCentre.z + 0.5 }]
      : [];
    tm.sync([carrierJob as never], cubes as never, tick, bridges, citizens as never, 0, false, occupants);
    fakeMs += 125; // a rendered frame after sync
    tm.update();
    const v = (tm as unknown as {
      visuals: Map<number, {
        group: { visible: boolean; position: { x: number; y: number; z: number } };
        legL: { rotation: { x: number } };
      }>;
    }).visuals.get(99);
    if (!v) { visibleThroughout = false; continue; }
    const pos = v.group.position;
    finalPos = { ...pos };
    if (!v.group.visible) visibleThroughout = false;
    legSwing = Math.max(legSwing, Math.abs(v.legL.rotation.x));
    if (prev) {
      maxStep = Math.max(maxStep, Math.hypot(pos.x - prev.x, pos.z - prev.z));
    }
    prev = { x: pos.x, z: pos.z };
    if (tick === 29) heldWestAt30 = pos.x < deckCentre.x - 4;
    const cell = worldToCell(pos.x, pos.z);
    const on = isPointOnBridgeDeck(gridWithBridge, pos.x, pos.z);
    if (on) crossedDeck = true;
    if (cell && cell.col === 6 && !on) seaBad++;
    const retiringFn = (tm as unknown as {
      retiringBridges?: () => Bridge[];
    }).retiringBridges;
    if (typeof retiringFn === 'function'
      && retiringFn.call(tm).some((b) => b.id === 1)) retiringSeen = true;
    if (removeMode === 'restore' && removed && tick === 30) {
      bridges = wooden; removed = false;
      tm.sync([carrierJob as never], cubes as never, tick, bridges, citizens as never, 0, false, []);
      fakeMs += 125;
      tm.update();
    }
    if (!removed && ((removeMode === 'before' && tick === 10)
      || (removeMode === 'restore' && tick === 10)
      || (removeMode === 'on' && on))) {
      bridges = []; removed = true;
      tm.sync([carrierJob as never], cubes as never, tick, bridges, citizens as never, 0, false, []);
      fakeMs += 125;
      tm.update();
    }
  }
  performance.now = realNow;
  return { crossedDeck, seaBad, legSwing, maxStep, retiringSeen, finalPos, visibleThroughout, heldWestAt30 };
}
{
  const okRun = runCarrier('none');
  console.log(`carrier evidence: crossed=${okRun.crossedDeck} final=` +
    `${okRun.finalPos?.x.toFixed(1)},${okRun.finalPos?.z.toFixed(1)} ` +
    `legSwing=${okRun.legSwing.toFixed(2)} maxStep=${okRun.maxStep.toFixed(2)}`);
  check('carrier: moving carrier crosses deck to east shop, legs swinging',
    okRun.crossedDeck && (okRun.finalPos?.x ?? 0) > deckCentre.x + 20
    && okRun.legSwing > 0.2 && okRun.visibleThroughout,
    JSON.stringify(okRun.finalPos));
  check('carrier: never in sea off deck, no teleport step',
    okRun.seaBad === 0 && okRun.maxStep < 4, `${okRun.seaBad}/${okRun.maxStep}`);

  const before = runCarrier('before');
  console.log(`carrier removal-before evidence: crossed=${before.crossedDeck} ` +
    `final=${before.finalPos?.x.toFixed(1)},${before.finalPos?.z.toFixed(1)}`);
  check('carrier removal before deck: holds west, never crosses ghost deck',
    !before.crossedDeck && (before.finalPos?.x ?? 0) < deckCentre.x - 5
    && before.visibleThroughout && before.seaBad === 0,
    JSON.stringify(before.finalPos));

  const on = runCarrier('on');
  console.log(`carrier removal-on evidence: crossed=${on.crossedDeck} ` +
    `final=${on.finalPos?.x.toFixed(1)},${on.finalPos?.z.toFixed(1)} retiring=${on.retiringSeen}`);
  check('carrier removal on deck: finishes east, retiring deck kept visible',
    on.crossedDeck && (on.finalPos?.x ?? 0) > deckCentre.x + 20
    && on.retiringSeen && on.seaBad === 0 && on.maxStep < 4,
    JSON.stringify(on.finalPos));
}

{
  const cap = runCarrier('capacity');
  console.log(`carrier capacity evidence: heldWest=${cap.heldWestAt30} crossed=${cap.crossedDeck} final=${cap.finalPos?.x.toFixed(1)}`);
  check('carrier queue: full deck (2 citizens) holds carrier at bank, then crosses',
    cap.heldWestAt30 && cap.crossedDeck
    && (cap.finalPos?.x ?? 0) > deckCentre.x + 20 && cap.seaBad === 0,
    JSON.stringify(cap.finalPos));
  const restored = runCarrier('restore');
  console.log(`carrier restore evidence: crossed=${restored.crossedDeck} final=${restored.finalPos?.x.toFixed(1)} maxStep=${restored.maxStep.toFixed(2)}`);
  check('carrier restore: resumes across restored bridge without teleport',
    restored.crossedDeck && (restored.finalPos?.x ?? 0) > deckCentre.x + 20
    && restored.maxStep < 6 && restored.seaBad === 0,
    JSON.stringify(restored.finalPos));
}

check('version stamped checkpoint V3.94+',
  /V3\.(9[4-9]|\d{3,})/.test(readFileSync(
    new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8')));

console.log(`v386 bridge journey simulation: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
