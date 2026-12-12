// V3.35: visiting Mohamed showed empty land/grey blocks because
// neighbourPlacements only rendered Chebyshev-1 kingdoms; a visited
// kingdom farther away was never placed, so focus found nothing.
// The visited kingdom must render live (buildings/skins/people)
// wherever it sits in the world.
import { readFileSync } from 'node:fs';
import { neighbourPlacements } from '../src/game/openWorld';
import { sanitizeKingdomShape, shapeFromPublishedCounts } from '../src/game/kingdomShape';

let pass = 0, fail = 0;
const ok = (c: boolean, n: string) => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}`); };

const shape = shapeFromPublishedCounts(sanitizeKingdomShape({
  cells: [], counts: { palace: 1, house: 4, _pkg: 1, _pop: 5 }, updatedAt: 10,
}));
const mohamed = {
  uid: 'mohamed', nameAr: 'مملكة محمد', rulerName: 'Mohamed Nasr',
  wx: 7, wy: -3, reputation: 50, population: 5, provincesCount: 1,
  goldBand: 'mid' as const, updatedAt: 10, shape,
};
const me = { wx: 0, wy: 0, uid: 'ahmed' };

// Not visiting: far kingdom stays off the ground (perf).
ok(neighbourPlacements(me, [mohamed]).length === 0, 'far kingdom not rendered when not visiting');
// Visiting: he renders, adjacent slot toward his real direction.
const visiting = neighbourPlacements(me, [mohamed], 'mohamed');
ok(visiting.length === 1, 'visited far kingdom is placed on the ground');
ok(visiting[0]?.dx === 1 && visiting[0]?.dy === -1, 'placed toward his real world direction');
ok(visiting[0]?.shape?.cells.length === 0
  && visiting[0]?.shape?.publishedCounts?.house === 4,
  'V3.86 counts reach visit without invented building positions');
ok(visiting[0]?.population === 5, 'his published population reaches the renderer');
// Adjacent visited kingdom unchanged, no duplicate.
const adj = { ...mohamed, wx: 1, wy: 0 };
ok(neighbourPlacements(me, [adj], 'mohamed').length === 1, 'adjacent visit not duplicated');
// Collision: another neighbour already in that slot -> visited takes a free slot.
const blocker = { ...mohamed, uid: 'other', wx: 1, wy: -1 };
const both = neighbourPlacements(me, [blocker, mohamed], 'mohamed');
ok(both.length === 2 && new Set(both.map((b) => `${b.dx},${b.dy}`)).size === 2, 'visited kingdom gets a free slot, no overlap');

const app = readFileSync(new URL('../src/App.tsx', import.meta.url), 'utf8');
ok(app.includes('visitingKingdom?.uid'), 'App passes visiting uid into placements');
const map = readFileSync(new URL('../src/net/worldMap.ts', import.meta.url), 'utf8');
ok(map.includes('allSettled'), 'one shape source failing never kills the other');

console.log(`\nv335: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
