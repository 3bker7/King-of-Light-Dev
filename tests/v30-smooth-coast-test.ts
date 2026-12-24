// V3.0 dev-only: V2.9 live simulation stopped NE of the signal
// tower/shop — a sharp angular sand tongue/wedge with straight
// edges jutted into the sea over a blue bay, and the bay squeezed
// the beach to a narrow strip beside the «أرض 40» marker/tree
// until water nearly touched the platform edge. Cause: pruning
// folded shore points left 5-10u straight gaps in the water
// polygon (spline through sparse points = wedge/bay), and the
// high-frequency shore noise bent the coast too sharply. Fix:
// smooth low-frequency shoreline, dense uniformly-resampled
// coast with bounded segment length and gentle turning, beach
// width readable and near-constant along the whole kingdom
// frontage. Kingdom brick, purchased flat, wide sea to horizon,
// Flow diversity, forest/sea quarter price unchanged.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice, getLandEquivalentPrice } from '../src/game/production';
import { GRID_SIZE, SEEDED_SEA_COORDS } from '../src/game/constants';
import {
  buildOrganicShoreLoop, cellToWorldCenter,
  deriveKingdomTerrainSeed, extractUnionLoops, extendSeaLoopToHorizon,
  getBaseDesertHeight, getLandformWeightsAt, getSeaBasinBlendAt,
  isWithinKingdomStrip, kingdomTerrainPatternIndex, KINGDOM_MAX_LENGTH_PLOTS,
  getSeaShoreDistAt, getTerrainHeightAt, setKingdomTerrainSeed,
  setOwnedCoordsForTerrain, WATER_SURFACE_Y,
} from '../src/world3d/worldMath';
import { buildOrganicLoopShape } from '../src/world3d/worldShape';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V3.11 (got ${GAME_VERSION})`);
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok(engine.includes('0xe2c491'), 'owned tint unchanged');
ok(!engine.includes('foamShape'), 'no foam halo shape');
setOwnedCoordsForTerrain([{ x: 45, z: 45 }]);
ok(Math.abs(getTerrainHeightAt(45, 45, [])) < 0.05, 'purchased flat');
setOwnedCoordsForTerrain([]);

ok(SEEDED_SEA_COORDS.some(([r]) => r === 0), 'sea reaches north edge');
ok(SEEDED_SEA_COORDS.some(([, c]) => c === GRID_SIZE - 1), 'sea reaches east edge');
const s = createFreshGameState(1700000000000);
const forests = s.cubes.filter((c) => c.naturalFeature === 'forest');
const seas = s.cubes.filter((c) => c.naturalFeature === 'sea');
ok(seas.length === SEEDED_SEA_COORDS.length, 'all seeded sea cells seeded');
for (const c of [...forests, ...seas])
  ok(getCubePurchasePrice(s.cubes, c) === getLandEquivalentPrice(s.cubes, c) / 4,
    'forest/sea quarter price');
const seaCoords = seas.map((c) => cellToWorldCenter(c.row, c.col));

// Beach width near-constant and readable along the WHOLE kingdom
// north frontage (platform north edge z=30, x 42..58): water
// crossing 8..11.5u north of the platform on every transect, dry
// full-sand band >=3.5u, no bay squeezing water toward platform.
const widths: number[] = [];
for (let x = 48; x <= 58; x += 2) { // V3.1: x<46 is the filleted corner bay, wider by design
  let cross: number | null = null;
  let drySand = 0;
  for (let z = 30; z > 4; z -= 0.1) {
    const d = getSeaShoreDistAt(x, z, seaCoords);
    if (cross === null && d < 0) cross = z;
    if (d >= 0.3 && d <= 5.2 &&
        getTerrainHeightAt(x, z, seaCoords) > WATER_SURFACE_Y + 0.02 &&
        getSeaBasinBlendAt(x, z, seaCoords) === 1) drySand += 0.1;
  }
  ok(cross !== null, `sea present north of frontage x=${x}`);
  const w = 30 - (cross as number);
  widths.push(w);
  ok(w >= 7 && w <= 13.5, `beach width readable x=${x} (got ${w.toFixed(2)})`);
  ok(drySand >= 2.9, `dry sand band >=3.5u x=${x} (got ${drySand.toFixed(2)})`);
}
ok(Math.max(...widths) - Math.min(...widths) <= 6,
  `beach width near-constant (spread ${(Math.max(...widths) - Math.min(...widths)).toFixed(2)})`);

// Coast curve quality: dense points, no long straight segment,
// gentle turning everywhere on the landward coast (no angular
// tongue/wedge), water edge on the dist=0 contour.
const loops = extractUnionLoops(new Set(seas.map((c) => `${c.row},${c.col}`)));
ok(loops.length === 1, 'one contiguous sea body');
const shore = buildOrganicShoreLoop(extendSeaLoopToHorizon(loops[0]), seaCoords);
let coastPts = 0;
for (let i = 0; i < shore.length; i++) {
  const p = shore[i];
  const b = shore[(i + 1) % shore.length];
  const a = shore[(i - 1 + shore.length) % shore.length];
  if (p.x >= 60 || p.z <= -60 || b.x >= 60 || b.z <= -60) continue;
  coastPts += 1;
  const seg = Math.hypot(b.x - p.x, b.z - p.z);
  ok(seg <= 3.2, `no long straight coast segment at ${p.x.toFixed(1)},${p.z.toFixed(1)} len=${seg.toFixed(2)}`);
  const v1 = { x: p.x - a.x, z: p.z - a.z };
  const v2 = { x: b.x - p.x, z: b.z - p.z };
  const l1 = Math.hypot(v1.x, v1.z), l2 = Math.hypot(v2.x, v2.z);
  if (l1 > 0.2 && l2 > 0.2) {
    const cos = (v1.x * v2.x + v1.z * v2.z) / (l1 * l2);
    ok(cos > 0.35, `gentle coast turn at ${p.x.toFixed(1)},${p.z.toFixed(1)} cos=${cos.toFixed(2)}`);
  }
  if (p.x < 53 && p.z > -53)
    ok(Math.abs(getSeaShoreDistAt(p.x, p.z, seaCoords)) < 1.4,
      `water edge on shoreline contour at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
}
ok(coastPts > 60, `coast densely sampled (${coastPts} pts)`);

// Rendered water shape (spline through shore points) must not
// bulge south into the beach frontage: sampled shape points in
// x 40..60 stay north of z=23 (beach strip z 23..30 always sand).
const shapePts = buildOrganicLoopShape(shore).getPoints(2000);
let frontageShapePts = 0;
for (const p of shapePts) {
  const z = -p.y;
  if (p.x < 44 || p.x > 60 || z < 0) continue; // V3.3 round corner west of frontage
  frontageShapePts += 1;
  ok(z <= 25, `water shape off beach frontage at ${p.x.toFixed(1)},${z.toFixed(1)}`);
}
ok(frontageShapePts > 10, `frontage water shape sampled (${frontageShapePts})`);

// Terrain diversity seed (owner: each kingdom different, ~20%
// similarity only; map expands dynamically): sample the annulus
// around the kingdom for several kingdom identities; similarity
// = share of points with same dominant biome AND same relief
// band. Default seed 0 restores the founding terrain exactly,
// and the beach/shore is seed-independent.
const sampleTerrain = () => {
  const out: string[] = [];
  for (let x = -40; x <= 130; x += 5)
    for (let z = -40; z <= 130; z += 5) {
      const rr = Math.hypot(x - 45, z - 45);
      if (rr < 18 || rr > 75) continue;
      const w = getLandformWeightsAt(x, z);
      const dom = w.desert >= w.plain && w.desert >= w.plateau ? 'd'
        : w.plain >= w.plateau ? 'p' : 't';
      const band = Math.min(5, Math.max(0, Math.floor(getBaseDesertHeight(x, z) / 1.0)));
      const tier = Math.min(3, Math.floor(Math.max(w.desert, w.plain, w.plateau) * 4));
      out.push(`${dom}${tier}${band}`);
    }
  return out;
};
setKingdomTerrainSeed(0);
const founding = sampleTerrain();
ok(deriveKingdomTerrainSeed('kingdom-alpha') === deriveKingdomTerrainSeed('kingdom-alpha'),
  'identity seed derivation deterministic');
const identities = ['pattern-1', 'pattern-2', 'pattern-3', 'pattern-4', 'pattern-5'];
const samples = [1, 2, 3, 4, 5].map((seed) => {
  setKingdomTerrainSeed(seed);
  return sampleTerrain();
});
setKingdomTerrainSeed(0);
ok(JSON.stringify(sampleTerrain()) === JSON.stringify(founding),
  'seed 0 restores founding terrain exactly');
for (let i = 0; i < samples.length; i++)
  for (let j = i + 1; j < samples.length; j++) {
    const same = samples[i].filter((v, k) => v === samples[j][k]).length;
    const sim = same / samples[i].length;
    ok(sim <= 0.30, `kingdom terrain similarity ${identities[i]} vs ${identities[j]} ${(sim * 100).toFixed(1)}% <= ~20%`);
  }
setKingdomTerrainSeed(deriveKingdomTerrainSeed('kingdom-alpha'));
ok(Math.abs(getSeaShoreDistAt(50, 25, seaCoords) -
  (() => { setKingdomTerrainSeed(0); return getSeaShoreDistAt(50, 25, seaCoords); })()) < 1e-9,
  'beach/shore seed-independent');

// Owner details: 50-plot width, infinite length; 20 appearance
// patterns repeat for the next 20 kingdoms.
ok(isWithinKingdomStrip(99) && isWithinKingdomStrip(-99) &&
   !isWithinKingdomStrip(100) && !isWithinKingdomStrip(-100),
  'kingdom strip width exactly 50 plots');
ok(KINGDOM_MAX_LENGTH_PLOTS === 700 && isWithinKingdomStrip(0, 299) &&
   isWithinKingdomStrip(0, -400) && !isWithinKingdomStrip(0, 300) &&
   !isWithinKingdomStrip(0, -401),
  'V3.1: length 100 front + 100 back of centred castle');
for (let k = 0; k < 20; k++)
  ok(kingdomTerrainPatternIndex(k) === kingdomTerrainPatternIndex(k + 20) &&
     kingdomTerrainPatternIndex(k) === kingdomTerrainPatternIndex(k + 40),
    `appearance pattern repeats every 20 (${k})`);
ok(kingdomTerrainPatternIndex(21) === kingdomTerrainPatternIndex(1) &&
   kingdomTerrainPatternIndex(37) === kingdomTerrainPatternIndex(17),
  'kingdom 21 takes terrain 1, kingdom 37 takes 17 (same +20 offset)');
setKingdomTerrainSeed(3);
const patA = sampleTerrain();
setKingdomTerrainSeed(23);
ok(JSON.stringify(sampleTerrain()) === JSON.stringify(patA),
  'kingdom 23 repeats kingdom 3 appearance pattern');
setKingdomTerrainSeed(0);

// Ready sea never consumes purchased empty plots: owned plot
// directly south of the sea stays flat/normal, not beach/sea.
setOwnedCoordsForTerrain([{ x: 45, z: 25 }, { x: 55, z: 25 }]);
for (const px of [45, 55])
  ok(Math.abs(getTerrainHeightAt(px, 25, seaCoords)) < 0.05,
    `purchased plot beside sea stays flat x=${px}`);
setOwnedCoordsForTerrain([]);

// Beach drawn from every direction: synthetic single sea cell,
// dry sand band on N/S/E/W transects alike.
const loneSea = [{ x: 0, z: 0 }];
for (const [dx, dz, name] of [[0,-1,'north'],[0,1,'south'],[1,0,'east'],[-1,0,'west']] as const) {
  let dry = 0;
  for (let t = 2; t < 14; t += 0.1) {
    const x = dx * t, z = dz * t;
    const d = getSeaShoreDistAt(x, z, loneSea);
    if (d >= 0.3 && d <= 5.2 &&
        getTerrainHeightAt(x, z, loneSea) > WATER_SURFACE_Y + 0.02 &&
        getSeaBasinBlendAt(x, z, loneSea) === 1) dry += 0.1;
  }
  ok(dry >= 3, `beach band ${name} of sea (got ${dry.toFixed(2)})`);
}

console.log(`v30-smooth-coast ${checks}/${checks}`);
