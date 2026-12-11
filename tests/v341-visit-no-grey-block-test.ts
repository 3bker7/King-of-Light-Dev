// V3.41: V3.40 sim — huge flat grey block وسط مباني Mohamed Nasr
// يحجب البيتين ومتجر الماس. Root cause: MY horizon/detailed
// terrain relief (plateau/dunes up to ~5.8u at 155u from my centre)
// was never cleared under neighbour kingdoms, and world-beauty
// spires/rocks scatter across the whole world with no neighbour
// exclusion — my grey plateau/spire stood through his flat kingdom.
import { readFileSync } from 'node:fs';
import {
  getTerrainHeightAt,
  setNeighbourKingdomCenters,
  neighbourClearanceAt,
} from '../src/world3d/worldMath';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

// Neighbour capital east of mine: centre (200,45), genesis cells
// palace (200,45) houses (210,45) diamond (200,35) tower (210,35).
setNeighbourKingdomCenters([{ x: 200, z: 45 }]);
for (const [x, z, name] of [
  [200, 45, 'palace'], [210, 45, 'houses'], [200, 35, 'diamond shop'],
  [210, 35, 'signal tower'], [205, 40, 'between buildings'],
] as Array<[number, number, string]>) {
  const h = getTerrainHeightAt(x, z, []);
  ok(h <= -0.1, `my terrain cleared below his ${name} (h=${h.toFixed(2)})`);
  ok(neighbourClearanceAt(x, z) >= 0.99, `full clearance at his ${name}`);
}
// Whole playable kingdom (120x120 around his centre) stays clear.
let maxH = -Infinity;
for (let x = 140; x <= 260; x += 4) for (let z = -15; z <= 105; z += 4) {
  maxH = Math.max(maxH, getTerrainHeightAt(x, z, []));
}
ok(maxH <= -0.1, `no grey mass anywhere in his kingdom (max ${maxH.toFixed(2)})`);
// My own kingdom untouched; far wilderness still rises.
ok(Math.abs(getTerrainHeightAt(45, 45, [])) < 1, 'my capital terrain unchanged-ish');
setNeighbourKingdomCenters([]);
let farMax = -Infinity;
for (let x = 140; x <= 260; x += 4) for (let z = -15; z <= 105; z += 4) {
  farMax = Math.max(farMax, getTerrainHeightAt(x, z, []));
}
ok(farMax > 0.5, `without neighbour, wilderness relief exists (${farMax.toFixed(2)}) — clearance is the fix`);

const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(engine.includes('setNeighbourKingdomCenters'), 'engine registers neighbour centres for terrain clearance');
ok(engine.includes('setNeighbourCenters'), 'engine tells wilderness props to clear neighbour kingdoms');
const wild = readFileSync(new URL('../src/world3d/wilderness.ts', import.meta.url), 'utf8');
ok(wild.includes('neighbourCenters'), 'wilderness hides beauty/rocks inside neighbour kingdoms');

const guard = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(guard.includes("'V3.41'"), 'version stamped V3.41');

console.log(`v341: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
