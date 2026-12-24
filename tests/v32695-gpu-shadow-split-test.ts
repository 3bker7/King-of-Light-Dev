// V3.2695 — smoothness measurement gap: Instinct
// live V3.2692/V3.2693 gpuP95 ~109-114ms with
// drawCalls 490 normally but 904 on the shadow
// frame (every 3rd at Low). One blended gpuP95
// cannot prove whether the shadow pass or the
// terrain shader (5 texture samples/pixel,
// anisotropy 16) owns the cost, and no triangles
// or time-of-day rode the payload — lamp-light
// cost by day vs night was unknowable. This slice
// only SPLITS the evidence: GPU timer samples
// carry the shadow-frame flag captured at query
// begin, presented frames carry triangles +
// shadow/non-shadow draws/triangles + clock
// seconds + sky phase, developer line shows it.
// No visual, quality, DPR, shadow cadence,
// simulation, economy, save or player-face change;
// bottleneck classification still reads the same
// blended gpuP95 exactly as before.
import { readFileSync } from 'node:fs';
import { FramePacingRecorder } from '../src/game/framePacing';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2695', num(GAME_VERSION) >= 2695,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32695-gpu-shadow-split-test.ts'"));

// Split evidence: shadow frames expensive, others cheap.
const r = new FramePacingRecorder();
const gen = r.evidenceGeneration;
let t = 1000;
for (let i = 0; i < 30; i++) {
  r.recordGpu(150, { generation: gen, startedAtMs: t += 100,
    shadowFrame: true } as any);
  r.recordGpu(60, { generation: gen, startedAtMs: t += 100,
    shadowFrame: false } as any);
  r.recordGpu(60, { generation: gen, startedAtMs: t += 100,
    shadowFrame: false } as any);
}
let s: any = r.stats(t);
ok('shadow gpu split counted', s.gpuShadowSamples === 30,
  `n=${s.gpuShadowSamples}`);
ok('non-shadow gpu split counted',
  s.gpuNonShadowSamples === 60, `n=${s.gpuNonShadowSamples}`);
ok('shadow gpu p95 is the shadow cost',
  s.gpuShadowP95Ms === 150, `p95=${s.gpuShadowP95Ms}`);
ok('non-shadow gpu p95 is the base cost',
  s.gpuNonShadowP95Ms === 60, `p95=${s.gpuNonShadowP95Ms}`);
ok('blended gpu evidence unchanged',
  s.gpuSamples === 90 && s.gpuP95Ms === 150,
  `n=${s.gpuSamples} p95=${s.gpuP95Ms}`);

// Unflagged sample: total only, never guessed into a split.
r.recordGpu(90, { generation: gen, startedAtMs: t += 100 });
s = r.stats(t);
ok('unflagged gpu sample joins no split',
  s.gpuSamples === 91 && s.gpuShadowSamples === 30 &&
  s.gpuNonShadowSamples === 60,
  `n=${s.gpuSamples}/${s.gpuShadowSamples}/${s.gpuNonShadowSamples}`);

// Recency expiry removes split samples with the total.
s = r.stats(t + 20000);
ok('split samples expire on recency window',
  s.gpuSamples === 0 && s.gpuShadowSamples === 0 &&
  s.gpuNonShadowSamples === 0 && s.gpuShadowP95Ms === 0,
  `n=${s.gpuSamples}/${s.gpuShadowSamples}/${s.gpuNonShadowSamples}`);

// Reset regroups splits from zero; stale generation rejected.
const r2 = new FramePacingRecorder();
r2.recordGpu(150, { generation: r2.evidenceGeneration,
  startedAtMs: 1000, shadowFrame: true } as any);
r2.reset(2000);
let s2: any = r2.stats(2000);
ok('reset clears split evidence',
  s2.gpuShadowSamples === 0 && s2.gpuSamples === 0);
ok('stale-generation shadow sample rejected',
  r2.recordGpu(150, { generation: 0, startedAtMs: 3000,
    shadowFrame: true } as any) === false &&
  (r2.stats(3000) as any).gpuShadowSamples === 0);

// Settled GPU frame payload (V3.2696 law): triangles,
// split draws, clock, phase ride the GPU sample.
const r3 = new FramePacingRecorder();
r3.recordGpu(150, { generation: r3.evidenceGeneration,
  startedAtMs: 1000, shadowFrame: true,
  frame: { drawCalls: 904, triangles: 820000,
    timeOfDaySeconds: 21 * 3600 + 30 * 60,
    skyPhase: 'night' } } as any);
r3.recordGpu(60, { generation: r3.evidenceGeneration,
  startedAtMs: 1110, shadowFrame: false,
  frame: { drawCalls: 490, triangles: 410000,
    timeOfDaySeconds: 21 * 3600 + 31 * 60,
    skyPhase: 'night' } } as any);
const s3: any = r3.stats(1110);
ok('triangles of last settled gpu frame',
  s3.triangles === 410000, `tri=${s3.triangles}`);
ok('shadow draws/triangles kept apart',
  s3.drawCallsShadow === 904 && s3.trianglesShadow === 820000,
  `${s3.drawCallsShadow}/${s3.trianglesShadow}`);
ok('non-shadow draws/triangles kept apart',
  s3.drawCallsNonShadow === 490 &&
  s3.trianglesNonShadow === 410000,
  `${s3.drawCallsNonShadow}/${s3.trianglesNonShadow}`);
ok('time of day + sky phase ride payload',
  s3.timeOfDaySeconds === 21 * 3600 + 31 * 60 &&
  s3.skyPhase === 'night',
  `${s3.timeOfDaySeconds}/${s3.skyPhase}`);

// Invalid payload values never overwrite real evidence.
r3.recordGpu(60, { generation: r3.evidenceGeneration,
  startedAtMs: 1220, shadowFrame: false,
  frame: { drawCalls: NaN, triangles: NaN,
    timeOfDaySeconds: -5, skyPhase: 'bogus' } } as any);
const s4: any = r3.stats(1220);
ok('invalid triangles/clock/phase rejected',
  s4.triangles === 410000 &&
  s4.timeOfDaySeconds === 21 * 3600 + 31 * 60 &&
  s4.skyPhase === 'night',
  `${s4.triangles}/${s4.timeOfDaySeconds}/${s4.skyPhase}`);

// Engine wiring: flag captured where shadow cadence is set,
// triangles read from renderer.info after render, clock+phase
// from the same sky state that lit the frame.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('shadow flag captured at cadence decision',
  /shadowFrameThisFrame\s*=/.test(engine) &&
  /renderer\.shadowMap\.needsUpdate/.test(engine));
ok('gpu query carries shadow flag from begin',
  /beginGpuTimer\(shadowFrameThisFrame\)/.test(engine) &&
  /shadowFrame: pending\.shadowFrame/.test(engine));
ok('triangles read from renderer.info.render',
  /renderer\.info\.render\.triangles/.test(engine));
ok('record carries triangles/clock/phase',
  /timeOfDaySeconds: this\.renderedClockSeconds/.test(engine) &&
  /skyPhase: this\.diagSky\.phase/.test(engine));
ok('shadow cadence law untouched',
  /qualityFrameCount %\s*this\.qualityShadowUpdateEveryFrames === 0/
    .test(engine));

const perf = readFileSync('src/components/perf.tsx', 'utf8');
ok('developer line shows split + triangles + clock',
  /gpuShadowP95Ms/.test(perf) && /gpuNonShadowP95Ms/.test(perf) &&
  /triangles/.test(perf) && /timeOfDaySeconds/.test(perf) &&
  /skyPhase/.test(perf));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32695: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
