// Noor Al-Shaab — citizen motion2 probe (owner device failure 2026-12-07 17:57)
// Run: bun tests/citizen-motion2-test.ts
//
// Owner (Brave portrait, developer mode, population 60, FPS 22-37, 1x,
// ~07:11 game time): movement stopped completely, citizens crammed,
// endlessly colliding in a loop, no intelligent spacing / building /
// crowded-area avoidance. Prior crowding push 9b458a49 FAILED device
// proof. Its probe ran 44 citizens and synced ONCE (plus prayer);
// the real app syncs every game tick (~1 real second at 1x) through
// WorldCanvas -> WorldEngine.syncState -> peopleAgents.sync, and the
// owner's kingdom has 60 citizens (visible cap 36 + camp + advisor).
// This probe reproduces those conditions: 60 citizens, mature dense
// kingdom (houses/farm/mosque/water/shop/market/school/garden/camp),
// periodic sync every 1.0 real second, raw frame dt for FPS 22-37
// with the engine clamp dt<=0.05, 1x clock (24 game-sec / real-sec),
// morning 05:30 -> 11:30 (covers the 07:11 screenshot window).
// Metrics: actually-moving share over time, state mix, exact stacks,
// overlap/contact pair-time, stuck/loop episodes, direction-reversal
// (collision jitter) rate, footprint/water samples, update cost.
// Fix round (senior review): footprint/water count ALL visible
// bodies including WORKING and the advisor — the first version
// excluded WORKING (62% of body-time) and hid a fisher standing in
// the sea at his unchecked offset work point. All-state pristine
// (fcad79a, this probe copied in): footprint 49-90 samples
// (0.10-0.19%), water 0 in most seeds but 1,734 in one (a WORKING
// body in water all morning — seed-volatile, not a law).
import { createFreshGameState } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import { cellToWorldCenter } from '../src/world3d/worldMath';
import {
  isPointInsideAnyBuildingFootprint,
  isPointOverWater,
} from '../src/world3d/anchors';
import type { Citizen, Cube, ThemeId } from '../src/game/types';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const idAt = (row: number, col: number) => row * 12 + col;

function buildKingdom60() {
  const s = createFreshGameState(99);
  const place = new Map<number, [ThemeId | null, ThemeId | null]>();
  const put = (r: number, c: number, t: ThemeId, t2: ThemeId | null = null) =>
    place.set(idAt(r, c), [t, t2]);
  // Screenshot-like mature town: sea SW, mosque by water, houses in
  // columns, farms east, shop/market, well.
  put(11, 5, 'sea'); put(11, 6, 'sea'); put(10, 5, 'sea'); put(11, 7, 'sea');
  put(10, 6, 'mosque'); put(10, 7, 'house', 'house');
  put(9, 6, 'house', 'house'); put(9, 7, 'house', 'house');
  put(8, 6, 'house', 'house'); put(8, 7, 'house', 'house');
  put(7, 6, 'house', 'house'); put(7, 7, 'house', 'house');
  put(6, 6, 'house', 'house'); put(6, 7, 'house', 'house');
  put(11, 8, 'house', 'house'); put(11, 9, 'well', 'house');
  put(10, 8, 'shop'); put(10, 9, 'wheat_farm'); put(10, 10, 'farm');
  put(9, 8, 'wheat_farm'); put(9, 9, 'farm'); put(9, 10, 'wheat_farm');
  put(8, 8, 'grand_market'); put(8, 9, 'garden'); put(8, 10, 'school');
  put(7, 8, 'bakery'); put(7, 9, 'restaurant'); put(7, 10, 'forest');
  put(6, 8, 'farm'); put(6, 9, 'wheat_farm'); put(6, 10, 'forest');
  put(11, 10, 'house', 'house'); put(11, 11, 'house', 'house');
  put(10, 11, 'house', 'house'); put(9, 11, 'house', 'house');
  const cubes: Cube[] = s.cubes.map((c) => {
    const owned = c.row >= 6 && c.col >= 5;
    const p = place.get(c.id);
    if (!p) return owned ? { ...c, owner: 'player' as const } : c;
    return {
      ...c, owner: 'player' as const,
      themeId: p[0], secondThemeId: p[1], builtAt: 1, secondBuiltAt: p[1] ? 1 : null,
    };
  });
  const homeCubes = [idAt(10,7),idAt(9,6),idAt(9,7),idAt(8,6),idAt(8,7),idAt(7,6),
    idAt(7,7),idAt(6,6),idAt(6,7),idAt(11,8),idAt(11,9),idAt(11,10),idAt(11,11),
    idAt(10,11),idAt(9,11)];
  const jobs: Array<[number, ThemeId]> = [
    [idAt(10,10),'palace'],[idAt(10,10),'palace'],
    [idAt(10,9),'wheat_farm'],[idAt(10,9),'wheat_farm'],
    [idAt(10,10),'farm'],[idAt(10,10),'farm'],
    [idAt(9,8),'wheat_farm'],[idAt(9,8),'wheat_farm'],
    [idAt(9,9),'farm'],[idAt(9,9),'farm'],
    [idAt(9,10),'wheat_farm'],[idAt(6,8),'farm'],
    [idAt(6,9),'wheat_farm'],[idAt(11,7),'sea'],[idAt(11,7),'sea'],
    [idAt(8,8),'grand_market'],[idAt(8,8),'grand_market'],
    [idAt(10,8),'shop'],[idAt(10,8),'shop'],
    [idAt(7,8),'bakery'],[idAt(7,9),'restaurant'],
    [idAt(7,10),'forest'],[idAt(6,10),'forest'],
    [idAt(10,6),'mosque'],[idAt(8,10),'school'],
    [idAt(11,9),'well'],
  ];
  const ages = [32,29,13,11,64,36,33,16,12,24,41,38,9,7,58,27,25,14,45,30,
    19,22,61,35,28,10,8,49,44,17,26,31,52,23,15,39,34,6,5,47,40,21,18,55,
    37,42,20,26,48,33,12,9,57,29,24,16,44,38,51,30];
  const citizens: Citizen[] = ages.map((age, i) => {
    const base = s.citizens[i % s.citizens.length];
    const job = i < jobs.length ? jobs[i] : null;
    return {
      ...base, id: i + 1, name: `مواطن ${i + 1}`,
      gender: i % 2 === 0 ? 'm' as const : 'f' as const,
      birthMonth: -age * 12, householdId: Math.floor(i / 4) + 1,
      homeCubeId: i >= 54 ? null : homeCubes[i % homeCubes.length],
      spouseId: null,
      parentIds: age < 14 ? [1, 2] as [number, number] : null,
      jobCubeId: job ? job[0] : null, jobThemeId: job ? job[1] : null,
    };
  });
  const camp = { cubeId: idAt(8, 5), residentIds: [55, 56, 57, 58, 59, 60] };
  return { s, cubes, citizens, camp };
}

function runMorning() {
  const { s, cubes, citizens, camp } = buildKingdom60();
  const seaCoords = cubes
    .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c) => cellToWorldCenter(c.row, c.col));
  const mgr = new PeopleAgentsManager(null);
  let clock = 5.5 * 3600;
  const end = 11.5 * 3600;
  const syncNow = () => mgr.sync(cubes, citizens.length, 91,
    computeStaffing(cubes, citizens.length, citizens).staffedSlots,
    seaCoords, camp, citizens, clock, 0, null, 1);
  syncNow();
  mgr.setDriveStateView({ citizens, cubes, warehouse: s.warehouse,
    population: citizens.length, totalMonths: 0, eternalRecord: s.eternalRecord });

  // Raw frame times: FPS 22..37 with an occasional hitch the engine
  // clamps to dt=0.05 (WorldEngine.tick). Clock runs on real time.
  const rawPattern = [1/22, 1/37, 1/27, 1/31, 1/24, 1/35, 1/29, 0.09];
  let step = 0;
  let realT = 0;
  let sinceSync = 0;
  let syncCount = 0;
  let updateMs = 0;
  // sampling every ~0.5 real sec
  let sinceSample = 0;
  const prev = new Map<number, { x: number; z: number; dx: number; dz: number; t: number }>();
  const hist = new Map<number, Array<{ t: number; x: number; z: number }>>();
  let bodiesMax = 0;
  let pairSec = 0, contactSec = 0, stackSec = 0, worstStreak = 0;
  const streak = new Map<string, number>();
  let worstPairInfo='';
  let footprint = 0, water = 0, bodySamples = 0;
  let footprintWorking = 0, waterWorking = 0;
  const footprintByState = new Map<string, number>();
  const waterByState = new Map<string, number>();
  let reversals = 0, reversalBodies = new Set<number>();
  let movingShareSum = 0, movingSamples = 0;
  let walkerShareSum = 0;
  const stateTime = new Map<string, number>();
  let visibleTime = 0;
  // stuck/loop: walker whose net displacement over trailing 6s < 0.25
  // while continuously in a walking state; count episodes + seconds.
  const stuckSince = new Map<number, number>();
  let stuckEpisodes = 0, stuckSeconds = 0;
  const inStuck = new Set<number>();
  // speedBlend resets while walking (sync re-route signature)
  const priv = mgr as unknown as {
    agents: Array<{ id: number; state: string; waypoints: unknown[]; waypointIdx: number;
      speedBlend: number; yieldFactor: number; x: number; z: number }>;
    campAgents: Map<number, { agentId: number; x: number; z: number; sepX?: number; sepZ?: number }>;
    advisorAgent: { x: number; z: number } | null;
  };
  const prevBlend = new Map<number, number>();
  let blendResets = 0;
  let yieldLowTime = 0, walkerTime = 0;
  let statueSamples = 0, statueCounted = 0;
  const hist30 = new Map<number, Array<{ t: number; x: number; z: number }>>();
  const builtCubes = cubes.filter((c) => c.owner === 'player' && (c.themeId || c.secondThemeId));

  while (clock < end) {
    const raw = rawPattern[step % rawPattern.length];
    step++;
    const dt = Math.min(Math.max(raw, 0.001), 0.05);
    realT += raw;
    clock += raw * 24;
    sinceSync += raw;
    if (sinceSync >= 1.0) { sinceSync = 0; syncCount++; syncNow(); }
    mgr.setClockSeconds(clock);
    const t0 = performance.now();
    mgr.update(dt);
    updateMs += performance.now() - t0;

    for (const a of priv.agents) {
      const walking = a.waypointIdx < a.waypoints.length;
      const pb = prevBlend.get(a.id);
      if (walking && pb !== undefined && pb > 0.5 && a.speedBlend < 0.05) blendResets++;
      prevBlend.set(a.id, a.speedBlend);
      if (walking) { walkerTime += raw; if (a.yieldFactor < 0.5) yieldLowTime += raw; }
    }

    sinceSample += raw;
    if (sinceSample < 0.5) continue;
    const sampleDt = sinceSample;
    sinceSample = 0;
    const stateOf = new Map(mgr.getAgentSnapshots().map((sn) => [sn.id, sn.state]));
    const vis = mgr.getRenderedPositions();
    for (const c of priv.campAgents.values())
      vis.push({ id: c.agentId + 100000, x: c.x + (c.sepX ?? 0), z: c.z + (c.sepZ ?? 0) });
    if (priv.advisorAgent) vis.push({ id: 999999, x: priv.advisorAgent.x, z: priv.advisorAgent.z });
    bodiesMax = Math.max(bodiesMax, vis.length);
    const walkingIds = new Set(priv.agents
      .filter((a) => a.waypointIdx < a.waypoints.length).map((a) => a.id));

    let moving = 0, counted = 0;
    for (const p of vis) {
      bodySamples++;
      const st = stateOf.get(p.id) ?? 'camp/advisor';
      stateTime.set(st, (stateTime.get(st) ?? 0) + sampleDt);
      visibleTime += sampleDt;
      // ALL visible bodies count (fix round: excluding WORKING hid
      // offset work points standing in water/inside footprints;
      // field themes are exempted inside the footprint helper).
      if (isPointOverWater(p.x, p.z, seaCoords)) {
        water++;
        waterByState.set(st, (waterByState.get(st) ?? 0) + 1);
        if (st === 'WORKING') waterWorking++;
      }
      if (isPointInsideAnyBuildingFootprint(p.x, p.z, builtCubes, undefined, true)) {
        footprint++;
        footprintByState.set(st, (footprintByState.get(st) ?? 0) + 1);
        if (st === 'WORKING') footprintWorking++;
      }
      const pr = prev.get(p.id);
      if (pr) {
        const dx = p.x - pr.x, dz = p.z - pr.z;
        const speed = Math.hypot(dx, dz) / Math.max(0.001, realT - pr.t);
        counted++;
        if (speed > 0.35) moving++;
        if (Math.hypot(dx, dz) > 0.03 && Math.hypot(pr.dx, pr.dz) > 0.03 &&
            dx * pr.dx + dz * pr.dz < 0) { reversals++; reversalBodies.add(p.id); }
        prev.set(p.id, { x: p.x, z: p.z, dx, dz, t: realT });
      } else prev.set(p.id, { x: p.x, z: p.z, dx: 0, dz: 0, t: realT });

      // trailing-6s displacement for walkers
      let h = hist.get(p.id);
      if (!h) { h = []; hist.set(p.id, h); }
      h.push({ t: realT, x: p.x, z: p.z });
      while (h.length > 2 && h[0].t < realT - 6) h.shift();
      if (walkingIds.has(p.id) && h.length > 8 && realT - h[0].t >= 5.5) {
        const net = Math.hypot(p.x - h[0].x, p.z - h[0].z);
        const path = h.reduce((acc, q, i) => i === 0 ? 0 :
          acc + Math.hypot(q.x - h![i-1].x, q.z - h![i-1].z), 0);
        if (net < 0.25 && path > 0.4) {
          if (!inStuck.has(p.id)) { inStuck.add(p.id); stuckEpisodes++; stuckSince.set(p.id, realT); }
          stuckSeconds += sampleDt;
        } else inStuck.delete(p.id);
      } else inStuck.delete(p.id);
    }
    for (const p of vis) {
      let h = hist30.get(p.id);
      if (!h) { h = []; hist30.set(p.id, h); }
      h.push({ t: realT, x: p.x, z: p.z });
      while (h.length > 2 && h[0].t < realT - 30) h.shift();
      if (h.length > 40 && realT - h[0].t >= 29) {
        statueCounted++;
        const maxDisp = Math.max(...h.map((q) => Math.hypot(q.x - h![0].x, q.z - h![0].z)));
        if (maxDisp < 0.6) statueSamples++;
      }
    }
    if (counted > 0) {
      movingShareSum += moving / counted;
      walkerShareSum += vis.filter((p) => walkingIds.has(p.id)).length / Math.max(1, vis.length);
      movingSamples++;
    }
    const nowPairs = new Set<string>();
    for (let i = 0; i < vis.length; i++) {
      for (let j = i + 1; j < vis.length; j++) {
        const d = Math.hypot(vis[i].x - vis[j].x, vis[i].z - vis[j].z);
        if (d < 0.15) stackSec += sampleDt;
        if (d < 1.0) contactSec += sampleDt;
        if (d < 0.7) {
          pairSec += sampleDt;
          const key = `${vis[i].id}:${vis[j].id}`;
          nowPairs.add(key);
          const n = (streak.get(key) ?? 0) + sampleDt;
          streak.set(key, n);
          if (n > worstStreak) { worstStreak = n; worstPairInfo = `${key} ${stateOf.get(vis[i].id)??'camp'}+${stateOf.get(vis[j].id)??'camp'} d=${d.toFixed(2)} at ${vis[i].x.toFixed(1)},${vis[i].z.toFixed(1)} clock=${(clock/3600).toFixed(2)}h`; }
        }
      }
    }
    for (const k of [...streak.keys()]) if (!nowPairs.has(k)) streak.delete(k);
  }

  const m = {
    bodiesMax, syncCount, realSeconds: realT,
    movingShare: movingShareSum / Math.max(1, movingSamples),
    walkerShare: walkerShareSum / Math.max(1, movingSamples),
    pairSec, contactSec, stackSec, worstStreak,
    footprint, water, bodySamples, footprintWorking, waterWorking,
    footprintByState: [...footprintByState.entries()].sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k}=${v}`).join(' '),
    waterByState: [...waterByState.entries()].sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k}=${v}`).join(' '),
    reversals, reversalBodies: reversalBodies.size,
    stuckEpisodes, stuckSeconds, blendResets,
    yieldLowShare: yieldLowTime / Math.max(1, walkerTime),
    updateMsPerStep: updateMs / step,
    statueShare: statueCounted ? statueSamples / statueCounted : 0,
    worstPairInfo,
    stateMix: [...stateTime.entries()].sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k}=${(100 * v / Math.max(1, visibleTime)).toFixed(1)}%`).join(' '),
  };
  mgr.dispose();
  return m;
}

const m = runMorning();
console.log(`  [motion60 morning 05:30-11:30, sync 1/s] bodiesMax=${m.bodiesMax} syncs=${m.syncCount} realSec=${m.realSeconds.toFixed(0)} movingShare=${(m.movingShare*100).toFixed(1)}% walkerShare=${(m.walkerShare*100).toFixed(1)}% pairSec=${m.pairSec.toFixed(1)} contactSec=${m.contactSec.toFixed(1)} stackSec=${m.stackSec.toFixed(1)} worstStreak=${m.worstStreak.toFixed(1)}s footprint=${m.footprint}/${m.bodySamples} (WORKING ${m.footprintWorking}) water=${m.water} (WORKING ${m.waterWorking}) reversals=${m.reversals} (bodies=${m.reversalBodies}) stuckEpisodes=${m.stuckEpisodes} stuckSec=${m.stuckSeconds.toFixed(1)} blendResets=${m.blendResets} yieldLowShare=${(m.yieldLowShare*100).toFixed(1)}% updateMs=${m.updateMsPerStep.toFixed(3)} statueShare30s=${(m.statueShare*100).toFixed(1)}%`);
console.log(`  [worst pair] ${m.worstPairInfo}`);
console.log(`  [footprint by state] ${m.footprintByState || 'none'} | [water by state] ${m.waterByState || 'none'}`);
console.log(`  [state mix of visible body-time] ${m.stateMix}`);

check('motion60: town visibly alive — actually-moving share >= 38% of visible bodies', m.movingShare >= 0.38, `got ${(m.movingShare*100).toFixed(1)}%`);
check('motion60: statue share (visible body moved <0.6u in trailing 30s) <= 35%', m.statueShare <= 0.35, `got ${(m.statueShare*100).toFixed(1)}%`);
check('motion60: walker share does not collapse (>= 4% street walkers; milling/work motion counted in moving share)', m.walkerShare >= 0.04, `got ${(m.walkerShare*100).toFixed(1)}%`);
check('motion60: exact stacks brush-only (<= 5 pair-seconds)', m.stackSec <= 5, `got ${m.stackSec.toFixed(1)}`);
check('motion60: overlap bounded (<= 120 pair-seconds)', m.pairSec <= 120, `got ${m.pairSec.toFixed(1)}`);
check('motion60: visual contact bounded (<= 400 pair-seconds d<1.0)', m.contactSec <= 400, `got ${m.contactSec.toFixed(1)}`);
check('motion60: no overlapping pair persists >= 8s', m.worstStreak < 8, `got ${m.worstStreak.toFixed(1)}s`);
check('motion60: stuck/loop walker episodes bounded (<= 10)', m.stuckEpisodes <= 10, `got ${m.stuckEpisodes} (${m.stuckSeconds.toFixed(1)}s)`);
check('motion60: collision-jitter reversals bounded (<= 900)', m.reversals <= 900, `got ${m.reversals}`);
// All-state thresholds re-based on pristine above: footprint
// <= 0.25% (~118 samples) is ~1.3x the worst pristine run (90)
// and ~2.3x its median — a justified bound, not fitted to the fix
// (fixed measures 9-11; the pre-fix-round build measured 185-387
// all-state and fails this). Water brush-only: nobody stands in
// the sea; pristine itself violates this in unlucky seeds.
check('motion60: footprint samples bounded, all states (<= 0.25% of body-samples)', m.footprint <= 0.0025 * m.bodySamples, `got ${m.footprint}/${m.bodySamples}`);
check('motion60: water samples brush-only, all states (<= 5)', m.water <= 5, `got ${m.water}`);
check('motion60: visible bodies not hidden (bodiesMax >= 36 of the 37 cap)', m.bodiesMax >= 36, `got ${m.bodiesMax}`);
check('motion60: update phone-cheap at 60 citizens (< 2ms/step)', m.updateMsPerStep < 2, `got ${m.updateMsPerStep.toFixed(3)}`);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail > 0 ? 1 : 0);
