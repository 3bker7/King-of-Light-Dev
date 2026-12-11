// V3.39: palace/tower real, but houses = sunken roofs, diamond
// shop = flat platform, no people despite population 25.
// Root cause: neighbour terrain patch kept full relief under his
// owned cells (h up to ~3) while buildings/people stand at y=0,
// burying every short building and person. Own kingdom flattens
// purchased land (getTerrainHeightAt ownedBlend); visit must too.
import { readFileSync } from 'node:fs';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const seg = engine.slice(engine.indexOf('private syncNeighbourKingdoms'), engine.indexOf('private updateNeighbourPeople'));
ok(seg.includes('ownedCenters'), 'owned cell centres known before terrain built');
ok(/ownedBlend/.test(seg), 'terrain flattened under owned cells (ownedBlend)');
ok(/h \* \(1 - ownedBlend\)|\(1 - ownedBlend\)/.test(seg), 'relief removed under his buildings/people');
ok(seg.includes('peopleCount'), 'people from real population');
const upd = engine.slice(engine.indexOf('private updateNeighbourPeople'), engine.indexOf('public applyTerrainIdentity'));
ok(/position\.y = 0\.06 \+/.test(upd), 'people walk on flattened ground, not under terrain');

const guard = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(guard.includes("'V3.39'"), 'version stamped V3.39');

console.log(`v339: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
