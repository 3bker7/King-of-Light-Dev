// V3.2664 — a pasture animal spawns facing his first
// leg. Owner law 2026-12-23: realistic movement /
// animation. buildPasture placed each sheep/cow at a
// hashed start with a hashed target but never set
// mesh.rotation.y, so every animal spawned facing
// east (rotation 0, head at +x) whatever his leg.
// The graze pause (0..2.5s) never turns him either,
// so when it expired he set off sideways or backwards
// while the bounded turn (V3.2646) caught up.
// Independent audit on the real spawn formulas,
// seeds 1..2000 x 3 animals: mean heading error
// 89.3deg, 74.1% over 45deg, 49.6% over 90deg, max
// 179.9deg. Same family as carrier spawn heading
// V3.2661 / neighbour spawn heading V3.2643. Fix
// smallest: spawn heading from his own start->target
// leg, same atan2(-dz, dx) convention the walk uses.
// Targets, speeds, pauses, economy untouched.
import { readFileSync } from 'node:fs';
import { pastureAnimalSpawnHeading }
  from '../src/world3d/buildings';
import { hash2D } from '../src/world3d/worldMath';
import { angleDelta } from '../src/world3d/gaitMotion';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2664', num(GAME_VERSION) >= 2664,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32664-pasture-animal-spawn-heading-test.ts'"));

// The pasture builder must set spawn heading from the
// animal's own leg, never leave the east default.
const buildings = readFileSync('src/world3d/buildings.ts', 'utf8');
ok('buildPasture spawns heading from own leg',
  /mesh\.rotation\.y = pastureAnimalSpawnHeading\(/.test(buildings));

// Behaviour on the real spawn formulas (buildPasture):
// every animal with a real first leg spawns facing it.
let n = 0, facing = 0, oldGt90 = 0, sumOldErr = 0;
for (let seed = 1; seed <= 2000; seed++) {
  for (let i = 0; i < 3; i++) {
    const sx = (hash2D(seed * 13 + i, 4.2) - 0.5) * 4.2;
    const sz = (hash2D(seed * 29 + i, 8.7) - 0.5) * 4.2;
    const tx = (hash2D(seed * 41 + i, 2.1) - 0.5) * 4.4;
    const tz = (hash2D(seed * 53 + i, 6.4) - 0.5) * 4.4;
    const dx = tx - sx, dz = tz - sz;
    if (Math.hypot(dx, dz) < 0.25) continue;
    n++;
    const want = Math.atan2(-dz, dx);
    const got = pastureAnimalSpawnHeading(sx, sz, tx, tz);
    if (Math.abs(angleDelta(got, want)) < 1e-9) facing++;
    const oldErr = Math.abs(angleDelta(0, want));
    sumOldErr += oldErr;
    if (oldErr > Math.PI / 2) oldGt90++;
  }
}
ok('spawn sample large', n > 5000, `n=${n}`);
ok('every spawn faces his first leg', facing === n,
  `${facing}/${n}`);
ok('old east default quantified (mean err > 80deg)',
  sumOldErr / n > 80 * Math.PI / 180,
  `mean=${(sumOldErr / n * 180 / Math.PI).toFixed(1)}deg`);
ok('old east default mostly backwards-ish (>40% over 90deg)',
  oldGt90 / n > 0.4, `${oldGt90}/${n}`);

// Cardinal table in the walk's own convention.
const near = (a: number, b: number) =>
  Math.abs(angleDelta(a, b)) < 1e-9;
ok('east leg faces east',
  near(pastureAnimalSpawnHeading(0, 0, 2, 0), 0));
ok('west leg faces west',
  near(pastureAnimalSpawnHeading(0, 0, -2, 0), Math.PI));
ok('north leg faces north',
  near(pastureAnimalSpawnHeading(0, 0, 0, -2), Math.PI / 2));
ok('south leg faces south',
  near(pastureAnimalSpawnHeading(0, 0, 0, 2), -Math.PI / 2));
ok('degenerate own-point leg stays finite east',
  pastureAnimalSpawnHeading(1, 1, 1, 1) === 0);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32664: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
