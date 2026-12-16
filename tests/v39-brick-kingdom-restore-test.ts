// V3.11: احمد V3.8 phone — «انت وديت فين ارضيه الطوب» /
// «وبوظت الشكل الجميل». Cause: V3.8 coarse horizon plane spans
// under the whole detailed terrain; its 25-unit triangles
// interpolate above the flat owned brick floor and paint
// wilderness over the kingdom. Fix: horizon is a backdrop only
// (drawn first, no depth write), so detailed brick terrain and
// everything else always win; sandbox edges stay dissolved.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let n = 0; const ok = (c: boolean, m: string) => { assert.ok(c, m); n++; };
ok(/^V3\.\d+$/.test(GAME_VERSION), `V3.11 got ${GAME_VERSION}`);
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(/ownedTerrainMaterial = new THREE\.MeshBasicMaterial\(\{\s*map: this\.brickTexture/.test(engine),
  'kingdom floor brick texture');
ok(engine.includes('horizonTerrainMaterial'), 'horizon has own backdrop material');
ok(/horizonTerrainMaterial\.depthWrite = false/.test(engine),
  'horizon never depth-blocks brick floor');
ok(/horizonTerrainMesh\.renderOrder = -1/.test(engine),
  'horizon drawn first as backdrop');
ok(engine.includes('WORLD_HORIZON'), 'seamless horizon kept');
ok(engine.includes("c.themeId !== 'sea' && c.naturalFeature !== 'sea'"),
  'purchased sea stays sea');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(index.includes('V3.11'), 'version on green page');
console.log(`v39-brick-kingdom-restore ${n}/${n}`);
