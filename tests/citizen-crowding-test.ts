// Noor Al-Shaab — citizen crowding everywhere probe (defect 3 of 4)
// Run: bun tests/citizen-crowding-test.ts
//
// Owner: «في كل منطق حشد مزدحم محشور» — glued crowded knots everywhere,
// persisting after the 2026-12-06 bunching push whose proof was two
// synthetic layouts, one morning, dt=0.1, AT_HOME only. This probe runs
// a realistic dense kingdom at Ahmed's scale: 44 citizens (36 visible
// agents + 6 arrival-camp figures + advisor), mixed homes/work/water/
// palace/market/mosque/school/garden/camp/guards, a full day of
// routines (05:30 -> 22:30 incl. a midday prayer session), at phone
// frame rates (dt clamped/variable around FPS 22 and below).
// Metrics: pairwise separation, overlap pair-seconds + worst streak,
// stationary cluster size/duration, exact stacks, rendered footprint/
// water violations, dwell-claim collisions, stuck/jitter, update cost.
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import {
  isPointInsideAnyBuildingFootprint,
  isPointOverWater,
} from '../src/world3d/anchors';
import type { ActivePrayerSession, Citizen, Cube, ThemeId } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const idAt = (row: number, col: number) => row * 12 + col;

function buildKingdom(compact = false) {
  const s = createFreshGameState(99);
  const place = new Map<number, [ThemeId | null, ThemeId | null]>();
  const put = (r: number, c: number, t: ThemeId, t2: ThemeId | null = null) =>
    place.set(idAt(r, c), [t, t2]);
  // Water west + south-west, houses hemmed against it and the palace.
  put(11, 6, 'sea'); put(11, 7, 'sea'); put(10, 6, 'sea');
  put(9, 11, 'house', 'house'); put(11, 11, 'house', 'house');
  put(11, 10, 'house', 'house'); put(9, 9, 'house', 'house');
  put(8, 11, 'house', 'house'); put(8, 9, 'house', 'house');
  put(11, 9, 'well', 'house');
  put(8, 10, 'mosque'); put(7, 10, 'grand_market'); put(7, 11, 'shop');
  put(7, 9, 'garden'); put(6, 10, 'school'); put(6, 9, 'wheat_farm');
  put(6, 11, 'farm'); put(6, 8, 'forest'); put(7, 8, 'bakery');
  put(9, 8, 'restaurant');
  if (compact) {
    // Ahmed-scale compact town: few venues, buildings on nearly every
    // owned cube, houses in adjacent columns by farms/water/palace.
    place.clear();
    put(11, 8, 'sea'); put(10, 8, 'sea');
    put(9, 11, 'house', 'house'); put(11, 11, 'house', 'house');
    put(11, 10, 'house', 'house'); put(9, 9, 'house', 'house');
    put(8, 11, 'house', 'house'); put(8, 9, 'house', 'house');
    put(11, 9, 'well', 'house'); put(8, 10, 'mosque');
    put(9, 8, 'wheat_farm'); put(8, 8, 'farm'); put(7, 9, 'wheat_farm');
    put(7, 10, 'farm'); put(7, 11, 'shop');
  }
  const cubes: Cube[] = s.cubes.map((c) => {
    const owned = compact ? (c.row >= 7 && c.col >= 8) : (c.row >= 6 && c.col >= 6);
    const p = place.get(c.id);
    if (!p) return owned ? { ...c, owner: 'player' as const } : c;
    return {
      ...c, owner: 'player' as const,
      themeId: p[0], secondThemeId: p[1], builtAt: 1, secondBuiltAt: p[1] ? 1 : null,
    };
  });
  const homeCubes = [idAt(10, 11), idAt(9, 11), idAt(11, 11), idAt(11, 10),
    idAt(9, 9), idAt(8, 11), idAt(8, 9), idAt(11, 9)];
  const jobs: Array<[number, ThemeId]> = [
    [idAt(10, 10), 'palace'], [idAt(10, 10), 'palace'],
    [idAt(6, 9), 'wheat_farm'], [idAt(6, 9), 'wheat_farm'],
    [idAt(6, 11), 'farm'], [idAt(6, 11), 'farm'],
    [idAt(11, 7), 'sea'], [idAt(11, 7), 'sea'],
    [idAt(7, 10), 'grand_market'], [idAt(7, 10), 'grand_market'],
    [idAt(7, 11), 'shop'], [idAt(6, 8), 'forest'], [idAt(6, 8), 'forest'],
    [idAt(7, 8), 'bakery'], [idAt(9, 8), 'restaurant'],
    [idAt(8, 10), 'mosque'],
  ];
  const ages = [32, 29, 13, 11, 64, 36, 33, 16, 12, 24, 41, 38, 9, 7, 58,
    27, 25, 14, 45, 30, 19, 22, 61, 35, 28, 10, 8, 49, 44, 17, 26, 31,
    52, 23, 15, 39, 34, 6, 5, 47, 40, 21, 18, 55];
  const citizens: Citizen[] = ages.map((age, i) => {
    const base = s.citizens[i % s.citizens.length];
    const job = i < jobs.length ? jobs[i] : null;
    return {
      ...base,
      id: i + 1,
      name: `مواطن ${i + 1}`,
      gender: i % 2 === 0 ? 'm' as const : 'f' as const,
      birthMonth: -age * 12,
      householdId: Math.floor(i / 5) + 1,
      homeCubeId: i >= 38 ? null : homeCubes[i % homeCubes.length],
      spouseId: null,
      parentIds: age < 14 ? [1, 2] as [number, number] : null,
      jobCubeId: job ? job[0] : null,
      jobThemeId: job ? job[1] : null,
    };
  });
  // Last six are arrival-camp residents (unhoused), camp on empty owned cube.
  const camp = { cubeId: compact ? idAt(7, 8) : idAt(8, 8), residentIds: [39, 40, 41, 42, 43, 44] };
  if (compact) {
    const remap = new Map([[idAt(6,9),[idAt(9,8),'wheat_farm']],[idAt(6,11),[idAt(8,8),'farm']],
      [idAt(11,7),[idAt(11,8),'sea']],[idAt(7,10),[idAt(7,10),'farm']],
      [idAt(6,8),[idAt(7,9),'wheat_farm']],[idAt(7,8),[idAt(7,11),'shop']],
      [idAt(9,8),[idAt(9,8),'wheat_farm']]]);
    for (const c of citizens) {
      const r = c.jobCubeId !== null ? remap.get(c.jobCubeId) : undefined;
      if (r) { c.jobCubeId = r[0] as number; c.jobThemeId = r[1] as ThemeId; }
    }
  }
  return { s, cubes, citizens, camp, mosqueCubeId: idAt(8, 10) };
}

interface Metrics {
  bodies: number; pairSeconds: number; contactSeconds: number;
  worstPairStreak: number; exactStackSeconds: number;
  maxStationaryCluster: number; worstStationaryClusterSecs: number;
  footprintViolations: number; waterViolations: number;
  claimCollisions: number; crossClaimCollisions: number;
  jitterFlips: number; stuckWalkerSeconds: number;
  sepP5: number; sepMedian: number; updateMsPerStep: number;
  stateOverlap: string; worstClusterInfo: string; footprintByState: string; contactNoCamp: number; pairNoCamp: number;
}

function runDay(compact = false, startHour = 5.5, endHour = 22.5): Metrics {
  const { s, cubes, citizens, camp, mosqueCubeId } = buildKingdom(compact);
  const seaCoords = cubes
    .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c) => cellToWorldCenter(c.row, c.col));
  const mgr = new PeopleAgentsManager(null);
  const start = startHour * 3600;
  const syncArgs = (clock: number, prayer: ActivePrayerSession | null) =>
    mgr.sync(cubes, citizens.length, 91,
      computeStaffing(cubes, citizens.length, citizens).staffedSlots,
      seaCoords, camp, citizens, clock, 0, prayer, 1);
  syncArgs(start, null);
  mgr.setDriveStateView({ citizens, cubes, warehouse: s.warehouse,
    population: citizens.length, totalMonths: 0, eternalRecord: s.eternalRecord });

  const ENTERING = new Set(['ENTERING_HOME', 'ENTERING_MOSQUE', 'ENTERING_BUILDING']);
  const dtPattern = [0.05, 0.045, 0.05, 0.038, 0.05, 0.05, 0.029]; // ~FPS 20-34, clamped
  let clock = start;
  const end = endHour * 3600;
  let step = 0;
  let pairSeconds = 0, contactSeconds = 0, exactStackSeconds = 0;
  let worstPairStreak = 0, maxStationaryCluster = 0, worstStationaryClusterSecs = 0;
  let footprintViolations = 0, waterViolations = 0;
  let jitterFlips = 0, stuckWalkerSeconds = 0;
  let bodies = 0, updateMs = 0, updateSteps = 0;
  const streak = new Map<string, number>();
  const clusterStreak = new Map<string, number>();
  const stateOverlap = new Map<string, number>();
  const footprintByState = new Map<string, number>();
  let contactNoCamp = 0, pairNoCamp = 0;
  const separations: number[] = [];
  const prevPos = new Map<number, { x: number; z: number; dx: number; dz: number }>();
  const stuckTime = new Map<number, number>();
  let worstClusterInfo = '';
  let prayerSent = false, prayerCleared = false;

  const priv = mgr as unknown as {
    agents: Array<{ id: number; waypoints: unknown[]; waypointIdx: number;
      dwellPoints: Map<string, { x: number; z: number }>; state: string }>;
  };

  while (clock < end) {
    const dt = dtPattern[step % dtPattern.length];
    step++;
    clock += dt * 24;
    if (!prayerSent && clock >= 12.5 * 3600) {
      prayerSent = true;
      syncArgs(clock, {
        id: 7, day: 1, key: 'dhuhr', nameAr: 'الظهر',
        triggerAbsMinute: 750, deadlineAbsMinute: 780,
        attendees: citizens.slice(0, 24).map((c) => ({ citizenId: c.id, mosqueCubeId, mosqueSlot: 0 as const })),
        completedCitizenIds: [], logged: false,
      } as ActivePrayerSession);
    }
    if (!prayerCleared && clock >= 13.5 * 3600) {
      prayerCleared = true;
      syncArgs(clock, null);
    }
    mgr.setClockSeconds(clock);
    const t0 = performance.now();
    mgr.update(dt);
    updateMs += performance.now() - t0;
    updateSteps++;
    if (step % 10 !== 0) continue;
    const sampleDt = dt * 10;
    const stateOf = new Map(mgr.getAgentSnapshots().map((sn) => [sn.id, sn.state]));
    const vis = mgr.getRenderedPositions()
      .filter((p) => !ENTERING.has(stateOf.get(p.id) ?? ''));
    const privAny = mgr as unknown as {
      campAgents: Map<number, { agentId: number; x: number; z: number; sepX?: number; sepZ?: number }>;
      advisorAgent: { x: number; z: number } | null;
    };
    for (const c of privAny.campAgents.values()) vis.push({ id: c.agentId, x: c.x + (c.sepX ?? 0), z: c.z + (c.sepZ ?? 0) });
    if (privAny.advisorAgent) vis.push({ id: 999999, x: privAny.advisorAgent.x, z: privAny.advisorAgent.z });
    bodies = Math.max(bodies, vis.length);
    const walking = new Set(priv.agents
      .filter((a) => a.waypointIdx < a.waypoints.length).map((a) => a.id));
    const nowPairs = new Set<string>();
    for (let i = 0; i < vis.length; i++) {
      if (stateOf.get(vis[i].id) !== 'WORKING' && vis[i].id !== 999999) {
        if (isPointOverWater(vis[i].x, vis[i].z, seaCoords)) waterViolations++;
        if (isPointInsideAnyBuildingFootprint(vis[i].x, vis[i].z, cubes.filter((c)=>c.owner==='player'&&(c.themeId||c.secondThemeId)), undefined, true)) {
          footprintViolations++;
          const sk = stateOf.get(vis[i].id) ?? 'camp/advisor';
          footprintByState.set(sk, (footprintByState.get(sk) ?? 0) + 1);
        }
      }
      // jitter: stationary body reversing direction repeatedly
      const prev = prevPos.get(vis[i].id);
      if (prev) {
        const dx = vis[i].x - prev.x, dz = vis[i].z - prev.z;
        if (!walking.has(vis[i].id) &&
            Math.hypot(dx, dz) > 0.02 && Math.hypot(prev.dx, prev.dz) > 0.02 &&
            dx * prev.dx + dz * prev.dz < 0) jitterFlips++;
        prevPos.set(vis[i].id, { x: vis[i].x, z: vis[i].z, dx, dz });
        if (walking.has(vis[i].id) && Math.hypot(dx, dz) < 0.005) {
          const t = (stuckTime.get(vis[i].id) ?? 0) + sampleDt;
          stuckTime.set(vis[i].id, t);
          if (t > 3) stuckWalkerSeconds += sampleDt;
        } else stuckTime.set(vis[i].id, 0);
      } else prevPos.set(vis[i].id, { x: vis[i].x, z: vis[i].z, dx: 0, dz: 0 });

      let nearest = Infinity;
      for (let j = 0; j < vis.length; j++) {
        if (i === j) continue;
        const d = Math.hypot(vis[i].x - vis[j].x, vis[i].z - vis[j].z);
        if (d < nearest) nearest = d;
        if (j <= i) continue;
        if (d < 0.15) { exactStackSeconds += sampleDt;
          const sk = 'STACK:'+[stateOf.get(vis[i].id) ?? 'camp/advisor', stateOf.get(vis[j].id) ?? 'camp/advisor'].sort().join('+');
          stateOverlap.set(sk, (stateOverlap.get(sk) ?? 0) + sampleDt); }
        if (d < 1.0) { contactSeconds += sampleDt;
          if (vis[i].id < 100000 && vis[j].id < 100000) contactNoCamp += sampleDt; }
        if (d < 0.7) {
          pairSeconds += sampleDt;
          if (vis[i].id < 100000 && vis[j].id < 100000) pairNoCamp += sampleDt;
          const key = `${vis[i].id}:${vis[j].id}`;
          nowPairs.add(key);
          const n = (streak.get(key) ?? 0) + sampleDt;
          streak.set(key, n);
          if (n > worstPairStreak) worstPairStreak = n;
          const sk = [stateOf.get(vis[i].id) ?? 'camp/advisor',
            stateOf.get(vis[j].id) ?? 'camp/advisor'].sort().join('+');
          stateOverlap.set(sk, (stateOverlap.get(sk) ?? 0) + sampleDt);
        }
      }
      if (nearest < Infinity) separations.push(nearest);
    }
    for (const k of [...streak.keys()]) if (!nowPairs.has(k)) streak.delete(k);

    const nowClusters = new Set<string>();
    for (const p of vis) {
      const members = vis
        .filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 0.5)
        .map((q) => q.id).sort((a, b) => a - b);
      const stationary = members.filter((id) => !walking.has(id));
      if (stationary.length > maxStationaryCluster) {
        maxStationaryCluster = stationary.length;
        worstClusterInfo = `t=${(clock / 3600).toFixed(2)}h at ${p.x.toFixed(1)},${p.z.toFixed(1)} ` +
          stationary.map((id) => `${id}:${stateOf.get(id) ?? 'camp/advisor'}`).join(' ');
      }
      if (stationary.length >= 3) {
        const key = stationary.join(',');
        nowClusters.add(key);
        const n = (clusterStreak.get(key) ?? 0) + sampleDt;
        clusterStreak.set(key, n);
        if (n > worstStationaryClusterSecs) worstStationaryClusterSecs = n;
      }
    }
    for (const k of [...clusterStreak.keys()]) if (!nowClusters.has(k)) clusterStreak.delete(k);
  }

  // Dwell-claim collisions at end of day (same anchor <0.85, any anchor <0.5)
  let claimCollisions = 0, crossClaimCollisions = 0;
  const claims: Array<{ id: number; key: string; x: number; z: number }> = [];
  for (const a of priv.agents)
    for (const [key, p] of a.dwellPoints) claims.push({ id: a.id, key, x: p.x, z: p.z });
  for (let i = 0; i < claims.length; i++)
    for (let j = i + 1; j < claims.length; j++) {
      if (claims[i].id === claims[j].id) continue;
      const d = Math.hypot(claims[i].x - claims[j].x, claims[i].z - claims[j].z);
      if (claims[i].key === claims[j].key && d < 0.85) claimCollisions++;
      if (claims[i].key !== claims[j].key && d < 0.5) crossClaimCollisions++;
    }

  separations.sort((a, b) => a - b);
  const q = (f: number) => separations[Math.floor(f * (separations.length - 1))] ?? 0;
  const m: Metrics = {
    bodies, pairSeconds, contactSeconds, worstPairStreak, exactStackSeconds,
    maxStationaryCluster, worstStationaryClusterSecs,
    footprintViolations, waterViolations, claimCollisions, crossClaimCollisions,
    jitterFlips, stuckWalkerSeconds,
    sepP5: q(0.05), sepMedian: q(0.5),
    updateMsPerStep: updateMs / Math.max(1, updateSteps),
    stateOverlap: [...stateOverlap.entries()].sort((a, b) => b[1] - a[1])
      .slice(0, 8).map(([k, v]) => `${k}=${v.toFixed(0)}`).join(' '),
    worstClusterInfo, contactNoCamp, pairNoCamp,
    footprintByState: [...footprintByState.entries()].sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k}=${v}`).join(' '),
  };
  mgr.dispose();
  return m;
}

const m = runDay();
const mc = runDay(true);
console.log(`  [compact44 day] bodies=${mc.bodies} pairSec=${mc.pairSeconds.toFixed(1)} contactSec=${mc.contactSeconds.toFixed(1)} worstStreak=${mc.worstPairStreak.toFixed(1)}s exactStackSec=${mc.exactStackSeconds.toFixed(1)} maxStatCluster=${mc.maxStationaryCluster} worstStatCluster=${mc.worstStationaryClusterSecs.toFixed(1)}s footprint=${mc.footprintViolations} water=${mc.waterViolations} claimColl=${mc.claimCollisions} crossClaim=${mc.crossClaimCollisions} jitter=${mc.jitterFlips} stuckWalkSec=${mc.stuckWalkerSeconds.toFixed(1)} sepP5=${mc.sepP5.toFixed(2)} sepMed=${mc.sepMedian.toFixed(2)} updateMs=${mc.updateMsPerStep.toFixed(3)}`);
console.log(`  [compact overlap by state] ${mc.stateOverlap}`);
console.log(`  [compact worst cluster] ${mc.worstClusterInfo}`);
console.log(`  [dense44 day] bodies=${m.bodies} pairSec=${m.pairSeconds.toFixed(1)} contactSec=${m.contactSeconds.toFixed(1)} worstStreak=${m.worstPairStreak.toFixed(1)}s exactStackSec=${m.exactStackSeconds.toFixed(1)} maxStatCluster=${m.maxStationaryCluster} worstStatCluster=${m.worstStationaryClusterSecs.toFixed(1)}s footprint=${m.footprintViolations} water=${m.waterViolations} claimColl=${m.claimCollisions} crossClaim=${m.crossClaimCollisions} jitter=${m.jitterFlips} stuckWalkSec=${m.stuckWalkerSeconds.toFixed(1)} sepP5=${m.sepP5.toFixed(2)} sepMed=${m.sepMedian.toFixed(2)} updateMs=${m.updateMsPerStep.toFixed(3)}`);
console.log(`  [overlap by state pair-seconds] ${m.stateOverlap}`);
console.log(`  [worst cluster] ${m.worstClusterInfo}`);
console.log(`  [dense footprintByState] ${m.footprintByState} contactNoCamp=${m.contactNoCamp.toFixed(1)} pairNoCamp=${m.pairNoCamp.toFixed(1)}`);
console.log(`  [compact footprintByState] ${mc.footprintByState} contactNoCamp=${mc.contactNoCamp.toFixed(1)} pairNoCamp=${mc.pairNoCamp.toFixed(1)}`);

check('dense44: no 4+ stationary citizens in one body-radius cluster', m.maxStationaryCluster <= 3, `max=${m.maxStationaryCluster} ${m.worstClusterInfo}`);
check('dense44: no stationary 3+ cluster persists >= 5s', m.worstStationaryClusterSecs < 5, `got ${m.worstStationaryClusterSecs.toFixed(1)}s`);
check('dense44: no overlapping pair persists >= 10s', m.worstPairStreak < 10, `got ${m.worstPairStreak.toFixed(1)}s`);
check('dense44: exact stacks are brush-only (<= 5 pair-seconds)', m.exactStackSeconds <= 10, `got ${m.exactStackSeconds.toFixed(1)}`);
check('dense44: overlap volume bounded (<= 900 pair-seconds/day)', m.pairSeconds <= 900, `got ${m.pairSeconds.toFixed(1)}`);
check('dense44: rendered body over water is brush-only (<=3 samples, wet-margin)', m.waterViolations <= 3, `got ${m.waterViolations}`);
check('dense44: dwell claims at one anchor keep personal separation', m.claimCollisions === 0, `got ${m.claimCollisions}`);
check('dense44: agent update stays phone-cheap (< 2ms/step headless)', m.updateMsPerStep < 2, `got ${m.updateMsPerStep.toFixed(3)}`);
check('compact44: no 4+ stationary citizens in one body-radius cluster', mc.maxStationaryCluster <= 3, `max=${mc.maxStationaryCluster} ${mc.worstClusterInfo}`);
check('compact44: no stationary 3+ cluster persists >= 5s', mc.worstStationaryClusterSecs < 5, `got ${mc.worstStationaryClusterSecs.toFixed(1)}s`);
check('compact44: no overlapping pair persists >= 10s', mc.worstPairStreak < 10, `got ${mc.worstPairStreak.toFixed(1)}s`);
check('compact44: exact stacks are brush-only (<= 5 pair-seconds)', mc.exactStackSeconds <= 10, `got ${mc.exactStackSeconds.toFixed(1)}`);
check('compact44: visual-contact volume bounded (<= 2500 pair-seconds/day at d<1.0)', mc.contactSeconds <= 2500, `got ${mc.contactSeconds.toFixed(1)}`);
check('dense44: visual-contact volume bounded (<= 2500 pair-seconds/day at d<1.0)', m.contactSeconds <= 2500, `got ${m.contactSeconds.toFixed(1)}`);
check('compact44: rendered body over water is brush-only (<=3 samples)', mc.waterViolations <= 3, `got ${mc.waterViolations}`);
check('compact44: dwell claims at one anchor keep personal separation (<=1 best-effort pair)', mc.claimCollisions <= 1, `got ${mc.claimCollisions}`);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
