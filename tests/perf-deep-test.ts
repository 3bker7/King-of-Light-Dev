// Noor Al-Shaab — deep perf probe (owner Redmi 13 still heavy after
// index-DD8lW64-.js, 2026-12-09). CPU profile of the perf68 workload
// showed footprint/pinch scans as the top cost: separation ran up to
// 8 candidates x 2 passes x every body, each scanning every obstacle
// rect in the kingdom. Fix: exact spatial buckets in streetPathing.
// This test proves bucket results are IDENTICAL to the brute-force
// scans over a dense point grid, so movement law cannot drift.
// Run: bun tests/perf-deep-test.ts
import { createFreshGameState } from '../src/game/gameState';
import type { Cube, ThemeId } from '../src/game/types';
import { isPointInsideAnyBuildingFootprint } from '../src/world3d/anchors';
import {
  buildStreetGrid,
  freeSpansAt,
  isCorridorPinchPoint,
  pointInFootprintBucket,
  CITIZEN_PASSING_CENTRE_DISTANCE,
} from '../src/world3d/streetPathing';

let pass = 0, fail = 0;
function check(name: string, cond: boolean, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}`); }
  else { fail++; console.log(`FAIL  ${name} ${detail}`); }
}

const s = createFreshGameState(99);
const idAt = (r: number, c: number) => r * 12 + c;
const place = new Map<number, [ThemeId | null, ThemeId | null]>();
const put = (r: number, c: number, t: ThemeId, t2: ThemeId | null = null) =>
  place.set(idAt(r, c), [t, t2]);
put(11, 5, 'sea'); put(11, 6, 'sea'); put(10, 5, 'sea');
put(10, 6, 'mosque'); put(10, 7, 'house', 'house');
put(9, 6, 'house', 'house'); put(9, 8, 'wheat_farm');
put(9, 9, 'farm'); put(8, 8, 'grand_market');
put(8, 9, 'garden'); put(7, 8, 'bakery');
put(6, 8, 'farm'); put(5, 9, 'warehouse_bldg');
put(5, 10, 'pasture'); put(11, 9, 'well', 'house');
const cubes: Cube[] = s.cubes.map((c) => {
  const owned = c.row >= 5 && c.col >= 5;
  const p = place.get(c.id);
  if (!p) return owned ? { ...c, owner: 'player' as const } : c;
  return { ...c, owner: 'player' as const, themeId: p[0], secondThemeId: p[1] };
});
const seaCoords = cubes
  .filter((c) => c.themeId === 'sea')
  .map((c) => ({ x: (c.col - 5.5) * 10, z: (c.row - 5.5) * 10 }));
const grid = buildStreetGrid(cubes, seaCoords);

// Brute-force span reference (pre-bucket algorithm, full rect scan).
function bruteSpan(x: number, z: number, axis: 'x' | 'z'): number {
  const pos = axis === 'x' ? x : z;
  const fixed = axis === 'x' ? z : x;
  let lo = -Infinity, hi = Infinity;
  for (const r of grid.obstacleRects) {
    const crossMin = axis === 'x' ? r.minZ : r.minX;
    const crossMax = axis === 'x' ? r.maxZ : r.maxX;
    if (fixed < crossMin || fixed > crossMax) continue;
    const aMin = axis === 'x' ? r.minX : r.minZ;
    const aMax = axis === 'x' ? r.maxX : r.maxZ;
    if (aMin < pos && pos < aMax) return 0;
    if (aMax <= pos && aMax > lo) lo = aMax;
    if (aMin >= pos && aMin < hi) hi = aMin;
  }
  const cap = CITIZEN_PASSING_CENTRE_DISTANCE;
  const west = lo === -Infinity ? cap : Math.min(cap, pos - lo);
  const east = hi === Infinity ? cap : Math.min(cap, hi - pos);
  return west + east;
}

let spanMismatch = 0, pinchMismatch = 0, footMismatch = 0, points = 0;
const farmCube = idAt(9, 9);
for (let x = -58; x <= 58; x += 1.37) {
  for (let z = -58; z <= 58; z += 1.53) {
    points++;
    const spans = freeSpansAt(grid, x, z);
    if (
      Math.abs(spans.x - bruteSpan(x, z, 'x')) > 1e-9 ||
      Math.abs(spans.z - bruteSpan(x, z, 'z')) > 1e-9
    ) spanMismatch++;
    const brutePinch =
      Math.max(bruteSpan(x, z, 'x'), bruteSpan(x, z, 'z')) <
      CITIZEN_PASSING_CENTRE_DISTANCE;
    if (isCorridorPinchPoint(grid, x, z) !== brutePinch) pinchMismatch++;
    if (
      pointInFootprintBucket(grid, x, z, farmCube) !==
      isPointInsideAnyBuildingFootprint(x, z, cubes, farmCube, false)
    ) footMismatch++;
    if (
      pointInFootprintBucket(grid, x, z) !==
      isPointInsideAnyBuildingFootprint(x, z, cubes, undefined, false)
    ) footMismatch++;
  }
}
console.log(`METRIC points=${points} obstacleRects=${grid.obstacleRects.length} ` +
  `bucketAvg=${(grid.obstacleRectsByCell!.reduce((a, b) => a + b.length, 0) / 144).toFixed(1)}`);
check('bucket spans identical to full scan', spanMismatch === 0, `${spanMismatch}`);
check('bucket pinch identical to full scan', pinchMismatch === 0, `${pinchMismatch}`);
check('bucket footprint identical to full scan (incl. own-field allowance)',
  footMismatch === 0, `${footMismatch}`);
check('buckets actually shrink the scan',
  grid.obstacleRectsByCell!.every((b) => b.length < grid.obstacleRects.length));

// Timing: pinch+footprint checks at separation volume.
const t0 = performance.now();
let hits = 0;
for (let i = 0; i < 20000; i++) {
  const x = -50 + (i % 100);
  const z = -50 + Math.floor(i / 100) % 100;
  if (isCorridorPinchPoint(grid, x, z)) hits++;
  if (pointInFootprintBucket(grid, x, z)) hits++;
}
const ms = performance.now() - t0;
console.log(`METRIC 40k pinch/footprint checks=${ms.toFixed(1)}ms hits=${hits}`);
check('40k checks under 200ms desktop', ms < 200, `${ms.toFixed(1)}ms`);

console.log(`\nperf-deep: ${pass} pass, ${fail} fail`);
process.exit(fail ? 1 : 0);
