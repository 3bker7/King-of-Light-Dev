// V3.33 live visit: kingdom1/kingdom2 see each other for real —
// same engine models at full scale, his skins, his terrain, live
// moving people; never compressed blocks / static picture.
import { readFileSync } from 'node:fs';
import { buildKingdomShape, kingdomShapeWire, sanitizeKingdomShape } from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const ok = (c: boolean, name: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${name}`); };

const cubes = [
  { owner: 'player', row: 10, col: 10, themeId: 'palace', secondThemeId: 'house', pastureAnimal: undefined },
  { owner: 'player', row: 10, col: 11, themeId: 'pasture', secondThemeId: null, pastureAnimal: 'cattle' },
  { owner: 'player', row: 11, col: 10, themeId: 'sea', secondThemeId: null, pastureAnimal: undefined },
] as never[];
const shape = buildKingdomShape(cubes, 123, {
  visualSelection: { packageId: 'pharaonic', overrides: { house: 'base' }, ownedPackages: ['base', 'pharaonic'] },
  population: 37,
} as never);
ok(shape.cells.length === 4, 'all buildings+sea published');
ok(shape.cells[0].s === 0 && shape.cells[1].s === 1, 'real slots published');
ok(shape.cells[0].p === 'pharaonic' && shape.cells[1].p === 'base', 'his skins per building (override respected)');
ok(shape.cells[2].a === 'cattle', 'pasture herd kind published');
ok(shape.visual?.packageId === 'pharaonic' && shape.visual?.population === 37, 'kingdom skin + population published');
// Firestore live rules: shape top keys only cells/counts/updatedAt
ok(Object.keys(kingdomShapeWire(shape)).sort().join(',') === 'cells,counts,updatedAt', 'rules-safe top-level keys');
const round = sanitizeKingdomShape(JSON.parse(JSON.stringify(shape)));
ok(round.cells[0].p === 'pharaonic' && round.visual?.population === 37, 'sanitize round-trip keeps skins+people');
ok(!Object.keys(round.counts).some((k) => k.startsWith('_')), 'sentinels stripped from counts');

const eng = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const nb = eng.slice(eng.indexOf('syncNeighbourKingdoms'), eng.indexOf('applyTerrainIdentity'));
ok(!nb.includes('setScalar(0.42)') && !nb.includes('* 4.2'), 'no compressed miniature');
ok(nb.includes('cellSlotToWorld'), 'same slot placement as own kingdom');
ok(nb.includes('cell.p'), 'renders his skin package, not forced base');
ok(nb.includes('setKingdomTerrainSeed(n.seed)'), 'his terrain seed');
ok(nb.includes('brickTexture'), 'brick kingdom floor');
ok(nb.includes('neighbourPeople'), 'live people spawned');
ok(eng.includes('updateNeighbourPeople(dt)'), 'people move every frame (live, not picture)');
ok(!nb.includes('BoxGeometry(w * scale'), 'no fallback coloured blocks');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(app.includes('visualSelection') && app.includes('requestVisitorPublish'), 'app republishes on skin change');
console.log(`v333 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
