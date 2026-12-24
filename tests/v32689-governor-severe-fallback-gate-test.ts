// V3.2689 — governor severe fallback reachable at
// low FPS. Instinct live V3.2685: FPS 6.50-6.58,
// p95 ~166-170ms. The 120-sample gate inside the
// 10s recency window needs >=12fps, so at 6.5fps
// (max ~66 samples) the governor could NEVER step
// down — not even via the unknown-bottleneck
// fallback built for exactly this case, because
// that branch sat behind the 120 gate. Fix: the
// severe unknown fallback (severe p95/p99, unknown,
// GPU unmeasured, sim share <0.3, 10s dwell) may
// run on >=30 samples; every other decision still
// needs the full 120. No tier table, DPR, shadow,
// sim or player-face change.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
import { FramePacingRecorder }
  from '../src/game/framePacing';
import { createQualityGovernor }
  from '../src/game/qualityGovernor';
import * as qg from '../src/game/qualityGovernor';
const QUALITY_SEVERE_FALLBACK_MIN_SAMPLES =
  (qg as any).QUALITY_SEVERE_FALLBACK_MIN_SAMPLES;

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2689', num(GAME_VERSION) >= 2689,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32689-governor-severe-fallback-gate-test.ts'"));
ok('severe fallback min samples is 30',
  QUALITY_SEVERE_FALLBACK_MIN_SAMPLES === 30,
  String(QUALITY_SEVERE_FALLBACK_MIN_SAMPLES));

// Integration: real recorder at ~6.5fps (154ms
// frames, light sim) feeding the governor every
// 500ms of simulated time, as App does.
function runRecorder(simMs: number, seconds: number) {
  const rec = new FramePacingRecorder();
  const gov = createQualityGovernor({ mode: 'auto', initialTier: 1 });
  let maxFrames = 0;
  let droppedAt: number | null = null;
  let nextFrameAt = 154;
  for (let t = 500; t <= seconds * 1000; t += 500) {
    while (nextFrameAt <= t) {
      rec.record(154, simMs, 20, 300, nextFrameAt);
      nextFrameAt += 154;
    }
    const s = rec.stats(t);
    if (s.frames > maxFrames) maxFrames = s.frames;
    gov.feedFrameTime(s, t);
    if (droppedAt === null && gov.getTier() === 2) droppedAt = t;
  }
  return { gov, maxFrames, droppedAt };
}

const severe = runRecorder(10, 30);
ok('recorder never reaches 120 samples at 6.5fps',
  severe.maxFrames < 120 && severe.maxFrames >= 30,
  `maxFrames=${severe.maxFrames}`);
ok('severe unknown fallback steps down one tier',
  severe.gov.getTier() === 2,
  `tier=${severe.gov.getTier()}`);
ok('no step down before 30 samples + 10s dwell',
  severe.droppedAt !== null && severe.droppedAt >= 14000,
  `droppedAt=${severe.droppedAt}`);

const cpuHeavy = runRecorder(60, 30);
ok('sim-dominant severe never sheds quality',
  cpuHeavy.gov.getTier() === 1,
  `tier=${cpuHeavy.gov.getTier()}`);

// Direct-sample negatives on the fallback path.
function feed(sample: any, seconds = 30, tier: 0 | 1 | 2 = 1,
  mode: 'auto' | 'medium' = 'auto') {
  const gov = createQualityGovernor({ mode, initialTier: tier });
  for (let t = 0; t <= seconds * 1000; t += 500)
    gov.feedFrameTime(sample, t);
  return gov.getTier();
}
const base = {
  p95Ms: 166, p99Ms: 180, frames: 66,
  bottleneck: 'unknown' as const, bottleneckConfidence: 0,
  simP95Ms: 10, gpuMeasured: false,
};
ok('direct severe unknown 66 samples steps down',
  feed(base) === 2);
ok('ordinary pressure at 66 samples does not step down',
  feed({ ...base, p95Ms: 40, p99Ms: 60 }) === 1);
ok('measured-GPU unknown does not use fallback',
  feed({ ...base, gpuMeasured: true }) === 1);
ok('fewer than 30 samples never steps down',
  feed({ ...base, frames: 29 }) === 1);
ok('manual mode never moves',
  feed(base, 30, 1, 'medium') === 1);
ok('step up still requires the full 120 samples',
  feed({
    p95Ms: 16, p99Ms: 25, frames: 66,
    bottleneck: 'unknown' as const, bottleneckConfidence: 0,
    simP95Ms: 5, gpuMeasured: false,
  }, 30, 2) === 2);
// V3.2690: severe measured-GPU sheds on the
// 30-sample floor (live gpuP95 matched unattributed
// at ~6fps); ordinary pressure still needs 120.
ok('severe confident GPU sheds below 120 samples',
  feed({
    ...base, bottleneck: 'gpu' as const,
    bottleneckConfidence: 0.9, gpuMeasured: true,
  }) === 2);
ok('ordinary confident GPU still needs 120 samples',
  feed({
    ...base, p95Ms: 40, p99Ms: 60,
    bottleneck: 'gpu' as const,
    bottleneckConfidence: 0.9, gpuMeasured: true,
  }) === 1);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32689: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
