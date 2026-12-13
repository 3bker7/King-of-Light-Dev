// V3.89 open-world audit (dev only, over V3.88): 20 terrain
// patterns similarity target ~20% (not the old 30% gate), beach
// on 4 sides, bought sea stays sea after save, invisible world
// borders, 50 width / 200 length / castle centred 100-100,
// search by name/ID + owner ID copy, simulation performance.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import {
  OPEN_WORLD_WIDTH_PLOTS, OPEN_WORLD_LENGTH_PLOTS,
  OPEN_WORLD_FRONT_PLOTS, OPEN_WORLD_BACK_PLOTS,
  OPEN_WORLD_PATTERN_COUNT, searchKingdoms, expandWorldSlots,
  neighbourPlacements, terrainPatternForKingdomIndex,
} from '../src/game/openWorld';
import {
  setKingdomTerrainSeed, getLandformWeightsAt, getBaseDesertHeight,
  getSeaShoreDistAt, getSeaBasinBlendAt, getTerrainHeightAt,
  setOwnedCoordsForTerrain, neighbourPatchEdgeBlend,
  neighbourPatchHeightAt, isWithinKingdomStrip, terrainWorldUv,
  WATER_SURFACE_Y, WORLD_HORIZON, TERRAIN_SIZE,
  KINGDOM_TERRAIN_PATTERNS,
} from '../src/world3d/worldMath';
import { createFreshGameState } from '../src/game/gameState';
import { serializeGameState } from '../src/game/save';
import {
  activateNaturalFeatureOnPurchase, seedNaturalFeatures,
} from '../src/game/production';
let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(/^V3\.(9[4-9]|\d{3,})$/.test(GAME_VERSION), `plain version checkpoint V3.94+ (got ${GAME_VERSION})`);

// --- 20 patterns, similarity ~20% target on EVERY pair ---
ok(KINGDOM_TERRAIN_PATTERNS.length === 20
  && OPEN_WORLD_PATTERN_COUNT === 20, '20 patterns');
ok(new Set(Array.from({ length: 20 }, (_, i) =>
  terrainPatternForKingdomIndex(i + 1))).size === 20, '20 distinct slots');
ok(terrainPatternForKingdomIndex(21) === terrainPatternForKingdomIndex(1)
  && terrainPatternForKingdomIndex(37) === terrainPatternForKingdomIndex(17),
  'patterns repeat after 20 (21=1, 37=17)');
const sample = () => {
  const out: string[] = [];
  for (let x = -40; x <= 130; x += 5) for (let z = -40; z <= 130; z += 5) {
    const rr = Math.hypot(x - 45, z - 45);
    if (rr < 18 || rr > 75) continue;
    const w = getLandformWeightsAt(x, z);
    const dom = w.desert >= w.plain && w.desert >= w.plateau ? 'd'
      : w.plain >= w.plateau ? 'p' : 't';
    const band = Math.min(5, Math.max(0, Math.floor(getBaseDesertHeight(x, z))));
    const tier = Math.min(3, Math.floor(Math.max(w.desert, w.plain, w.plateau) * 4));
    out.push(`${dom}${tier}${band}`);
  }
  return out;
};
const tGen = performance.now();
const samples: string[][] = [];
for (let seed = 1; seed <= 20; seed++) {
  setKingdomTerrainSeed(seed);
  samples.push(sample());
}
const genMs = performance.now() - tGen;
let maxSim = 0, sumSim = 0, pairs = 0, over20 = 0;
for (let i = 0; i < 20; i++) for (let j = i + 1; j < 20; j++) {
  const sim = samples[i].filter((v, k) => v === samples[j][k]).length
    / samples[i].length;
  maxSim = Math.max(maxSim, sim); sumSim += sim; pairs += 1;
  if (sim > 0.20) over20 += 1;
}
console.log(`similarity mean ${(sumSim / pairs * 100).toFixed(1)}% `
  + `max ${(maxSim * 100).toFixed(1)}% pairs>20% ${over20}/${pairs} `
  + `gen20 ${genMs.toFixed(0)}ms`);
ok(sumSim / pairs <= 0.20, 'mean similarity <= ~20% owner target');
ok(maxSim <= 0.20, `worst pair ${(maxSim * 100).toFixed(1)}% <= 20%, not 30%`);
ok(over20 === 0, 'no pair above 20%');
// Seed 0 founding terrain restored exactly; shore seed-independent.
setKingdomTerrainSeed(0);
const founding = sample();
setKingdomTerrainSeed(7);
const shoreSeeded = getSeaShoreDistAt(50, 25, [{ x: 55, z: 15 }]);
setKingdomTerrainSeed(0);
ok(JSON.stringify(sample()) === JSON.stringify(founding),
  'seed 0 restores founding terrain');
ok(Math.abs(getSeaShoreDistAt(50, 25, [{ x: 55, z: 15 }]) - shoreSeeded) < 1e-9,
  'shore seed-independent');

// --- Beach on 4 sides of an isolated sea cell ---
setKingdomTerrainSeed(7);
setOwnedCoordsForTerrain([]);
const sea = [{ x: -5, z: -5 }];
for (const [name, dx, dz] of [['N', 0, -1], ['S', 0, 1], ['E', 1, 0], ['W', -1, 0]] as const) {
  const at = (d: number) => ({
    dist: getSeaShoreDistAt(-5 + dx * d, -5 + dz * d, sea),
    blend: getSeaBasinBlendAt(-5 + dx * d, -5 + dz * d, sea),
    h: getTerrainHeightAt(-5 + dx * d, -5 + dz * d, sea),
  });
  ok(at(0).h < WATER_SURFACE_Y, `beach ${name}: centre under water`);
  ok(at(6).blend === 1 && at(6).h > WATER_SURFACE_Y,
    `beach ${name}: dry sand band fully basin-owned`);
  ok(at(8).blend > 0.9, `beach ${name}: sand continues landward`);
  ok(at(20).blend === 0, `beach ${name}: basin releases to land`);
  ok(at(4).dist > 0 && at(0).dist < 0,
    `beach ${name}: shoreline crosses inside the cell edge`);
}

// --- Bought sea stays sea after save round-trip + load reseed ---
const state = createFreshGameState(1700000000000);
const seaCube = state.cubes.find(
  (c) => c.naturalFeature === 'sea' && c.owner === 'neutral')!;
const bought = activateNaturalFeatureOnPurchase(seaCube, 1700000001000);
ok(bought.owner === 'player' && bought.themeId === 'sea', 'sea bought = sea');
state.cubes = state.cubes.map((c) => (c.id === seaCube.id ? bought : c));
const roundTripped = JSON.parse(
  JSON.stringify(serializeGameState(state, 1700000002000)));
const savedSea = roundTripped.cubes.find((c: { id: number }) => c.id === seaCube.id);
ok(savedSea.owner === 'player' && savedSea.themeId === 'sea'
  && savedSea.naturalFeature === 'sea', 'bought sea in save file');
const reseeded = seedNaturalFeatures(roundTripped.cubes)
  .find((c) => c.id === seaCube.id)!;
ok(reseeded.owner === 'player' && reseeded.themeId === 'sea',
  'bought sea still sea after load reseed');

// --- Invisible world borders ---
ok(WORLD_HORIZON >= 4 * 400, 'horizon far beyond fog far (400)');
ok(neighbourPatchEdgeBlend(0, 0) === 1
  && neighbourPatchEdgeBlend(68, 0) === 1, 'neighbour patch fully his inside');
ok(neighbourPatchEdgeBlend(90, 0) === 0
  && neighbourPatchEdgeBlend(200, 0) === 0, 'patch rim fully surrounding ground');
const rimStep = Math.abs(
  neighbourPatchHeightAt(90, 0, [], 2.5) - (2.5 - 0.04));
ok(rimStep < 1e-9, 'patch rim meets surrounding height (no slab step)');
const uvA = terrainWorldUv(TERRAIN_SIZE / 2 - 0.001, 0);
const uvB = terrainWorldUv(TERRAIN_SIZE / 2 + 0.001, 0);
ok(Math.abs(uvB.u - uvA.u) < 0.001, 'one world UV scale across detailed seam');
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(!/borderMesh|worldBorder|boundaryWall/.test(engine),
  'no visible world border mesh');

// --- 50 width / 200 length / castle centred ---
ok(OPEN_WORLD_WIDTH_PLOTS === 200 && OPEN_WORLD_LENGTH_PLOTS === 700
  && OPEN_WORLD_FRONT_PLOTS === 300 && OPEN_WORLD_BACK_PLOTS === 400,
  '200x700, castle 300 front / 400 behind V3.196');
ok(isWithinKingdomStrip(-99.9, 0) && isWithinKingdomStrip(99.9, 0)
  && !isWithinKingdomStrip(-100, 0) && !isWithinKingdomStrip(100, 0),
  'width exactly 50 plots');
ok(isWithinKingdomStrip(0, -400) && isWithinKingdomStrip(0, 299)
  && !isWithinKingdomStrip(0, -401) && !isWithinKingdomStrip(0, 300),
  'length exactly 700 V3.196');

// --- Search by name/ID + owner ID copy ---
const slots = expandWorldSlots(200);
const kingdoms = slots.map((s, i) => ({
  uid: `uid-${i}-abcdef`, nameAr: i === 17 ? 'مملكة النور' : `مملكة ${i}`,
  rulerName: `حاكم ${i}`, wx: s.wx, wy: s.wy, reputation: 50,
  population: 10, provincesCount: 1, goldBand: 'mid' as const, updatedAt: 1,
}));
ok(searchKingdoms(kingdoms as never, 'النور')[0]?.uid === 'uid-17-abcdef',
  'search by kingdom name');
ok(searchKingdoms(kingdoms as never, 'مملكه النور')[0]?.uid === 'uid-17-abcdef',
  'search name with ه instead of ة');
ok(searchKingdoms(kingdoms as never, 'UID-42-ABC')[0]?.uid === 'uid-42-abcdef',
  'search by ID, case-insensitive');
ok(searchKingdoms(kingdoms as never, 'uid-42-abcdef')[0]?.uid === 'uid-42-abcdef',
  'exact ID ranks first');
ok(searchKingdoms(kingdoms as never, 'حاكم 9').length > 0, 'search by ruler');
const map = readFileSync('src/components/WorldMapOverlay.tsx', 'utf8');
const modals = readFileSync('src/components/Modals.tsx', 'utf8');
ok(map.includes('ابحث باسم المملكة أو ID') && map.includes('myPlayerId')
  && map.includes('copyTextToClipboard(myPlayerId)'),
  'map: search + own ID + copy with fallback');
ok(modals.includes('copyTextToClipboard(playerId)'),
  'settings: own ID copy with fallback');

// --- Performance simulation (20 kingdoms + 200-world ops) ---
ok(genMs < 5000, `20 kingdoms terrain sampling ${genMs.toFixed(0)}ms`);
const tSearch = performance.now();
for (let r = 0; r < 1000; r++) {
  searchKingdoms(kingdoms as never, 'مملكة 17');
  searchKingdoms(kingdoms as never, 'UID-42');
}
const searchMs = performance.now() - tSearch;
const tPlace = performance.now();
for (let r = 0; r < 1000; r++)
  neighbourPlacements({ wx: 0, wy: 0, uid: 'uid-0-abcdef' },
    kingdoms as never, 'uid-199-abcdef');
const placeMs = performance.now() - tPlace;
console.log(`perf gen20=${genMs.toFixed(0)}ms search2000=${searchMs.toFixed(0)}ms `
  + `placements1000=${placeMs.toFixed(0)}ms`);
ok(searchMs < 3000 && placeMs < 3000, 'search/placement simulation fast');
setKingdomTerrainSeed(0);
console.log(`v389-open-world ${checks}/${checks}`);
