// V3.36: visiting Mohamed showed empty land. Root causes in the
// visit path: (1) the per-minute neighbour refresh REPLACED
// worldKingdoms wholesale, wiping the shape fetched+merged on
// visit (embedded shape may be absent, legacy doc beyond the
// bounded 24) -> buildings vanish, empty land remains.
// (2) visit merge only mapped over the current list; a kingdom
// absent from it never entered the renderer. (3) people count
// used shape population 0 instead of his published population.
import { readFileSync } from 'node:fs';
import { mergeWorldKingdoms, upsertWorldKingdomShape } from '../src/net/worldMap';
import { neighbourPlacements } from '../src/game/openWorld';
import { sanitizeKingdomShape, shapeFromPublishedCounts } from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

const shape = shapeFromPublishedCounts(sanitizeKingdomShape({
  cells: [
    { r: 5, c: 5, theme: 'palace', s: 0, p: 'pharaonic' },
    { r: 5, c: 6, theme: 'house', s: 0, p: 'pharaonic' },
    { r: 6, c: 5, theme: 'house', s: 1 },
    { r: 4, c: 5, theme: 'sea', s: 0 },
  ],
  counts: { palace: 1, house: 2, sea: 1, _pkg: 1, _pop: 5 },
  updatedAt: 100,
}));
const mohamed = {
  uid: 'mohamed', nameAr: 'مملكة محمد', rulerName: 'Mohamed Nasr',
  wx: 7, wy: -3, reputation: 50, population: 5, provincesCount: 1,
  goldBand: 'mid' as const, updatedAt: 100, shape,
};
// Refresh arrives with NO embedded shape (his real case).
const refreshed = [{ ...mohamed, shape: null, population: 6, updatedAt: 200 }];
const merged = mergeWorldKingdoms([mohamed], refreshed);
ok(merged.length === 1, 'refresh keeps the kingdom');
ok((merged[0]?.shape?.cells.length ?? 0) === 4, 'refresh never wipes his fetched buildings');
ok(merged[0]?.shape?.visual?.packageId === 'pharaonic', 'his skin survives refresh');
ok(merged[0]?.population === 6, 'fresh population still updates');
// Newer real shape in refresh wins over older merged shape.
const newerShape = shapeFromPublishedCounts(sanitizeKingdomShape({
  cells: [{ r: 5, c: 5, theme: 'palace', s: 0 }],
  counts: { palace: 1, _pop: 7 }, updatedAt: 300,
}));
const merged2 = mergeWorldKingdoms([mohamed], [{ ...mohamed, shape: newerShape }]);
ok(merged2[0]?.shape?.updatedAt === 300, 'newer published shape wins');
// Visit upsert: kingdom absent from list enters with his shape.
const upserted = upsertWorldKingdomShape([], { ...mohamed, shape: null }, shape);
ok(upserted.length === 1 && (upserted[0]?.shape?.cells.length ?? 0) === 4,
  'visited kingdom absent from list is inserted with buildings');
// Full path: merged list -> placements -> renderer payload.
const placed = neighbourPlacements({ wx: 0, wy: 0, uid: 'ahmed' }, merged, 'mohamed');
ok(placed.length === 1 && (placed[0]?.shape?.cells.length ?? 0) === 4,
  'his real buildings reach the renderer after refresh');
ok(placed[0]?.population === 6, 'his people count reaches the renderer');

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(app.includes('mergeWorldKingdoms'), 'App merges refresh instead of replacing');
ok(app.includes('upsertWorldKingdomShape'), 'App upserts visited shape');
const engine = readFileSync(new URL('../src/world3d/WorldEngine.ts', import.meta.url), 'utf8');
ok(engine.includes('registryPopulation: n.population')
  && engine.includes('truth.displayedPeople'),
  'V3.86 people use newer published population source, declared cap');
const guard = readFileSync(new URL('../src/game/updateGuard.ts', import.meta.url), 'utf8');
ok(guard.includes("'V3.86'"), 'version stamped V3.86');

console.log(`\nv336: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
