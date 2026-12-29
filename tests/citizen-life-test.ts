// Noor Al-Shaab — citizen-life fix verification harness
// Run: bun tests/citizen-life-test.ts
//
// Owner complaints (2026-12-05): «مش تخلي الشخصيات تمشي ورا بعض رايحه
// جايه» (citizens walk in single file, pacing back and forth) and
// «ليه كل بيت دايما بيكون فيه خمسه؟» (every founding house holds
// exactly five). This suite pins both fixes:
//  A. street waypoints gain a per-citizen lane offset (validated
//     against water/building footprints, destination anchor intact),
//     leisure dwell is measured in game minutes with a per-day outing
//     cap, and break venues are a personal choice — proven headlessly
//     against the real PeopleAgentsManager over one simulated evening.
//  B. a SEEDED genesis rolls varied founding households (sizes 1-6,
//     total 6-10) while the unseeded classic template stays byte-equal
//     and the classic fresh satisfaction anchor is exactly 95 and seeded
//     satisfaction is computed from real needs (bounded 90-100).
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import {
  buildSeededFoundingSpecs,
  generateInitialCitizens,
} from '../src/game/citizens';
import { computeStaffing } from '../src/game/production';
import {
  auditDoorReachability,
  buildStreetGrid,
  computeStreetPath,
  isSegmentClear,
  offsetStreetWaypoints,
  validatePlacementClearance,
} from '../src/world3d/streetPathing';
import * as streetPathingNs from '../src/world3d/streetPathing';
import { validateFreeSpaceForCandidate } from '../src/world3d/freeSpace';

// Door-jam/corridor fix symbols (section D) — accessed defensively so
// the pre-fix tree fails these as checks instead of crashing the suite.
const freeSpansAt = (
  streetPathingNs as Record<string, unknown>
).freeSpansAt as (
  grid: ReturnType<typeof buildStreetGrid>,
  x: number,
  z: number
) => { x: number; z: number; max: number };
const MIN_CORRIDOR_FREE_WIDTH =
  ((streetPathingNs as Record<string, unknown>)
    .MIN_CORRIDOR_FREE_WIDTH as number) ?? 2.0;
const CITIZEN_PASSING_CENTRE_DISTANCE =
  ((streetPathingNs as Record<string, unknown>)
    .CITIZEN_PASSING_CENTRE_DISTANCE as number) ?? 1.05;
import {
  isPointInsideAnyBuildingFootprint,
  isPointOverWater,
  type AnchorPoint,
} from '../src/world3d/anchors';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import type { Cube } from '../src/game/types';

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

const seaCoordsOf = (cubes: Cube[]): AnchorPoint[] =>
  cubes
    .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c) => cellToWorldCenter(c.row, c.col));

// ===========================================================================
// B1. The classic (unseeded) founding template is untouched
// ===========================================================================
{
  const s = createFreshGameState(99);
  const ages = s.citizens.map((c) => -c.birthMonth);
  check(
    'B classic: 10 citizens, ages = the classic template',
    s.citizens.length === 10 &&
      JSON.stringify(ages) ===
        JSON.stringify([32, 31, 13, 11, 64, 36, 34, 16, 12, 24]),
    `got ${JSON.stringify(ages)}`
  );
  check(
    'B classic: 2 households of 5, population 10, satisfaction 95',
    new Set(s.citizens.map((c) => c.householdId)).size === 2 &&
      s.population === 10 &&
      s.satisfaction === 95
  );
  const direct = generateInitialCitizens(s.cubes, 10, 0);
  check(
    'B classic: direct generateInitialCitizens still yields 2x5',
    direct.citizens.length === 10 &&
      new Set(direct.citizens.map((c) => c.householdId)).size === 2
  );
}

// ===========================================================================
// B2. Seeded founding: varied, viable, anchored — across 120 seeds
// ===========================================================================
{
  const signatures = new Set<string>();
  let allOk = true;
  let detail = '';
  for (let seed = 1; seed <= 120; seed++) {
    const s = createFreshGameState(1000 + seed, seed);
    const ages = s.citizens.map((c) => -c.birthMonth);
    const byHh = new Map<number, number>();
    for (const c of s.citizens) {
      byHh.set(c.householdId, (byHh.get(c.householdId) ?? 0) + 1);
    }
    const sizes = [...byHh.values()].sort((x, y) => y - x);
    signatures.add(sizes.join('+'));
    const workers = ages.filter((a) => a >= 18 && a <= 55).length;
    const cv = ages.filter((a) => a >= 14).length;
    const byId = new Map(s.citizens.map((c) => [c.id, c]));
    let linksOk = true;
    let coupleOk = false;
    for (const c of s.citizens) {
      if (c.spouseId !== null) {
        const sp = byId.get(c.spouseId);
        if (!sp || sp.spouseId !== c.id || sp.householdId !== c.householdId) {
          linksOk = false;
        }
        if (c.gender === 'f') {
          const age = -c.birthMonth;
          if (age >= 20 && age <= 38) coupleOk = true;
        }
      }
      if (c.parentIds) {
        for (const pid of c.parentIds) {
          const p = byId.get(pid);
          if (!p || -p.birthMonth <= -c.birthMonth) linksOk = false;
        }
      }
    }
    const ok =
      s.satisfaction >= 90 && s.satisfaction <= 100 &&
      s.population === s.citizens.length &&
      s.citizens.length >= 6 &&
      s.citizens.length <= 10 &&
      byHh.size >= 2 &&
      byHh.size <= 4 &&
      sizes.every((sz) => sz >= 1 && sz <= 6) &&
      workers >= 5 &&
      cv >= 6 &&
      coupleOk &&
      linksOk;
    if (!ok && allOk) {
      allOk = false;
      detail = `seed ${seed}: sat=${s.satisfaction} pop=${s.population}/${s.citizens.length} hh=${byHh.size} sizes=${sizes} workers=${workers} cv=${cv} couple=${coupleOk} links=${linksOk}`;
    }
  }
  check('B seeded: 120 kingdoms — computed satisfaction 90-100, totals 6-10, households 2-4 of 1-6, viable, links clean', allOk, detail);
  check(
    'B seeded: founding compositions genuinely vary (>= 20 distinct size signatures in 120 seeds)',
    signatures.size >= 20,
    `got ${signatures.size}`
  );
  check(
    'B seeded: spec builder is deterministic per seed',
    JSON.stringify(buildSeededFoundingSpecs(42)) ===
      JSON.stringify(buildSeededFoundingSpecs(42))
  );
}

// ===========================================================================
// A1. Lane offsets: same route, different walking lines (pure geometry)
// ===========================================================================
{
  const s = createFreshGameState(99);
  const seaCoords = seaCoordsOf(s.cubes);
  const grid = buildStreetGrid(s.cubes, seaCoords);
  const mgr = new PeopleAgentsManager(null);
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
    seaCoords,
    undefined,
    s.citizens,
    12 * 3600,
    0,
    null,
    1
  );
  const anchors = mgr.getDebugAnchors();
  const home = anchors.houseSpots[0];
  const palace = anchors.palaceSpot;
  check('A geometry: genesis exposes a house and the palace anchor', !!home && !!palace);
  const raw = computeStreetPath(grid, home.doorstep.x, home.doorstep.z, palace.doorstep, {
    destCubeId: palace.cubeId,
    destThemeId: 'palace',
    destApproachOffset: palace.approachOffset,
  });
  check('A geometry: street route house->palace is reachable with >= 3 waypoints', raw.reachable && raw.waypoints.length >= 3, `reachable=${raw.reachable} wps=${raw.waypoints.length}`);

  const offPlus = offsetStreetWaypoints(grid, raw.waypoints, 1.6, home.doorstep, palace.cubeId);
  const offMinus = offsetStreetWaypoints(grid, raw.waypoints, -1.6, home.doorstep, palace.cubeId);
  const last = raw.waypoints[raw.waypoints.length - 1];
  check(
    'A geometry: the destination anchor is never offset',
    offPlus[offPlus.length - 1].x === last.x && offPlus[offPlus.length - 1].z === last.z &&
      offMinus[offMinus.length - 1].x === last.x && offMinus[offMinus.length - 1].z === last.z
  );
  const differs = (a: AnchorPoint[], b: AnchorPoint[]) =>
    a.some((p, i) => Math.hypot(p.x - b[i].x, p.z - b[i].z) > 0.3);
  check('A geometry: +lane citizen does NOT trace the raw cell-center line', differs(offPlus, raw.waypoints));
  check('A geometry: -lane citizen does NOT trace the raw cell-center line', differs(offMinus, raw.waypoints));
  check('A geometry: two citizens on the same route walk different lines', differs(offPlus, offMinus));

  let withinLane = true;
  for (let i = 0; i < raw.waypoints.length; i++) {
    if (Math.hypot(offPlus[i].x - raw.waypoints[i].x, offPlus[i].z - raw.waypoints[i].z) > 1.6 + 1e-6) withinLane = false;
    if (Math.hypot(offMinus[i].x - raw.waypoints[i].x, offMinus[i].z - raw.waypoints[i].z) > 1.6 + 1e-6) withinLane = false;
  }
  check('A geometry: offsets never exceed the lane width', withinLane);

  // Truth audit: every offset segment stays clear of water and building
  // footprints (sampled), exactly the invariant the renderer relies on.
  const segmentClean = (pts: AnchorPoint[]): boolean => {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const isFinal = i === pts.length - 2;
      if (!isSegmentClear(grid, a.x, a.z, b.x, b.z, isFinal ? palace.cubeId : undefined)) {
        return false;
      }
      const dist = Math.hypot(b.x - a.x, b.z - a.z);
      const steps = Math.max(2, Math.ceil(dist / 0.4));
      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const px = a.x + (b.x - a.x) * t;
        const pz = a.z + (b.z - a.z) * t;
        // The final approach may touch the destination doorstep margin.
        if (isFinal && t > 0.9) continue;
        if (isPointOverWater(px, pz, seaCoords)) return false;
        if (isPointInsideAnyBuildingFootprint(px, pz, s.cubes, undefined, true)) return false;
      }
    }
    return true;
  };
  check('A geometry: +lane path never crosses water or a building footprint', segmentClean(offPlus));
  check('A geometry: -lane path never crosses water or a building footprint', segmentClean(offMinus));
  mgr.dispose();
}

// ===========================================================================
// A2. One simulated evening: outings are capped, venues are shared out,
//     and the town goes home at night (headless PeopleAgentsManager)
// ===========================================================================
{
  const s = createFreshGameState(99);
  // Give the young kingdom two gardens so venue choice has somewhere
  // to vary (breakSpots at bare genesis fall back to the palace).
  const emptyOwned = s.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null && !c.isRocky
  );
  type MutableCube = { themeId: unknown; builtAt: unknown };
  // Genesis board is fuller now: one empty owned cube remains. The
  // intent is two distinct gardens: that cube plus the nearest empty
  // non-rocky cube, adopted by the fixture.
  const secondGarden = s.cubes
    .filter((c) => c.themeId === null && c.secondThemeId === null && !c.isRocky
      && c !== emptyOwned[0])
    .sort((a, b) => (Math.abs(a.row - 10) + Math.abs(a.col - 10))
      - (Math.abs(b.row - 10) + Math.abs(b.col - 10)))[0];
  (secondGarden as MutableCube).themeId = 'garden';
  (secondGarden as MutableCube).builtAt = 1;
  (emptyOwned[0] as MutableCube).themeId = 'garden';
  (emptyOwned[0] as MutableCube).builtAt = 1;

  const seaCoords = seaCoordsOf(s.cubes);
  const mgr = new PeopleAgentsManager(null);
  const startSeconds = 18.5 * 3600; // 18:30 — evening phase
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
    seaCoords,
    undefined,
    s.citizens,
    startSeconds,
    0,
    null,
    1
  );
  // Citizen-life round 2: leisure destinations are chosen by the AI
  // decision layer (townPlaces.placeOfNeeds over explainCitizenDrive
  // weights) — feed it the real game state, as WorldEngine does.
  mgr.setDriveStateView({
    citizens: s.citizens,
    cubes: s.cubes,
    warehouse: s.warehouse,
    population: s.population,
    totalMonths: s.totalMonths,
    eternalRecord: s.eternalRecord,
  });

  const pos = { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } };
  const breakTrips = new Map<number, number>();
  const prevState = new Map<number, string>();
  const breakSpotsSeen = new Set<string>();
  let clock = startSeconds;
  const dt = 0.25;
  const steps = Math.floor((4.5 * 3600) / 24 / dt); // 18:30 -> 23:00 game time
  for (let step = 0; step < steps; step++) {
    clock += dt * 24; // 24 game-seconds per real second at 1x
    mgr.setClockSeconds(clock);
    mgr.update(dt);
    const snaps = mgr.getAgentSnapshots();
    for (const snap of snaps) {
      const prev = prevState.get(snap.id);
      if (snap.state === 'TO_BREAK' && prev !== 'TO_BREAK') {
        breakTrips.set(snap.id, (breakTrips.get(snap.id) ?? 0) + 1);
      }
      if (snap.state === 'ON_BREAK' && snap.citizenId !== null) {
        if (mgr.getAgentPosition(snap.id, pos as never)) {
          breakSpotsSeen.add(`${Math.round(pos.x)},${Math.round(pos.z)}`);
        }
      }
      prevState.set(snap.id, snap.state);
    }
  }

  const adults = mgr.getAgentSnapshots().filter((a) => a.role !== 'child');
  let maxTrips = 0;
  let totalTrips = 0;
  for (const a of adults) {
    const t = breakTrips.get(a.id) ?? 0;
    if (t > maxTrips) maxTrips = t;
    totalTrips += t;
  }
  check(
    'A evening: no adult shuttles home<->venue more than twice in an evening (was: dozens)',
    maxTrips <= 2,
    `max=${maxTrips}`
  );
  check('A evening: the town did go out (total adult break trips >= 3)', totalTrips >= 3, `total=${totalTrips}`);
  check(
    'A evening: leisure is not one single doorstep — citizens sat at >= 2 distinct spots',
    breakSpotsSeen.size >= 2,
    `spots=${[...breakSpotsSeen].join(' | ')}`
  );
  const endStates = mgr.getAgentSnapshots().map((a) => a.state);
  check(
    'A evening: by 23:00 everyone is home or heading home',
    endStates.every(
      (st) => st === 'AT_HOME' || st === 'TO_HOME' || st === 'ENTERING_HOME'
    ),
    `states=${endStates.join(',')}`
  );
  mgr.dispose();
}

// ===========================================================================
// A3. Round 2 Part 1 — SEPARATION: bodies never stay inside each
//     other (rendered positions over the same evening). BEFORE this
//     fix the identical probe measured 55,469 overlapping pair-steps
//     (13,867 pair-seconds), 83 sustained events, a worst streak of
//     418 SECONDS and pairs at distance exactly 0. The bars below
//     are set in production terms: the sim runs at dt=0.1 (the
//     relaxation dynamics are frame-rate sensitive; the coarse
//     dt=0.25 of the older blocks is not a regime the game runs in)
//     and the defect being killed is PERSISTENCE — a sub-second
//     brush while a crowd fans out at a doorstep is people milling,
//     a multi-second stack is the owner's «بيدخلوا في بعض».
// ===========================================================================
{
  const s = createFreshGameState(99);
  const emptyOwned = s.cubes.filter(
    (c) => c.owner === 'player' && c.themeId === null && c.secondThemeId === null && !c.isRocky
  );
  type MutableCube = { themeId: unknown; builtAt: unknown };
  // Genesis board is fuller now: one empty owned cube remains. The
  // intent is two distinct gardens: that cube plus the nearest empty
  // non-rocky cube, adopted by the fixture.
  const secondGarden = s.cubes
    .filter((c) => c.themeId === null && c.secondThemeId === null && !c.isRocky
      && c !== emptyOwned[0])
    .sort((a, b) => (Math.abs(a.row - 10) + Math.abs(a.col - 10))
      - (Math.abs(b.row - 10) + Math.abs(b.col - 10)))[0];
  (secondGarden as MutableCube).themeId = 'garden';
  (secondGarden as MutableCube).builtAt = 1;
  (emptyOwned[0] as MutableCube).themeId = 'garden';
  (emptyOwned[0] as MutableCube).builtAt = 1;

  const mgr = new PeopleAgentsManager(null);
  const startSeconds = 18.5 * 3600;
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
    seaCoordsOf(s.cubes),
    undefined,
    s.citizens,
    startSeconds,
    0,
    null,
    1
  );
  mgr.setDriveStateView({
    citizens: s.citizens,
    cubes: s.cubes,
    warehouse: s.warehouse,
    population: s.population,
    totalMonths: s.totalMonths,
    eternalRecord: s.eternalRecord,
  });

  const BODY = 0.7;
  let pairSeconds = 0;
  let worstStreakSteps = 0;
  let exactStackEvents = 0;
  const streak = new Map<string, number>();
  const stackStreak = new Map<string, number>();
  let clock = startSeconds;
  const dt = 0.1;
  const steps = Math.floor((3.75 * 3600) / 24 / dt);
  for (let step = 0; step < steps; step++) {
    clock += dt * 24;
    mgr.setClockSeconds(clock);
    mgr.update(dt);
    const pts = mgr.getRenderedPositions();
    const stateOf = new Map<number, string>();
    for (const sn of mgr.getAgentSnapshots()) stateOf.set(sn.id, sn.state);
    const ENTERING = new Set(['ENTERING_HOME', 'ENTERING_MOSQUE', 'ENTERING_BUILDING']);
    const nowPairs = new Set<string>();
    const nowStacks = new Set<string>();
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        // Door-entry convergence (0.2s, shrinking into the doorway)
        // is by design and not a body overlap.
        if (ENTERING.has(stateOf.get(pts[i].id) ?? '') || ENTERING.has(stateOf.get(pts[j].id) ?? '')) continue;
        const d = Math.hypot(pts[i].x - pts[j].x, pts[i].z - pts[j].z);
        const key = `${pts[i].id}:${pts[j].id}`;
        if (d < 0.15) {
          nowStacks.add(key);
          const n = (stackStreak.get(key) ?? 0) + 1;
          stackStreak.set(key, n);
          if (n === 5) {
            exactStackEvents++;
            const priv = (mgr as unknown as { agents: Array<Record<string, unknown>> }).agents;
            const dig = (id: number) => {
              const ag = priv.find((a) => a.id === id);
              if (!ag) return '?';
              return `x=${(ag.x as number).toFixed(2)},z=${(ag.z as number).toFixed(2)} theme=${String(ag.targetThemeId)} play=${String(ag.playKind)} wps=${(ag.waypoints as unknown[]).length} idx=${String(ag.waypointIdx)} reach=${String(ag.pathReachable)}`;
            };
          }
        }
        if (d < BODY) {
          pairSeconds += dt;
          nowPairs.add(key);
          const n = (streak.get(key) ?? 0) + 1;
          streak.set(key, n);
          if (n > worstStreakSteps) worstStreakSteps = n;
          if (n === 30) {
            const posTmp = { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } };
            mgr.getAgentPosition(pts[i].id, posTmp as never);
            const li = `${posTmp.x.toFixed(1)},${posTmp.z.toFixed(1)}`;
            mgr.getAgentPosition(pts[j].id, posTmp as never);
            const priv = (mgr as unknown as { agents: Array<Record<string, unknown>> }).agents;
            const dig = (id: number) => {
              const ag = priv.find((a) => a.id === id);
              if (!ag) return '?';
              const bs = ag.activeBreakSpot as { themeId?: string; cubeId?: number } | null;
              return `theme=${String(ag.targetThemeId)} play=${String(ag.playKind)} break=${bs ? `${bs.themeId}@${bs.cubeId}` : 'null'} timer=${(ag.stateTimer as number).toFixed(1)} sep=${(ag.sepX as number).toFixed(2)},${(ag.sepZ as number).toFixed(2)}`;
            };
          }
        }
      }
    }
    for (const key of [...streak.keys()]) {
      if (!nowPairs.has(key)) streak.delete(key);
    }
    for (const key of [...stackStreak.keys()]) {
      if (!nowStacks.has(key)) stackStreak.delete(key);
    }
  }
  const worstStreakSec = worstStreakSteps * dt;
  console.log(
    `  [A3 numbers] pairSeconds=${pairSeconds.toFixed(0)} worstStreak=${worstStreakSec.toFixed(2)}s exactStackEvents=${exactStackEvents} (pre-fix baseline: 13,867 pair-seconds, worst streak 418s, min distance 0)`
  );
  check(
    'A3 separation: no pair stays inside each other — worst overlap streak <= 2.5s (was 418s)',
    worstStreakSec <= 2.5,
    `worst=${worstStreakSec.toFixed(2)}s`
  );
  check(
    'A3 separation: no exact stacking (two bodies on one point for >= 0.5s)',
    exactStackEvents === 0,
    `exactStacks=${exactStackEvents}`
  );
  check(
    'A3 separation: total overlap volume collapsed vs the 13,867 pair-second baseline',
    pairSeconds < 1600,
    `pairSeconds=${pairSeconds.toFixed(0)}`
  );
  mgr.dispose();
}

// ===========================================================================
// A4. Round 2 Part 2 — GAIT: phase advances with distance (feet match
//     the ground), per-citizen stride variation, limbs settle on stop
// ===========================================================================
{
  const s = createFreshGameState(99);
  const mgr = new PeopleAgentsManager(null);
  const startSeconds = 5.5 * 3600; // 05:30 — morning commute
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
    seaCoordsOf(s.cubes),
    undefined,
    s.citizens,
    startSeconds,
    0,
    null,
    1
  );
  mgr.setDriveStateView({
    citizens: s.citizens,
    cubes: s.cubes,
    warehouse: s.warehouse,
    population: s.population,
    totalMonths: s.totalMonths,
    eternalRecord: s.eternalRecord,
  });

  const WALKING = new Set([
    'TO_WORK', 'TO_BREAK', 'TO_HOME', 'TO_PRAYER',
    'RETURNING_FROM_PRAYER', 'PATROL', 'PLAYING', 'GATHERING', 'TO_CLINIC',
  ]);
  const phaseTravel = new Map<number, { phase: number; dist: number; role: string }>();
  const prevGait = new Map<number, { phase: number; x: number; z: number; state: string }>();
  const settleChecks: { atStep: number; id: number }[] = [];
  let settleVerified = 0;
  let settleFailed = 0;
  let clock = startSeconds;
  const dt = 0.1;
  const steps = Math.floor((4 * 3600) / 24 / dt); // 05:30 -> 09:30
  for (let step = 0; step < steps; step++) {
    clock += dt * 24;
    mgr.setClockSeconds(clock);
    mgr.update(dt);
    for (const c of settleChecks) {
      if (c.atStep === step) {
        const snapNow = mgr
          .getAgentSnapshots()
          .find((sn) => sn.id === c.id);
        if (!snapNow || (snapNow.state !== 'ON_BREAK' && snapNow.state !== 'WORKING')) {
          continue; // he set off again — nothing to settle-check
        }
        const g = mgr.getAgentGait(c.id);
        if (g && g.gaitBlend < 0.35) settleVerified++;
        else settleFailed++;
      }
    }
    for (const snap of mgr.getAgentSnapshots()) {
      const g = mgr.getAgentGait(snap.id);
      if (!g) continue;
      const pos = { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; } };
      if (!mgr.getAgentPosition(snap.id, pos as never)) continue;
      const prev = prevGait.get(snap.id);
      if (prev) {
        const wasWalking = WALKING.has(prev.state);
        const isWalking = WALKING.has(snap.state);
        if (wasWalking && isWalking) {
          const d = Math.hypot(pos.x - prev.x, pos.z - prev.z);
          if (d < 1.0) {
            const rec = phaseTravel.get(snap.id) ?? { phase: 0, dist: 0, role: snap.role };
            rec.phase += Math.abs(g.walkPhase - prev.phase);
            rec.dist += d;
            phaseTravel.set(snap.id, rec);
          }
        }
        if (
          wasWalking &&
          (snap.state === 'ON_BREAK' || snap.state === 'WORKING')
        ) {
          settleChecks.push({ atStep: step + 8, id: snap.id });
        }
      }
      prevGait.set(snap.id, { phase: g.walkPhase, x: pos.x, z: pos.z, state: snap.state });
    }
  }
  const adultRatios: number[] = [];
  for (const rec of phaseTravel.values()) {
    if (rec.dist > 15 && rec.role !== 'child' && rec.role !== 'elder') {
      adultRatios.push(rec.phase / rec.dist);
    }
  }
  check(
    'A4 gait: adults actually walked (phase/distance sample exists)',
    adultRatios.length >= 2,
    `adults=${adultRatios.length}`
  );
  check(
    'A4 gait: phase advances WITH distance — adult phase-per-unit inside the clip-cadence band [3.1, 4.05] (2pi/(1.7x1.04)=3.55 x stride 0.9-1.1)',
    adultRatios.every((r) => r >= 3.1 && r <= 4.05),
    `ratios=${adultRatios.map((r) => r.toFixed(2)).join(',')}`
  );
  check(
    'A4 gait: no two citizens share one stride — phase-per-unit varies across the crowd',
    adultRatios.length >= 2 &&
      Math.max(...adultRatios) - Math.min(...adultRatios) > 0.05,
    `spread=${adultRatios.length ? (Math.max(...adultRatios) - Math.min(...adultRatios)).toFixed(3) : 'n/a'}`
  );
  check(
    'A4 gait: limbs settle after arrival (no mid-stride freeze, no snap)',
    settleVerified >= 1 && settleFailed === 0,
    `verified=${settleVerified} failed=${settleFailed}`
  );
  mgr.dispose();
}

// ===========================================================================
// A5. Round 2 — the AI seam itself: townPlaces (NB-057, copied from
//     sandbox/chain5 @ b52bc21) maps needs to places, and the drive
//     computation reads the real state
// ===========================================================================
{
  const { placeOfNeeds, gather } = await import(
    '../src/game/localModel/townPlaces'
  );
  const { explainCitizenDrive } = await import('../src/game/decisions');
  check('A5 AI seam: prayer need -> mosque place', placeOfNeeds([{ key: 'prayer', level: 90 }]) === 'mosque');
  check('A5 AI seam: food/work needs -> market place',
    placeOfNeeds([{ key: 'food', level: 90 }]) === 'market' &&
    placeOfNeeds([{ key: 'work', level: 90 }]) === 'market');
  check('A5 AI seam: family/health needs -> well place',
    placeOfNeeds([{ key: 'family', level: 90 }]) === 'well' &&
    placeOfNeeds([{ key: 'health', level: 90 }]) === 'well');
  check('A5 AI seam: leisure/rest -> the open road (townPlaces fallback place)',
    placeOfNeeds([{ key: 'leisure', level: 90 }]) === 'road' &&
    placeOfNeeds([{ key: 'rest', level: 90 }]) === 'road');
  check('A5 AI seam: the strongest need wins the round',
    placeOfNeeds([
      { key: 'leisure', level: 30 },
      { key: 'prayer', level: 95 },
    ]) === 'mosque');
  const g = gather([], 0);
  check(
    'A5 AI seam: gather returns all five places even when empty',
    (['market', 'mosque', 'well', 'road', 'palace'] as const).every(
      (p) => Array.isArray(g[p])
    )
  );
  const s = createFreshGameState(99);
  const drive = explainCitizenDrive(s.citizens[0], s);
  const w = Object.values(drive.weights);
  check(
    'A5 AI seam: explainCitizenDrive yields six bounded weights from the real state',
    w.length === 6 && w.every((v) => v >= 0 && v <= 100),
    `weights=${JSON.stringify(drive.weights)}`
  );
}

// ===========================================================================
// C1. Round 2 Part 3 — CLEARANCE AUDIT on genesis: every building
//     door reaches every other door over walkable cells
// ===========================================================================
{
  const s = createFreshGameState(99);
  const audit = auditDoorReachability(s.cubes, seaCoordsOf(s.cubes));
  check(
    'C1 clearance: genesis audit finds the town doors (palace + houses)',
    audit.doors.length >= 3,
    `doors=${audit.doors.length}`
  );
  check(
    'C1 clearance: genesis — zero unreachable doors',
    audit.unreachable.length === 0,
    `unreachable=${audit.unreachable.map((d) => `${d.themeId}@${d.cubeId}`).join(',')}`
  );
}

// ===========================================================================
// C2. Round 2 Part 3 — the placement validator: a building that
//     would seal the palace door's last open neighbour is refused;
//     a legal placement is allowed; the audit itself names the
//     stranded door in the sealed layout
// ===========================================================================
{
  const s = createFreshGameState(99);
  const sea = seaCoordsOf(s.cubes);
  const at = (r: number, c: number) => s.cubes.find((x) => x.row === r && x.col === c)!;
  type MutableCube = { themeId: unknown; builtAt: unknown };
  // Genesis board is dense now; strip it to palace + houses so the
  // sealing geometry itself is measured.
  for (const c of s.cubes) {
    if (c.themeId !== 'palace' && c.themeId !== 'house') {
      (c as MutableCube).themeId = null;
      (c as { secondThemeId: unknown }).secondThemeId = null;
    }
  }
  // One full building already stands at (11,9) — south-west neighbour
  // of the palace door's approach cell (11,10).
  (at(11, 9) as MutableCube).themeId = 'cemetery';
  (at(11, 9) as MutableCube).builtAt = 1;
  const auditBefore = auditDoorReachability(s.cubes, sea);
  check(
    'C2 clearance: with one neighbour built, every door is still reachable',
    auditBefore.unreachable.length === 0,
    `unreachable=${auditBefore.unreachable.map((d) => `${d.themeId}@${d.cubeId}`).join(',')}`
  );
  const sealing = validatePlacementClearance(s.cubes, sea, 11, 11, 'cemetery', 0);
  check(
    'C2 clearance: validator REFUSES the placement that seals the palace door',
    !sealing.ok,
    `result=${JSON.stringify(sealing)}`
  );
  // Ground truth: in the sealed layout the audit names a stranded door.
  const sealedCubes = s.cubes.map((c) =>
    c.row === 11 && c.col === 11 ? { ...c, themeId: 'cemetery' as never } : c
  );
  const auditSealed = auditDoorReachability(sealedCubes, sea);
  check(
    'C2 clearance: audit of the sealed layout names at least one stranded door',
    auditSealed.unreachable.length >= 1,
    `unreachable=${auditSealed.unreachable.map((d) => `${d.themeId}@${d.cubeId}`).join(',')}`
  );
  const legal = validatePlacementClearance(s.cubes, sea, 9, 10, 'cemetery', 0);
  check(
    'C2 clearance: validator ALLOWS a placement that seals nothing',
    legal.ok,
    `result=${JSON.stringify(legal)}`
  );
}

// ===========================================================================
// C3. Round 2 Part 3 — the reducer itself refuses a sealing build
//     (PLACE_THEME), with the Arabic warning, and allows a legal one
// ===========================================================================
{
  const s = createFreshGameState(99);
  const at = (r: number, c: number) => s.cubes.find((x) => x.row === r && x.col === c)!;
  type MutableCube = { themeId: unknown; builtAt: unknown };
  for (const c of s.cubes) {
    if (c.themeId !== 'palace' && c.themeId !== 'house') {
      (c as MutableCube).themeId = null;
      (c as { secondThemeId: unknown }).secondThemeId = null;
    }
  }
  (at(11, 9) as MutableCube).themeId = 'cemetery';
  (at(11, 9) as MutableCube).builtAt = 1;
  const refused = gameReducer(s, {
    type: 'PLACE_THEME',
    cubeId: at(11, 11).id,
    themeId: 'cemetery',
  });
  check(
    'C3 clearance: PLACE_THEME on the sealing cell leaves the cube empty',
    refused.cubes[at(11, 11).id].themeId === null
  );
  check(
    'C3 clearance: the refusal carries the clearance warning toast',
    refused.toasts.some((t) => t.message.includes('يقفل باب الجار')),
    `toasts=${refused.toasts.map((t) => t.message).join(' | ')}`
  );
  const s2 = createFreshGameState(99);
  // Farm-spacing fix round 2: a first cemetery anywhere on
  // genesis land strands farm+sea and is refused by the pair
  // guard; this case tests clearance, so the pair objectives
  // are complete here.
  s2.objectives = s2.objectives.map((o) =>
    o.id === 'build_farm' || o.id === 'build_sea'
      ? { ...o, completed: true }
      : o
  );
  // Fix round 2 (2026-12-06): the old legal cell (9,10) is the genesis
  // Diamond & Designs Store's own cube now, so it can never be a build
  // cell again. The section's intent is "a legal cell still builds" —
  // pick it BY PROPERTY: the first owned empty cube the clearance
  // validator itself allows a cemetery on.
  for (const c of s2.cubes) {
    if (c.themeId !== 'palace' && c.themeId !== 'house') {
      (c as MutableCube).themeId = null;
      (c as { secondThemeId: unknown }).secondThemeId = null;
    }
  }
  const legalCube = s2.cubes.find(
    (c) =>
      c.owner === 'player' &&
      c.themeId === null &&
      !c.isRocky &&
      validatePlacementClearance(s2.cubes, [], c.row, c.col, 'cemetery', 0).ok &&
      // Widened spacing (2026-12-07): a legal cell must also keep
      // the wide walking seam, not only door clearance.
      validateFreeSpaceForCandidate(s2.cubes, c, 'cemetery', 0).ok
  )!;
  const allowed = gameReducer(s2, {
    type: 'PLACE_THEME',
    cubeId: legalCube.id,
    themeId: 'cemetery',
  });
  check(
    'C3 clearance: PLACE_THEME on a legal cell still builds',
    allowed.cubes[legalCube.id].themeId === 'cemetery'
  );
}

// ===========================================================================
// A6. Round 2 Part 3 — the sealed-venue evening: a garden walled off
//     by two cemeteries is some citizens' preferred venue. Routing
//     must fall back (counted), substitute the open garden of the
//     same Place, never despawn anyone, and never pace.
// ===========================================================================
{
  const s = createFreshGameState(99);
  const at = (r: number, c: number) => s.cubes.find((x) => x.row === r && x.col === c)!;
  type MutableCube = { themeId: unknown; builtAt: unknown };
  (at(9, 9) as MutableCube).themeId = 'cemetery';
  (at(9, 9) as MutableCube).builtAt = 1;
  (at(11, 9) as MutableCube).themeId = 'cemetery';
  (at(11, 9) as MutableCube).builtAt = 1;
  (at(10, 9) as MutableCube).themeId = 'garden'; // the sealed garden
  (at(10, 9) as MutableCube).builtAt = 1;
  // Fix round 2 (2026-12-06): the open garden's old cube (9,10) is the
  // genesis Diamond & Designs Store's own cube now — the shop must keep
  // standing in this layout, or the layout stops auditing the real
  // genesis board. The intent is an OPEN garden (a reachable substitute
  // venue of the same Place): choose it BY PROPERTY — the first owned
  // empty cube whose door the reachability audit still reaches with
  // the cemeteries and the sealed garden already standing.
  const openGardenCube = [...s.cubes]
    .sort((a, b) => (Math.abs(a.row - 10) + Math.abs(a.col - 10))
      - (Math.abs(b.row - 10) + Math.abs(b.col - 10)))
    .find((c) => {
    if (c.themeId !== null || c.secondThemeId !== null || c.isRocky) return false;
    const trial = s.cubes.map((x) =>
      x.id === c.id ? { ...x, themeId: 'garden' as never, builtAt: 1 } : x
    );
    return !auditDoorReachability(trial, seaCoordsOf(trial)).unreachable.some(
      (d) => d.cubeId === c.id
    );
  })!;
  (openGardenCube as MutableCube).themeId = 'garden'; // the open garden
  (openGardenCube as MutableCube).builtAt = 1;
  const sealedGardenId = at(10, 9).id;
  // The decision layer's recorded preference points five adults at
  // the sealed garden (in the real game spending.ts writes this).
  for (const idx of [0, 1, 5, 6, 9]) {
    (s.citizens[idx] as { preferredVenueCubeId: unknown }).preferredVenueCubeId =
      sealedGardenId;
  }
  const audit = auditDoorReachability(s.cubes, seaCoordsOf(s.cubes));
  check(
    'A6 sealed venue: the audit names the sealed garden door unreachable',
    audit.unreachable.some((d) => d.cubeId === sealedGardenId),
    `unreachable=${audit.unreachable.map((d) => `${d.themeId}@${d.cubeId}`).join(',')}`
  );

  const mgr = new PeopleAgentsManager(null);
  const startSeconds = 18.5 * 3600;
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
    seaCoordsOf(s.cubes),
    undefined,
    s.citizens,
    startSeconds,
    0,
    null,
    1
  );
  mgr.setDriveStateView({
    citizens: s.citizens,
    cubes: s.cubes,
    warehouse: s.warehouse,
    population: s.population,
    totalMonths: s.totalMonths,
    eternalRecord: s.eternalRecord,
  });
  const agentCountStart = mgr.getAgentSnapshots().length;
  const breakTrips = new Map<number, number>();
  const prevState = new Map<number, string>();
  let clock = startSeconds;
  const dt = 0.25;
  const steps = Math.floor((4.5 * 3600) / 24 / dt); // 18:30 -> 23:00
  for (let step = 0; step < steps; step++) {
    clock += dt * 24;
    mgr.setClockSeconds(clock);
    mgr.update(dt);
    for (const snap of mgr.getAgentSnapshots()) {
      const prev = prevState.get(snap.id);
      if (snap.state === 'TO_BREAK' && prev !== 'TO_BREAK') {
        breakTrips.set(snap.id, (breakTrips.get(snap.id) ?? 0) + 1);
      }
      prevState.set(snap.id, snap.state);
    }
  }
  const stats = mgr.getRouteFallbackStats();
  check(
    'A6 sealed venue: routing fallbacks happened and were COUNTED',
    stats.total >= 1,
    `total=${stats.total}`
  );
  check(
    'A6 sealed venue: fallbacks stay bounded per citizen (no retry storm)',
    Object.values(stats.byAgent).every((n) => n <= 2),
    `byAgent=${JSON.stringify(stats.byAgent)}`
  );
  let maxTrips = 0;
  for (const t of breakTrips.values()) if (t > maxTrips) maxTrips = t;
  check(
    'A6 sealed venue: nobody paces out and back (max break trips per citizen <= 2)',
    maxTrips <= 2,
    `max=${maxTrips}`
  );
  const endSnaps = mgr.getAgentSnapshots();
  check(
    'A6 sealed venue: nobody despawned — every citizen is still in the world',
    endSnaps.length === agentCountStart,
    `start=${agentCountStart} end=${endSnaps.length}`
  );
  check(
    'A6 sealed venue: by 23:00 everyone is home, heading home, or quietly waiting',
    endSnaps.every(
      (a) =>
        a.state === 'AT_HOME' ||
        a.state === 'TO_HOME' ||
        a.state === 'ENTERING_HOME' ||
        a.state === 'WAITING'
    ),
    `states=${endSnaps.map((a) => a.state).join(',')}`
  );
  mgr.dispose();
}

// ===========================================================================
// D. Door-jam + corridor fix (owner, 2026-12-05 20:44/20:48): «واقفين
//     قدام الباب بيخبطوا في بعض ومش بيتحركوا خالص» — a family clump
//     stood at one house door bumping forever, and citizens squeeze
//     through gaps too narrow for two abreast. Measured root causes
//     on the pre-fix tree (probe, seed 99, full day, live-like
//     re-sync): children dwelling at their home doorstep share ONE
//     logical point (the doorstep anchor) and re-roll the same
//     doorstep play all day — 3 children sat on the identical point
//     for ~2,400s while separation jittered their rendered bodies
//     around it; and the duplex house cell's centre was a physical
//     pinch (~0.3 units between the two half-house footprints) that
//     street paths routed straight through. The free-space layout
//     fix (2026-12-05 22:38) repaired the layout itself: the slot
//     offset is now 2.44, the two houses stand 2.10 apart, and the
//     pinch is gone — D2/D3 pin the repaired layout, and the pinch
//     classification + routing-ban pins moved to
//     tests/free-space-layout-test.ts (synthetic pocket).
//     D1 pins the dwell fix (per-citizen doorstep offsets + bounded
//     doorstep bouts), D2/D3 pin the corridor rule (a gap narrower
//     than two citizens abreast — MIN_CORRIDOR_FREE_WIDTH — is not
//     a passage for routing, and nobody dwells inside one).
//     Free-space layout (owner, 2026-12-05 22:38): the genesis
//     duplex no longer HAS a pinch — the half-slot offset (2.44)
//     spreads the two founding houses to a 2.13-unit seam, so D3
//     now pins the REPAIRED genesis (zero pinch cells, lawful centre
//     span) and the pinch-classification + routing-ban pins live in
//     tests/free-space-layout-test.ts on a synthetic pocket grid.
// ===========================================================================
{
  // ---- D3. Corridor classification on the genesis grid ----------
  const s = createFreshGameState(99);
  const sea = seaCoordsOf(s.cubes);
  const grid = buildStreetGrid(s.cubes, sea);
  const pinchAt = (id: number) =>
    (grid as unknown as { pinchCells?: Uint8Array }).pinchCells?.[id] ?? 0;
  check(
    'D3 corridor: the duplex house cell has NO pinch after the free-space layout repair (was 1)',
    pinchAt(131) === 0,
    `pinch131=${pinchAt(131)}`
  );
  const streetNeighbour = s.cubes.find(
    (c) =>
      c.owner === 'player' &&
      c.themeId === null &&
      c.secondThemeId === null &&
      !c.isRocky &&
      Math.abs(c.row - 10) + Math.abs(c.col - 11) === 1
  )!;
  check(
    'D3 corridor: an open street cell beside the duplex is NOT a pinch',
    pinchAt(streetNeighbour.id) === 0,
    `cell=${streetNeighbour.id} pinch=${pinchAt(streetNeighbour.id)}`
  );
  const spans = (x: number, z: number) =>
    freeSpansAt ? freeSpansAt(grid, x, z) : { x: 0, z: 0, max: 0 };
  check(
    'D3 corridor: centre-span at the old duplex centre is lawful now, at both new doorsteps it is lawful',
    spans(55, 45).max >= CITIZEN_PASSING_CENTRE_DISTANCE &&
      spans(52.31, 49.99).max >= CITIZEN_PASSING_CENTRE_DISTANCE &&
      spans(57.69, 45.11).max >= CITIZEN_PASSING_CENTRE_DISTANCE &&
      MIN_CORRIDOR_FREE_WIDTH === 2.0,
    `centre=${JSON.stringify(spans(55, 45))} door0=${JSON.stringify(spans(52.31, 49.99))} door1=${JSON.stringify(spans(57.69, 45.11))}`
  );

  // ---- D2. Corridor routing: door-to-door across the duplex cell --
  const doorA = { x: 57.69, z: 45.11 }; // slot-1 doorstep of cube 131
  const doorB = { x: 52.31, z: 49.99 }; // slot-0 doorstep of cube 131
  const legacy = computeStreetPath(grid, doorA.x, doorA.z, doorB, {
    destCubeId: 131,
    destThemeId: 'house',
  });
  check(
    'D2 corridor: legacy routing (game-logic callers, no opt-in) still reaches door-to-door',
    legacy.reachable,
    `wps=${legacy.waypoints.map((w) => `${w.x},${w.z}`).join(' ')}`
  );
  const routed = computeStreetPath(grid, doorA.x, doorA.z, doorB, {
    destCubeId: 131,
    destThemeId: 'house',
    respectCorridors: true,
  });
  check(
    'D2 corridor: with corridors respected, the same trip is reachable and every waypoint is a lawful standing point',
    routed.reachable &&
      routed.waypoints.every(
        (w) => freeSpansAt(grid, w.x, w.z).max >= CITIZEN_PASSING_CENTRE_DISTANCE
      ),
    `reachable=${routed.reachable} wps=${routed.waypoints.map((w) => `${w.x},${w.z}`).join(' ')}`
  );
}
{
  // ---- D1. The doorstep dwell jam, live-faithful full day --------
  const s = createFreshGameState(99);
  const mgr = new PeopleAgentsManager(null);
  const sea = seaCoordsOf(s.cubes);
  const doSync = (clock: number) => {
    mgr.sync(
      s.cubes,
      s.population,
      s.satisfaction,
      computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
      sea,
      undefined,
      s.citizens,
      clock,
      0,
      null,
      1
    );
    mgr.setDriveStateView({
      citizens: s.citizens,
      cubes: s.cubes,
      warehouse: s.warehouse,
      population: s.population,
      totalMonths: s.totalMonths,
      eternalRecord: s.eternalRecord,
    });
  };
  let clock = 6 * 3600;
  doSync(clock);
  const doorsteps = mgr.getDebugAnchors().houseSpots.map((h) => h.doorstep);
  const pos = {
    x: 0, y: 0, z: 0,
    set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; },
  };
  const dwellRun = new Map<number, number>();
  let worstDwellSec = 0;
  let worstDwellId = -1;
  const shareRun = new Map<string, number>();
  let worstShareSec = 0;
  const dt = 0.1;
  const steps = Math.floor((16.25 * 3600) / 24 / dt); // 06:00 -> 22:15
  for (let step = 0; step < steps; step++) {
    clock += dt * 24;
    mgr.setClockSeconds(clock);
    if (step % 10 === 0) doSync(clock);
    mgr.update(dt);
    const snaps = mgr.getAgentSnapshots().filter((a) => a.visible);
    const logical = new Map<number, { x: number; z: number }>();
    for (const snap of snaps) {
      if (mgr.getAgentPosition(snap.id, pos as never)) {
        logical.set(snap.id, { x: pos.x, z: pos.z });
      }
    }
    // (b) continuous doorstep dwell in PLAYING
    for (const snap of snaps) {
      const p = logical.get(snap.id);
      const nearDoor =
        p !== undefined &&
        doorsteps.some((d) => Math.hypot(p.x - d.x, p.z - d.z) < 1.7);
      if (snap.state === 'PLAYING' && nearDoor) {
        const n = (dwellRun.get(snap.id) ?? 0) + 1;
        dwellRun.set(snap.id, n);
        if (n * dt > worstDwellSec) {
          worstDwellSec = n * dt;
          worstDwellId = snap.id;
        }
      } else {
        dwellRun.set(snap.id, 0);
      }
    }
    // (a) two PLAYING citizens sharing one logical point
    const playing = snaps.filter((a) => a.state === 'PLAYING');
    const nowShare = new Set<string>();
    for (let i = 0; i < playing.length; i++) {
      for (let j = i + 1; j < playing.length; j++) {
        const pi = logical.get(playing[i].id);
        const pj = logical.get(playing[j].id);
        if (!pi || !pj) continue;
        if (Math.hypot(pi.x - pj.x, pi.z - pj.z) < 0.05) {
          const key = `${playing[i].id}:${playing[j].id}`;
          nowShare.add(key);
          const n = (shareRun.get(key) ?? 0) + 1;
          shareRun.set(key, n);
          if (n * dt > worstShareSec) worstShareSec = n * dt;
        }
      }
    }
    for (const key of [...shareRun.keys()]) {
      if (!nowShare.has(key)) shareRun.delete(key);
    }
  }
  console.log(
    `  [D1 numbers] worstDoorstepDwell=${worstDwellSec.toFixed(0)}s (agent ${worstDwellId}) worstSharedPoint=${worstShareSec.toFixed(1)}s (pre-fix probe: ~2,400s on one shared point)`
  );
  check(
    'D1 doorstep: no citizen dwells at a house doorstep in PLAYING for more than 90s continuously (was ~2,400s)',
    worstDwellSec <= 90,
    `worst=${worstDwellSec.toFixed(0)}s agent=${worstDwellId}`
  );
  check(
    'D1 doorstep: no two PLAYING citizens share one logical point for more than 5s',
    worstShareSec <= 5,
    `worstShare=${worstShareSec.toFixed(1)}s`
  );
  mgr.dispose();
}

console.log(`\n==== CITIZEN-LIFE RESULT: ${pass} passed, ${fail} failed ====`);
if (failures.length > 0) {
  console.log(`failures: ${failures.join('; ')}`);
  process.exit(1);
}
