// V3.2659 — the goods carrier's feet stand ON the land
// (owner law 2026-12-16/23: nobody disappears underground,
// realistic movement). The carrier leg capsule (centre
// y=-0.42, half-height 0.24) ends at local y=-0.66, and the
// bridge-deck branch already places the group origin 0.66
// above his feet — but the land branch used terrain + 0.55,
// so on every land route his feet sank 0.11u below the
// terrain surface citizens stand on exactly (shoe bottom
// local 0 at groundY). Stature scale (0.94..1.06) was also
// ignored, sinking a tall carrier a further 0.04u even on
// the deck. Fix smallest: land origin terrain + 0.66 like
// the deck, plus a per-carrier footLift of
// 0.66*(heightScale-1) applied at spawn and every update,
// so feet rest on the surface before the gait bob lifts
// them. Route, speed, heading, phases, economy untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { TransportVisualsManager }
  from '../src/world3d/transportVisuals';
import { getTerrainHeightAt } from '../src/world3d/worldMath';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2659', num(GAME_VERSION) >= 2659,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32659-carrier-feet-ground-test.ts'"));

const src = readFileSync('src/world3d/transportVisuals.ts', 'utf8');
ok('land origin is terrain + 0.66, same foot law as deck',
  src.includes('getTerrainHeightAt(pt.x, pt.z, seaCoords) + 0.66') &&
  !src.includes('getTerrainHeightAt(pt.x, pt.z, seaCoords) + 0.55'));
ok('stature footLift stored and applied in update',
  src.includes('footLift: 0.66 * ((appearance.look?.heightScale ?? 1) - 1)') &&
  src.includes('tmp.y = this.groundOriginY(visual, tmp.x, tmp.z)') &&
  src.includes('+ visual.footLift;'));

// Behavioural: spawn on land, feet exactly on the terrain;
// walking, feet never below it (bob only lifts).
const fresh = createFreshGameState(7);
const idAt = (r: number, c: number) =>
  fresh.cubes.find((x) => x.row === r && x.col === c)!.id;
const carrier = { ...fresh.citizens[0], gender: 'm' as const,
  birthMonth: -30, illness: null };
const cubes = fresh.cubes.map((c) => ({
  ...c, owner: 'player' as const,
  themeId: (c.row === 5 && c.col === 2) || (c.row === 5 && c.col === 10)
    ? 'shop' as const : null,
  secondThemeId: null, naturalFeature: null,
}));
const job = {
  id: 79, resource: 'wheat', amount: 2,
  fromCubeId: idAt(5, 2), toCubeId: idAt(5, 10),
  departTick: 0, arriveTick: 60, phase: 'to_source',
  carrierCitizenId: carrier.id,
};
type Visual = {
  group: {
    position: { x: number; y: number; z: number };
    scale: { y: number };
  };
  footLift?: number;
};
const tm = new TransportVisualsManager();
let fakeMs = 0;
const realNow = performance.now.bind(performance);
performance.now = () => fakeMs;
const visual = () => (tm as unknown as {
  visuals: Map<number, Visual>;
}).visuals.get(79)!;
const feetGap = () => {
  const v = visual();
  const feetY = v.group.position.y - 0.66 * v.group.scale.y;
  return feetY -
    getTerrainHeightAt(v.group.position.x, v.group.position.z, []);
};

tm.sync([job as never], cubes as never, 10, [],
  [carrier] as never, 0, false, []);
ok('footLift matches stature scale',
  Math.abs((visual().footLift ?? 9) -
    0.66 * (visual().group.scale.y - 1)) < 1e-9,
  `footLift=${visual().footLift} scaleY=${visual().group.scale.y}`);
ok('spawned feet rest on the terrain, not under it',
  Math.abs(feetGap()) < 0.001,
  `gap=${feetGap().toFixed(4)}`);

let minGap = Infinity, maxGap = -Infinity;
for (let i = 0; i < 120; i++) {
  fakeMs += 16;
  tm.update();
  const g = feetGap();
  minGap = Math.min(minGap, g);
  maxGap = Math.max(maxGap, g);
}
ok('walking feet never sink below the terrain',
  minGap >= -0.001, `minGap=${minGap.toFixed(4)}`);
ok('bob lift stays a step, not a hover',
  maxGap <= 0.051, `maxGap=${maxGap.toFixed(4)}`);
performance.now = realNow;

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32659: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
