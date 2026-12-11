/**
 * V3.45 — owner: «الارضية وتضاريس اللاعب المجاور مش حقيقية».
 * The published shape carried building cells only: no owned empty
 * land, no natural sea/forest, no terrain pattern — and the
 * neighbour renderer invented scaled-down relief, brick tiles over
 * building cells only, a blue sea box and a random wilderness ring.
 * This test compares neighbour vs owner CELL BY CELL.
 */
import { readFileSync } from 'node:fs';
import {
  buildKingdomShape, kingdomShapeWire, sanitizeKingdomShape,
  shapeFromGenesisKingdom,
} from '../src/game/kingdomShape';
import { neighbourPlacements, terrainSeedForIdentity } from '../src/game/openWorld';
import {
  cellToWorldCenter, getTerrainHeightAt, kingdomTerrainPatternIndex,
  neighbourPatchHeightAt, setKingdomTerrainSeed, setOwnedCoordsForTerrain,
} from '../src/world3d/worldMath';
import { createInitialCubes } from '../src/game/gameState';

let pass = 0, fail = 0;
const check = (name: string, ok: boolean) => {
  if (ok) { pass++; console.log(`ok ${name}`); }
  else { fail++; console.log(`FAIL ${name}`); }
};

// Owner kingdom: genesis + bought empty land + bought sea + bought forest.
const cubes = createInitialCubes(1000).map((c) => ({ ...c }));
const at = (r: number, c: number) => cubes[r * 12 + c];
at(8, 10).owner = 'player';                       // empty owned land
at(7, 11).owner = 'player'; at(7, 11).themeId = 'sea'; // bought sea
at(11, 8).owner = 'player'; at(11, 8).themeId = 'forest'; // bought forest
const seed = terrainSeedForIdentity('mohamed-uid');
const shape = buildKingdomShape(cubes, 2000, {
  population: 25, terrainSeed: seed,
} as never);
const wire = kingdomShapeWire(shape);
// Live Firestore rules: shape keys cells/counts/updatedAt only.
check('wire keys rules-safe',
  Object.keys(wire).sort().join(',') === 'cells,counts,updatedAt');
const back = sanitizeKingdomShape(JSON.parse(JSON.stringify(wire)));
const land = (back as { land?: { owned: number[]; sea: number[]; forest: number[]; pattern: number | null } }).land;
check('land published + parsed', !!land);
if (land) {
  let ownedOk = true, seaOk = true, forestOk = true;
  for (const c of cubes) {
    const bit = 1 << c.col;
    const owned = (land.owned[c.row] & bit) !== 0;
    if (owned !== (c.owner === 'player')) ownedOk = false;
    const sea = (land.sea[c.row] & bit) !== 0;
    const ownerSea = (c.owner === 'player' && c.themeId === 'sea')
      || (c.naturalFeature === 'sea' && c.owner !== 'player');
    if (sea !== ownerSea) seaOk = false;
    const forest = (land.forest[c.row] & bit) !== 0;
    if (forest !== (c.naturalFeature === 'forest')) forestOk = false;
  }
  check('owned land cell-by-cell (incl. empty bought land)', ownedOk);
  check('sea cell-by-cell (natural + bought)', seaOk);
  check('forest cell-by-cell', forestOk);
  check('terrain pattern = owner identity pattern',
    land.pattern === kingdomTerrainPatternIndex(seed));
}

// Placement pattern must be his identity pattern, not his position's.
const placements = neighbourPlacements({ wx: 0, wy: 0, uid: 'me' }, [{
  uid: 'mohamed-uid', nameAr: 'م', rulerName: 'Mohamed Nasr', wx: 1, wy: 0,
  reputation: 32, population: 25, provincesCount: 1, goldBand: 'mid',
  updatedAt: 1, shape: back,
} as never], 'mohamed-uid');
check('placement pattern from identity seed',
  placements[0]?.patternIndex === kingdomTerrainPatternIndex(seed));

// Height: neighbour patch inside = owner height field exactly
// (full relief, his sea basin, his owned flattening) — no x0.35/cap.
setKingdomTerrainSeed(seed);
const ownedCoords = cubes
  .filter((c) => c.owner === 'player' && c.themeId !== 'sea' && c.naturalFeature !== 'sea')
  .map((c) => cellToWorldCenter(c.row, c.col));
const seaCoords = cubes
  .filter((c) => (c.owner === 'player' && c.themeId === 'sea')
    || (c.naturalFeature === 'sea' && c.owner !== 'player'))
  .map((c) => cellToWorldCenter(c.row, c.col));
setOwnedCoordsForTerrain(ownedCoords);
let heightOk = true, reliefSeen = 0;
for (let lx = -40; lx <= 110; lx += 7) {
  for (let lz = -40; lz <= 110; lz += 7) {
    const px = lx - 45, pz = lz - 45;
    if (Math.max(Math.abs(px), Math.abs(pz)) > 60) continue;
    const his = (neighbourPatchHeightAt as never as
      (a: number, b: number, o: unknown, s: number, sea: unknown) => number)
      (px, pz, ownedCoords, 999, seaCoords);
    const owner = getTerrainHeightAt(lx, lz, seaCoords) - 0.06;
    if (Math.abs(his - owner) > 1e-9) heightOk = false;
    reliefSeen = Math.max(reliefSeen, Math.abs(owner));
  }
}
check('neighbour height == owner height field inside patch', heightOk);
check('real relief present (not flattened invention)', reliefSeen > 0.5);
setOwnedCoordsForTerrain([]);

// Genesis fallback declares partial land, never invents purchases.
const genesis = shapeFromGenesisKingdom(25) as unknown as
  { land?: { owned: number[]; partial?: boolean } };
check('genesis land = founding 3x3, declared partial',
  !!genesis.land && genesis.land.partial === true
  && genesis.land.owned[9] === (7 << 9)
  && genesis.land.owned[10] === (7 << 9)
  && genesis.land.owned[11] === (7 << 9));

// Renderer wiring: same owner rules, no invented substitutes.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
const nStart = engine.indexOf('private syncNeighbourKingdoms');
const neighbourSection = engine.slice(nStart, engine.indexOf('private updateNeighbourPeople', nStart));
check('brick partition over ALL owned land (owner material groups)',
  neighbourSection.includes('ownedIdx') && neighbourSection.includes('brickTexture'));
check('no blue sea box', !neighbourSection.includes('BoxGeometry(CELL_SIZE, 0.5'));
check('real merged water + shore for neighbour',
  neighbourSection.includes('buildOrganicShoreLoop') && neighbourSection.includes('WATER_SURFACE_Y'));
check('wilderness from his cells (WildernessProps), no random ring',
  neighbourSection.includes('new WildernessProps()')
  && !neighbourSection.includes('prand() * 58'));
check('owned boundary ribbon for neighbour',
  neighbourSection.includes('extractUnionLoops(ownedSetHis)'));
check('version V3.45',
  readFileSync('src/game/updateGuard.ts', 'utf8').includes("GAME_VERSION = 'V3.45'"));

console.log(`v345 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
