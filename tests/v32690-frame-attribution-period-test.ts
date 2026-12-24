// V3.2690 — frame attribution period truth.
// Team audit (ChatGPT + Gemini, 2026-12-24): V3.2688
// accumulated people CPU, but the tick still paired
// work done AFTER the current RAF stamp with the
// interval that ENDED at that stamp, renderMs was
// wider than renderer.render(), and the recorder
// clamped sim/render independently so sim+render
// could exceed the frame while unattributed read 0.
// Fix measurement only: pending sim/render captured
// at RAF start belong to the ended interval; render
// timing wraps renderer.render() alone; invalid or
// over-frame samples are rejected and counted, never
// clamped; suspension/resume/quality transition
// clear pending work and re-baseline. No quality
// tier table, DPR, shadow, sim, economy or face text.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { FramePacingRecorder }
  from '../src/game/framePacing';
import { createQualityGovernor }
  from '../src/game/qualityGovernor';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2690', num(GAME_VERSION) >= 2690,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32690-frame-attribution-period-test.ts'"));

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('pending sim and render accumulators exist',
  engine.includes('pendingSimMs')
    && engine.includes('pendingRenderMs')
    && !engine.includes('pendingPeopleSimMs'));
const captureAt = engine.indexOf('const capturedSimMs = this.pendingSimMs;');
const peopleAt = engine.indexOf('try { this.stepNeighbourPeopleAt(now); }');
ok('previous period captured before current people work',
  captureAt > 0 && peopleAt > captureAt,
  `capture=${captureAt} people=${peopleAt}`);
ok('captured period recorded against ended interval',
  engine.includes(
    'this.framePacing.record(\n          frameMs, capturedSimMs, capturedRenderMs,'));
ok('current sim work accumulates for next interval',
  (engine.match(/this\.pendingSimMs \+=/g) || []).length >= 3);
ok('render timing wraps renderer.render alone',
  engine.includes('const renderStart = performance.now();\n    let renderMs = 0;')
    && engine.includes('this.renderer.render(this.scene, this.camera);')
    // V3.2693: failed render work never accumulates.
    && engine.includes('if (!renderFailed) this.pendingRenderMs += renderMs;'));
ok('suspension and transition clear pending attribution',
  (engine.match(/this\.clearPendingFrameWork\(\);/g) || []).length >= 3);

// Recorder: valid split sums exactly; over-frame and
// invalid spans are rejected and counted, not clamped.
const rec = new FramePacingRecorder();
for (let i = 0; i < 40; i++)
  rec.record(160, 90, 40, 300, 1000 + i * 160);
let s: any = rec.stats(1000 + 40 * 160);
ok('valid samples recorded', s.frames === 40, `frames=${s.frames}`);
ok('valid split sums to frame',
  Math.abs(s.simAvgMs + s.renderAvgMs
    + s.unattributedAvgMs - s.avgMs) < 0.2,
  JSON.stringify(s));
const overAccepted = (rec as any).record(
  160, 90, 71, 300, 1000 + 41 * 160);
s = rec.stats(1000 + 41 * 160);
ok('over-frame sample rejected, not clamped',
  overAccepted === false && s.frames === 40
    && s.rejectedSamples === 1
    && s.rejectedOverFrameSamples === 1,
  JSON.stringify(s));
const negAccepted = (rec as any).record(
  160, -1, 40, 300, 1000 + 42 * 160);
const nanAccepted = (rec as any).record(
  160, 10, Number.NaN, 300, 1000 + 43 * 160);
s = rec.stats(1000 + 43 * 160);
ok('negative and non-finite spans rejected and counted',
  negAccepted === false && nanAccepted === false
    && s.frames === 40 && s.rejectedSamples === 3,
  JSON.stringify(s));
rec.reset(1000 + 44 * 160);
s = rec.stats(1000 + 44 * 160);
ok('reset clears valid and rejected evidence',
  s.frames === 0 && s.rejectedSamples === 0
    && s.rejectedOverFrameSamples === 0,
  JSON.stringify(s));

// Live culprit naming (Instinct V3.2689): sim
// 1.0-1.2/1.7-2.4, render 4.1-4.2/5.2-6.2,
// unattributed 141.7-144.6/155.8-156.1, gpuP95
// 147.7-151.7 with gpuMeasured=false only because
// 120 samples in 10s is unreachable at ~6fps.
// Severe real GPU timer evidence must classify gpu
// from 30 samples and shed on the severe dwell,
// not wait out the unknown fallback.
const gpuRec = new FramePacingRecorder();
for (let i = 0; i < 40; i++) {
  gpuRec.record(160, 2, 5, 502, 1000 + i * 160);
  gpuRec.recordGpu(150, {
    generation: gpuRec.evidenceGeneration,
    startedAtMs: 1000 + i * 160,
  });
}
const gs: any = gpuRec.stats(1000 + 40 * 160);
ok('severe gpu timer evidence names gpu culprit',
  gs.bottleneck === 'gpu' && gs.gpuSamples === 40
    && gs.gpuP95Ms >= 149 && gs.simP95Ms <= 3
    && gs.renderP95Ms <= 6
    && gs.unattributedP95Ms >= 150,
  JSON.stringify(gs));
ok('full gpuMeasured gate unchanged below 120',
  gs.gpuMeasured === false, JSON.stringify(gs));

// Governor: isolated rejection does not freeze the
// severe fallback, but majority-invalid attribution
// is not evidence for shedding quality.
function feed(sample: any, seconds = 30) {
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  for (let t = 0; t <= seconds * 1000; t += 500)
    gov.feedFrameTime(sample, t);
  return gov.getTier();
}
const base = {
  p95Ms: 166, p99Ms: 180, frames: 40,
  bottleneck: 'unknown' as const, bottleneckConfidence: 0,
  simP95Ms: 10, gpuMeasured: false,
};
ok('isolated rejected sample does not freeze fallback',
  feed({ ...base, rejectedSamples: 1 }) === 2);
ok('majority-invalid attribution never sheds',
  feed({ ...base, rejectedSamples: 40 }) === 1);
ok('severe measured gpu sheds on severe dwell',
  feed({
    ...base, bottleneck: 'gpu' as const,
    bottleneckConfidence: 0.9, gpuMeasured: false,
    gpuSamples: 40,
  }, 3) === 2);
ok('ordinary measured gpu still needs full gate',
  feed({
    ...base, p95Ms: 40, p99Ms: 60,
    bottleneck: 'gpu' as const,
    bottleneckConfidence: 0.9, gpuMeasured: false,
    gpuSamples: 40,
  }) === 1);

const perf = readFileSync('src/components/perf.tsx', 'utf8');
ok('developer line shows rejected and gpu evidence',
  perf.includes('rej ${pacing.rejectedSamples}')
    && perf.includes('gpu ${pacing.gpuP95Ms}/${pacing.gpuSamples}'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32690: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
