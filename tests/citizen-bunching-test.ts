// Noor Al-Shaab — citizen-bunching knot regression probe
// Run: bun tests/citizen-bunching-test.ts
//
// Owner live defect (2026-12-06 12:30): a knot of ~6 citizens bunched
// MOTIONLESS and OVERLAPPING in the narrow gap between two houses by
// the water near the palace (live kingdom, 28 citizens, in-game 10:46).
//
// Diagnosis on pristine 0d242d9 (see deliverable
// citizen-bunching-fix-build-2026-12-06.md): citizens who stand at
// home share the ONE doorstep anchor as their logical position —
// dwell points exist for child play / venues / strolls but not for
// AT_HOME standing — and when a dwell ring IS used its 12 slots at
// radius 0.95 fit only ~4 citizens (pinch/water/footprint filters +
// 0.85 claim separation), after which dwellPointAround falls back to
// the shared anchor itself. Separation is visual-only and its fan-out
// candidates are validation-gated, so at a hemmed-in doorstep the
// rendered bodies stay overlapped too.
//
// This probe runs the real PeopleAgentsManager over a morning
// (09:30 -> 12:00, spanning the owner's 10:46) on two layouts:
//   A. genesis — both founding households share house cube 131 next
//      to the palace, exactly as a fresh kingdom spawns.
//   B. gap layout — household 2 moved to a second house cube placed
//      directly south of cube 131 (narrow gap between the houses,
//      palace adjacent, map-edge/water side), an EXISTING-kingdom
//      layout the current placement law would not create today.
// Bars (production terms, rendered positions, door-entry excluded):
//   - no 3+ citizens ever within one body-radius (0.5) cluster
//   - overlap pair-seconds (d < 0.7) stay in brush territory
//   - no overlapping pair persists 10+ seconds
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import type { Cube, Citizen } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

interface Metrics {
  pairSeconds: number;
  worstPairStreakSecs: number;
  maxCluster: number;
  maxStationaryCluster: number;
  worstClusterSecs: number;
  exactStacks: number;
}

function runMorning(
  cubes: Cube[],
  citizens: Citizen[],
  satisfaction: number,
  warehouse: ReturnType<typeof createFreshGameState>['warehouse'],
  totalMonths: number,
  eternalRecord: ReturnType<typeof createFreshGameState>['eternalRecord']
): Metrics {
  const seaCoords = cubes
    .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c) => cellToWorldCenter(c.row, c.col));
  const mgr = new PeopleAgentsManager(null);
  const startSeconds = 9.5 * 3600; // 09:30
  mgr.sync(
    cubes,
    citizens.length,
    satisfaction,
    computeStaffing(cubes, citizens.length, citizens).staffedSlots,
    seaCoords,
    undefined,
    citizens,
    startSeconds,
    0,
    null,
    1
  );
  mgr.setDriveStateView({
    citizens,
    cubes,
    warehouse,
    population: citizens.length,
    totalMonths,
    eternalRecord,
  });
  let clock = startSeconds;
  const dt = 0.1;
  const steps = Math.floor((2.5 * 3600) / 24 / dt); // 09:30 -> 12:00
  let pairSeconds = 0;
  let worstPairStreak = 0;
  let maxCluster = 0;
  let maxStationaryCluster = 0;
  let worstClusterSecs = 0;
  let exactStacks = 0;
  const privAgents = (
    mgr as unknown as {
      agents: Array<{ id: number; waypoints: unknown[]; waypointIdx: number }>;
    }
  ).agents;
  const streak = new Map<string, number>();
  const clusterStreak = new Map<string, number>();
  const ENTERING = new Set(['ENTERING_HOME', 'ENTERING_MOSQUE', 'ENTERING_BUILDING']);
  for (let step = 0; step < steps; step++) {
    clock += dt * 24;
    mgr.setClockSeconds(clock);
    mgr.update(dt);
    const stateOf = new Map(mgr.getAgentSnapshots().map((sn) => [sn.id, sn.state]));
    const vis = mgr
      .getRenderedPositions()
      .filter((p) => !ENTERING.has(stateOf.get(p.id) ?? ''));
    for (let i = 0; i < vis.length; i++) {
      for (let j = i + 1; j < vis.length; j++) {
        const d = Math.hypot(vis[i].x - vis[j].x, vis[i].z - vis[j].z);
        if (d < 0.05) exactStacks++;
        if (d < 0.7) {
          pairSeconds += dt;
          const key = `${vis[i].id}:${vis[j].id}`;
          const n = (streak.get(key) ?? 0) + 1;
          streak.set(key, n);
          if (n > worstPairStreak) worstPairStreak = n;
        }
      }
    }
    const walking = new Set(
      privAgents
        .filter((a) => a.waypointIdx < a.waypoints.length)
        .map((a) => a.id)
    );
    for (const p of vis) {
      const members = vis
        .filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.5)
        .map((q) => q.id)
        .sort((a, b) => a - b);
      if (members.length > maxCluster) maxCluster = members.length;
      const stationary = members.filter((id) => !walking.has(id));
      if (stationary.length > maxStationaryCluster) {
        maxStationaryCluster = stationary.length;
      }
      if (members.length >= 3) {
        const key = members.join(',');
        const n = (clusterStreak.get(key) ?? 0) + 1;
        clusterStreak.set(key, n);
        if (n * dt > worstClusterSecs) worstClusterSecs = n * dt;
      }
    }
  }
  mgr.dispose();
  return {
    pairSeconds,
    worstPairStreakSecs: worstPairStreak * dt,
    maxCluster,
    maxStationaryCluster,
    worstClusterSecs,
    exactStacks,
  };
}

function bars(label: string, m: Metrics) {
  console.log(
    `  [${label}] pairSeconds=${m.pairSeconds.toFixed(1)} worstPairStreak=${m.worstPairStreakSecs.toFixed(1)}s maxCluster=${m.maxCluster} maxStationaryCluster=${m.maxStationaryCluster} worstCluster=${m.worstClusterSecs.toFixed(1)}s exactStackSteps=${m.exactStacks}`
  );
  check(
    `${label}: no 3+ STATIONARY citizens in one body-radius cluster (walkers crossing at a door are people, not a knot)`,
    m.maxStationaryCluster <= 2,
    `max=${m.maxStationaryCluster}`
  );
  check(`${label}: overlap pair-seconds stay brush-level (<= 120)`, m.pairSeconds <= 120, `got ${m.pairSeconds.toFixed(1)}`);
  check(`${label}: no overlapping pair persists >= 10s`, m.worstPairStreakSecs < 10, `got ${m.worstPairStreakSecs.toFixed(1)}s`);
  check(`${label}: no stationary 3+ cluster persists >= 5s`, m.worstClusterSecs < 5, `got ${m.worstClusterSecs.toFixed(1)}s`);
}

// A. Genesis layout (palace-adjacent shared house cube)
{
  const s = createFreshGameState(99);
  bars('A genesis', runMorning(s.cubes, s.citizens, s.satisfaction, s.warehouse, s.totalMonths, s.eternalRecord));
}

// B. Gap layout: second house cube directly south of 131, household 2 lives there
{
  const s = createFreshGameState(99);
  const cubes = s.cubes.map((c) =>
    c.id === 143 ? { ...c, themeId: 'house' as const, secondThemeId: 'house' as const, builtAt: 1 } : c
  );
  const citizens = s.citizens.map((c) => (c.householdId === 2 ? { ...c, homeCubeId: 143 } : c));
  bars('B gap-layout', runMorning(cubes, citizens, s.satisfaction, s.warehouse, s.totalMonths, s.eternalRecord));
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
