// V3.2693 — close the proven part of the V3.2690
// attribution HOLD without freezing the governor
// at ~6fps. Independent audit GO: a throwing
// renderer.render() orphaned the begun GPU timer
// query (next beginQuery on TIME_ELAPSED is a
// WebGL error) and paired failed work with the
// next interval as a presented frame; sim failure
// misattributed the same way. Also proven: with
// 30-119 real GPU samples and an unknown verdict,
// gpuMeasured=false let the unknown fallback shed
// although GPU was positively measured. Rejected
// as exaggeration: deleting the severe 30-sample
// exception or zero-rejected/zero-tolerance gates
// (120 in 10s is unreachable below 12fps; the
// 0.05ms tolerance is clock rounding at ~7ms
// sim+render against a ~166ms frame).
// Measurement/governor evidence only: no tier
// table, DPR, shadow, sim, economy or face text.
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

ok('version at least V3.2693', num(GAME_VERSION) >= 2693,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32693-attribution-failure-gate-test.ts'"));

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
// Success ends+queues the GPU query in finally;
// failure ends+discards it — partial failed-render
// GPU time is never queued as valid evidence, and
// TIME_ELAPSED is never left active.
ok('gpu timer settled in render finally',
  engine.includes('if (renderFailed) this.discardGpuTimer(gpuQuery);')
    && engine.includes('else this.endGpuTimer(gpuQuery);'));
ok('discard ends and deletes without queueing',
  /private discardGpuTimer[\s\S]*?gl\.endQuery\(ext\.TIME_ELAPSED_EXT\);[\s\S]*?this\.deleteGpuQuery\(pending\.query\);/.test(engine)
    && !/private discardGpuTimer[\s\S]*?gpuQueries\.push/.test(
      engine.slice(engine.indexOf('private discardGpuTimer'),
        engine.indexOf('private deleteGpuQuery'))));
// Failed sim/render work is not a presented frame:
// pending attribution clears and the next stamp is
// a fresh baseline, never paired with the failure.
ok('render failure clears pending and re-baselines',
  engine.includes('renderFailed = true;')
    && /if \(renderFailed\) \{\s*this\.clearPendingFrameWork\(\);\s*this\.lastFrameStampMs = 0;/s
      .test(engine));
ok('sim failure clears pending and re-baselines',
  engine.includes('simFailed = true;')
    && /if \(simFailed\) \{\s*this\.clearPendingFrameWork\(\);\s*this\.lastFrameStampMs = 0;/s
      .test(engine));
ok('failed render work never accumulates',
  engine.includes('if (!renderFailed) this.pendingRenderMs += renderMs;'));

// Tolerance law retained: exactly frame+0.05 is
// clock rounding, beyond it is invalid.
const rec = new FramePacingRecorder();
ok('frame plus 0.05ms tolerance accepted',
  rec.record(160, 90, 70.05, 300, 1000) === true);
ok('beyond tolerance rejected and counted',
  rec.record(160, 90, 70.06, 300, 1160) === false);
const rs: any = rec.stats(1160);
ok('rejection counted over-frame',
  rs.frames === 1 && rs.rejectedSamples === 1
    && rs.rejectedOverFrameSamples === 1,
  JSON.stringify(rs));

function feed(sample: any, seconds = 3) {
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  for (let t = 0; t <= seconds * 1000; t += 500)
    gov.feedFrameTime(sample, t);
  return gov.getTier();
}
const severeGpu = {
  p95Ms: 166, p99Ms: 180,
  bottleneck: 'gpu' as const, bottleneckConfidence: 0.9,
  simP95Ms: 2, gpuMeasured: false, gpuSamples: 66,
};
ok('severe 30-sample exception retained',
  feed({ ...severeGpu, frames: 30, rejectedSamples: 0 }) === 2);
ok('29 severe samples still decide nothing',
  feed({ ...severeGpu, frames: 29, rejectedSamples: 0 }, 30) === 1);
ok('119 ordinary samples never shed',
  feed({
    ...severeGpu, p95Ms: 40, p99Ms: 60, frames: 119,
    rejectedSamples: 0,
  }, 30) === 1);
ok('120 ordinary samples shed',
  feed({
    ...severeGpu, p95Ms: 40, p99Ms: 60, frames: 120,
    rejectedSamples: 0,
  }) === 2);
ok('majority-invalid attribution never sheds',
  feed({ ...severeGpu, frames: 40, rejectedSamples: 40 }) === 1);
ok('below-majority rejected still sheds severe',
  feed({ ...severeGpu, frames: 40, rejectedSamples: 39 }) === 2);
// Unknown fallback is only for positively
// unmeasured GPU: 30+ real timer samples with an
// unknown verdict means GPU was measured and did
// not dominate — no fallback shed. Below 30 (or
// absent) the fallback still rescues weak phones.
const severeUnknown = {
  p95Ms: 166, p99Ms: 180, frames: 40,
  bottleneck: 'unknown' as const, bottleneckConfidence: 0,
  simP95Ms: 10, gpuMeasured: false,
};
ok('unknown fallback blocked at 40 gpu samples',
  feed({ ...severeUnknown, gpuSamples: 40 }, 30) === 1);
ok('unknown fallback allowed at 29 gpu samples',
  feed({ ...severeUnknown, gpuSamples: 29 }, 30) === 2);
ok('unknown fallback allowed without gpu samples',
  feed({ ...severeUnknown }, 30) === 2);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32693: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
