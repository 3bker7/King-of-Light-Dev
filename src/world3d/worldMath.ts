import * as THREE from 'three';
import { GRID_SIZE } from '../game/constants';
import type { Cube, SlotIndex } from '../game/types';

export const CELL_SIZE = 10;export const PLAYABLE_SIZE = GRID_SIZE * CELL_SIZE; // 120 units
export const PLAYABLE_HALF = PLAYABLE_SIZE / 2; // 60 units
export const TERRAIN_SIZE = 340; // Extended wilderness fading into fog
export const TERRAIN_SEGMENTS = 144;
// V3.8 seamless world: detailed centre chunk dissolves into one
// horizon chunk sampled from the SAME shore/height/colour field.
// No fixed sandbox patch edge can enter the camera frustum.
export const WORLD_HORIZON = 1600;
// V3.11 (V3.10 simulation seam far from kingdom): detailed and
// horizon chunks must share ONE world-space UV scale/phase. The
// old detailed UV spanned 340u while horizon UV was multiplied
// by 48 across 3200u, so texture/pattern scale jumped at the
// square detailed edge and drew the sandbox border.
export function terrainWorldUv(x: number, z: number): { u: number; v: number } {
  return { u: x / TERRAIN_SIZE + 0.5, v: 0.5 - z / TERRAIN_SIZE };
}
// Concentrate horizon vertices near the detailed chunk seam
// (piecewise Hermite warp): ~5u spacing at |x|=170 instead of
// uniform 25u facets, relaxing only into fog. 45% of indices
// live inside the detailed square; the rest dissolve outward.
export function horizonWarpCoordinate(t: number): number {
  const u = Math.min(1, Math.abs(t));
  const seamU = 0.5, seamF = (TERRAIN_SIZE / 2) / WORLD_HORIZON;
  const hermite = (s: number, f0: number, f1: number, m0: number, m1: number) => {
    const s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * f0 + (s3 - 2 * s2 + s) * m0 +
      (-2 * s3 + 3 * s2) * f1 + (s3 - s2) * m1;
  };
  let f: number;
  if (u <= seamU) {
    f = hermite(u / seamU, 0, seamF, 0.16 * seamU, 0.22 * seamU);
  } else if (u <= 0.78) {
    const w = 0.78 - seamU;
    f = hermite((u - seamU) / w, seamF, TERRAIN_SIZE / WORLD_HORIZON,
      0.22 * w, 0.5 * w);
  } else {
    const w = 1 - 0.78;
    f = hermite((u - 0.78) / w, TERRAIN_SIZE / WORLD_HORIZON, 1,
      0.5 * w, 5 * w);
  }
  return Math.sign(t) * WORLD_HORIZON * f;
}
export const WATER_SURFACE_Y = -0.32;
export const SEA_DEPTH = -2.25;

// Deterministic hash for seeded desert noise and wilderness props
export function hash2D(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x: number, z: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

export function fbmNoise(x: number, z: number): number {
  let value = 0;
  let amplitude = 0.5;
  let frequency = 1;
  for (let i = 0; i < 3; i++) {
    value += amplitude * (smoothNoise(x * frequency, z * frequency) * 2 - 1);
    frequency *= 2.05;
    amplitude *= 0.48;
  }
  return value;
}

export function cellToWorldCenter(row: number, col: number): { x: number; z: number } {
  return {
    x: (col - GRID_SIZE / 2 + 0.5) * CELL_SIZE,
    z: (row - GRID_SIZE / 2 + 0.5) * CELL_SIZE,
  };
}

// Half-footprint slot offset, shared by rendering (cellSlotToWorld) and
// by the footprint/doorstep law (anchors.ts) — one number, never two,
// so a rendered house always stands exactly on its footprint rect.
//
// FREE-SPACE LAW (owner, 2026-12-05): «يكون فيه مساحه فراغ بين المباني
// بتتعمل تلقائي عشان يعدوا» — the gap between any two buildings must
// fit two citizens abreast (MIN_CORRIDOR_FREE_WIDTH = 2.0 in
// streetPathing.ts). The two half slots of one cell are diagonal
// neighbours, so their rect gap is the corner distance
// hypot(2δ − (halfW₀+halfW₁), 2δ − (halfD₀+halfD₁)). For the largest
// half extents in the game (house 1.75 × 1.65; well 1.72 × 1.72) the
// corner gap reaches 2.0 only at δ ≥ 2.41; and at genesis the slot-0
// house must stay ≥ 2.0 from the palace's east face (48.7), which caps
// δ ≤ 2.55 (55 − δ − 1.75 ≥ 50.7). The well pair (1.72 × 1.72) is the
// tightest same-cell pair: its corner gap reaches 2.0 only at
// δ ≥ 2.43. δ = 2.44 sits inside that window with margin on every
// side: same-cell house pair 2.10, well pair 2.04, palace ↔ house
// 2.11, facing half pairs in adjacent cells 2.24 — and it is the
// largest value that keeps the slot-0 house doorstep (45 + δ + 1.65
// + 0.9 = 49.99) inside its own cell, so the house→palace street
// route keeps its established shape and the lane-offset geometry
// keeps working. (δ = 2.45 puts that doorstep exactly on the row
// boundary z = 50.0, collapsing the route to one waypoint.) The old
// 1.9 left a 0.58-unit slit between the two founding houses — the
// palace-adjacent seam the owner circled (2026-12-05 22:38) — and a
// pinch cell at the duplex centre.
export const HALF_SLOT_OFFSET = 2.44;

// Offset half-footprint slots perpendicular to the 45-degree isometric camera view
// so two half-size buildings stand clearly side-by-side without overlapping.
export function cellSlotToWorld(
  row: number,
  col: number,
  footprint: 'full' | 'half',
  slot: SlotIndex
): { x: number; z: number } {
  const center = cellToWorldCenter(row, col);
  if (footprint === 'full') return center;
  const offset = HALF_SLOT_OFFSET;
  if (slot === 0) {
    return { x: center.x - offset, z: center.z + offset };
  }
  return { x: center.x + offset, z: center.z - offset };
}

export function worldToCell(
  x: number,
  z: number
): { row: number; col: number; id: number } | null {
  if (
    x < -PLAYABLE_HALF ||
    x >= PLAYABLE_HALF ||
    z < -PLAYABLE_HALF ||
    z >= PLAYABLE_HALF
  ) {
    return null;
  }
  const col = Math.floor((x + PLAYABLE_HALF) / CELL_SIZE);
  const row = Math.floor((z + PLAYABLE_HALF) / CELL_SIZE);
  if (row < 0 || row >= GRID_SIZE || col < 0 || col >= GRID_SIZE) {
    return null;
  }
  return { row, col, id: row * GRID_SIZE + col };
}

// V1.7 (owner 2026-12-10 12:13): the land around the kingdom
// represents desert, plains and plateaus; purchased land stays flat
// and normal. Smooth large-scale weights only — no visible grid or
// cubes ever, same terrain mesh, rebuild-time colour (speed kept).
export interface LandformWeights { desert: number; plain: number; plateau: number }

// V3.0 (owner: diversify the rest of the map randomly for all
// players; every new player appears on land, the map expands
// dynamically, each kingdom's terrain differs — ~20% similarity
// only): one deterministic terrain seed per kingdom. The seed
// only offsets/rotates the landform noise fields; terrain stays
// a continuous function of world coordinates, so expanding the
// map generates new terrain seamlessly with no extra cost.
// Default seed 0 = the founding kingdom's current terrain,
// byte-identical; shore/beach, purchased-flat and basin rules
// are seed-independent so the beach can never break.
let terrainSeedOffsets = { ox: 0, oz: 0, rot: 0, perm: [0, 1, 2], scale: 1, bias: 0, amp: 1 };
let currentTerrainPattern = 0;
export function getKingdomTerrainPatternIndex(): number { return currentTerrainPattern; }
export function deriveKingdomTerrainSeed(identity: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < identity.length; i++) {
    h ^= identity.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}
// Owner: map grows to hold 20 distinct neighbouring kingdoms,
// then appearance patterns repeat for the next 20 (21-40, ...).
export const KINGDOM_TERRAIN_PATTERN_COUNT = 20;
// V3.6 Flow twenty identities (inspected before overlay: all
// opaque 1024 JPEG, no text/buildings/borders; 6 volcanic,
// 7 lavender rows, 14 bamboo leaves, 17 terraces, 18 black
// plains and 19 limestone REJECTED for obvious concentric/row/
// rock repeat in 3x3 — their atlas slots reuse a calm accepted
// tile tinted, originals not shipped). Atlas tiles are bright
// seamless detail (mean ~205) multiplying these calm palettes,
// so overlaying can never darken the screen.
export interface KingdomTerrainPattern { name: string; desert: number; plain: number; plateau: number }
export const KINGDOM_TERRAIN_PATTERNS: KingdomTerrainPattern[] = [
  { name: 'emerald', desert: 0xd8c08a, plain: 0x6fae5e, plateau: 0xa98a5f },
  { name: 'northern', desert: 0xcbb489, plain: 0x5f8f5a, plateau: 0x8a6f52 },
  { name: 'dunes', desert: 0xe0bc7e, plain: 0xb7a86b, plateau: 0xc09a63 },
  { name: 'canyon', desert: 0xd69a72, plain: 0xa88a5e, plateau: 0xb57652 },
  { name: 'misty', desert: 0xc9bd97, plain: 0x87a878, plateau: 0x9a8a6d },
  { name: 'volcanic', desert: 0xb8a58e, plain: 0x7d9070, plateau: 0x77675e },
  { name: 'lavender', desert: 0xd8c49a, plain: 0xa9a3c0, plateau: 0xa58a76 },
  { name: 'rainforest', desert: 0xbfae7d, plain: 0x55854f, plateau: 0x7d7a52 },
  { name: 'white-coast', desert: 0xe8dcc0, plain: 0xb9c29a, plateau: 0xcbb493 },
  { name: 'autumn', desert: 0xd9b47e, plain: 0xa87f4f, plateau: 0x9c6a4a },
  { name: 'salt', desert: 0xeadfc8, plain: 0xcac0a4, plateau: 0xd8c6a8 },
  { name: 'pasture', desert: 0xd3bd8d, plain: 0x7cab63, plateau: 0xa89368 },
  { name: 'mangrove', desert: 0xc4b184, plain: 0x6f945f, plateau: 0x8d7c58 },
  { name: 'bamboo', desert: 0xcbb98c, plain: 0x5e9a68, plateau: 0x8a8a5c },
  { name: 'mediterranean', desert: 0xdec08d, plain: 0x93a86b, plateau: 0xb08d63 },
  { name: 'tundra', desert: 0xd8d2b8, plain: 0x9db08e, plateau: 0xb0a58e },
  { name: 'terraces', desert: 0xd9bd85, plain: 0x7fae5f, plateau: 0xb28a5a },
  { name: 'black-plains', desert: 0xbfa07c, plain: 0x7a7a52, plateau: 0x6f5a48 },
  { name: 'limestone', desert: 0xe2d4ae, plain: 0xa8b184, plateau: 0xc9bd9c },
  { name: 'coastal-pine', desert: 0xe0c491, plain: 0x7da06a, plateau: 0xa98a63 },
];
// Owner (2026-12-13): each kingdom up to 200 plots wide (was 50),
// length 300 plots in front of the king's castle and 400 behind
// it (was 100/100) so the map is bigger. Terrain diversity in
// every direction: seeded fields are continuous along the whole
// strip and a regional octave (below) rebalances biomes far from
// the centre, so no direction is one fixed terrain.
export const KINGDOM_MAX_WIDTH_PLOTS = 200;
export const KINGDOM_LENGTH_FRONT_PLOTS = 300;
export const KINGDOM_LENGTH_BACK_PLOTS = 400;
export const KINGDOM_MAX_LENGTH_PLOTS =
  KINGDOM_LENGTH_FRONT_PLOTS + KINGDOM_LENGTH_BACK_PLOTS;
export function isWithinKingdomStrip(
  widthOffsetFromCentre: number,
  lengthOffsetFromCastle = 0
): boolean {
  return Math.abs(widthOffsetFromCentre) < KINGDOM_MAX_WIDTH_PLOTS / 2 &&
    lengthOffsetFromCastle >= -KINGDOM_LENGTH_BACK_PLOTS &&
    lengthOffsetFromCastle < KINGDOM_LENGTH_FRONT_PLOTS;
}
export function kingdomTerrainPatternIndex(seed: number): number {
  return ((seed % KINGDOM_TERRAIN_PATTERN_COUNT) + KINGDOM_TERRAIN_PATTERN_COUNT) % KINGDOM_TERRAIN_PATTERN_COUNT;
}
// V3.89 (owner target: ~20% terrain similarity, not 30%): the
// hash-derived perm/bias/amp/scale left 25 of 190 pattern pairs
// above 20% same dominant+tier+relief band (mean 11.0%, worst
// pair 36.8%). Each of the 20 patterns now carries a designed
// row, chosen by measured search over the same annulus metric
// (shares kept sane, no single-biome kingdom): mean 7.5%, worst
// pair 14.0%, zero pairs above 20%. Layout offsets/rotation
// stay hash-derived per pattern; seed 0 founding terrain and
// the seed-independent shore are untouched.
const TERRAIN_PATTERN_FIELDS: ReadonlyArray<{
  perm: number[]; bias: number; amp: number; scale: number;
}> = [
  { perm: [0, 1, 2], bias: 0.186, amp: 0.572, scale: 1.362 },
  { perm: [1, 0, 2], bias: 0.02, amp: 1.4, scale: 1 },
  { perm: [1, 2, 0], bias: -0.18, amp: 0.9, scale: 0.5 },
  { perm: [1, 0, 2], bias: -0.001, amp: 0.525, scale: 1.428 },
  { perm: [0, 2, 1], bias: -0.18, amp: 1.15, scale: 1.5 },
  { perm: [1, 2, 0], bias: 0.12, amp: 0.9, scale: 1.25 },
  { perm: [1, 2, 0], bias: -0.08, amp: 1.15, scale: 1.5 },
  { perm: [1, 0, 2], bias: 0.02, amp: 0.9, scale: 1.7 },
  { perm: [0, 1, 2], bias: 0.02, amp: 0.9, scale: 1.7 },
  { perm: [2, 0, 1], bias: 0.02, amp: 1.15, scale: 1 },
  { perm: [1, 0, 2], bias: 0.12, amp: 1.4, scale: 0.5 },
  { perm: [0, 2, 1], bias: -0.28, amp: 1.15, scale: 0.75 },
  { perm: [0, 2, 1], bias: -0.18, amp: 0.65, scale: 0.75 },
  { perm: [2, 0, 1], bias: -0.08, amp: 0.9, scale: 0.5 },
  { perm: [2, 1, 0], bias: 0.22, amp: 1.4, scale: 0.5 },
  { perm: [2, 1, 0], bias: -0.08, amp: 1.7, scale: 1.7 },
  { perm: [1, 2, 0], bias: -0.08, amp: 1.7, scale: 0.5 },
  { perm: [0, 1, 2], bias: 0.02, amp: 1.7, scale: 1.7 },
  { perm: [2, 1, 0], bias: 0.02, amp: 1.7, scale: 1.7 },
  { perm: [1, 0, 2], bias: 0.22, amp: 0.4, scale: 1.25 },
];
export function setKingdomTerrainSeed(seed: number): void {
  if (!seed) { terrainSeedOffsets = { ox: 0, oz: 0, rot: 0, perm: [0, 1, 2], scale: 1, bias: 0, amp: 1 }; currentTerrainPattern = 0; return; }
  currentTerrainPattern = kingdomTerrainPatternIndex(seed);
  const pat = currentTerrainPattern + 1;
  const a = hash2D(pat * 131.7, 17.31), b = hash2D(43.77, pat * 197.3);
  const field = TERRAIN_PATTERN_FIELDS[currentTerrainPattern];
  terrainSeedOffsets = {
    ox: (a - 0.5) * 4000,
    oz: (b - 0.5) * 4000,
    rot: hash2D(pat * 269.1, 91.13) * Math.PI * 2,
    // Biome permutation per kingdom: which landform dominates
    // where differs, not just where the noise falls.
    perm: field.perm,
    scale: field.scale,
    bias: field.bias,
    amp: field.amp,
  };
}
function seededPoint(x: number, z: number): { x: number; z: number } {
  const { ox, oz, rot, scale } = terrainSeedOffsets;
  if (rot === 0 && ox === 0 && oz === 0) return { x, z };
  const dx = (x - 45) * scale, dz = (z - 45) * scale;
  const c = Math.cos(rot), sn = Math.sin(rot);
  return { x: 45 + dx * c - dz * sn + ox, z: 45 + dx * sn + dz * c + oz };
}

export function getLandformWeightsAt(x: number, z: number): LandformWeights {
  // V2.0: V1.8/V1.9 guards sampled the ring around (0,0), but the
  // founding kingdom sits at world (45,45) (rows/cols 9..11), where
  // plateau was only ~7% of the visible annulus — live check 12:25
  // saw a uniform grey-brown void. Noise offset/thresholds chosen
  // by measurement so all three biomes decisively share the real
  // annulus (18..50 units around 45,45), day and night.
  // V2.4 (owner 14:06-14:08: whole ground reads as filth, not
  // nature): V2.3 weights switched up to 0.97 in one world unit —
  // hard dirt-patch borders and height cliffs. Larger landforms
  // (lower frequency, anchored at the kingdom centre so biomes and
  // seeded forests stay put), wider smoothstep, gentler sharpening:
  // measured max switch 0.22/unit, annulus shares ~41/33/26.
  // V2.5 (V2.4 live check failed: blurred green/brown patches, no
  // natural texture): domain-warp the sample point so biome
  // boundaries wander organically instead of forming smooth
  // airbrush blobs, and sharpen gently so ecotones mix like real
  // ground instead of patch cores with dissolving edges.
  const sp = seededPoint(x, z);
  const warpX = fbmNoise(sp.x * 0.016 + 11.3, sp.z * 0.016 - 7.1) * 13;
  const warpZ = fbmNoise(sp.x * 0.016 - 4.6, sp.z * 0.016 + 9.8) * 13;
  const wx = sp.x + warpX;
  const wz = sp.z + warpZ;
  const plateauNoise = fbmNoise((wx - 45) * 0.019 + (45 * 0.03 - 16), (wz - 45) * 0.019 + (45 * 0.03 + 20));
  const plainNoise = fbmNoise((wx - 45) * 0.021 + (45 * 0.034 - 4.8), (wz - 45) * 0.021 + (45 * 0.034 + 9.1));
  const plateau = THREE.MathUtils.smoothstep(plateauNoise + terrainSeedOffsets.bias, -0.18, 0.34);
  const plain = THREE.MathUtils.smoothstep(plainNoise - terrainSeedOffsets.bias, -0.18, 0.34) * (1 - plateau);
  const desert = Math.max(0.08, 1 - plateau - plain);
  const d2 = desert ** 1.25, p2 = plain ** 1.25, t2 = plateau ** 1.25;
  const sum = d2 + p2 + t2;
  const w = [d2 / sum, p2 / sum, t2 / sum];
  const perm = terrainSeedOffsets.perm;
  const base = { desert: w[perm[0]], plain: w[perm[1]], plateau: w[perm[2]] };
  // V3.196 (احمد: terrain diversity in all directions, dynamic and
  // flexible, same terrain types in varied places): far from the
  // founding centre a slow regional field (seeded, so each kingdom
  // differs) rotates biome emphasis, so travelling any direction
  // crosses desert/plain/plateau in changing order instead of one
  // fixed biome. Fade starts beyond the founding annulus, so the
  // centre, beach and purchased land are byte-identical; cost is
  // two fbm samples only where the fade is active (rebuild-time).
  const distC = Math.hypot(x - 45, z - 45);
  if (distC <= 120) return base;
  const fade = Math.min(1, (distC - 120) / 480) * 0.45;
  const r1 = fbmNoise(sp.x * 0.004 + 31.7, sp.z * 0.004 - 17.9);
  const r2 = fbmNoise(sp.x * 0.004 - 23.1, sp.z * 0.004 + 41.3);
  const reg = [Math.max(0.12, 0.34 + r1 * 0.55), Math.max(0.12, 0.33 + r2 * 0.55),
    Math.max(0.12, 0.33 - (r1 + r2) * 0.28)];
  const rs = reg[0] + reg[1] + reg[2];
  return {
    desert: base.desert * (1 - fade) + (reg[perm[0]] / rs) * fade,
    plain: base.plain * (1 - fade) + (reg[perm[1]] / rs) * fade,
    plateau: base.plateau * (1 - fade) + (reg[perm[2]] / rs) * fade,
  };
}

// Purchased-land registry: one scene, set on every state sync, so
// every ground-height caller (buildings, people, lamps, wilderness)
// agrees with the flattened purchased terrain mesh.
let ownedCoordsForTerrain: Array<{ x: number; z: number }> = [];
const ownedCellKeysForTerrain = new Set<string>();
export function setOwnedCoordsForTerrain(
  coords: Array<{ x: number; z: number }>
): void {
  ownedCoordsForTerrain = coords;
  ownedCellKeysForTerrain.clear();
  for (const c of coords) {
    ownedCellKeysForTerrain.add(`${Math.round(c.x / CELL_SIZE)},${Math.round(c.z / CELL_SIZE)}`);
  }
}
// Fast purchased blend: blend radius 3.2 < cell 10, so only the 3x3
// neighbouring cells can matter — citizen ground checks stay cheap.
function getPurchasedBlendAt(x: number, z: number): number {
  if (ownedCoordsForTerrain.length === 0) return 0;
  const cx = Math.round(x / CELL_SIZE);
  const cz = Math.round(z / CELL_SIZE);
  let near = false;
  for (let i = -1; i <= 1 && !near; i++)
    for (let j = -1; j <= 1; j++)
      if (ownedCellKeysForTerrain.has(`${cx + i},${cz + j}`)) { near = true; break; }
  return near ? getOwnedBlendAt(x, z, ownedCoordsForTerrain) : 0;
}

// Continuous smooth landform elevation: desert dunes, low plains,
// elevated flat-topped plateaus toward and beyond island borders.
export function getBaseDesertHeight(x: number, z: number): number {
  // V2.0: relief grows with distance from the founding kingdom
  // centre (45,45), not from world origin — the old origin-based
  // relief put full outer dunes on one side of the kingdom only.
  const distKingdom = Math.hypot(x - 45, z - 45);
  const sp = seededPoint(x, z);
  const edgeFactor = THREE.MathUtils.smoothstep(distKingdom, 46, 125);
  const relief = 0.35 + 0.65 * THREE.MathUtils.smoothstep(distKingdom, 24, 75);
  const w = getLandformWeightsAt(x, z);
  const gentleCenter = fbmNoise(sp.x * 0.025, sp.z * 0.025) * 0.22;
  const outerDunes =
    edgeFactor === 0
      ? 0
      : (fbmNoise(sp.x * 0.01 + 7.3, sp.z * 0.01 - 4.1) * 0.5 + 0.5) * 5.2 * edgeFactor +
        Math.sin(x * 0.032 + z * 0.021) * 0.9 * edgeFactor;
  const desertH = gentleCenter + outerDunes;
  const plainH = 0.25 + fbmNoise(sp.x * 0.016 + 3.1, sp.z * 0.016 - 8.6) * 0.28;
  // V2.4 plateau form: broad flat top with readable slopes — height
  // saturates across the plateau core (smoothstep of the same
  // weight that paints it) with a whisper of terracing, instead of
  // a dirt-coloured lump that keeps rising to a point.
  const plateauCore = THREE.MathUtils.smoothstep(w.plateau, 0.15, 0.9);
  // V2.5: organic mesa — top undulates gently and slopes erode
  // unevenly, instead of a sharp-edged geometric slab.
  const slopeBand = plateauCore * (1 - plateauCore) * 4;
  const plateauRaw = (0.7 + 5.9 * plateauCore) * relief +
    fbmNoise(sp.x * 0.03, sp.z * 0.03) * 0.08 +
    fbmNoise(sp.x * 0.022 + 5.2, sp.z * 0.022 - 3.4) * 0.38 * plateauCore +
    fbmNoise(sp.x * 0.055 - 8.1, sp.z * 0.055 + 6.3) * 0.22 * slopeBand;
  // Gentle terracing via smooth sine, never round(): rounding
  // stepped the height and re-created cliff edges on the slopes.
  const plateauH = plateauRaw +
    Math.sin(plateauRaw * 2.4) * 0.06 * plateauCore;
  // Round-1 graphics: a far dune ridge for horizon silhouette.
  const ridgeFactor = THREE.MathUtils.smoothstep(distKingdom, 64, 155);
  const duneRidge =
    ridgeFactor === 0
      ? 0
      : ridgeFactor *
        ((fbmNoise(sp.x * 0.006 - 3.7, sp.z * 0.006 + 9.2) * 0.5 + 0.5) * 6.5 +
          Math.max(0, Math.sin(x * 0.016 + z * 0.01 + 1.7)) * 2.6);
  // Plains stay low, but V2.4 blends linearly with a soft height
  // cap: the old squared suppression multiplied tall far relief
  // into 2.7/unit cliffs where a plain met a dune ridge.
  const landH = w.desert * desertH + w.plateau * plateauH + duneRidge * w.desert;
  // V3.1253 owner map realism: tighter soft cap so dune/plateau
  // slopes roll instead of cliff-stepping between vertices.
  const cappedLandH = 3.4 * Math.tanh(landH / 3.4);
  return (w.plain * plainH + (1 - w.plain) * cappedLandH) * terrainSeedOffsets.amp;
}

// Signed distance to the sea (negative inside). V3.2: ONE
// smooth signed-distance field for every direction (ChatGPT
// direction) — rounded-cell SDFs joined by polynomial
// smooth-min, so staircase corners (30,-10), (40,20), ... are
// circular arcs in the field itself, never pointed tongues.
// Water polygon, sand colour and terrain height all read
// getSeaShoreDistAt built on this field.
function getSeaBoxDistAt(
  x: number,
  z: number,
  seaCoords: Array<{ x: number; z: number }>
): number {
  const half = CELL_SIZE * 0.5;
  const r = 5;
  let d = Infinity;
  for (let i = 0; i < seaCoords.length; i++) {
    const sc = seaCoords[i];
    const qx = Math.abs(x - sc.x) - (half - r);
    const qz = Math.abs(z - sc.z) - (half - r);
    const cell = Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) +
      Math.min(Math.max(qx, qz), 0) - r;
    if (d === Infinity) { d = cell; continue; }
    // V3.4 (V3.3 live): k=12 left the staircase corner north of
    // the bay as a sharp SW tongue (shoreline jumped 3.2u/1z);
    // k=18 rounds every staircase corner into a curved shore.
    const k = 18;
    const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (cell - d) / k));
    d = cell * (1 - h) + d * h - k * h * (1 - h);
  }
  // Smooth-min bulges the sea ~3u past cell edges; offset back
  // so the shoreline/beach keep their readable width.
  return d + 2.5;
}

// V2.3 (owner phone 2026-12-10 14:00): «ازاي هضاب مدغوشه. داخله
// ع بحر» — the old sea depression only subtracted up to 2.25 from
// the full landform height, so a plateau (up to ~7 high, terracotta)
// stood inside/over the water. The sea basin now OWNS its ground:
// blend 1 inside the sea and across the shore ring, fading to 0
// only 8 units out, so plateau height AND colour are fully
// replaced by a low clean seabed/shore before water is reached.
// V2.5: shore distance is noise-perturbed outside the sea cells so
// the basin/shore edge wanders like a natural coast instead of a
// uniform pale ring around a rectangle. Inside the cells the raw
// distance rules, so the basin still fully owns the water (V2.3).
// V2.7: a sea touching the north/east playable edge continues past
// it to the horizon (water shape: extendSeaLoopToHorizon), so the
// basin must own that extension too — otherwise wilderness terrain
// beyond the edge rises through the water and the sea ends inland.
const seaEdgeCache = new WeakMap<
  Array<{ x: number; z: number }>,
  { eastMaxZ: number | null; northMinX: number | null;
    corner: { x: number; z: number } | null }
>();
function seaEdgeInfo(seaCoords: Array<{ x: number; z: number }>) {
  let info = seaEdgeCache.get(seaCoords);
  if (!info) {
    let eastMaxZ: number | null = null;
    let northMinX: number | null = null;
    let southZ = -Infinity;
    for (const sc of seaCoords) {
      if (sc.x >= PLAYABLE_HALF - CELL_SIZE / 2 - 0.1)
        eastMaxZ = eastMaxZ === null ? sc.z : Math.max(eastMaxZ, sc.z);
      if (sc.z <= -PLAYABLE_HALF + CELL_SIZE / 2 + 0.1)
        northMinX = northMinX === null ? sc.x : Math.min(northMinX, sc.x);
      southZ = Math.max(southZ, sc.z);
    }
    // V3.1: SW corner of the southernmost sea row — the L corner
    // NE of shop/tower that rendered as a pointed wedge (V3.0 live).
    let corner: { x: number; z: number } | null = null;
    if (eastMaxZ !== null && northMinX !== null) {
      let minX = Infinity;
      for (const sc of seaCoords)
        if (sc.z === southZ) minX = Math.min(minX, sc.x);
      corner = { x: minX - CELL_SIZE / 2, z: southZ + CELL_SIZE / 2 };
    }
    info = { eastMaxZ, northMinX, corner };
    seaEdgeCache.set(seaCoords, info);
  }
  return info;
}
// V3.1: horizon-extension shores curve away instead of running
// straight (straight south edge east = sand tongue, V3.0 live).
export function eastExtensionShoreZ(x: number, southEdgeZ: number): number {
  const dx = Math.max(0, x - PLAYABLE_HALF);
  return southEdgeZ - 28 * (1 - Math.exp(-dx / 22)) - 3 * (1 - Math.cos(dx * 0.15)) - 3.5 * Math.sin(dx * 0.25) * (dx / (dx + 10));
}
export function northExtensionShoreX(z: number, westEdgeX: number): number {
  const dz = Math.max(0, -PLAYABLE_HALF - z);
  return westEdgeX + 28 * (1 - Math.exp(-dz / 22)) + 3 * (1 - Math.cos(dz * 0.15)) + 3.5 * Math.sin(dz * 0.25) * (dz / (dz + 10));
}

export function getSeaShoreDistAt(
  x: number,
  z: number,
  seaCoords: Array<{ x: number; z: number }>
): number {
  let corner: { x: number; z: number } | null = null;
  if (seaCoords.length > 0) {
    const info = seaEdgeInfo(seaCoords);
    corner = info.corner;
    const { eastMaxZ, northMinX } = info;
    // Sea touching the map edge continues to the horizon. V3.1:
    // past the edge the shore CURVES (east shore bends north,
    // north shore bends east) — the old straight extension drew
    // a straight-edged sand tongue east and a sharp slit north
    // (V3.0 live stop beside «أرض 40»/«أرض 50»).
    if (eastMaxZ !== null && x >= PLAYABLE_HALF &&
        z <= eastMaxZ + CELL_SIZE / 2 + 3)
      return z - eastExtensionShoreZ(x, eastMaxZ + CELL_SIZE / 2) + shoreNoiseAt(x, z) * 1.8;
    if (eastMaxZ !== null && x >= PLAYABLE_HALF - 7 &&
        z <= eastMaxZ + 2 &&
        (z >= -PLAYABLE_HALF || x >= PLAYABLE_HALF))
      return -10;
    if (northMinX !== null && z <= -PLAYABLE_HALF &&
        x >= northMinX - CELL_SIZE / 2 - 3)
      return northExtensionShoreX(z, northMinX - CELL_SIZE / 2) - x + shoreNoiseAt(x, z) * 1.8;
    if (northMinX !== null && z <= -PLAYABLE_HALF + 7 &&
        x >= northMinX - 2 &&
        (x <= PLAYABLE_HALF || z <= -PLAYABLE_HALF))
      return -10;
  }
  let d = getSeaBoxDistAt(x, z, seaCoords);
  // V3.2 (V3.1 live: pointed sandy tongue NE of shop/tower):
  // V3.1's arc sign was inverted — max(d, 6-dist) grew a LAND
  // disc at the L corner. Correct fillet cuts the land tip:
  // smooth-min with (dist - R) expands the sea along a circular
  // arc, one signed-distance field for every direction, so
  // water polygon, sand colour and height share this contour.
  if (corner && x > corner.x - 14 && z < corner.z + 14) {
    const arc = Math.hypot(x - corner.x, z - corner.z) - 9.5;
    const k = 5;
    const h = THREE.MathUtils.clamp(0.5 + 0.5 * (arc - d) / k, 0, 1);
    d = arc * (1 - h) + d * h - k * h * (1 - h);
  }
  // V2.8: noise applies on BOTH sides of the edge (fading deep
  // inside), otherwise the dist=0 contour is not where the water
  // polygon — offset by the same noise — actually sits.
  const w = THREE.MathUtils.clamp((d + 6) / 3, 0, 1);
  // Keep water off the kingdom platform south of the corner.
  const platformGuard = corner ? THREE.MathUtils.smoothstep(z, corner.z, corner.z + 10) * 7 : 0;
  return d + shoreNoiseAt(x, z) * w + platformGuard;
}

// V3.2: ONE gentle shore noise everywhere (corner-only strong
// noise bent the coast pointed); water loop offsets by this
// exact function so polygon sits on the dist=0 contour.
export function shoreNoiseAt(x: number, z: number): number {
  return fbmNoise(x * 0.05 + 31.7, z * 0.05 - 17.3) * 2;
}

export function getSeaBasinBlendAt(
  x: number,
  z: number,
  seaCoords: Array<{ x: number; z: number }>
): number {
  if (seaCoords.length === 0) return 0;
  const d = getSeaShoreDistAt(x, z, seaCoords);
  // V2.8 (owner on V2.7: «حاسس بتداخل بين البحر واليابس» +
  // «مش معمول زي شاطي كده»): the basin fully owns a real beach
  // band 0→4.5u landward (V2.9 widened: 3.5u compressed to ~2.5u readable sand on the shop transect) of the shoreline, so no green/desert
  // land colour mixes into the shore; it releases only after the
  // beach, 4.5→10.5u.
  if (d <= 5.5) return 1; // V3.1 widened: stronger shore noise compressed dry band
  if (d >= 11.5) return 0;
  return 1 - THREE.MathUtils.smoothstep(d, 5.5, 11.5);
}

// V2.8 beach profile on the ONE shoreline distance: terrain
// crosses the water level exactly at dist 0 (the water polygon
// edge), seabed falls away inside, and a dry sandy beach rises
// gently above the water across dist 0→4.5 before land resumes.
// Before, the profile crossed water ~4u landward of the cell edge
// while the water polygon used unrelated noise — sea, wet tint
// and land overlapped.
function getSeaBasinHeightAt(dist: number): number {
  if (dist <= 0) {
    const deep = THREE.MathUtils.smoothstep(-dist, 0, 6.5); // V3.1253 gentler seabed slope
    return WATER_SURFACE_Y - 0.02 - 1.9 * deep;
  }
  return WATER_SURFACE_Y + 0.02 +
    THREE.MathUtils.smoothstep(dist, 0, 8) * 0.75;
}

// Smoothly depresses terrain inside sea cells with sloped natural shorelines.
export function getSeaDepressionAt(
  x: number,
  z: number,
  seaCoords: Array<{ x: number; z: number }>
): number {
  if (seaCoords.length === 0) return 0;
  const minBoxDist = getSeaBoxDistAt(x, z, seaCoords);
  if (minBoxDist > 2.8) return 0;
  const t = 1 - THREE.MathUtils.smoothstep(minBoxDist, -2.0, 2.8);
  return SEA_DEPTH * t;
}

// V3.41 (V3.40 sim: huge flat grey block وسط مباني Mohamed Nasr
// يحجب البيتين وصندوق الماس): MY horizon/detailed terrain relief
// (plateau/dunes up to ~5.8u at the 155u neighbour distance) was
// never cleared under neighbour kingdoms, so my grey plateau
// stood through his flat kingdom and hid his houses/diamond shop.
// Neighbour capitals are registered here; my terrain sinks below
// his patch across his whole playable kingdom and eases back to
// wilderness relief outside it. His own terrain/buildings/people
// (neighbourTerrainHeightAt, y>=0) are untouched.
let neighbourKingdomCenters: Array<{ x: number; z: number }> = [];
export function setNeighbourKingdomCenters(
  centers: Array<{ x: number; z: number }>
): void {
  neighbourKingdomCenters = centers.map((c) => ({ x: c.x, z: c.z }));
}
export function neighbourClearanceAt(x: number, z: number): number {
  let best = 0;
  for (const c of neighbourKingdomCenters) {
    const dx = Math.max(Math.abs(x - c.x) - 62, 0);
    const dz = Math.max(Math.abs(z - c.z) - 62, 0);
    const d = Math.hypot(dx, dz);
    const v = 1 - THREE.MathUtils.smoothstep(d, 0, 28);
    if (v > best) best = v;
  }
  return best;
}

export function getTerrainHeightAt(
  x: number,
  z: number,
  seaCoords: Array<{ x: number; z: number }>
): number {
  // Purchased land is flat and normal (owner 2026-12-10 12:13);
  // desert/plains/plateaus shape only what surrounds it.
  const ownedBlend = getPurchasedBlendAt(x, z);
  const base = getBaseDesertHeight(x, z) * (1 - ownedBlend);
  const clearance = neighbourClearanceAt(x, z);
  if (clearance > 0) {
    // Below his terrain patch (y>=-0.06) everywhere it covers.
    const cleared = base * (1 - clearance) + -0.25 * clearance;
    if (seaCoords.length === 0) return cleared;
    const basin0 = getSeaBasinBlendAt(x, z, seaCoords) * (1 - ownedBlend);
    if (basin0 === 0) return cleared;
    const basinH0 = getSeaBasinHeightAt(getSeaShoreDistAt(x, z, seaCoords));
    return cleared * (1 - basin0) + basinH0 * basin0;
  }
  if (seaCoords.length === 0) return base;
  // V2.3: basin replaces (never merely dents) landform height, so
  // no plateau can stand in the water or on the shore.
  // Owner: the ready sea must not consume purchased empty plots
  // or turn them into sea/beach — owned land stays flat/normal
  // even directly beside the water.
  const basin = getSeaBasinBlendAt(x, z, seaCoords) * (1 - ownedBlend);
  if (basin === 0) return base;
  const basinH = getSeaBasinHeightAt(getSeaShoreDistAt(x, z, seaCoords));
  return base * (1 - basin) + basinH * basin;
}

// Smooth ownership blend factor (0 = neutral wilderness, 1 = owned territory)
export function getOwnedBlendAt(
  x: number,
  z: number,
  ownedCoords: Array<{ x: number; z: number }>
): number {
  if (ownedCoords.length === 0) return 0;
  const half = CELL_SIZE * 0.5;
  let minDist = Infinity;

  for (let i = 0; i < ownedCoords.length; i++) {
    const oc = ownedCoords[i];
    const dx = Math.max(Math.abs(x - oc.x) - half, 0);
    const dz = Math.max(Math.abs(z - oc.z) - half, 0);
    if (dx === 0 && dz === 0) {
      return 1;
    }
    const d = Math.hypot(dx, dz);
    if (d < minDist) minDist = d;
  }

  if (minDist > 3.2) return 0;
  return 1 - THREE.MathUtils.smoothstep(minDist, 0, 3.2);
}

// V3.40 (V3.39 sim: houses flat patch, diamond shop red slab, huge
// grey mass over palace, no people): neighbour patch relief was
// uncapped — plateau+dunes+ridge stack to ~9u at patch edges, a
// grey mountain in front of his palace — and flattening ended
// 3.2u past owned cells, so coarse-patch slopes crossed his short
// buildings and people. His owned land + a full margin is dead
// flat like mine, relief eases in over 16u and is capped at 1.5u:
// his terrain identity (seed/pattern colours) stays, nothing can
// bury or obscure his buildings, skins or people.
export function neighbourTerrainHeightAt(
  x: number,
  z: number,
  ownedCoords: Array<{ x: number; z: number }>
): number {
  const half = CELL_SIZE * 0.5;
  let minDist = Infinity;
  for (const oc of ownedCoords) {
    const dx = Math.max(Math.abs(x - oc.x) - half, 0);
    const dz = Math.max(Math.abs(z - oc.z) - half, 0);
    const d = Math.hypot(dx, dz);
    if (d < minDist) minDist = d;
  }
  const flat = ownedCoords.length === 0
    ? 0
    : 1 - THREE.MathUtils.smoothstep(minDist, 6, 22);
  const relief = Math.min(1.5, Math.max(0, getBaseDesertHeight(x, z)) * 0.35);
  return relief * (1 - flat);
}

// V3.42 (V3.41 sim: his terrain a pale flat diamond slab floating
// over fog, no natural ground): the neighbour patch ended in a
// hard square edge meeting nothing. The patch now blends into the
// surrounding world terrain across its rim — fully his terrain
// inside 68u of his centre, exactly the surrounding ground height
// at the 92.5u border — so his kingdom sits IN the world, never
// on a floating plate. px/pz are patch-local (centre 0,0).
export function neighbourPatchEdgeBlend(px: number, pz: number): number {
  const borderDist = Math.max(Math.abs(px), Math.abs(pz));
  return 1 - THREE.MathUtils.smoothstep(borderDist, 68, 90);
}
export function neighbourPatchHeightAt(
  px: number,
  pz: number,
  ownedCoords: Array<{ x: number; z: number }>,
  surroundingHeight: number,
  seaCoords: Array<{ x: number; z: number }> = []
): number {
  const blend = neighbourPatchEdgeBlend(px, pz);
  // V3.45 (owner: neighbour terrain «مش حقيقية»): inside the patch
  // his height is the OWNER height field itself — full relief, his
  // sea basin/shore, his owned-land flattening — never the old
  // invented x0.35 relief capped at 1.5. Caller sets his seed and
  // his owned coords (setOwnedCoordsForTerrain) before sampling,
  // exactly as his own view does. Only the rim blends into the
  // surrounding world so kingdoms sit in one connected ground.
  void ownedCoords;
  // V3.201 (owner phone: other kingdoms' terrain not level, nature
  // fake): inside his playable kingdom the ground is LEVEL like
  // his own purchased land (buildings/people stand at y~0), with
  // only his real sea basin dipping below; full relief was
  // burying/floating buildings. Natural relief returns outside.
  const lx = px + 45, lz = pz + 45;
  let level = 0;
  if (seaCoords.length) {
    const basin = getSeaBasinBlendAt(lx, lz, seaCoords);
    if (basin > 0) level = getSeaBasinHeightAt(getSeaShoreDistAt(lx, lz, seaCoords)) * basin;
  }
  const his = level - 0.06;
  return (surroundingHeight - 0.04) * (1 - blend) + his * blend;
}

// Traces exact outer perimeter loops of an arbitrary set of grid cells.
// Interior shared edges cancel automatically; produces smooth organic rounded polygons.
export function extractUnionLoops(cellSet: Set<string>): Array<Array<{ x: number; z: number }>> {
  if (cellSet.size === 0) return [];

  // Directed boundary edges in integer grid corner coordinates (0..GRID_SIZE)
  // Using clockwise winding around each cell in (col=X, row=Z):
  // Top (north):    (c, r) -> (c+1, r)
  // Right (east):   (c+1, r) -> (c+1, r+1)
  // Bottom (south): (c+1, r+1) -> (c, r+1)
  // Left (west):    (c, r+1) -> (c, r)
  type DirEdge = { x1: number; z1: number; x2: number; z2: number; used: boolean };
  const edges: DirEdge[] = [];
  const byStart = new Map<string, DirEdge[]>();

  const addEdge = (x1: number, z1: number, x2: number, z2: number) => {
    const edge: DirEdge = { x1, z1, x2, z2, used: false };
    edges.push(edge);
    const k = `${x1},${z1}`;
    const list = byStart.get(k);
    if (list) list.push(edge);
    else byStart.set(k, [edge]);
  };

  for (const key of cellSet) {
    const [rStr, cStr] = key.split(',');
    const r = Number(rStr);
    const c = Number(cStr);

    if (!cellSet.has(`${r - 1},${c}`)) addEdge(c, r, c + 1, r);
    if (!cellSet.has(`${r},${c + 1}`)) addEdge(c + 1, r, c + 1, r + 1);
    if (!cellSet.has(`${r + 1},${c}`)) addEdge(c + 1, r + 1, c, r + 1);
    if (!cellSet.has(`${r},${c - 1}`)) addEdge(c, r + 1, c, r);
  }

  const loops: Array<Array<{ x: number; z: number }>> = [];

  for (const startEdge of edges) {
    if (startEdge.used) continue;

    const rawPts: Array<{ gx: number; gz: number }> = [];
    let current: DirEdge | undefined = startEdge;
    let safety = 0;

    while (current && !current.used && safety < 2000) {
      safety += 1;
      current.used = true;
      rawPts.push({ gx: current.x1, gz: current.z1 });

      const nextKey: string = `${current.x2},${current.z2}`;
      const candidates: DirEdge[] = (byStart.get(nextKey) ?? []).filter((e) => !e.used);
      if (candidates.length === 0) break;

      if (candidates.length === 1) {
        current = candidates[0];
      } else {
        // Resolve diagonal pinch by choosing the sharpest right turn
        const inDx = current.x2 - current.x1;
        const inDz = current.z2 - current.z1;
        let best = candidates[0];
        let bestScore = -Infinity;
        for (const cand of candidates) {
          const outDx = cand.x2 - cand.x1;
          const outDz = cand.z2 - cand.z1;
          // Cross product in XZ (positive = right turn in clockwise winding)
          const cross = inDx * outDz - inDz * outDx;
          const dot = inDx * outDx + inDz * outDz;
          const score = cross * 2 - dot;
          if (score > bestScore) {
            bestScore = score;
            best = cand;
          }
        }
        current = best;
      }
    }

    if (rawPts.length < 3) continue;

    // Remove collinear mid-points so corners round cleanly
    const simplified: Array<{ x: number; z: number }> = [];
    const n = rawPts.length;
    for (let i = 0; i < n; i++) {
      const prev = rawPts[(i - 1 + n) % n];
      const curr = rawPts[i];
      const next = rawPts[(i + 1) % n];
      const dx1 = curr.gx - prev.gx;
      const dz1 = curr.gz - prev.gz;
      const dx2 = next.gx - curr.gx;
      const dz2 = next.gz - curr.gz;
      if (dx1 * dz2 - dz1 * dx2 !== 0) {
        simplified.push({
          x: (curr.gx - GRID_SIZE / 2) * CELL_SIZE,
          z: (curr.gz - GRID_SIZE / 2) * CELL_SIZE,
        });
      }
    }

    if (simplified.length >= 3) {
      loops.push(simplified);
    }
  }

  return loops;
}

// Inflates/deflates a clockwise XZ polygon outward by `offset` units along corner bisectors
export function offsetPolygonLoop(
  loop: Array<{ x: number; z: number }>,
  offset: number
): Array<{ x: number; z: number }> {
  if (Math.abs(offset) < 0.001) return loop;
  const n = loop.length;
  const out: Array<{ x: number; z: number }> = [];

  for (let i = 0; i < n; i++) {
    const prev = loop[(i - 1 + n) % n];
    const curr = loop[i];
    const next = loop[(i + 1) % n];

    const e1x = curr.x - prev.x;
    const e1z = curr.z - prev.z;
    const l1 = Math.hypot(e1x, e1z) || 1;
    // Outward normal for clockwise loop in XZ: (dz, -dx)
    const n1x = e1z / l1;
    const n1z = -e1x / l1;

    const e2x = next.x - curr.x;
    const e2z = next.z - curr.z;
    const l2 = Math.hypot(e2x, e2z) || 1;
    const n2x = e2z / l2;
    const n2z = -e2x / l2;

    let bx = n1x + n2x;
    let bz = n1z + n2z;
    const bl = Math.hypot(bx, bz) || 1;
    bx /= bl;
    bz /= bl;

    const dot = Math.max(0.45, bx * n1x + bz * n1z);
    const miter = Math.min(2.0, 1 / dot) * offset;

    out.push({
      x: curr.x + bx * miter,
      z: curr.z + bz * miter,
    });
  }

  return out;
}

// V2.5: organic shoreline — subdivide the cell-union loop and
// offset each point along its outward normal by deterministic
// noise, so the water edge coves and bulges like a natural coast
// instead of a rounded rectangle strip. Same loop winding.
// V2.7: push the north/east map-edge vertices of a sea loop out to
// the terrain horizon, so the water never terminates inland or at
// the playable border; the coast side is unchanged.
export function extendSeaLoopToHorizon(
  loop: Array<{ x: number; z: number }>
): Array<{ x: number; z: number }> {
  const HORIZON = WORLD_HORIZON;
  return loop.map((p) => ({
    x: p.x >= PLAYABLE_HALF - 0.1 ? HORIZON : p.x,
    z: p.z <= -PLAYABLE_HALF + 0.1 ? -HORIZON : p.z,
  }));
}

export function buildOrganicShoreLoop(
  loop: Array<{ x: number; z: number }>,
  seaCoords?: Array<{ x: number; z: number }>
): Array<{ x: number; z: number }> {
  // V3.2: water polygon IS the dist=0 contour of the one SDF
  // (marching squares) — Chaikin+projection of the cell loop
  // spiked at (50,20) even when the field contour was smooth.
  if (seaCoords && seaCoords.length > 0) {
    const step = 2;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of loop) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
    }
    minX -= 12; maxX += 12; minZ -= 12; maxZ += 12;
    // V3.8 chunked contour: detailed SDF only inside fog range;
    // horizon terrain/water dissolve beyond it (no 1600u grid).
    minX=Math.max(minX,-340); maxX=Math.min(maxX,340);
    minZ=Math.max(minZ,-340); maxZ=Math.min(maxZ,340);
    const nx = Math.ceil((maxX - minX) / step) + 1;
    const nz = Math.ceil((maxZ - minZ) / step) + 1;
    const val = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++)
        val[j * nx + i] = getSeaShoreDistAt(minX + i * step, minZ + j * step, seaCoords);
    type Pt = { x: number; z: number };
    const segs: Array<[Pt, Pt]> = [];
    const interp = (ax: number, az: number, av: number, bx: number, bz: number, bv: number): Pt => {
      const t = av / (av - bv || 1);
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t };
    };
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const x0 = minX + i * step, z0 = minZ + j * step;
      const v00 = val[j * nx + i], v10 = val[j * nx + i + 1];
      const v01 = val[(j + 1) * nx + i], v11 = val[(j + 1) * nx + i + 1];
      const pts: Pt[] = [];
      if ((v00 < 0) !== (v10 < 0)) pts.push(interp(x0, z0, v00, x0 + step, z0, v10));
      if ((v10 < 0) !== (v11 < 0)) pts.push(interp(x0 + step, z0, v10, x0 + step, z0 + step, v11));
      if ((v01 < 0) !== (v11 < 0)) pts.push(interp(x0, z0 + step, v01, x0 + step, z0 + step, v11));
      if ((v00 < 0) !== (v01 < 0)) pts.push(interp(x0, z0, v00, x0, z0 + step, v01));
      if (pts.length === 2) segs.push([pts[0], pts[1]]);
      else if (pts.length === 4) { segs.push([pts[0], pts[1]]); segs.push([pts[2], pts[3]]); }
    }
    const key = (p: Pt) => `${Math.round(p.x * 20)},${Math.round(p.z * 20)}`;
    const byKey = new Map<string, number[]>();
    segs.forEach((sg, idx) => {
      for (const p of sg) {
        const k = key(p);
        const list = byKey.get(k);
        if (list) list.push(idx); else byKey.set(k, [idx]);
      }
    });
    const used = new Set<number>();
    let best: Pt[] = [];
    for (let s0 = 0; s0 < segs.length; s0++) {
      if (used.has(s0)) continue;
      const chain: Pt[] = [segs[s0][0], segs[s0][1]];
      used.add(s0);
      for (let guard = 0; guard < segs.length + 2; guard++) {
        const tail = chain[chain.length - 1];
        const cand = (byKey.get(key(tail)) ?? []).filter((i) => !used.has(i));
        if (!cand.length) break;
        const idx = cand[0];
        used.add(idx);
        const [a, b] = segs[idx];
        chain.push(key(a) === key(tail) ? b : a);
      }
      if (chain.length > best.length) best = chain;
    }
    if (best.length >= 8) {
      for (let pass = 0; pass < 7; pass++) {
        const prev = best.map((p) => ({ ...p }));
        for (let i = 1; i < best.length - 1; i++) {
          best[i].x += ((prev[i - 1].x + prev[i + 1].x) / 2 - best[i].x) * 0.35;
          best[i].z += ((prev[i - 1].z + prev[i + 1].z) / 2 - best[i].z) * 0.35;
        }
      }
      let cut = best;
      for (let pass = 0; pass < 3; pass++) {
        const next: Pt[] = [];
        for (let i = 0; i < cut.length; i++) {
          const a = cut[i], b = cut[(i + 1) % cut.length];
          next.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 });
          next.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 });
        }
        cut = next;
      }
      return cut;
    }
  }
  // V2.7: Chaikin corner-cutting on the cell-union vertices first,
  // so staircase coast corners become a curve instead of straight
  // angular edges (the V2.6 live wedge).
  // V3.0: pre-subdivide long cell-union edges first — Chaikin on
  // an 80u edge cut the coast corner diagonally 15u inland,
  // folding the shore into the angular tongue/bay of V2.9 live.
  let smooth: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < loop.length; i++) {
    const a = loop[i];
    const b = loop[(i + 1) % loop.length];
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 5));
    for (let k = 0; k < steps; k++)
      smooth.push({ x: a.x + (b.x - a.x) * (k / steps), z: a.z + (b.z - a.z) * (k / steps) });
  }
  for (let iter = 0; iter < 2 && smooth.length >= 4; iter++) {
    const cut: Array<{ x: number; z: number }> = [];
    for (let i = 0; i < smooth.length; i++) {
      const a = smooth[i];
      const b = smooth[(i + 1) % smooth.length];
      cut.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 });
      cut.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 });
    }
    smooth = cut;
  }
  const pts: Array<{ x: number; z: number }> = [];
  const n = smooth.length;
  for (let i = 0; i < n; i++) {
    const a = smooth[i];
    const b = smooth[(i + 1) % n];
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const steps = Math.max(2, Math.round(len / 2));
    // Outward normal for clockwise XZ loop: (dz, -dx).
    const nx = (b.z - a.z) / len;
    const nz = -(b.x - a.x) / len;
    for (let sIdx = 0; sIdx < steps; sIdx++) {
      const t = sIdx / steps;
      const px = a.x + (b.x - a.x) * t;
      const pz = a.z + (b.z - a.z) * t;
      // V2.8: offset by the SAME noise getSeaShoreDistAt adds, so
      // the water edge sits on the dist=0 shoreline contour where
      // terrain crosses the water level and the beach begins —
      // one decisive coast line, no water over land/beach.
      const off = -shoreNoiseAt(px, pz);
      let qx = px + nx * off;
      let qz = pz + nz * off;
      // Chaikin cuts convex corners inward; project coast points
      // back onto the dist=0 contour along the outward normal.
      if (seaCoords && qx < PLAYABLE_HALF && qz > -PLAYABLE_HALF) {
        for (let iter = 0; iter < 4; iter++) {
          const d = getSeaShoreDistAt(qx, qz, seaCoords);
          if (Math.abs(d) < 0.05) break;
          const e = 0.6;
          const gx = getSeaShoreDistAt(qx + e, qz, seaCoords) -
            getSeaShoreDistAt(qx - e, qz, seaCoords);
          const gz = getSeaShoreDistAt(qx, qz + e, seaCoords) -
            getSeaShoreDistAt(qx, qz - e, seaCoords);
          const gl = Math.hypot(gx, gz) || 1;
          qx -= (gx / gl) * d * 0.9;
          qz -= (gz / gl) * d * 0.9;
        }
      }
      pts.push({ x: qx, z: qz });
    }
  }
  // V3.0: V2.9 pruned folded points, leaving 5-10u straight gaps
  // the water spline drew as an angular tongue/wedge over a bay
  // (live stop NE of the tower). Never delete coast points:
  // Laplacian-smooth them (horizon run untouched), reproject to
  // the dist=0 contour, and subdivide any long segment so the
  // rendered coast is one dense gentle curve.
  const isHorizon = (p: { x: number; z: number }) =>
    p.x >= PLAYABLE_HALF || p.z <= -PLAYABLE_HALF;
  // Smoothing must not drag the coast toward horizon vertices.
  const nearHorizon = (p: { x: number; z: number }) =>
    p.x > PLAYABLE_HALF - 7 || p.z < -PLAYABLE_HALF + 7;
  if (seaCoords) {
    // East/north edge points offset into the deep-water extension
    // (dist=-10, zero gradient) can never project to the contour
    // and dent the polygon into a bay; the horizon run replaces
    // them. Coast points (dist~0) are never dropped.
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      if (!isHorizon(p) && getSeaShoreDistAt(p.x, p.z, seaCoords) < -3)
        pts.splice(i, 1);
    }
    for (const p of pts) {
      if (isHorizon(p)) continue;
      for (let iter = 0; iter < 3; iter++) {
        const d = getSeaShoreDistAt(p.x, p.z, seaCoords);
        if (Math.abs(d) < 0.05) break;
        const e = 0.6;
        const gx = getSeaShoreDistAt(p.x + e, p.z, seaCoords) -
          getSeaShoreDistAt(p.x - e, p.z, seaCoords);
        const gz = getSeaShoreDistAt(p.x, p.z + e, seaCoords) -
          getSeaShoreDistAt(p.x, p.z - e, seaCoords);
        const gl = Math.hypot(gx, gz) || 1;
        p.x -= (gx / gl) * d * 0.7;
        p.z -= (gz / gl) * d * 0.7;
      }
    }
  }
  for (let pass = 0; pass < 3; pass++) {
    const prev = pts.map((p) => ({ ...p }));
    for (let i = 0; i < pts.length; i++) {
      if (nearHorizon(pts[i])) continue;
      const a = prev[(i - 1 + pts.length) % pts.length];
      const b = prev[(i + 1) % pts.length];
      if (nearHorizon(a) || nearHorizon(b)) continue;
      pts[i].x += ((a.x + b.x) / 2 - pts[i].x) * 0.3;
      pts[i].z += ((a.z + b.z) / 2 - pts[i].z) * 0.3;
    }
  }
  const dense: Array<{ x: number; z: number }> = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    dense.push(a);
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (!isHorizon(a) && !isHorizon(b) && len > 2.0) {
      const steps = Math.ceil(len / 1.4);
      for (let k = 1; k < steps; k++)
        dense.push({ x: a.x + (b.x - a.x) * (k / steps), z: a.z + (b.z - a.z) * (k / steps) });
    }
  }
  // V3.1: bend horizon-extension shore points onto the curved
  // extension shoreline (same curve getSeaShoreDistAt uses), so
  // the water polygon never runs straight east/north as a tongue.
  if (seaCoords && seaCoords.length > 0) {
    const { eastMaxZ, northMinX } = seaEdgeInfo(seaCoords);
    for (const p of dense) {
      if (eastMaxZ !== null && p.x > PLAYABLE_HALF && p.x < WORLD_HORIZON &&
          p.z > eastMaxZ - 5) {
        const southEdgeZ = eastMaxZ + CELL_SIZE / 2;
        p.z = eastExtensionShoreZ(p.x, southEdgeZ) + (p.z - southEdgeZ);
      }
      if (northMinX !== null && p.z < -PLAYABLE_HALF && p.z > -WORLD_HORIZON &&
          p.x < northMinX + 5) {
        const westEdgeX = northMinX - CELL_SIZE / 2;
        p.x = northExtensionShoreX(p.z, westEdgeX) + (p.x - westEdgeX);
      }
    }
  }
  pts.length = 0;
  pts.push(...dense);
  return pts;
}

// Smooth closed shape through organic shore points (Shape.y = -z).
export function buildOrganicLoopShape(
  loop: Array<{ x: number; z: number }>
): THREE.Shape {
  const shape = new THREE.Shape();
  const v = loop.map((p) => new THREE.Vector2(p.x, -p.z));
  shape.moveTo(v[0].x, v[0].y);
  // V3.2: dense SDF contour — splineThru overshoots into spikes;
  // direct segments through Chaikin-smoothed points stay round.
  if (v.length > 40) {
    for (const p of v.slice(1)) shape.lineTo(p.x, p.y);
  } else {
    shape.splineThru([...v.slice(1), v[0]]);
  }
  shape.closePath();
  return shape;
}

// Creates a smooth rounded THREE.Shape (in XY where Shape.y = -World.z for rotateX(-PI/2))
export function buildRoundedLoopShape(
  loop: Array<{ x: number; z: number }>,
  cornerRadius = 3.2
): THREE.Shape {
  const shape = new THREE.Shape();
  const n = loop.length;

  const getCornerTrim = (i: number) => {
    const prev = loop[(i - 1 + n) % n];
    const curr = loop[i];
    const next = loop[(i + 1) % n];

    const v1x = prev.x - curr.x;
    const v1z = prev.z - curr.z;
    const len1 = Math.hypot(v1x, v1z) || 1;
    const v2x = next.x - curr.x;
    const v2z = next.z - curr.z;
    const len2 = Math.hypot(v2x, v2z) || 1;

    const r = Math.min(cornerRadius, len1 * 0.45, len2 * 0.45);
    return {
      before: { x: curr.x + (v1x / len1) * r, z: curr.z + (v1z / len1) * r },
      corner: curr,
      after: { x: curr.x + (v2x / len2) * r, z: curr.z + (v2z / len2) * r },
    };
  };

  const first = getCornerTrim(0);
  shape.moveTo(first.before.x, -first.before.z);
  shape.quadraticCurveTo(
    first.corner.x,
    -first.corner.z,
    first.after.x,
    -first.after.z
  );

  for (let i = 1; i < n; i++) {
    const t = getCornerTrim(i);
    shape.lineTo(t.before.x, -t.before.z);
    shape.quadraticCurveTo(t.corner.x, -t.corner.z, t.after.x, -t.after.z);
  }

  shape.closePath();
  return shape;
}

// Samples points along a rounded perimeter loop in 3D world space for smooth ground ribbons
export function sampleRoundedLoopPoints3D(
  loop: Array<{ x: number; z: number }>,
  seaCoords: Array<{ x: number; z: number }>,
  yOffset = 0.22,
  cornerRadius = 2.8
): THREE.Vector3[] {
  const shape = buildRoundedLoopShape(loop, cornerRadius);
  const pts2d = shape.getSpacedPoints(Math.max(48, loop.length * 14));
  // Drop duplicate last point because CatmullRomCurve3 is closed
  if (pts2d.length > 2) pts2d.pop();

  return pts2d.map((p) => {
    const wx = p.x;
    const wz = -p.y;
    const wy = getTerrainHeightAt(wx, wz, seaCoords) + yOffset;
    return new THREE.Vector3(wx, wy, wz);
  });
}

export function getOwnedTerritoryBounds(
  cubes: Cube[],
  // V3.2494: a point that must stay in frame (the
  // advisor beside the palace doorstep) even when
  // expansion is asymmetric and he stands outside
  // the owned-cell bounds.
  include?: { x: number; z: number; margin: number }
): {
  centerX: number;
  centerZ: number;
  span: number;
} {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const c of cubes) {
    if (c.owner !== 'player') continue;
    const pos = cellToWorldCenter(c.row, c.col);
    if (pos.x < minX) minX = pos.x;
    if (pos.x > maxX) maxX = pos.x;
    if (pos.z < minZ) minZ = pos.z;
    if (pos.z > maxZ) maxZ = pos.z;
  }

  if (include && Number.isFinite(include.x) &&
      Number.isFinite(include.z)) {
    const m = Math.max(0, include.margin);
    minX = Math.min(minX, include.x - m + CELL_SIZE / 2);
    maxX = Math.max(maxX, include.x + m - CELL_SIZE / 2);
    minZ = Math.min(minZ, include.z - m + CELL_SIZE / 2);
    maxZ = Math.max(maxZ, include.z + m - CELL_SIZE / 2);
  }

  if (!Number.isFinite(minX)) {
    return { centerX: 45, centerZ: 45, span: 45 };
  }

  return {
    centerX: (minX + maxX) / 2,
    centerZ: (minZ + maxZ) / 2,
    span: Math.max(maxX - minX + CELL_SIZE, maxZ - minZ + CELL_SIZE),
  };
}
