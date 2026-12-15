// Triple-agreement merge gate (بيرو + Gemini + ChatGPT, 2026-12-09):
// fixed ring + histogram (no sort), recent valid samples only,
// regroup after transition, bottleneck classification with
// confidence (no downgrade by guessing / CPU / unknown), 120-sample
// gate, no FPS-only fallback, bounded fair 1.5ms secondary queue
// (no drop, no unbounded accumulation), safe quality transition.
import { readFileSync } from 'node:fs';
import {
  FramePacingRecorder,
  classifyBottleneckDetailed,
  FRAME_PACING_MIN_SAMPLES,
} from '../src/game/framePacing';
import {
  createQualityGovernor,
  pixelRatioForTier,
  qualityTierSettings,
  type QualityTier,
} from '../src/game/qualityGovernor';
import {
  SecondaryWorkScheduler,
  SECONDARY_WORK_BUDGET_MS,
  SECONDARY_WORK_MAX_PENDING,
} from '../src/game/secondaryWork';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
};

// --- Measurement: fixed ring, histogram, no sort, low GC ---
const pacingSrc = readFileSync('src/game/framePacing.ts', 'utf8');
check('fixed Float64Array ring', pacingSrc.includes('new Float64Array(CAP)'));
check('no sort in measurement', !pacingSrc.includes('.sort('));
check('no sample-array allocation in stats', !pacingSrc.includes('Array.from'));
{
  const r = new FramePacingRecorder();
  for (let i = 0; i < 100000; i++) r.record(16.7, 4, 6, 551, i * 16.7);
  const s = r.stats(100000 * 16.7);
  check('stress: ring stays bounded at 240', s.frames === 240, `frames=${s.frames}`);
  check('stress: percentiles sane', s.p95Ms >= 16 && s.p95Ms <= 17.5, `p95=${s.p95Ms}`);
}
{
  // Recency: stale samples expire; only recent valid evidence counts.
  const r = new FramePacingRecorder();
  for (let i = 0; i < 200; i++) r.record(50, 5, 5, 551, i * 50);
  check('gate ready with 200 recent samples', r.stats(200 * 50).sampleGateReady);
  const stale = r.stats(200 * 50 + 20000);
  check('stale samples expire out of the gate',
    stale.frames === 0 && !stale.sampleGateReady, `frames=${stale.frames}`);
  // Regroup after transition: reset earns the gate again from zero.
  for (let i = 0; i < 200; i++) r.record(50, 5, 5, 551, 30000 + i * 50);
  r.reset();
  const regrouped = r.stats(40000);
  check('reset regroups from zero after transition',
    regrouped.frames === 0 && regrouped.bottleneck === 'unknown');
  for (let i = 0; i < FRAME_PACING_MIN_SAMPLES - 1; i++) {
    r.record(50, 5, 5, 551, 40000 + i * 50);
  }
  check('119 post-transition samples: gate not ready',
    !r.stats(40000 + 119 * 50).sampleGateReady);
  r.record(50, 5, 5, 551, 40000 + 119 * 50);
  check('120 post-transition samples: gate ready',
    r.stats(40000 + 120 * 50).sampleGateReady);
}

// --- Classification: every cause + unknown, with confidence ---
const cls = (frames: number, sim: number, render: number, unattr: number,
  gpu?: number, gpuSamples = 240) =>
  classifyBottleneckDetailed({
    frames, p95Ms: 50, simP95Ms: sim, renderP95Ms: render,
    unattributedP95Ms: unattr, gpuP95Ms: gpu, gpuSamples,
  });
check('cpu bottleneck classified', cls(240, 40, 3, 5).kind === 'cpu');
// ChatGPT objection: render submission + unattributed are NOT GPU.
check('render+unattributed alone never classify gpu',
  cls(240, 3, 10, 35).kind === 'unknown');
check('render+unattributed alone never classify mixed',
  cls(240, 27, 15, 15).kind === 'cpu');
check('gpu classified only from real GPU timer samples',
  cls(240, 3, 10, 35, 40).kind === 'gpu');
check('mixed classified from sim + measured gpu',
  cls(240, 27, 15, 15, 27).kind === 'mixed');
check('gpu below 120 gpu samples stays unknown',
  cls(240, 3, 10, 35, 40, 119).kind === 'unknown');
check('unknown when nothing dominates', cls(240, 10, 5, 5).kind === 'unknown');
check('unknown below 120 samples', cls(119, 3, 10, 35, 40).kind === 'unknown');
check('confidence high for clear measured gpu', cls(240, 3, 10, 35, 40).confidence >= 0.6);
check('confidence low for unknown', cls(240, 10, 5, 5).confidence < 0.6);
{
  // Percentiles exact above 100ms (no overflow bucket).
  const r = new FramePacingRecorder();
  for (let i = 0; i < 240; i++) r.record(i < 228 ? 16.7 : 250.4, 4, 6, 551, i * 300);
  const st = r.stats(240 * 300);
  check('p99 exact above 100ms', st.p99Ms === 250.4, `p99=${st.p99Ms}`);
  check('gpu unmeasured by default',
    st.gpuSamples === 0 && !st.gpuMeasured && st.bottleneck !== 'gpu');
  for (let i = 0; i < 240; i++) {
    r.recordGpu(40, {
      generation: r.evidenceGeneration, startedAtMs: 240 * 300 - 240 + i,
    });
  }
  const st2 = r.stats(240 * 300);
  check('gpu samples measured separately',
    st2.gpuMeasured && st2.gpuP95Ms === 40);
  r.recordQualityTransition(2.5, 18.2);
  const st3 = r.stats(240 * 300);
  check('transition cost recorded',
    st3.qualityTransitionCount === 1 &&
    st3.qualityTransitionApplyMs === 2.5 &&
    st3.qualityTransitionFirstRenderMs === 18.2);
}

// --- Governor: no downgrade by guessing ---
const pressure = (bottleneck: 'gpu' | 'cpu' | 'mixed' | 'unknown',
  confidence: number, frames = 240) => ({
  p95Ms: 40, p99Ms: 60, frames, bottleneck, bottleneckConfidence: confidence,
});
for (const [name, sample] of [
  ['cpu pressure never sheds quality', pressure('cpu', 0.95)],
  ['unknown pressure never sheds quality', pressure('unknown', 0.25)],
  ['low-confidence gpu never sheds quality', pressure('gpu', 0.4)],
  ['mixed low-confidence never sheds quality', pressure('mixed', 0.5)],
  ['fewer than 120 samples decides nothing', pressure('gpu', 0.95, 119)],
] as const) {
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 0 });
  for (let t = 0; t <= 20000; t += 500) gov.feedFrameTime(sample, t);
  check(name, gov.getTier() === 0, `tier=${gov.getTier()}`);
}
{
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 0 });
  for (let t = 0; t <= 20000; t += 500) gov.feed(10, t);
  check('FPS-only feed is a no-op (no fallback)', gov.getTier() === 0);
}
{
  // Confident mixed sheds one tier, then headroom earns it back.
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 0 });
  for (let t = 0; t <= 3000; t += 500) gov.feedFrameTime(pressure('mixed', 0.8), t);
  check('confident mixed pressure sheds one tier', gov.getTier() === 1);
  const headroom = {
    p95Ms: 16, p99Ms: 25, frames: 240,
    bottleneck: 'unknown' as const, bottleneckConfidence: 0.25,
  };
  for (let t = 3500; t <= 30000; t += 500) gov.feedFrameTime(headroom, t);
  check('sustained headroom returns quality up', gov.getTier() === 0);
}
{
  // Repeated switching evidence never oscillates.
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  let changes = 0;
  const gov2 = createQualityGovernor({
    mode: 'auto', initialTier: 1, onTierChange: () => { changes++; },
  });
  void gov;
  for (let t = 0; t <= 60000; t += 250) {
    gov2.feedFrameTime(
      Math.floor(t / 1000) % 2 === 0
        ? pressure('gpu', 0.9)
        : { p95Ms: 16, p99Ms: 25, frames: 240, bottleneck: 'unknown' as const, bottleneckConfidence: 0.25 },
      t
    );
  }
  check('alternating pressure/headroom does not oscillate', changes <= 1,
    `changes=${changes} tier=${gov2.getTier()}`);
}

// --- Secondary queue: 1.5ms, bounded, fair, no drop ---
check('budget is 1.5ms', SECONDARY_WORK_BUDGET_MS === 1.5);
{
  let clock = 0;
  const sched = new SecondaryWorkScheduler(1.5, 512, () => clock);
  const order: string[] = [];
  const task = (name: string) => () => { order.push(name); clock += 1; };
  sched.enqueue('a:1', task('a1'));
  sched.enqueue('a:2', task('a2'));
  sched.enqueue('a:3', task('a3'));
  sched.enqueue('b:1', task('b1'));
  sched.runSlice();
  check('fair slice rotates groups', order.join(',') === 'a1,b1', order.join(','));
  check('remaining work kept, not dropped', sched.stats().pending === 2);
  sched.runSlice(); sched.runSlice();
  check('all accepted work eventually runs',
    order.length === 4 && sched.stats().completed === 4, order.join(','));
}
{
  // Coalescing bounds accumulation; full queue = backpressure.
  const sched = new SecondaryWorkScheduler(1.5, 4, () => 0);
  let runs = 0;
  for (let i = 0; i < 10000; i++) sched.enqueue('visual:shimmer', () => { runs++; });
  check('coalescing bounds pending to one per key', sched.stats().pending === 1);
  sched.runSlice();
  check('coalesced task runs once (latest wins)', runs === 1);
  for (let i = 0; i < 4; i++) check(`enqueue ${i} accepted`, sched.enqueue(`k:${i}`, () => {}));
  check('full queue rejects with backpressure, no silent drop',
    sched.enqueue('k:overflow', () => {}) === false &&
    sched.stats().rejectedFull === 1 &&
    sched.stats().pending === 4);
  check('queue cap is bounded', SECONDARY_WORK_MAX_PENDING === 512);
}
{
  // Stress: 5000 unique tasks all complete across slices, none lost.
  let clock = 0;
  const sched = new SecondaryWorkScheduler(1.5, 8192, () => clock);
  let done = 0;
  for (let i = 0; i < 5000; i++) {
    sched.enqueue(`g${i % 7}:${i}`, () => { done++; clock += 0.5; });
  }
  let slices = 0;
  while (sched.stats().pending > 0 && slices < 10000) { sched.runSlice(); slices++; }
  check('stress: every accepted task completes', done === 5000, `done=${done}`);
  check('stress: pending drains to zero', sched.stats().pending === 0);
}

// --- Visual boundaries + safe transition ---
for (const tier of [0, 1, 2] as QualityTier[]) {
  const s = qualityTierSettings(tier);
  check(`tier ${tier}: shadows always exist`, s.shadowMapSize > 0);
  check(`tier ${tier}: viewport never shrinks`, s.viewportScale === 1);
  if (tier < 2) {
    check(`tier ${tier}: ornaments kept`,
      s.godRays && s.clothWaves && s.weather && s.particles && s.pennantSway);
  } else {
    check('tier 2: expensive ornaments really stop',
      !s.godRays && !s.clothWaves && !s.weather && !s.particles && !s.pennantSway);
  }
}
check('DPR 100/95/90 of baseline',
  Math.abs(pixelRatioForTier(0, 2.75, true) - 1.5) < 1e-9 &&
  Math.abs(pixelRatioForTier(1, 2.75, true) - 1.425) < 1e-9 &&
  Math.abs(pixelRatioForTier(2, 2.75, true) - 1.35) < 1e-9);
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const applyBody = engine.slice(
  engine.indexOf('public applyQualityTier'),
  engine.indexOf('private applyCitizenShadowTier')
);
check('same-tier transition is a no-op',
  applyBody.includes('qualityAppliedOnce') && applyBody.includes('return;'));
check('transition regroups pacing evidence',
  applyBody.includes('this.framePacing.reset(transitionStart)'));
check('transition rebuilds nothing / loads nothing heavy',
  !applyBody.includes('createBuildingVisual') &&
  !applyBody.includes('TextureLoader') &&
  !applyBody.includes('buildingsMap.clear'));
check('secondary publish runs through bounded scheduler',
  engine.includes("secondaryWork.enqueue('diagnostics:frame-pacing'") &&
  engine.includes('secondaryWork.runSlice()'));
check('caller honours backpressure (retry, not drop)',
  engine.includes('pacingPublishRetryAt') &&
  engine.includes('if (!accepted)'));
check('real GPU timer query wired, disjoint-guarded',
  engine.includes('EXT_disjoint_timer_query_webgl2') &&
  engine.includes('GPU_DISJOINT_EXT') &&
  engine.includes('recordGpu'));
check('transition cost measured in engine',
  engine.includes('pendingTransitionApplyMs') &&
  engine.includes('recordQualityTransition'));
check('engine records rAF timestamp for recency',
  engine.includes('this.renderer.info.render.calls, frameStampMs'));


// --- Stale GPU evidence isolation (ChatGPT remaining objection) ---
{
  const r = new FramePacingRecorder();
  const genBefore = r.evidenceGeneration;
  for (let i = 0; i < 240; i++) {
    r.recordGpu(40, { generation: genBefore, startedAtMs: 1000 + i });
  }
  check('current-generation gpu samples count',
    r.stats(2000).gpuSamples === 240);
  // Quality transition at t=5000: queries begun before it resolve late.
  r.reset(5000);
  check('reset bumps evidence generation',
    r.evidenceGeneration === genBefore + 1);
  let acceptedStale = 0;
  for (let i = 0; i < 240; i++) {
    if (r.recordGpu(40, { generation: genBefore, startedAtMs: 1000 + i, atMs: 6000 })) acceptedStale++;
  }
  check('pre-reset generation results rejected on arrival',
    acceptedStale === 0 && r.stats(6000).gpuSamples === 0 &&
    !r.stats(6000).gpuMeasured);
  check('started-before-reset rejected even with new generation',
    r.recordGpu(40, {
      generation: r.evidenceGeneration, startedAtMs: 4999, atMs: 6000,
    }) === false && r.stats(6000).gpuSamples === 0);
  // Fresh post-transition evidence earns the gate again from zero.
  for (let i = 0; i < 119; i++) {
    r.recordGpu(40, {
      generation: r.evidenceGeneration, startedAtMs: 5000 + i, atMs: 6000,
    });
  }
  check('119 fresh gpu samples still below gate',
    r.stats(6000).gpuSamples === 119 && !r.stats(6000).gpuMeasured);
  r.recordGpu(40, {
    generation: r.evidenceGeneration, startedAtMs: 5200, atMs: 6000,
  });
  check('120th fresh gpu sample opens gate',
    r.stats(6000).gpuMeasured && r.stats(6000).gpuP95Ms === 40);
  // Same 10s recency window as frame samples.
  check('gpu samples expire after 10s window',
    r.stats(5200 + 10001).gpuSamples === 0 &&
    !r.stats(5200 + 10001).gpuMeasured);
}
// --- recordGpu rejects missing / non-finite temporal proof ---
{
  const r = new FramePacingRecorder();
  const gen = r.evidenceGeneration;
  const bad = (ms: unknown, opts: unknown) =>
    (r.recordGpu as (a: unknown, b: unknown) => boolean)(ms, opts);
  check('recordGpu rejects missing opts / generation / startedAtMs',
    bad(40, undefined) === false &&
    bad(40, null) === false &&
    bad(40, {}) === false &&
    bad(40, { startedAtMs: 1000 }) === false &&
    bad(40, { generation: gen }) === false &&
    r.stats(2000).gpuSamples === 0);
  check('recordGpu rejects NaN ms / generation / startedAtMs',
    bad(Number.NaN, { generation: gen, startedAtMs: 1000 }) === false &&
    bad(40, { generation: Number.NaN, startedAtMs: 1000 }) === false &&
    bad(40, { generation: gen, startedAtMs: Number.NaN }) === false &&
    r.stats(2000).gpuSamples === 0);
  check('recordGpu rejects Infinity ms / generation / startedAtMs',
    bad(Number.POSITIVE_INFINITY, { generation: gen, startedAtMs: 1000 }) === false &&
    bad(40, { generation: Number.POSITIVE_INFINITY, startedAtMs: 1000 }) === false &&
    bad(40, { generation: gen, startedAtMs: Number.POSITIVE_INFINITY }) === false &&
    r.stats(2000).gpuSamples === 0);
  check('recordGpu rejects -Infinity and keeps gate closed',
    bad(Number.NEGATIVE_INFINITY, { generation: gen, startedAtMs: 1000 }) === false &&
    bad(40, { generation: Number.NEGATIVE_INFINITY, startedAtMs: 1000 }) === false &&
    bad(40, { generation: gen, startedAtMs: Number.NEGATIVE_INFINITY }) === false &&
    r.stats(2000).gpuSamples === 0 && !r.stats(2000).gpuMeasured);
}
check('gpu query captures generation + start at begin',
  engine.includes('generation: this.framePacing.evidenceGeneration') &&
  engine.includes('startedAtMs: performance.now()') &&
  engine.includes('generation: pending.generation'));
check('pending gpu queries released on dispose + context loss',
  (engine.match(/this\.releaseGpuQueries\(\)/g) ?? []).length >= 3 &&
  engine.includes('deleteQuery'));

console.log(`perf-merge: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
