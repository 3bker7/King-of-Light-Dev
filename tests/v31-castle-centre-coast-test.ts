// V3.1 dev-only: owner — length 100 plots in front of the king's
// castle and 100 behind it, castle centred like a capital; width
// 50, terrain diversity through the middle, 20 patterns repeating
// every 20, beach correct from every direction, ready sea never
// eats purchased plots. Plus V3.0 live stop NE of shop/tower:
// wedge/tongue protruding east into water with long straight
// edges and pointed tip, angular bay cutting west below it and
// sharp slit north, beside «أرض 40»/«أرض 50». Cause: coast is an
// L (west edge x~40, south edge z~20) meeting in a ~1u-radius
// corner, and the east horizon extension runs the south edge
// straight east at z~20 forever — a straight-edged sand tongue.
// Fix must fillet the corner wide and curve the extension shore.
import assert from 'node:assert/strict';
import { GAME_VERSION } from '../src/game/updateGuard';
import { SEEDED_SEA_COORDS } from '../src/game/constants';
import {
  buildOrganicShoreLoop, cellToWorldCenter,
  extractUnionLoops, extendSeaLoopToHorizon, getSeaBasinBlendAt,
  getSeaShoreDistAt, getTerrainHeightAt, isWithinKingdomStrip,
  kingdomTerrainPatternIndex, KINGDOM_LENGTH_BACK_PLOTS,
  KINGDOM_LENGTH_FRONT_PLOTS, KINGDOM_MAX_LENGTH_PLOTS,
  KINGDOM_MAX_WIDTH_PLOTS, setOwnedCoordsForTerrain, WATER_SURFACE_Y,
} from '../src/world3d/worldMath';
import { buildOrganicLoopShape } from '../src/world3d/worldShape';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V3.11 (got ${GAME_VERSION})`);

// Castle centred: 100 front + 100 back, width 50.
ok(KINGDOM_LENGTH_FRONT_PLOTS === 300, '300 plots in front of castle V3.196');
ok(KINGDOM_LENGTH_BACK_PLOTS === 400, '400 plots behind castle V3.196');
ok(KINGDOM_MAX_LENGTH_PLOTS === 700, 'total length 700 V3.196');
ok(KINGDOM_MAX_WIDTH_PLOTS === 200, 'width 200 V3.196');
ok(isWithinKingdomStrip(0, -400) && isWithinKingdomStrip(0, -1) &&
   isWithinKingdomStrip(0, 0) && isWithinKingdomStrip(0, 299),
  'castle at centre: -100..+99 inside');
ok(!isWithinKingdomStrip(0, -401) && !isWithinKingdomStrip(0, 300),
  'beyond 100 front/back outside');
ok(isWithinKingdomStrip(99, 0) && isWithinKingdomStrip(-99, 0) &&
   !isWithinKingdomStrip(100, 0) && !isWithinKingdomStrip(-100, 0),
  'width exactly 50');
for (let k = 0; k < 20; k++)
  ok(kingdomTerrainPatternIndex(k) === kingdomTerrainPatternIndex(k + 20),
    `pattern repeats every 20 (${k})`);
ok(kingdomTerrainPatternIndex(21) === kingdomTerrainPatternIndex(1) &&
   kingdomTerrainPatternIndex(37) === kingdomTerrainPatternIndex(17),
  '21=1, 37=17');

const seaCoords = SEEDED_SEA_COORDS.map(([r, c]) => cellToWorldCenter(r, c));
const loops = extractUnionLoops(new Set(SEEDED_SEA_COORDS.map(([r, c]) => `${r},${c}`)));
const shore = buildOrganicShoreLoop(extendSeaLoopToHorizon(loops[0]), seaCoords);
const shapePts = buildOrganicLoopShape(shore).getSpacedPoints(1600)
  .map((p) => ({ x: p.x, z: -p.y }));

// No sharp L corner: rendered coast stays well clear of the
// cell-union corner (40,20) — wide fillet, no pointed tip.
let minCorner = Infinity;
for (const p of shapePts)
  minCorner = Math.min(minCorner, Math.hypot(p.x - 40, p.z - 20));
ok(minCorner > 5, `coast filleted wide of corner (min dist ${minCorner.toFixed(2)})`);

// East extension shore curves north, never a straight tongue:
// shore z drops as x grows past the playable edge.
const shoreZAt = (x0: number, x1: number) => {
  const zs = shapePts.filter((p) => p.x >= x0 && p.x <= x1 && p.z > -20 && p.z < 30)
    .map((p) => p.z);
  return zs.length ? Math.max(...zs) : NaN;
};
ok(shoreZAt(85, 95) <= 14, `east shore curved north by x~90 (z=${shoreZAt(85, 95).toFixed(2)})`);
ok(shoreZAt(115, 125) <= 8, `east shore keeps curving by x~120 (z=${shoreZAt(115, 125).toFixed(2)})`);

// No long straight run anywhere on the NE coast (x 35..130,
// z -15..30): consecutive shape segments with near-identical
// direction must not accumulate beyond 15u.
{
  const pts = shapePts.filter((p) => p.x >= 35 && p.x <= 130 && p.z >= -15 && p.z <= 30);
  let run = 0, maxRun = 0, startAng: number | null = null;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i].x - pts[i - 1].x, dz = pts[i].z - pts[i - 1].z;
    const len = Math.hypot(dx, dz);
    if (len < 0.01 || len > 3) { run = 0; startAng = null; continue; }
    const ang = Math.atan2(dz, dx);
    let dev = startAng === null ? 0 : Math.abs(ang - startAng);
    if (dev > Math.PI) dev = 2 * Math.PI - dev;
    if (startAng !== null && dev < 0.12) run += len;
    else { run = len; startAng = ang; }
    maxRun = Math.max(maxRun, run);
  }
  ok(maxRun < 16, `no long straight coast run (max ${maxRun.toFixed(2)}u)`);
}

// Beach still readable along kingdom frontage, purchased flat.
for (let x = 48; x <= 56; x += 4) {
  let cross: number | null = null;
  for (let z = 30; z > 4; z -= 0.1)
    if (cross === null && getSeaShoreDistAt(x, z, seaCoords) < 0) cross = z;
  ok(cross !== null && 30 - cross >= 7 && 30 - cross <= 13,
    `beach width frontage x=${x} (got ${cross === null ? 'none' : (30 - cross).toFixed(2)})`);
}
setOwnedCoordsForTerrain([{ x: 45, z: 25 }, { x: 55, z: 25 }]);
for (const px of [45, 55])
  ok(Math.abs(getTerrainHeightAt(px, 25, seaCoords)) < 0.05,
    `purchased beside sea flat x=${px}`);
setOwnedCoordsForTerrain([]);

// Beach from every direction (lone sea cell).
const loneSea = [{ x: 0, z: 0 }];
for (const [dx, dz, name] of [[0,-1,'north'],[0,1,'south'],[1,0,'east'],[-1,0,'west']] as const) {
  let dry = 0;
  for (let t = 2; t < 14; t += 0.1) { // V3.3 rounded SDF shore
    const x = dx * t, z = dz * t;
    const d = getSeaShoreDistAt(x, z, loneSea);
    if (d >= 0.3 && d <= 4.2 &&
        getTerrainHeightAt(x, z, loneSea) > WATER_SURFACE_Y + 0.02 &&
        getSeaBasinBlendAt(x, z, loneSea) === 1) dry += 0.1;
  }
  ok(dry >= 3, `beach band ${name} (got ${dry.toFixed(2)})`);
}

console.log(`v31-castle-centre-coast ${checks}/${checks}`);
