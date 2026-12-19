// Visual-quality diagnostics must reach the developer measurement
// export: actual renderer pixel ratio, sky darkness and surface
// tints were collected nowhere / exported nowhere, so a "graphics
// got worse" report could not be diagnosed from the export file.
import { readFileSync } from 'node:fs';
import {
  publishRenderDiagnostics, getRenderDiagnostics, formatRenderDiagnostics,
} from '../src/world3d/renderDiagnostics';
import { PerfRecorder, buildPerfExport } from '../src/game/perfRecorder';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };

publishRenderDiagnostics({
  buildings: 3, bodyMeshes: 9, onBeforeRenderLastFrame: 9,
  onBeforeRenderPerSecond: 90, firstBody: null,
  environmentPresent: true, environmentIntensity: 0.32,
  shadowEnabled: true, shadowAutoUpdate: false,
  coarsePointer: true, qualityTier: 2, softwareGl: false,
  pixelRatio: 1.5, darkness: 1, terrainTint: 0.38,
  basicTint: 0.45, waterTint: 0.4, skyPhase: 'night',
  publishedAtMs: 1000,
} as never);
const snap: any = getRenderDiagnostics();
ok('pixel ratio kept', snap?.pixelRatio === 1.5, String(snap?.pixelRatio));
ok('darkness kept', snap?.darkness === 1, String(snap?.darkness));
ok('tints kept', snap?.terrainTint === 0.38 && snap?.basicTint === 0.45 && snap?.waterTint === 0.4);
const line = formatRenderDiagnostics(snap);
ok('format shows dpr/dark/tints', /dpr=1\.5/.test(line) && /dark=1/.test(line) && /tint=0\.38\/0\.45\/0\.4/.test(line), line);

const payload: any = buildPerfExport(new PerfRecorder(), {
  gameVersion: GAME_VERSION, exportedAtIso: '2026-12-19T12:00:00Z',
  userAgent: 'guard', viewport: { width: 390, height: 844, devicePixelRatio: 2, coarsePointer: true },
  enginePacing: null, qualityMode: 'auto', qualityTier: 2,
  visualDiagnostics: snap,
} as never);
ok('export carries visual quality', payload.visualQuality?.pixelRatio === 1.5
  && payload.visualQuality?.darkness === 1
  && payload.visualQuality?.softwareGl === false
  && payload.visualQuality?.skyPhase === 'night',
  JSON.stringify(payload.visualQuality ?? null));

const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok('engine publishes actual pixel ratio', /pixelRatio:\s*this\.renderer\.getPixelRatio\(\)/.test(engine));
ok('engine publishes darkness+tints', /darkness:\s*this\.diagSky\.darkness/.test(engine)
  && /terrainTint:\s*this\.diagSky\.terrainTint/.test(engine)
  && /basicTint:\s*this\.diagSky\.basicTint/.test(engine)
  && /waterTint:\s*this\.diagSky\.waterTint/.test(engine));
const perf = readFileSync(new URL('../src/components/perf.tsx', import.meta.url), 'utf8');
ok('export button passes diagnostics', /visualDiagnostics:\s*getRenderDiagnostics\(\)/.test(perf));
ok('no diag line on player face', !perf.includes('formatRenderDiagnostics'));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1148, GAME_VERSION);
let sim: any = createFreshGameState(7);
const now = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: now + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 1148 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31148 ok ${pass}/${pass}`);
if (fail) process.exit(1);
