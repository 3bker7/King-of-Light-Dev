// V2.7 dev-only: V2.6 live check failed — sea read as a blue
// strip/wedge with straight angular edges ending abruptly inland,
// surrounded by sand/plateaus. Fix: wide connected sea reaching the
// north+east map edges and continuing past them to the horizon,
// curved organic coast, no inland terminus, no halo.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { createFreshGameState } from '../src/game/gameState';
import { getCubePurchasePrice, getLandEquivalentPrice } from '../src/game/production';
import { GRID_SIZE, SEEDED_SEA_COORDS } from '../src/game/constants';
import {
  buildOrganicShoreLoop, cellToWorldCenter, extractUnionLoops,
  extendSeaLoopToHorizon, getLandformWeightsAt, getSeaBasinBlendAt,
  getTerrainHeightAt, setOwnedCoordsForTerrain, WATER_SURFACE_Y,
} from '../src/world3d/worldMath';

let checks = 0;
const ok = (c: boolean, m: string) => { assert.ok(c, m); checks += 1; };

ok(GAME_VERSION === 'V3.3', `plain version is V3.3 (got ${GAME_VERSION})`);

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');

// Kingdom untouched, purchased flat.
ok(engine.includes('0xe2c491'), 'owned tint unchanged');
ok(/ownedTerrainMaterial = new THREE\.MeshBasicMaterial\(\{\s*map: this\.sandTexture/.test(engine),
  'kingdom ground keeps original sand texture/material');
setOwnedCoordsForTerrain([{ x: 45, z: 45 }, { x: 55, z: 45 }]);
for (const [x, z] of [[45, 45], [55, 45], [48, 42]] as const)
  ok(Math.abs(getTerrainHeightAt(x, z, [])) < 0.05, `purchased flat at ${x},${z}`);
setOwnedCoordsForTerrain([]);

// Sea structure: wide, touches north AND east edges (no inland
// terminus), coast steps westward as it goes north (curved bay,
// not a strip/wedge), every row at least 2 cells wide.
const rows = new Map<number, number[]>();
for (const [r, c] of SEEDED_SEA_COORDS) rows.set(r, [...(rows.get(r) ?? []), c]);
ok(rows.has(0), 'sea reaches north map edge');
ok(SEEDED_SEA_COORDS.some(([, c]) => c === GRID_SIZE - 1), 'sea reaches east map edge');
ok(SEEDED_SEA_COORDS.length >= 18, `sea is wide (${SEEDED_SEA_COORDS.length} cells)`);
const rowList = [...rows.keys()].sort((a, b) => a - b);
ok(rowList[0] === 0 && rowList.every((r, i) => r === i),
  'sea rows contiguous from north edge (no inland gap/terminus)');
let prevWest = -Infinity;
for (const r of rowList) {
  const cols = rows.get(r)!;
  ok(cols.length >= 2, `sea row ${r} at least 2 wide`);
  ok(Math.max(...cols) === GRID_SIZE - 1, `sea row ${r} touches east edge`);
  const west = Math.min(...cols);
  ok(west >= prevWest, `coast curves monotonically (row ${r} west=${west})`);
  prevWest = west;
}
ok(Math.min(...SEEDED_SEA_COORDS.map(([, c]) => c)) <= GRID_SIZE - 5,
  'sea widens toward the north (not a uniform strip)');

const s = createFreshGameState(1700000000000);
const forests = s.cubes.filter((c) => c.naturalFeature === 'forest');
const seas = s.cubes.filter((c) => c.naturalFeature === 'sea');
ok(seas.length === SEEDED_SEA_COORDS.length, 'all seeded sea cells seeded (none eaten by village/rocky)');
ok(!seas.some((c) => c.isVillage), 'no village drowned in the sea');
for (const c of forests) {
  const p = cellToWorldCenter(c.row, c.col);
  ok(getLandformWeightsAt(p.x, p.z).plain > 0.45, `forest on green ${c.row},${c.col}`);
}
for (const c of [...forests, ...seas])
  ok(getCubePurchasePrice(s.cubes, c) === getLandEquivalentPrice(s.cubes, c) / 4,
    'forest/sea quarter price');

// Water continues past the playable edge to the horizon: extended
// loop reaches far east and far north, coast side unchanged.
const seaSet = new Set(seas.map((c) => `${c.row},${c.col}`));
const loops = extractUnionLoops(seaSet);
ok(loops.length === 1, 'one contiguous sea body');
const ext = extendSeaLoopToHorizon(loops[0]);
ok(Math.max(...ext.map((p) => p.x)) >= 150, 'water extends east past map edge');
ok(Math.min(...ext.map((p) => p.z)) <= -150, 'water extends north past map edge');
ok(Math.min(...ext.map((p) => p.x)) === Math.min(...loops[0].map((p) => p.x)),
  'west coast unchanged by horizon extension');
ok(engine.includes('extendSeaLoopToHorizon'), 'engine renders horizon-extended sea');
ok(!engine.includes('foamShape'), 'no foam halo shape');

// Organic curved coast: subdivided, no long straight runs on the
// coast (horizon edges excluded by probing only x<70,z>-70 points).
const seaCoords = seas.map((c) => cellToWorldCenter(c.row, c.col));
const shore = buildOrganicShoreLoop(ext, seaCoords);
ok(shore.length >= 80, `shore subdivided (${shore.length})`);
let maxStraight = 0;
let run = 0;
let startAng: number | null = null;
for (let i = 0; i < shore.length; i++) {
  const a = shore[i];
  const b = shore[(i + 1) % shore.length];
  const c = shore[(i + 2) % shore.length];
  if (a.x > 70 || b.x > 70 || a.z < -70 || b.z < -70) { run = 0; continue; }
  const ang = Math.atan2(b.z - a.z, b.x - a.x);
  let dev = startAng === null ? 0 : Math.abs(ang - startAng);
  if (dev > Math.PI) dev = 2 * Math.PI - dev;
  if (startAng !== null && dev < 0.12) run += Math.hypot(b.x - a.x, b.z - a.z);
  else { run = Math.hypot(b.x - a.x, b.z - a.z); startAng = ang; }
  maxStraight = Math.max(maxStraight, run);
}
ok(maxStraight < 30, `no long straight coast run (max ${maxStraight.toFixed(1)}u)`);

// Basin owns sea + extension (plateau never stands in water, even
// past the playable edge where wilderness terrain continues).
for (const sc of seaCoords) {
  ok(getSeaBasinBlendAt(sc.x, sc.z, seaCoords) === 1, 'basin owns sea centre');
  ok(getTerrainHeightAt(sc.x, sc.z, seaCoords) < WATER_SURFACE_Y - 0.25,
    'seabed below water');
}
for (const [x, z] of [[80, -20], [120, -20], [80, -80], [45, -90], [150, -150]] as const) {
  ok(getSeaBasinBlendAt(x, z, seaCoords) === 1, `basin owns extension ${x},${z}`);
  ok(getTerrainHeightAt(x, z, seaCoords) < WATER_SURFACE_Y - 0.25,
    `extension seabed below water ${x},${z}`);
}
// Land south/west of the coast stays land (extension does not flood
// the kingdom side).
for (const [x, z] of [[80, 60], [20, 20], [-20, -20]] as const)
  ok(getSeaBasinBlendAt(x, z, seaCoords) < 0.5, `land stays land ${x},${z}`);

console.log(`v27-wide-sea ${checks}/${checks}`);
