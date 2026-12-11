// V3.38: banner named his buildings but scene was empty land.
// Root cause: neighbour renderer added +45 to building/brick/water
// positions, but cellSlotToWorld already returns own-kingdom coords
// (genesis palace at 45,45 = camera focus). Double offset pushed
// every building ~45u south-east of the focus, out of frame.
import { readFileSync } from 'node:fs';
import { cellSlotToWorld } from '../src/world3d/worldMath';
import { shapeFromGenesisKingdom } from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

const palace = shapeFromGenesisKingdom(5).cells.find((c) => c.theme === 'palace')!;
const pos = cellSlotToWorld(palace.r, palace.c, 'full', 0);
ok(pos.x === 45 && pos.z === 45, 'genesis palace already at focus 45,45 (no extra offset)');

const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const seg = engine.slice(engine.indexOf('private syncNeighbourKingdoms'), engine.indexOf('private updateNeighbourPeople'));
ok(!/pos\.x \+ 45/.test(seg) && !/pos\.z \+ 45/.test(seg), 'buildings not double-offset +45');
ok(!/ctr\.x \+ 45/.test(seg) && !/ctr\.z \+ 45/.test(seg), 'brick/water not double-offset +45');
ok(seg.includes('handle.root.position.set(pos.x, 0, pos.z)'), 'building root at real slot coords');
ok(seg.includes('doorsteps.push(new THREE.Vector3(pos.x, 0, pos.z))'), 'his people walk between real buildings');

const guard = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(guard.includes("'V3.38'"), 'version stamped V3.38');

console.log(`v338: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
