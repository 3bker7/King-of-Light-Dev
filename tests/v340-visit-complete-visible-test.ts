// V3.40: V3.39 sim — Mohamed's houses a flat patch, diamond shop a
// red slab, a huge grey mass obscuring the palace, no people.
// Root causes: neighbour patch relief was uncapped (plateau+dunes+
// ridge up to ~9u at patch edges = grey mountain in front of his
// palace), flattening stopped 3.2u past owned cells on a coarse
// 52-seg patch so slopes crossed short buildings/people, and the
// 26u name sprite sat over his capital.
import { readFileSync } from 'node:fs';
import { neighbourTerrainHeightAt, cellToWorldCenter } from '../src/world3d/worldMath';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

// Genesis layout (palace 10,10 / houses 10,11 / diamond 9,10 / tower 9,11)
const owned = [[10,10],[10,11],[9,10],[9,11]].map(([r,c]) => cellToWorldCenter(r,c));
for (const [r,c] of [[10,10],[10,11],[9,10],[9,11]]) {
  const ctr = cellToWorldCenter(r,c);
  ok(Math.abs(neighbourTerrainHeightAt(ctr.x, ctr.z, owned)) <= 0.01, `flat under building cell ${r},${c}`);
  ok(Math.abs(neighbourTerrainHeightAt(ctr.x + 4.9, ctr.z + 4.9, owned)) <= 0.01, `flat to cell corner ${r},${c}`);
  ok(Math.abs(neighbourTerrainHeightAt(ctr.x - 4.9, ctr.z - 4.9, owned)) <= 0.01, `flat to cell corner2 ${r},${c}`);
}
// No grey mountain anywhere on his patch; his terrain still rises away.
let maxH = -Infinity, farH = 0;
for (let x = -47; x <= 137; x += 3.7) for (let z = -47; z <= 137; z += 3.7) {
  const h = neighbourTerrainHeightAt(x, z, owned);
  if (h > maxH) maxH = h;
  if (Math.abs(x - 45) > 70 || Math.abs(z - 45) > 70) farH = Math.max(farH, h);
}
ok(maxH <= 1.6, `relief capped, no grey mass (max ${maxH.toFixed(2)})`);
ok(farH > 0.05, `his terrain still rises away from kingdom (${farH.toFixed(2)})`);

const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const seg = engine.slice(engine.indexOf('private syncNeighbourKingdoms'), engine.indexOf('private updateNeighbourPeople'));
ok(seg.includes('neighbourTerrainHeightAt'), 'visit terrain uses capped/flat height');
ok(/seg = 1(0[4-9]|[1-9]\d)/.test(seg), 'fine terrain mesh, slopes cannot cross buildings');
ok(/person\.scale\.setScalar\(1\.[3-9]/.test(seg), 'his people readable at visit distance');
ok(/handle\.root\.position\.set\(pos\.x, 0\.08/.test(seg), 'buildings stand above brick floor');
ok(!seg.includes('name.position.set(45, 19, 45)'), 'name sprite not over his palace');
const sprite = engine.slice(engine.indexOf('function makeNeighbourNameSprite'), engine.indexOf('function createMoonDiscTexture'));
ok(/sprite\.scale\.set\(1[0-6],/.test(sprite), 'name sprite small, cannot obscure palace');

const guard = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(guard.includes("'V3.40'"), 'version stamped V3.40');

console.log(`v340: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
