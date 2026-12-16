// V3.11: احمد V3.9 phone — no aesthetic terrain features, and they
// need not sit beside the kingdom: the rest of the world must have
// them too. Cause: wilderness props stopped at the playable grid
// plus one near ring, leaving the horizon world bare sand.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { generateWorldBeautyPlacements, WORLD_BEAUTY_CAP } from '../src/world3d/wilderness';
let n = 0; const ok = (c: boolean, m: string) => { assert.ok(c, m); n++; };
ok(/^V3\.\d+$/.test(GAME_VERSION), `V3.11 got ${GAME_VERSION}`);
const p = generateWorldBeautyPlacements();
ok(p.length > 120 && p.length <= WORLD_BEAUTY_CAP, `capped beauty count ${p.length}`);
const kinds = new Set(p.map((x) => x.kind));
for (const k of ['grove', 'flowers', 'spire', 'oasis', 'scrub'])
  ok(kinds.has(k as never), `kind ${k} present`);
const dist = (x: { x: number; z: number }) => Math.hypot(x.x - 45, x.z - 45);
ok(p.every((x) => dist(x) > 70), 'nothing crowding the kingdom');
ok(p.some((x) => dist(x) > 300), 'features far into the world');
ok(p.some((x) => dist(x) > 150 && x.x < 0), 'features west far side');
ok(p.some((x) => dist(x) > 150 && x.z > 150), 'features south far side');
const again = generateWorldBeautyPlacements();
ok(JSON.stringify(p.map((x) => [x.kind, x.x, x.z])) ===
   JSON.stringify(again.map((x) => [x.kind, x.x, x.z])), 'deterministic seeded');
const src = readFileSync(new URL('../src/world3d/wilderness.ts', import.meta.url), 'utf8');
ok(src.includes('getSeaShoreDistAt'), 'beauty hidden in sea/shore');
ok(/MeshBasicMaterial/.test(src) && !/beauty[\s\S]{0,200}castShadow = true/.test(src),
  'basic material, no shadow cost');
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(engine.includes('WORLD_HORIZON') && engine.includes('brickTexture'), 'horizon+brick kept');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
ok(index.includes('V3.11'), 'version on green page');
console.log(`v310-world-beauty ${n}/${n}`);
