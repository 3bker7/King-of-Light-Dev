// V3.1253 — owner: «خريطه مش مركبة واقعية». Owned ground read
// as a regular brick grid (straight mortar + bevel highlight
// lines). Paving is now irregular hand-laid stone: jittered
// insets, rounded corners, sand drifted over the joints, no
// bevel lines. Terrain height stays continuous across cells.
import { readFileSync } from 'node:fs';
import { getTerrainHeightAt } from '../src/world3d/worldMath';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };

const tex = readFileSync(new URL('../src/world3d/textures.ts', import.meta.url), 'utf8');
const brick = tex.slice(tex.indexOf('createBrickPavingTexture'), tex.indexOf('createNaturalGroundTexture'));
ok('paving stones jittered', /jitter/.test(brick));
ok('paving corners rounded', /roundRect|arcTo/.test(brick));
ok('sand drifts over joints', /drift/.test(brick));
ok('no bevel plank lines', !/rgba\(255,250,238,0\.20\)/.test(brick));

// Height continuity: no cliff steps along transects (land + shore).
const sea = [{ x: 40, z: 0 }, { x: 52, z: 0 }, { x: 40, z: 12 }];
let maxStep = 0;
for (let x = -80; x < 90; x += 0.5) {
  for (const z of [-30, 0, 25]) {
    const d = Math.abs(getTerrainHeightAt(x + 0.5, z, sea) - getTerrainHeightAt(x, z, sea));
    maxStep = Math.max(maxStep, d);
  }
}
ok('terrain height continuous', maxStep < 0.4, `maxStep ${maxStep.toFixed(3)}`);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1253, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31253 ok ${pass}/${pass}`);
if (fail) process.exit(1);
