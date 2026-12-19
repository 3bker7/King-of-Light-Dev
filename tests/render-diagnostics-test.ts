// Council merged audit 2026-12-10: headless tests prove building
// bodies are CREATED, not that they reach a draw call in the live
// scene. This pins the in-scene render diagnostic: onBeforeRender
// counting on body meshes, published for the Settings performance
// section so a one-minute simulation can read the verdict.
import { readFileSync } from 'node:fs';
import {
  publishRenderDiagnostics,
  getRenderDiagnostics,
  formatRenderDiagnostics,
  type RenderDiagnostics,
} from '../src/world3d/renderDiagnostics';

let pass = 0;
let fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const snap: RenderDiagnostics = {
  buildings: 4,
  bodyMeshes: 162,
  onBeforeRenderLastFrame: 162,
  onBeforeRenderPerSecond: 8100,
  firstBody: {
    parentChain: 'mesh>bodyGroup>root>buildingsGroup>scene',
    parentVisible: true,
    matchingLayers: 1,
    worldScale: [1, 1, 1],
    worldBoxMin: [40, 0, 40],
    worldBoxMax: [50, 8.81, 50],
    inFrustum: true,
  },
  environmentPresent: true,
  environmentIntensity: 0.85,
  shadowEnabled: true,
  shadowAutoUpdate: false,
  publishedAtMs: 1234,
};
publishRenderDiagnostics(snap);
check('published snapshot is readable', getRenderDiagnostics() === snap);

const line = formatRenderDiagnostics(snap);
check('line carries buildings/body meshes', line.includes('b=4') && line.includes('meshes=162'), line);
check('line carries onBeforeRender frame/second',
  line.includes('obr=162') && line.includes('obr/s=8100'), line);
check('line carries parent chain + visible + layers',
  line.includes('bodyGroup') && line.includes('vis=1') && line.includes('layers=1'), line);
check('line carries world scale/box/frustum',
  line.includes('scale=1,1,1') && line.includes('boxY=0..8.81') && line.includes('frustum=1'), line);
check('line carries environment + shadow state',
  line.includes('env=1@0.85') && line.includes('shadow=1/auto0'), line);
check('null snapshot formats as waiting', formatRenderDiagnostics(null).includes('—'));

const engineSrc = readFileSync(
  new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
check('engine counts body onBeforeRender', engineSrc.includes('onBeforeRender'));
check('engine publishes render diagnostics', engineSrc.includes('publishRenderDiagnostics'));
check('engine resets counter before render',
  /diagOnBeforeRenderThisFrame = 0;[\s\S]{0,400}renderer\.render/.test(engineSrc));

const perfSrc = readFileSync(
  new URL('../src/components/perf.tsx', import.meta.url), 'utf8');
// V3.795: diagnostics stay internal; no English technical line on
// the player's face in Settings.
check('perf section hides render diagnostics from player',
  !perfSrc.includes('formatRenderDiagnostics') &&
  perfSrc.includes('visualDiagnostics: getRenderDiagnostics()'));

console.log(`\n${pass}/${pass + fail}`);
process.exit(fail ? 1 : 0);
