// Noor Al-Shaab — genesis perf / frozen citizens / dead arrival camp.
// Failing-first probe for the owner fresh-account live report (2026-12-05
// 23:05): new account, genesis kingdom, palace + 2 houses + arrival camp,
// 8 population, clock 08:38, phone FPS 3-9.
//   P1 SLOW ON MOBILE at genesis (baseline cost, not kingdom size):
//      shadow-map size at the genesis frustum, pixel-ratio cap, dt policy.
//   P2 CITIZENS STANDING FROZEN in a fresh genesis morning + the
//      SHARED-ROOT test: movement IS time-based (walk step = speed x
//      dt, phase follows distance, no frame counter) BUT the tick
//      clamps dt to 0.05s, so at 3-9 FPS sim time advances only
//      0.15-0.45s per real second — confirmed in mechanism, refined.
//      The fix is the quality governor raising FPS to the >=30 floor
//      (where rawDt 33ms is under the clamp), NOT raising the clamp.
//      Morning 08:00->08:38 driven twice — 60fps faithful vs 5fps
//      with the live clamp — and the distance covered is compared.
//   P3 THE ARRIVAL CAMP reads static and purposeless: camp residents
//      never move (sync teleports them to fixed spots every second),
//      and no B9 intro card ever introduces the camp.
// Run: bun sandbox-tests/genesis-perf-frozen-camp-test.ts
// (Exit 0 = all pass, 1 = any fail.)
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { CHAIN_INTRO_CARDS } from '../src/game/chains';
import { CLOCK_CONSTANTS } from '../src/game/clock';
import { getOwnedTerritoryBounds } from '../src/world3d/worldMath';
import { TERRAIN_SEGMENTS } from '../src/world3d/worldMath';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import type { Cube } from '../src/game/types';
import type { AnchorPoint } from '../src/world3d/anchors';
import { cellToWorldCenter } from '../src/world3d/worldMath';
// Linker adoption 2026-12-07: P1 (perfBudget shadow/DPR/governor) was
// SUPERSEDED by the dynamic quality governor now live on main
// (src/game/qualityGovernor.ts, T0-T3 + FPS chip) — P1 below now
// asserts that live governor, proving supersession on BOTH trees.
// The genuine remainder (P2 idle sway + P3 camp routines/intro) is
// what this adoption carries; those checks fail on pristine main.
import {
  createQualityGovernor,
  pixelRatioForTier,
  qualityTierSettings,
} from '../src/game/qualityGovernor';
import { readFileSync } from 'node:fs';
const simDtClampSeconds = 0.05;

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

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const seaCoordsOf = (cubes: Cube[]): AnchorPoint[] =>
  cubes
    .filter((c) => c.themeId === 'sea' || c.secondThemeId === 'sea')
    .map((c) => cellToWorldCenter(c.row, c.col));

/** The owner's reproducible case: soak-form genesis, 8 citizens, camp [7]. */
function ownerKingdom() {
  let s = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
  s = gameReducer(s, { type: 'TICK' } as any); // tick 1: camp appears (cube 119, [7])
  return s;
}

// ===========================================================================
// P1. Genesis frame-cost breakdown (numbers, not guesses)
// ===========================================================================
{
  const s = ownerKingdom();
  const bounds = getOwnedTerritoryBounds(s.cubes);
  const frustumWidth = bounds.span + 24;
  const terrainTris = 2 * TERRAIN_SEGMENTS * TERRAIN_SEGMENTS;
  console.log(
    `  [P1 numbers] genesis owned span=${bounds.span.toFixed(1)} frustumWidth=${frustumWidth.toFixed(1)} ` +
      `T0 shadow=${qualityTierSettings(0).shadowMapSize} terrainTris=${terrainTris}`
  );
  check(
    'P1 shadow: live governor T0 shadow map is at most 2048 (was 4096 on the smallest kingdom)',
    qualityTierSettings(0).shadowMapSize <= 2048,
    `T0=${qualityTierSettings(0).shadowMapSize}`
  );
  check(
    'P1 pixelRatio: a touch phone at DPR 3 renders at most 1.5x at T0 (was 2x)',
    pixelRatioForTier(0, 3, true) <= 1.5,
    `got ${pixelRatioForTier(0, 3, true)}`
  );
  check(
    'P1 pixelRatio: desktop DPR 2 keeps full 2x sharpness at T0',
    pixelRatioForTier(0, 2, false) === 2,
    `got ${pixelRatioForTier(0, 2, false)}`
  );
  const engineSrc = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
  check(
    'P1 dt: the 0.05s tick clamp is PRESERVED (stability design — the fix is FPS, not the clamp)',
    /Math\.min\(Math\.max\(rawDt, 0\.001\), 0\.05\)/.test(engineSrc),
    'clamp pattern not found in WorldEngine tick'
  );
  // Sustained 20fps steps down one tier per dwell; floor T3 holds.
  const gov = createQualityGovernor();
  for (let t = 0; t <= 20000; t += 500) gov.feed(20, t);
  check(
    'P1 governor: sustained slow frames step the quality tier down to the floor',
    gov.getTier() === 3,
    `tier=${gov.getTier()}`
  );
  const govMid = createQualityGovernor();
  for (let t = 0; t <= 20000; t += 500) govMid.feed(40, t);
  check(
    'P1 governor: mid-band FPS holds the tier (no flicker at 40fps)',
    govMid.getTier() === 0,
    `tier=${govMid.getTier()}`
  );
  check(
    'P1 governor: tiers shed real cost (shadow 2048->1024->0->0, T3 viewport scale < 1)',
    qualityTierSettings(0).shadowMapSize === 2048 &&
      qualityTierSettings(1).shadowMapSize === 1024 &&
      qualityTierSettings(2).shadowMapSize === 0 &&
      qualityTierSettings(3).shadowMapSize === 0 &&
      qualityTierSettings(3).viewportScale < 1,
    `tiers=${[0,1,2,3].map((t) => qualityTierSettings(t as 0|1|2|3).shadowMapSize).join(',')}`
  );
}

// ===========================================================================
// P2. Fresh genesis morning 08:00 -> 08:38, two pacings.
//    The game clock is real-time (24 game-sec per real second at 1x),
//    so 08:38 is 95 real seconds after boot in BOTH runs. The only
//    difference is the frame rate — if the distance covered collapses
//    at 5fps, movement is frame-tied (shared root with P1).
// ===========================================================================
function runMorning(fps: number): {
  distance: number;
  movedAgents: number;
  statesAt0838: string;
  visibleAt0838: number;
  stationaryShare: number;
} {
  const s = ownerKingdom();
  const seaCoords = seaCoordsOf(s.cubes);
  const mgr = new PeopleAgentsManager(null);
  const startSeconds = 8 * 3600;
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
    seaCoords,
    s.camp,
    s.citizens,
    startSeconds,
    0,
    null,
    1
  );
  const frameDt = 1 / fps;
  const totalRealSeconds = 95; // 08:00 -> 08:38 at 1x
  const frames = Math.round(totalRealSeconds * fps);
  const gameSecondsPerRealSecond = CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK; // 24
  let prev = new Map<number, { x: number; z: number }>();
  for (const p of mgr.getRenderedPositions()) prev.set(p.id, { x: p.x, z: p.z });
  let distance = 0;
  let stationarySamples = 0;
  let totalSamples = 0;
  for (let f = 0; f < frames; f++) {
    const elapsedReal = (f + 1) * frameDt;
    const clockSeconds =
      (startSeconds + elapsedReal * gameSecondsPerRealSecond) %
      CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;
    mgr.setClockSeconds(clockSeconds);
    // The LIVE tick clamp (0.05s, deliberately preserved): this is
    // the diagnosis drive — at 5fps each frame advances only 0.05s
    // of sim against 0.2s of wall-clock.
    const moveDt = Math.min(
      Math.max(frameDt, 0.001),
      simDtClampSeconds
    );
    // Live-faithful: the engine re-syncs on every state change (1s TICK).
    if (f % fps === 0) {
      mgr.sync(
        s.cubes,
        s.population,
        s.satisfaction,
        computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
        seaCoords,
        s.camp,
        s.citizens,
        clockSeconds,
        0,
        null,
        1
      );
    }
    mgr.update(moveDt);
    for (const p of mgr.getRenderedPositions()) {
      const q = prev.get(p.id);
      if (q) distance += Math.hypot(p.x - q.x, p.z - q.z);
      prev.set(p.id, { x: p.x, z: p.z });
    }
    // Stationary share: sample the last 10 real seconds (08:28-08:38).
    if (elapsedReal > totalRealSeconds - 10) {
      for (const snap of mgr.getAgentSnapshots()) {
        totalSamples++;
        if (
          snap.state === 'ON_BREAK' ||
          snap.state === 'AT_HOME' ||
          snap.state === 'WAITING' ||
          snap.state === 'PLAYING'
        ) {
          stationarySamples++;
        }
      }
    }
  }
  const movedAgents = [...prev.values()].length;
  const snaps = mgr.getAgentSnapshots();
  const statesAt0838 = snaps.map((a) => `${a.id}:${a.state}`).join(',');
  const visibleAt0838 = snaps.filter((a) => a.visible).length;
  mgr.dispose();
  return {
    distance,
    movedAgents,
    statesAt0838,
    visibleAt0838,
    stationaryShare: totalSamples > 0 ? stationarySamples / totalSamples : 1,
  };
}

const morning60 = runMorning(60);
const morning5 = runMorning(5);
const ratio = morning60.distance > 0 ? morning5.distance / morning60.distance : 0;
console.log(
  `  [P2 numbers] 08:00->08:38 distance @60fps=${morning60.distance.toFixed(1)}u ` +
    `@5fps=${morning5.distance.toFixed(1)}u ratio=${ratio.toFixed(2)} ` +
    `states@08:38[60fps]=${morning60.statesAt0838} visible=${morning60.visibleAt0838}/8 ` +
    `states@08:38[5fps]=${morning5.statesAt0838} ` +
    `stationaryShare(last 10s)=${(morning60.stationaryShare * 100).toFixed(0)}%`
);
// DIAGNOSIS check (not a fix check): the mechanism reproduces —
// at 5fps the town covers well under its 60fps distance because
// the 0.05s clamp admits only 0.25s of sim per real second. The
// FIX is the governor (P1): at >=30 FPS rawDt is under the clamp
// and this ratio returns to ~1 by construction.
check(
  'P2 shared-root: the clamp mechanism reproduces (5fps covers <80% of the 60fps morning distance)',
  ratio < 0.8,
  `ratio=${ratio.toFixed(2)}`
);
check(
  'P2 morning: the town actually walks on a fresh genesis morning (60fps distance > 40u)',
  morning60.distance > 40,
  `distance=${morning60.distance.toFixed(1)}u`
);
check(
  'P2 morning: at 08:38 at least one citizen is visibly walking, not all dwelling',
  !morning60.statesAt0838.split(',').every((t) => /ON_BREAK|AT_HOME|WAITING|PLAYING/.test(t)) ||
    morning60.stationaryShare < 1,
  `states=${morning60.statesAt0838}`
);

// Idle sway: a dweller must breathe, not stand as a statue.
{
  const s = ownerKingdom();
  const seaCoords = seaCoordsOf(s.cubes);
  const mgr = new PeopleAgentsManager(null);
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
    seaCoords,
    s.camp,
    s.citizens,
    18.5 * 3600,
    0,
    null,
    1
  );
  // Walk 60s so someone reaches a break dwell, then sample torso sway.
  for (let i = 0; i < 600; i++) mgr.update(0.1);
  const hasVisual =
    typeof (mgr as unknown as Record<string, unknown>).getAgentVisualState ===
    'function';
  let swaySeen = false;
  let detail = 'getAgentVisualState missing';
  if (hasVisual) {
    const snaps = mgr.getAgentSnapshots();
    const dwellers = snaps.filter(
      (a) => a.visible && (a.state === 'ON_BREAK' || a.state === 'PLAYING')
    );
    let maxSway = 0;
    for (const d of dwellers) {
      for (let i = 0; i < 50; i++) {
        mgr.update(0.1);
        const v = mgr.getAgentVisualState(d.id);
        if (v) maxSway = Math.max(maxSway, Math.abs(v.idleSway));
      }
    }
    swaySeen = maxSway > 0.005;
    detail = `dwellers=${dwellers.length} maxSway=${maxSway.toFixed(4)}`;
  }
  console.log(`  [P2 idle] ${detail}`);
  check('P2 idle: a dwelling citizen visibly breathes (torso sway > 0)', swaySeen, detail);
  mgr.dispose();
}

// ===========================================================================
// P3. The arrival camp: residents must come and go; the camp must be
//     introduced (B9) on first appearance.
// ===========================================================================
{
  const s = ownerKingdom();
  const seaCoords = seaCoordsOf(s.cubes);
  const mgr = new PeopleAgentsManager(null);
  mgr.sync(
    s.cubes,
    s.population,
    s.satisfaction,
    computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
    seaCoords,
    s.camp,
    s.citizens,
    8 * 3600,
    0,
    null,
    1
  );
  const hasCampPos =
    typeof (mgr as unknown as Record<string, unknown>).getCampAgentPositions ===
    'function';
  let campDistance = 0;
  let campModes = new Set<string>();
  let campDetail = 'getCampAgentPositions missing';
  if (hasCampPos) {
    let prev = new Map<number, { x: number; z: number }>();
    for (const p of mgr.getCampAgentPositions())
      prev.set(p.citizenId, { x: p.x, z: p.z });
    // 2 real minutes of camp life (48 game-minutes at 1x), live-faithful
    // re-sync each second. Initial dwells run 8-30s and strolls dwell
    // 20-50s, so the window must exceed one full dwell + one trip.
    for (let f = 0; f < 7200; f++) {
      if (f % 60 === 0) {
        mgr.sync(
          s.cubes,
          s.population,
          s.satisfaction,
          computeStaffing(s.cubes, s.population, s.citizens).staffedSlots,
          seaCoords,
          s.camp,
          s.citizens,
          8 * 3600 + (f / 60) * 24,
          0,
          null,
          1
        );
      }
      mgr.update(1 / 60);
      for (const p of mgr.getCampAgentPositions()) {
        const q = prev.get(p.citizenId);
        if (q) campDistance += Math.hypot(p.x - q.x, p.z - q.z);
        prev.set(p.citizenId, { x: p.x, z: p.z });
        campModes.add(p.mode);
      }
    }
    campDetail = `distance=${campDistance.toFixed(1)}u modes=${[...campModes].join(',')}`;
  }
  console.log(`  [P3 numbers] camp residents in 2 real minutes: ${campDetail}`);
  check(
    'P3 camp: camp residents visibly move (distance > 5u in 2 real minutes, not teleported statues)',
    campDistance > 5,
    campDetail
  );
  check(
    'P3 camp: camp residents come and go (a stroll mode beyond CAMPING exists)',
    campModes.has('STROLLING') || campModes.has('CAMPING_AWAY') || campModes.size > 1,
    campDetail
  );
  const card = CHAIN_INTRO_CARDS.find((c) => c.id === 'arrival_camp');
  check(
    'P3 B9: an advisor intro card introduces the arrival camp on first appearance',
    !!card && card.titleAr.length > 0 && card.benefitAr.length > 0,
    card ? 'card present' : 'no arrival_camp card in CHAIN_INTRO_CARDS'
  );
  // Regression guard for the refactor: granting the camp resident a
  // house must still walk him out of the camp to his new door.
  // (On the pre-fix tree the camp accessor is missing, so this
  // check fails as "unobservable" instead of crashing the probe.)
  {
    let walkedOut = false;
    let guardDetail = 'getCampAgentPositions missing';
    if (hasCampPos) {
      const housed = {
        ...s,
        citizens: s.citizens.map((c) =>
          c.id === 7 ? { ...c, homeCubeId: 131, inCamp: false } : c
        ),
        camp: { cubeId: 119, residentIds: [] as number[] },
      };
      for (let f = 0; f < 3600; f++) {
        mgr.sync(
          housed.cubes,
          housed.population,
          housed.satisfaction,
          computeStaffing(housed.cubes, housed.population, housed.citizens)
            .staffedSlots,
          seaCoords,
          housed.camp,
          housed.citizens,
          9 * 3600,
          0,
          null,
          1
        );
        mgr.update(1 / 60);
        if (mgr.getCampAgentPositions().length === 0) {
          walkedOut = true;
          break;
        }
      }
      guardDetail = walkedOut ? 'left the camp' : 'still camping after 60s';
    }
    check(
      'P3 camp: a housed resident still walks out of the camp to his new house (refactor guard)',
      walkedOut,
      guardDetail
    );
  }
  mgr.dispose();
}

console.log(`\n==== GENESIS-PERF-FROZEN-CAMP RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log(`failures: ${failures.join(' | ')}`);
  process.exit(1);
}
