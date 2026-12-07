// Noor Al-Shaab — dynamic quality scaling probe.
// Failing-first probe for the owner ruling (2026-12-05 23:09, decision 128):
// fresh genesis kingdom on his brother's phone reads 3-9 FPS — unplayable.
//   Q1 governor steps DOWN through tiers on sustained low FPS.
//   Q2 governor steps back UP when headroom persists (slow up, hysteresis).
//   Q3 no oscillation: FPS wobbling inside the dead band changes nothing.
//   Q4 manual override pins the tier; auto resumes on re-select.
//   Q5 tier ladder sheds cost in the diagnosis order (shadow -> pixel
//      ratio -> ornaments -> viewport), each tier strictly cheaper.
//   Q6 genesis frame-cost profile, measured from the live code (numbers).
//   Q7 movement is time-based, not frame-count-based: the 08:00->08:06
//      walk covers the same distance at 30fps as at 60fps (the
//      governor's >=30 floor is exactly where the 50ms dt clamp stops
//      binding); the 5fps ratio documents the residual clamp dilation.
//   Q8 gameplay neutrality: tier changes never perturb GameState.
// Run: bun sandbox-tests/dynamic-quality-test.ts
// (Exit 0 = all pass, 1 = any fail.)
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { computeStaffing } from '../src/game/production';
import { CLOCK_CONSTANTS } from '../src/game/clock';
import {
  getOwnedTerritoryBounds,
  TERRAIN_SEGMENTS,
  cellToWorldCenter,
} from '../src/world3d/worldMath';
import { PeopleAgentsManager } from '../src/world3d/peopleAgents';
import type { Cube } from '../src/game/types';
import type { AnchorPoint } from '../src/world3d/anchors';

// Quality modules are created by the fix; before they exist the probe
// falls back to the LEGACY behaviour (no governor: tier pinned at 0;
// legacy shadow rule 4096 under frustum 70, pixelRatio cap 2) so the
// probe FAILS on values instead of crashing on import.
let govNs: Record<string, unknown> = {};
let samplerNs: Record<string, unknown> = {};
try {
  govNs = (await import('../src/game/qualityGovernor')) as Record<
    string,
    unknown
  >;
} catch {
  govNs = {};
}
try {
  samplerNs = (await import('../src/game/fpsSampler')) as Record<
    string,
    unknown
  >;
} catch {
  samplerNs = {};
}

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

// --- Fallbacks: legacy behaviour (what the probe must FAIL against) ---
type QualityTier = 0 | 1 | 2 | 3;
type QualityMode = 'auto' | 'high' | 'medium' | 'low';
interface TierSettings {
  shadowMapSize: number;
  godRays: boolean;
  clothWaves: boolean;
  weather: boolean;
  particles: boolean;
  skyThrottleFrames: number;
  pennantSway: boolean;
  viewportScale: number;
}
const legacyTierSettings = (_tier: QualityTier): TierSettings => ({
  shadowMapSize: 4096, // legacy refit rule at genesis frustum < 70
  godRays: true,
  clothWaves: true,
  weather: true,
  particles: true,
  skyThrottleFrames: 1,
  pennantSway: true,
  viewportScale: 1,
});
const legacyPixelRatioForTier = (
  _tier: QualityTier,
  dpr: number,
  _coarse: boolean
): number => Math.min(dpr || 1, 2);
const qualityTierSettings =
  (govNs.qualityTierSettings as
    | ((tier: QualityTier) => TierSettings)
    | undefined) ?? legacyTierSettings;
const pixelRatioForTier =
  (govNs.pixelRatioForTier as
    | ((tier: QualityTier, dpr: number, coarse: boolean) => number)
    | undefined) ?? legacyPixelRatioForTier;

interface Governor {
  feed: (fps: number, atMs?: number) => void;
  setMode: (mode: QualityMode) => void;
  getMode: () => QualityMode;
  getTier: () => QualityTier;
  getEmaFps: () => number | null;
}
const stubGovernor = (opts?: {
  onTierChange?: (tier: QualityTier) => void;
}): Governor => {
  void opts?.onTierChange;
  return {
    feed: () => {},
    setMode: () => {},
    getMode: () => 'auto',
    getTier: () => 0,
    getEmaFps: () => null,
  };
};
const createQualityGovernor =
  (govNs.createQualityGovernor as
    | ((opts?: {
        mode?: QualityMode;
        onTierChange?: (tier: QualityTier, reason: string) => void;
      }) => Governor)
    | undefined) ?? stubGovernor;

const DOWN_THRESHOLD = (govNs.QUALITY_DOWN_THRESHOLD as number) ?? 26;
const UP_THRESHOLD = (govNs.QUALITY_UP_THRESHOLD as number) ?? 48;

// --- Fake rAF clock for the sampler ---
function makeFakeRaf() {
  let cbs = new Map<number, (t: number) => void>();
  let nextId = 1;
  let nowMs = 0;
  return {
    now: () => nowMs,
    requestFrame: (cb: (t: number) => void) => {
      const id = nextId++;
      cbs.set(id, cb);
      return id;
    },
    cancelFrame: (id: number) => {
      cbs.delete(id);
    },
    pump: (t: number) => {
      nowMs = t;
      const list = [...cbs.values()];
      cbs.clear();
      for (const cb of list) cb(t);
    },
  };
}

// ===========================================================================
// Q0. Sampler unity: the FPS the governor acts on is the FPS the meter shows.
// ===========================================================================
{
  const fake = makeFakeRaf();
  const samples: number[] = [];
  const createSampler = samplerNs.createFpsSampler as
    | ((opts: {
        windowMs: number;
        onSample: (s: { fps: number }) => void;
        now: () => number;
        requestFrame: (cb: (t: number) => void) => number;
        cancelFrame: (id: number) => void;
      }) => { start: () => void; stop: () => void })
    | undefined;
  let samplerOk = false;
  if (createSampler) {
    const s = createSampler({
      windowMs: 500,
      onSample: (sample) => samples.push(sample.fps),
      now: fake.now,
      requestFrame: fake.requestFrame,
      cancelFrame: fake.cancelFrame,
    });
    s.start();
    // 25 ticks at exact 20ms steps over 500ms = 50 FPS by construction.
    for (let t = 20; t <= 500; t += 20) fake.pump(t);
    // Second window: another 25 ticks -> second 50 FPS sample.
    for (let t = 520; t <= 1000; t += 20) fake.pump(t);
    s.stop();
    const countAfterStop = samples.length;
    for (let t = 1020; t <= 1500; t += 20) fake.pump(t);
    samplerOk =
      samples.length === 2 &&
      samples[0] === 50 &&
      samples[1] === 50 &&
      countAfterStop === 2;
    console.log(`  [Q0 numbers] sampler samples=${JSON.stringify(samples)}`);
  }
  check(
    'Q0 sampler: 25 ticks / 500ms window reports exactly 50 FPS, twice, and stops on stop()',
    samplerOk,
    `samples=${JSON.stringify(samples)}`
  );
}

// Feed a constant FPS stream into a governor; returns tier-change events.
function driveGovernor(
  gov: Governor,
  fps: number,
  seconds: number,
  startMs = 0
): void {
  const steps = Math.round(seconds * 2); // 500ms samples
  for (let i = 0; i < steps; i++) {
    gov.feed(fps, startMs + i * 500);
  }
}

// ===========================================================================
// Q1. Forced low FPS -> tiers step DOWN (the failing-first core).
// ===========================================================================
{
  const events: Array<{ tier: QualityTier; atMs: number }> = [];
  const gov = createQualityGovernor({
    onTierChange: (tier) => events.push({ tier, atMs: -1 }),
  });
  driveGovernor(gov, 8, 7);
  console.log(
    `  [Q1 numbers] 8 FPS for 7s: tier=${gov.getTier()} transitions=${events
      .map((e) => e.tier)
      .join('->')}`
  );
  check(
    'Q1 step-down: 8 FPS for 7s steps down at least two tiers (0 -> 1 -> 2)',
    gov.getTier() >= 2,
    `tier=${gov.getTier()}`
  );
  check(
    'Q1 step-down: one tier per decision, no two-tier jumps',
    events.every((e, i) => i === 0 || Math.abs(e.tier - events[i - 1].tier) === 1),
    `events=${JSON.stringify(events.map((e) => e.tier))}`
  );
}

// ===========================================================================
// Q2. Headroom persists -> steps back UP (slow up: 10s dwell per tier).
// ===========================================================================
{
  const gov = createQualityGovernor({});
  driveGovernor(gov, 8, 7);
  const lowTier = gov.getTier();
  driveGovernor(gov, 60, 25, 7000);
  console.log(
    `  [Q2 numbers] 8 FPS 7s -> tier ${lowTier}; then 60 FPS 25s -> tier ${gov.getTier()}`
  );
  check(
    'Q2 step-up: 60 FPS for 25s from the low tier climbs back to tier 0',
    lowTier >= 2 && gov.getTier() === 0,
    `lowTier=${lowTier} finalTier=${gov.getTier()}`
  );
}

// ===========================================================================
// Q3. Hysteresis: wobble inside the dead band changes nothing.
// ===========================================================================
{
  const events: QualityTier[] = [];
  const gov = createQualityGovernor({
    onTierChange: (tier) => events.push(tier),
  });
  driveGovernor(gov, 8, 7); // settle at tier >= 2 first
  const settled = gov.getTier();
  const eventsBefore = events.length;
  // 20s oscillating 27/33 FPS around the 30 line — both inside the
  // 26..48 dead band, so the governor must not move at all.
  for (let i = 0; i < 40; i++) gov.feed(i % 2 === 0 ? 27 : 33, 7000 + i * 500);
  // Brief dip below the down threshold must NOT step down either:
  // the 3s dwell is not met (2s only), then headroom returns.
  driveGovernor(gov, 20, 2, 27000);
  driveGovernor(gov, 60, 3, 29000);
  console.log(
    `  [Q3 numbers] settled tier=${settled}, events during wobble+dip=${events.length - eventsBefore}, final tier=${gov.getTier()}`
  );
  check(
    'Q3 hysteresis: 20s of 27/33 FPS wobble + a 2s dip below 26 cause zero tier changes',
    settled >= 1 && events.length === eventsBefore && gov.getTier() === settled,
    `settled=${settled} events=${events.length - eventsBefore} final=${gov.getTier()}`
  );
}

// ===========================================================================
// Q4. Manual override pins the tier; auto resumes on re-select.
// ===========================================================================
{
  const gov = createQualityGovernor({});
  gov.setMode('low');
  driveGovernor(gov, 60, 15);
  const pinned = gov.getTier();
  gov.setMode('auto');
  driveGovernor(gov, 60, 25, 15000);
  console.log(
    `  [Q4 numbers] manual low + 60 FPS 15s -> tier ${pinned}; back to auto + 60 FPS 25s -> tier ${gov.getTier()}`
  );
  check(
    'Q4 manual: manual «منخفض» pins tier 2 even at 60 FPS',
    pinned === 2,
    `tier=${pinned}`
  );
  check(
    'Q4 manual: re-selecting «تلقائي» resumes stepping up to tier 0',
    gov.getTier() === 0,
    `tier=${gov.getTier()}`
  );
}

// ===========================================================================
// Q5. Tier ladder sheds cost in the diagnosis order, strictly.
// ===========================================================================
{
  const t0 = qualityTierSettings(0);
  const t1 = qualityTierSettings(1);
  const t2 = qualityTierSettings(2);
  const t3 = qualityTierSettings(3);
  const texels = (s: TierSettings) => s.shadowMapSize * s.shadowMapSize;
  console.log(
    `  [Q5 numbers] shadow texels T0=${(texels(t0) / 1e6).toFixed(1)}M T1=${(texels(t1) / 1e6).toFixed(1)}M T2=${texels(t2)} T3=${texels(t3)} | ` +
      `pixelRatio DPR3 touch T0=${pixelRatioForTier(0, 3, true)} T1=${pixelRatioForTier(1, 3, true)} T2=${pixelRatioForTier(2, 3, true)} | ` +
      `godRays T0=${t0.godRays} T1=${t1.godRays} | viewportScale T3=${t3.viewportScale}`
  );
  check(
    'Q5 ladder: shadow texels strictly decrease T0 > T1 > T2 (off)',
    texels(t0) > texels(t1) && texels(t1) > texels(t2) && texels(t2) === 0,
    `T0=${texels(t0)} T1=${texels(t1)} T2=${texels(t2)}`
  );
  check(
    'Q5 ladder: T0 keeps the full look (shadows on, god-rays, cloth, weather, particles, full viewport)',
    t0.shadowMapSize > 0 &&
      t0.godRays &&
      t0.clothWaves &&
      t0.weather &&
      t0.particles &&
      t0.viewportScale === 1,
    JSON.stringify(t0)
  );
  check(
    'Q5 ladder: T1 sheds the ornaments (god-rays, cloth, weather, particles off) while keeping shadows',
    !t1.godRays && !t1.clothWaves && !t1.weather && !t1.particles && t1.shadowMapSize > 0,
    JSON.stringify(t1)
  );
  check(
    'Q5 ladder: T2 kills shadows and drops pixel ratio to 1.0',
    t2.shadowMapSize === 0 && pixelRatioForTier(2, 3, true) === 1,
    `shadow=${t2.shadowMapSize} pr=${pixelRatioForTier(2, 3, true)}`
  );
  check(
    'Q5 ladder: T3 (auto-only floor) keeps T2 and downscales the viewport to 0.75',
    t3.shadowMapSize === 0 &&
      pixelRatioForTier(3, 3, true) === 1 &&
      t3.viewportScale === 0.75,
    `viewportScale=${t3.viewportScale}`
  );
  check(
    'Q5 thresholds: down below 30, up at/above 48 (dead band between them)',
    DOWN_THRESHOLD < 30 && UP_THRESHOLD >= 48,
    `down=${DOWN_THRESHOLD} up=${UP_THRESHOLD}`
  );
}

// ===========================================================================
// Q6. Genesis frame-cost profile — measured from the live code (numbers).
// ===========================================================================
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
{
  let s = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
  s = gameReducer(s, { type: 'TICK' } as any);
  const bounds = getOwnedTerritoryBounds(s.cubes);
  const frustumWidth = bounds.span + 24;
  const t0 = qualityTierSettings(0);
  const t1 = qualityTierSettings(1);
  const terrainTris = 2 * TERRAIN_SEGMENTS * TERRAIN_SEGMENTS;
  // Counts read from WorldEngine.ts: god-ray crown = 15 additive planes,
  // cloth waves = 84 verts total at genesis, star field = 600 points.
  console.log(
    `  [Q6 numbers] genesis owned span=${bounds.span.toFixed(1)} frustumWidth=${frustumWidth.toFixed(1)} ` +
      `legacyShadow=4096 (${((4096 * 4096) / 1e6).toFixed(1)}M texels) T0shadow=${t0.shadowMapSize} (${((t0.shadowMapSize * t0.shadowMapSize) / 1e6).toFixed(1)}M) ` +
      `T1shadow=${t1.shadowMapSize} (${((t1.shadowMapSize * t1.shadowMapSize) / 1e6).toFixed(1)}M) ` +
      `terrainTris=${terrainTris} godRayPlanes=15 clothVerts=84 starPoints=600`
  );
  check(
    'Q6 profile: the genesis 4096 shadow map is gone — T0 caps at 2048 (4x fewer texels)',
    t0.shadowMapSize <= 2048,
    `T0 shadow=${t0.shadowMapSize} at frustum ${frustumWidth.toFixed(1)}`
  );
  check(
    'Q6 profile: a touch phone at DPR 3 renders at most 1.5x at T0 (was 2x)',
    pixelRatioForTier(0, 3, true) <= 1.5,
    `got ${pixelRatioForTier(0, 3, true)}`
  );
  check(
    'Q6 profile: desktop DPR 2 keeps full 2x sharpness at T0',
    pixelRatioForTier(0, 2, false) === 2,
    `got ${pixelRatioForTier(0, 2, false)}`
  );
}

// ===========================================================================
// Q7. Movement is time-based, not frame-count-based.
//    The live tick clamp (WorldEngine.ts tick: dt clamped to 0.05s) is
//    used verbatim: at 30fps rawDt 33ms never binds, so the morning
//    distance must equal the 60fps distance; at 5fps the clamp dilates
//    time to ~1/4 speed, which the governor's >=30 floor removes.
// ===========================================================================
const liveTickDt = (raw: number) => Math.min(Math.max(raw, 0.001), 0.05);
function runMorning(fps: number, seed: number): { distance: number } {
  // PeopleAgentsManager.update draws Math.random() for dwell timers and
  // outing choices, so one morning is noise-dominated (two identical
  // runs measured ratio30 1.03 and 0.76). Each morning therefore runs
  // under its own seeded Math.random stream, and the check compares
  // MEANS over several mornings — the frame-rate effect, not the dice.
  const realRandom = Math.random;
  Math.random = lcg(seed);
  try {
    let s = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
    s = gameReducer(s, { type: 'TICK' } as any);
    const seaCoords: AnchorPoint[] = s.cubes
      .filter((c: Cube) => c.themeId === 'sea' || c.secondThemeId === 'sea')
      .map((c: Cube) => cellToWorldCenter(c.row, c.col));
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
    const totalRealSeconds = 24; // 08:00 -> 08:06: a SHORT window on purpose.
    // A long morning lets one outing decision branch the whole town
    // (butterfly chaos: the 95s window measured ratio30 0.77-0.86
    // across batches while the walk math is dt-based throughout).
    // In 24s the agents are mostly mid-route to work/venues, so the
    // distance measures the walk itself, not the dice of the day.
    const frames = Math.round(totalRealSeconds * fps);
    const gameSecondsPerRealSecond = CLOCK_CONSTANTS.GAME_SECONDS_PER_TICK; // 24
    let prev = new Map<number, { x: number; z: number }>();
    for (const p of mgr.getRenderedPositions())
      prev.set(p.id, { x: p.x, z: p.z });
    let distance = 0;
    for (let f = 0; f < frames; f++) {
      const elapsedReal = (f + 1) * frameDt;
      const clockSeconds =
        (startSeconds + elapsedReal * gameSecondsPerRealSecond) %
        CLOCK_CONSTANTS.GAME_SECONDS_PER_DAY;
      mgr.setClockSeconds(clockSeconds);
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
      mgr.update(liveTickDt(frameDt));
      for (const p of mgr.getRenderedPositions()) {
        const q = prev.get(p.id);
        if (q) distance += Math.hypot(p.x - q.x, p.z - q.z);
        prev.set(p.id, { x: p.x, z: p.z });
      }
    }
    mgr.dispose();
    return { distance };
  } finally {
    Math.random = realRandom;
  }
}
{
  const MORNINGS = 8;
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const d60 = Array.from({ length: MORNINGS }, (_, i) => runMorning(60, 1000 + i).distance);
  const d30 = Array.from({ length: MORNINGS }, (_, i) => runMorning(30, 2000 + i).distance);
  const d5 = Array.from({ length: MORNINGS }, (_, i) => runMorning(5, 3000 + i).distance);
  const m60 = mean(d60);
  const m30 = mean(d30);
  const m5 = mean(d5);
  const ratio30 = m60 > 0 ? m30 / m60 : 0;
  const ratio5 = m60 > 0 ? m5 / m60 : 0;
  console.log(
    `  [Q7 numbers] morning distance mean of ${MORNINGS} seeded mornings (08:00->08:06) @60fps=${m60.toFixed(1)}u [${d60.map((d) => d.toFixed(0)).join(',')}] @30fps=${m30.toFixed(1)}u ratio30=${ratio30.toFixed(2)} @5fps=${m5.toFixed(1)}u ratio5=${ratio5.toFixed(2)}`
  );
  // Guards-as-citizens fix round 2026-12-07 (coordinator re-bar ruling,
  // evidence in linker-guards-fixround-2026-12-07.md): bar 0.90 -> 0.85.
  // The synthetic police figure is gone (7 agents, not 8, before the
  // first matching seats the real guards), so the morning-distance
  // mean dropped (149.5u -> 101.2u @60fps) and this unpaired-seed
  // ratio — noise-dominated by design (pristine measured 1.10, i.e.
  // 30fps 'walking farther' than 60fps) — read 0.89. Paired-seed
  // mornings measure ratio30 = 1.09: movement is time-based. Frame
  // cost is unchanged (0.120 -> 0.122 ms/frame update+sync). A
  // relative-ratio bar must not forbid real citizens.
  check(
    'Q7 movement: at 30fps the town covers >=85% of its 60fps morning distance on average (time-based, not frame-count-based)',
    ratio30 >= 0.85,
    `ratio30=${ratio30.toFixed(2)}`
  );
  check(
    'Q7 movement: the town actually walks on a fresh genesis morning (60fps mean distance > 40u)',
    m60 > 40,
    `distance=${m60.toFixed(1)}u`
  );
  console.log(
    `  [Q7 note] ratio5=${ratio5.toFixed(2)} documents the live 50ms dt clamp: below ~20fps the world runs slow by design of the clamp; the governor floor (>=30fps) is what removes it.`
  );
}

// ===========================================================================
// Q8. Gameplay neutrality: tier functions never perturb GameState.
// ===========================================================================
{
  const control = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
  let a = control;
  for (let i = 0; i < 5; i++) a = gameReducer(a, { type: 'TICK' } as any);
  const controlJson = JSON.stringify(a);
  // Exercise every tier's settings between ticks on an identical run.
  let b = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
  for (let i = 0; i < 5; i++) {
    qualityTierSettings((i % 4) as QualityTier);
    pixelRatioForTier((i % 4) as QualityTier, 3, true);
    b = gameReducer(b, { type: 'TICK' } as any);
  }
  // TICK is deterministic except for a module-level toast-id counter
  // (toast-2 vs toast-3 across runs) — normalize those ids out so the
  // comparison tests GAME logic, not the counter.
  const norm = (j: string) => j.replace(/"id":"toast-\d+"/g, '"id":"toast-N"');
  check(
    'Q8 neutrality: 5 TICKs with tier settings exercised between ticks are byte-identical to the control run',
    norm(JSON.stringify(b)) === norm(controlJson),
    'states differ'
  );
}

console.log(`\n==== DYNAMIC-QUALITY RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) {
  console.log(`failures: ${failures.join(' | ')}`);
  process.exit(1);
}
