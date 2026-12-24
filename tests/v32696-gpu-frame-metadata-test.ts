// V3.2696 — close the V3.2695 shadow-split measurement
// traps (ChatGPT team audit GO/HOLD): (1) shadow
// classification must read the actual
// renderer.shadowMap.needsUpdate after assignment,
// with stale true cleared when castShadow is off;
// (2) drawCalls/triangles/time-of-day/sky-phase must
// ride the GPU query of their own frame and land
// only when that sample settles — presented-frame
// values from a later RAF must not overwrite the
// split evidence; (3) reset() must clear every new
// last-value field so generations never mix.
// Measurement only: no visual, quality, DPR, shadow
// cadence, simulation, economy, save or player-face
// change; blended gpuP95/governor unchanged.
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

ok('version at least V3.2696', num(GAME_VERSION) >= 2696,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32696-gpu-frame-metadata-test.ts'"));

// Settled GPU sample carries its own frame metadata.
const r = new FramePacingRecorder();
const gen = r.evidenceGeneration;
r.recordGpu(150, { generation: gen, startedAtMs: 1000,
  shadowFrame: true,
  frame: { drawCalls: 904, triangles: 820000,
    timeOfDaySeconds: 21 * 3600, skyPhase: 'night' } } as any);
let s: any = r.stats(1000);
ok('shadow split from settled gpu frame',
  s.drawCallsShadow === 904 && s.trianglesShadow === 820000,
  `${s.drawCallsShadow}/${s.trianglesShadow}`);
ok('triangles/clock/phase from settled gpu frame',
  s.triangles === 820000 &&
  s.timeOfDaySeconds === 21 * 3600 && s.skyPhase === 'night',
  `${s.triangles}/${s.timeOfDaySeconds}/${s.skyPhase}`);

// A later presented frame must not overwrite split
// evidence with a different frame's values.
r.record(110, 1, 5, 490, 1110,
  { triangles: 410000, shadowFrame: false,
    timeOfDaySeconds: 12 * 3600, skyPhase: 'day' } as any);
s = r.stats(1110);
ok('presented frame does not overwrite gpu split',
  s.drawCallsShadow === 904 && s.trianglesShadow === 820000 &&
  s.drawCallsNonShadow === 0 && s.triangles === 820000 &&
  s.timeOfDaySeconds === 21 * 3600 && s.skyPhase === 'night',
  `${s.drawCallsShadow}/${s.drawCallsNonShadow}/${s.triangles}`);

// Non-shadow settled sample fills only its own split.
r.recordGpu(60, { generation: gen, startedAtMs: 1200,
  shadowFrame: false,
  frame: { drawCalls: 490, triangles: 410000,
    timeOfDaySeconds: 21 * 3600 + 60, skyPhase: 'night' } } as any);
s = r.stats(1200);
ok('non-shadow split from settled gpu frame',
  s.drawCallsNonShadow === 490 &&
  s.trianglesNonShadow === 410000 &&
  s.drawCallsShadow === 904,
  `${s.drawCallsNonShadow}/${s.trianglesNonShadow}`);
ok('blended gpu evidence unchanged',
  s.gpuSamples === 2 && s.gpuShadowSamples === 1 &&
  s.gpuNonShadowSamples === 1,
  `${s.gpuSamples}/${s.gpuShadowSamples}/${s.gpuNonShadowSamples}`);

// Invalid frame metadata never overwrites real evidence.
r.recordGpu(60, { generation: gen, startedAtMs: 1300,
  shadowFrame: false,
  frame: { drawCalls: NaN, triangles: -1,
    timeOfDaySeconds: 99999, skyPhase: 'bogus' } } as any);
s = r.stats(1300);
ok('invalid gpu frame metadata rejected',
  s.drawCallsNonShadow === 490 &&
  s.trianglesNonShadow === 410000 &&
  s.timeOfDaySeconds === 21 * 3600 + 60 &&
  s.skyPhase === 'night',
  `${s.drawCallsNonShadow}/${s.trianglesNonShadow}`);

// Reset clears every last-value field; stale sample
// with metadata is rejected whole.
r.reset(2000);
s = r.stats(2000);
ok('reset clears split/triangles/clock/phase',
  s.drawCalls === 0 && s.drawCallsShadow === 0 &&
  s.drawCallsNonShadow === 0 && s.triangles === 0 &&
  s.trianglesShadow === 0 && s.trianglesNonShadow === 0 &&
  s.timeOfDaySeconds === -1 && s.skyPhase === 'unknown',
  `${s.drawCalls}/${s.triangles}/${s.timeOfDaySeconds}/${s.skyPhase}`);
ok('stale-generation metadata rejected',
  r.recordGpu(150, { generation: gen, startedAtMs: 2100,
    shadowFrame: true,
    frame: { drawCalls: 904, triangles: 820000,
      timeOfDaySeconds: 21 * 3600, skyPhase: 'night' } } as any)
    === false &&
  (r.stats(2100) as any).drawCallsShadow === 0);

// Engine wiring: actual needsUpdate read after
// assignment, stale cleared when castShadow off,
// metadata attached to the query after its render
// and passed through poll.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('needsUpdate assigned every frame incl castShadow off',
  /renderer\.shadowMap\.needsUpdate\s*=\s*this\.sunLight\.castShadow/.test(engine));
ok('classification reads actual needsUpdate',
  /shadowFrameThisFrame\s*=\s*this\.renderer\.shadowMap\.enabled\s*&&\s*this\.sunLight\.castShadow\s*&&\s*this\.renderer\.shadowMap\.needsUpdate/.test(engine));
ok('query frame metadata attached after render',
  /gpuQuery\.frame\s*=\s*\{/.test(engine) &&
  /drawCalls: this\.renderer\.info\.render\.calls/.test(engine) &&
  /triangles: this\.renderer\.info\.render\.triangles/.test(engine));
ok('poll passes query frame metadata',
  /frame: pending\.frame/.test(engine));
ok('shadow cadence law untouched',
  /qualityFrameCount %\s*this\.qualityShadowUpdateEveryFrames === 0/
    .test(engine));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\nv32696: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
