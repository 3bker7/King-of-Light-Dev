// V3.3 dev-only: V3.1 live stop NE of shop/tower beside
// «أرض 50»/«أرض 40» — sandy tongue protruding east with sharp
// tip, long straight diagonal edges above/below, angular bay.
// Cause: corner arc sign inverted (max with 6-dist) grew a land
// disc at the L corner; strong corner-only noise bent it pointed.
// ChatGPT direction: ONE signed-distance field all directions,
// hard ownership gate before sea mask, same ShoreDistance for
// water polygon, sand colour and terrain height.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { SEEDED_SEA_COORDS } from '../src/game/constants';
import {
  buildOrganicShoreLoop, cellToWorldCenter,
  extractUnionLoops, extendSeaLoopToHorizon, getSeaShoreDistAt,
  getTerrainHeightAt, isWithinKingdomStrip, kingdomTerrainPatternIndex,
  KINGDOM_MAX_WIDTH_PLOTS, setOwnedCoordsForTerrain,
} from '../src/world3d/worldMath';
import { buildOrganicLoopShape } from '../src/world3d/worldShape';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };
ok(/^V3\.\d+$/.test(GAME_VERSION), `plain version is V3.11 (got ${GAME_VERSION})`);
ok(KINGDOM_MAX_WIDTH_PLOTS === 200, 'width 200 V3.196');
ok(isWithinKingdomStrip(0, -400) && isWithinKingdomStrip(0, 299) &&
   !isWithinKingdomStrip(0, -401) && !isWithinKingdomStrip(0, 300),
  'castle centred 100/100');
ok(kingdomTerrainPatternIndex(21) === kingdomTerrainPatternIndex(1) &&
   kingdomTerrainPatternIndex(37) === kingdomTerrainPatternIndex(17),
  '20 patterns repeat (21=1, 37=17)');

const seaCoords = SEEDED_SEA_COORDS.map(([r, c]) => cellToWorldCenter(r, c));
const loops = extractUnionLoops(new Set(SEEDED_SEA_COORDS.map(([r, c]) => `${r},${c}`)));
const shore = buildOrganicShoreLoop(extendSeaLoopToHorizon(loops[0]), seaCoords);
const shapePts = buildOrganicLoopShape(shore).getSpacedPoints(2400)
  .map((p) => ({ x: p.x, z: -p.y }));

// NE coast window where the tongue rendered.
const pts = shapePts.filter((p) => p.x >= 30 && p.x <= 90 && p.z >= -15 && p.z <= 32);
ok(pts.length > 50, `NE coast sampled (${pts.length})`);

// No pointed tip: direction change between 4u chords stays gentle.
{
  let maxTurn = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    let j = i + 1;
    while (j < pts.length && Math.hypot(pts[j].x - a.x, pts[j].z - a.z) < 4) j++;
    if (j >= pts.length) break;
    let k = j + 1;
    while (k < pts.length && Math.hypot(pts[k].x - pts[j].x, pts[k].z - pts[j].z) < 4) k++;
    if (k >= pts.length) break;
    const a1 = Math.atan2(pts[j].z - a.z, pts[j].x - a.x);
    const a2 = Math.atan2(pts[k].z - pts[j].z, pts[k].x - pts[j].x);
    let d = Math.abs(a2 - a1);
    if (d > Math.PI) d = 2 * Math.PI - d;
    // Skip the horizon-run junction (far east straight to horizon).
    if (pts[j].x < 78) maxTurn = Math.max(maxTurn, d);
  }
  ok(maxTurn < 0.85, `no pointed tip: max 4u-chord turn ${(maxTurn * 180 / Math.PI).toFixed(1)}deg < 49deg`);
}

// No long straight diagonal run in NE window.
{
  // Straight = cumulative direction stays within 0.12 rad of the
  // run's starting direction (per-segment comparison would call
  // any smooth curve straight).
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

// Corner is rounded INTO the sea (land tip removed), not a land
// disc: points just NE of corner (40,20) inside radius are water.
ok(getSeaShoreDistAt(43, 17, seaCoords) < 0, 'NE of corner is water, no land disc');
ok(getSeaShoreDistAt(40, 20, seaCoords) < 1.5, 'corner tip cut back');

// Readable beach along kingdom frontage.
for (let x = 48; x <= 56; x += 4) {
  let cross: number | null = null;
  for (let z = 30; z > 2; z -= 0.1)
    if (cross === null && getSeaShoreDistAt(x, z, seaCoords) < 0) cross = z;
  ok(cross !== null && 30 - cross >= 5 && 30 - cross <= 14,
    `beach width x=${x} (got ${cross === null ? 'none' : (30 - cross).toFixed(2)})`);
}

// Hard ownership gate before sea mask (colour + height): purchased
// beside sea stays flat, and engine colour gates basin by owned.
setOwnedCoordsForTerrain([{ x: 45, z: 25 }, { x: 55, z: 25 }]);
for (const px of [45, 55])
  ok(Math.abs(getTerrainHeightAt(px, 25, seaCoords)) < 0.05,
    `purchased beside sea flat x=${px}`);
setOwnedCoordsForTerrain([]);
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(/basinBlend\s*=\s*getSeaBasinBlendAt\(x, z, seaCoords\)\s*\*\s*\(1 - ownedBlend\)/.test(engine),
  'hard ownership gate before sea colour mask');

console.log(`v32-round-coast ${checks}/${checks}`);
