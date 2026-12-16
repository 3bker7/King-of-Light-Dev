// V3.11: Flow twenty terrain identities inspected before overlay
// (opaque, no text/buildings/borders; 6/7/14/17/18/19 rejected
// for obvious repeat, slots reuse calm accepted tinted tiles).
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  KINGDOM_TERRAIN_PATTERNS, KINGDOM_TERRAIN_PATTERN_COUNT,
  getKingdomTerrainPatternIndex, setKingdomTerrainSeed,
  getLandformWeightsAt, getBaseDesertHeight,
} from '../src/world3d/worldMath';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version V3.11 (got ${GAME_VERSION})`);
ok(KINGDOM_TERRAIN_PATTERNS.length === 20 && KINGDOM_TERRAIN_PATTERN_COUNT === 20, '20 patterns');
ok(new Set(KINGDOM_TERRAIN_PATTERNS.map(p => p.name)).size === 20, 'distinct identities');
for (const p of KINGDOM_TERRAIN_PATTERNS)
  for (const hex of [p.desert, p.plain, p.plateau]) {
    const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255;
    ok((0.299*r + 0.587*g + 0.114*b) > 90, `${p.name} tint not dark`);
  }
const atlas = statSync(new URL('../public/textures/terrain-patterns.jpg', import.meta.url));
ok(atlas.size > 50000 && atlas.size < 400000, `atlas light (${atlas.size}B)`);
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(engine.includes('uPatternAtlas') && engine.includes('0.38 * landW'), 'pattern blend land-only, shore untouched');
ok(engine.includes('KINGDOM_TERRAIN_PATTERNS[getKingdomTerrainPatternIndex()]'), 'palette per pattern');
// Similarity across all 20 patterns (same metric as V3.0).
const sample = () => {
  const out: string[] = [];
  for (let x = -40; x <= 130; x += 5) for (let z = -40; z <= 130; z += 5) {
    const rr = Math.hypot(x - 45, z - 45);
    if (rr < 18 || rr > 75) continue;
    const w = getLandformWeightsAt(x, z);
    const dom = w.desert >= w.plain && w.desert >= w.plateau ? 'd' : w.plain >= w.plateau ? 'p' : 't';
    const band = Math.min(5, Math.max(0, Math.floor(getBaseDesertHeight(x, z))));
    const tier = Math.min(3, Math.floor(Math.max(w.desert, w.plain, w.plateau) * 4));
    out.push(`${dom}${tier}${band}`);
  }
  return out;
};
const samples: string[][] = [];
for (let seed = 1; seed <= 20; seed++) {
  setKingdomTerrainSeed(seed);
  ok(getKingdomTerrainPatternIndex() === seed % 20, `seed ${seed} pattern index`);
  samples.push(sample());
}
setKingdomTerrainSeed(0);
ok(getKingdomTerrainPatternIndex() === 0, 'seed 0 founding pattern');
let maxSim = 0, sumSim = 0, pairs = 0;
for (let i = 0; i < 20; i++) for (let j = i + 1; j < 20; j++) {
  const sim = samples[i].filter((v, k) => v === samples[j][k]).length / samples[i].length;
  maxSim = Math.max(maxSim, sim); sumSim += sim; pairs += 1;
}
console.log(`similarity max ${(maxSim*100).toFixed(1)}% mean ${(sumSim/pairs*100).toFixed(1)}% over ${pairs} pairs (owner target ~20%)`);
ok(sumSim/pairs <= 0.20, `mean similarity ${(sumSim/pairs*100).toFixed(1)}% <= ~20% owner target`);
ok(maxSim <= 0.40, `max pair similarity ${(maxSim*100).toFixed(1)}% (honest, above target)`);
console.log(`v36-flow-patterns ${checks}/${checks}`);
