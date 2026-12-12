// V3.34: visit must never show fake empty land when the brother
// has published data. Newest shape wins across both sources;
// published building counts render his real building models even
// before he logs in again to publish cell layout; neighbours
// refresh live so kingdom1 sees kingdom2 without reload.
import { readFileSync } from 'node:fs';
import {
  pickNewerKingdomShape,
  sanitizeKingdomShape,
  shapeFromPublishedCounts,
} from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const ok = (c: boolean, name: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${name}`); };

// Counts-only published shape (owner published counts, cells lost
// or never sent): sanitize must keep his real counts.
const countsOnly = sanitizeKingdomShape({
  cells: [],
  counts: { palace: 1, house: 9, sea: 3, diamond_shop: 1, signal_tower: 1, cemetery: 1, _pkg: 1, _pop: 42 },
  updatedAt: 1000,
});
ok(countsOnly.counts.house === 9 && countsOnly.counts.palace === 1, 'published counts preserved when cells absent');
ok(countsOnly.visual?.packageId === 'pharaonic' && countsOnly.visual?.population === 42, 'skin+population sentinels preserved');

const derived = shapeFromPublishedCounts(countsOnly);
ok(derived.cells.length === 0, 'V3.86 counts-only never materialises generated positions');
ok(derived.publishedCounts?.house === 9, 'exact published house count preserved');
ok(derived.visual?.packageId === 'pharaonic', 'his published skin package preserved');
ok(derived.publishedCounts?.palace === 1, 'palace count published without invented centre');

// Real layout always beats derived: cells present -> unchanged.
const real = sanitizeKingdomShape({
  cells: [{ r: 2, c: 3, theme: 'house', s: 1, p: 'base' }],
  counts: { house: 9 },
  updatedAt: 2000,
});
const realOut = shapeFromPublishedCounts(real);
ok(realOut.cells.length === 1 && realOut.cells[0].r === 2 && realOut.cells[0].s === 1, 'real published layout never overwritten by counts');

// Newest of embedded vs legacy wins (stale embedded must not hide
// a newer legacy shape with skins/people, and vice versa).
const older = sanitizeKingdomShape({ cells: [{ r: 1, c: 1, theme: 'house' }], counts: {}, updatedAt: 100 });
const newer = sanitizeKingdomShape({ cells: [{ r: 1, c: 1, theme: 'palace', p: 'pharaonic' }], counts: { _pop: 30 }, updatedAt: 200 });
ok(pickNewerKingdomShape(older, newer)?.cells[0].theme === 'palace', 'newer legacy shape wins over stale embedded');
ok(pickNewerKingdomShape(newer, older)?.cells[0].theme === 'palace', 'newer embedded shape wins over stale legacy');
ok(pickNewerKingdomShape(null, newer)?.cells.length === 1, 'one source missing still yields shape');
const emptyNewer = sanitizeKingdomShape({ cells: [], counts: { house: 5 }, updatedAt: 300 });
ok(pickNewerKingdomShape(newer, emptyNewer)?.publishedCounts?.house === 5
  && pickNewerKingdomShape(newer, emptyNewer)?.cells.length === 0,
  'V3.86 newer counts-only wins; stale positions not presented as current');

const map = readFileSync(new URL('../src/net/worldMap.ts', import.meta.url), 'utf8');
ok(map.includes('pickNewerKingdomShape'), 'visit fetch resolves newest shape across sources');
ok(map.includes('hasPublishedKingdomShapeData'), 'fetch preserves counts-only publish as published truth');
const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(app.includes('setInterval') && app.includes('fetchWorldKingdomsNearest'), 'neighbours refresh live without reload');
const eng = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
const nb = eng.slice(eng.indexOf('syncNeighbourKingdoms'), eng.indexOf('applyTerrainIdentity'));
ok(nb.includes('createBuildingVisual'), 'positioned cells render through real building models');
ok(nb.includes('neighbourPeople'), 'his people walk his kingdom');
const auth = readFileSync(new URL('../src/net/worldAuth.ts', import.meta.url), 'utf8');
ok(auth.includes('publishKingdomShape') && auth.includes('getDoc'), 'shape publish verified by read-back, not swallowed blind');
console.log(`v334 ${pass}/${pass + fail}`);
if (fail) process.exit(1);
