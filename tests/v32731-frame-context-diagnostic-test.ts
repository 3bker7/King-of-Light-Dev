// V3.2732: frame-context diagnostic. FPS/gpuP95 alone cannot prove
// fragment cost: the same snapshot must name the drawing-buffer
// pixels, renderer pixel ratio, quality tier, visible PointLights
// and compiled program count at capture time. Diagnostic only.
import { readFileSync } from 'node:fs';
import {
  FramePacingRecorder,
  framePacingDisplayEqual,
} from '../src/game/framePacing';

let pass = 0;
const fails: string[] = [];
const ok = (c: boolean, m: string) => { if (c) pass++; else fails.push(m); };

const rec = new FramePacingRecorder();
const empty = rec.stats(1000) as unknown as Record<string, unknown>;
ok(!!empty.frameContext && typeof empty.frameContext === 'object',
  'frameContext present before capture');
const emptyCtx = (empty.frameContext ?? {}) as Record<string, unknown>;
ok(emptyCtx.bufferWidth === 0 && emptyCtx.bufferHeight === 0,
  'unknown buffer is explicit zero');
ok(emptyCtx.pixelRatio === 0 && emptyCtx.qualityTier === -1,
  'unknown pixelRatio/tier explicit');
ok(emptyCtx.visiblePointLights === -1 && emptyCtx.programCount === -1,
  'unknown lights/programs explicit -1');
ok(emptyCtx.capturedAtMs === -1, 'unknown capture stamp explicit -1');

const setter = (rec as unknown as {
  setFrameContext?: (v: Record<string, number>) => void;
}).setFrameContext;
ok(typeof setter === 'function', 'setFrameContext exists');
setter?.call(rec, {
  bufferWidth: 585.9,
  bufferHeight: 1266.2,
  pixelRatio: 1.5,
  qualityTier: 2,
  visiblePointLights: 8,
  programCount: 123,
  capturedAtMs: 4242.6,
});
const s = rec.stats(5000);
const ctx = (s as unknown as { frameContext: Record<string, number> })
  .frameContext;
ok(ctx.bufferWidth === 585 && ctx.bufferHeight === 1266,
  'buffer pixels floored to integers');
ok(ctx.pixelRatio === 1.5 && ctx.qualityTier === 2,
  'pixelRatio and tier carried');
ok(ctx.visiblePointLights === 8 && ctx.programCount === 123,
  'visible lights and programs carried');
ok(ctx.capturedAtMs === 4243, 'capture stamp rounded');

setter?.call(rec, {
  bufferWidth: Number.NaN,
  bufferHeight: -4,
  pixelRatio: Number.POSITIVE_INFINITY,
  qualityTier: 99,
  visiblePointLights: -2,
  programCount: Number.NaN,
  capturedAtMs: Number.NaN,
});
const bad = (rec.stats(6000) as unknown as {
  frameContext: Record<string, number>;
}).frameContext;
ok(bad.bufferWidth === 0 && bad.bufferHeight === 0 && bad.pixelRatio === 0,
  'invalid buffer/pixelRatio sanitized to unknown');
ok(bad.qualityTier === -1 && bad.visiblePointLights === -1 &&
  bad.programCount === -1 && bad.capturedAtMs === -1,
  'invalid tier/lights/programs/stamp sanitized to unknown');

setter?.call(rec, {
  bufferWidth: 390, bufferHeight: 844, pixelRatio: 1,
  qualityTier: 0, visiblePointLights: 0, programCount: 10,
  capturedAtMs: 7000,
});
const a = rec.stats(7000);
setter?.call(rec, {
  bufferWidth: 585, bufferHeight: 1266, pixelRatio: 1.5,
  qualityTier: 2, visiblePointLights: 8, programCount: 11,
  capturedAtMs: 7500,
});
const b = rec.stats(7500);
ok(!framePacingDisplayEqual(a, b),
  'display equality sees frame-context change');

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const lamps = readFileSync('src/world3d/streetLamps.ts', 'utf8');
const perf = readFileSync('src/components/perf.tsx', 'utf8');
ok(engine.includes('captureFrameContext'), 'engine captures frame context');
ok(engine.includes('this.renderer.domElement.width') &&
  engine.includes('this.renderer.domElement.height'),
  'engine reads actual drawing buffer');
ok(engine.includes('this.renderer.getPixelRatio()') &&
  engine.includes('qualityTier: this.qualityTier'),
  'engine reads pixel ratio and tier');
ok(engine.includes('getVisiblePointLightCount()'),
  'engine reads visible lamp point lights');
ok(engine.includes('this.renderer.info.programs'),
  'engine reads compiled program count');
ok(lamps.includes('getVisiblePointLightCount'),
  'street lamps expose visible point-light count');
ok(perf.includes('frameContext') && perf.includes('ctx buf'),
  'developer perf line shows frame context');

const guardSrc = readFileSync('src/game/updateGuard.ts', 'utf8');
ok(guardSrc.includes("GAME_VERSION = 'V3.2732'"), 'version V3.2732');

console.log(`v32731 frame-context-diagnostic: ${pass} pass, ${fails.length} FAIL`);
for (const f of fails) console.log(`FAIL ${f}`);
if (fails.length) process.exit(1);
