// V3.2661 — a carrier spawns facing his travel direction
// (owner law 2026-12-23: realistic movement/animation).
// V3.2633 made the carrier turn toward his displacement
// while walking, but a fresh visual still spawned with
// group.rotation.y = 0 (facing +z/south) whatever the
// route: east/west he crab-walked sideways and north he
// walked backwards until the bounded turn caught up
// (~0.4-0.8s), and spawned in 'loading'/'unloading'/
// 'return_blocked' he kept the arbitrary south facing for
// the whole phase because those phases never turn. The
// neighbour visitor spawn heading was fixed the same way
// in V3.2643. Fix smallest: at spawn, face along the
// route in the phase's travel direction (decreasing
// fraction for to_source/returning, increasing else, so
// loading faces the road ahead and unloading faces the
// doorstep he arrived at). Route, speed, phases, economy
// untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { TransportVisualsManager }
  from '../src/world3d/transportVisuals';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2661', num(GAME_VERSION) >= 2661,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32661-carrier-spawn-heading-test.ts'"));

const src = readFileSync('src/world3d/transportVisuals.ts', 'utf8');
ok('spawn heading set from route direction',
  src.includes('spawnHeading') &&
  src.includes('group.rotation.y = spawnHeading'));

const fresh = createFreshGameState(7);
const idAt = (r: number, c: number) =>
  fresh.cubes.find((x) => x.row === r && x.col === c)!.id;
const carrier = { ...fresh.citizens[0], gender: 'm' as const,
  birthMonth: -30, illness: null };

function cubesWithShops(spots: Array<[number, number]>) {
  const keys = new Set(spots.map(([r, c]) => `${r},${c}`));
  return fresh.cubes.map((c) => ({
    ...c, owner: 'player' as const,
    themeId: keys.has(`${c.row},${c.col}`) ? 'shop' as const : null,
    secondThemeId: null, naturalFeature: null,
  }));
}

/** Spawn one carrier and read his heading BEFORE any
 * update() — the first presented frame. Alignment is the
 * dot of his facing (sin, cos) with the travel unit. */
function spawnAlign(
  from: [number, number], to: [number, number],
  phase: string, tick: number,
  travel: [number, number],
): number {
  const tm = new TransportVisualsManager();
  const job = {
    id: 81, resource: 'wheat', amount: 2,
    fromCubeId: idAt(from[0], from[1]),
    toCubeId: idAt(to[0], to[1]),
    departTick: 0, arriveTick: 60, phase,
    carrierCitizenId: carrier.id,
  };
  tm.sync([job as never], cubesWithShops([from, to]) as never,
    tick, [], [carrier] as never, 0, false, []);
  const v = (tm as unknown as {
    visuals: Map<number, { group: { rotation: { y: number } } }>;
  }).visuals.get(81);
  if (!v) return -99;
  const rotY = v.group.rotation.y;
  return Math.sin(rotY) * travel[0] + Math.cos(rotY) * travel[1];
}

const cases: Array<[string, [number, number], [number, number],
  string, number, [number, number]]> = [
  // Mid-leg spawns (reload / first sight) in every direction.
  ['east to_dest spawn faces east', [5, 2], [5, 10], 'to_dest', 30, [1, 0]],
  ['west to_dest spawn faces west', [5, 10], [5, 2], 'to_dest', 30, [-1, 0]],
  ['north to_dest spawn faces north', [10, 5], [2, 5], 'to_dest', 30, [0, -1]],
  ['south to_dest spawn faces south', [2, 5], [10, 5], 'to_dest', 30, [0, 1]],
  // Decreasing-fraction phases travel back along the route.
  ['east-route to_source spawn faces west', [5, 2], [5, 10], 'to_source', 30, [-1, 0]],
  ['east-route returning spawn faces west', [5, 2], [5, 10], 'returning', 10, [-1, 0]],
  // Stationary phases keep spawn facing for the whole phase.
  ['east-route loading spawn faces road ahead', [5, 2], [5, 10], 'loading', 5, [1, 0]],
];
for (const [name, from, to, phase, tick, travel] of cases) {
  const align = spawnAlign(from, to, phase, tick, travel);
  ok(name, align > 0.95, `align=${align.toFixed(3)}`);
}

// Unloading spawns at the doorstep: facing must follow the
// route's actual final approach segment (which may curve
// into the doorstep), never the arbitrary south default.
function unloadingAlign(from: [number, number],
  to: [number, number]): number {
  const tm = new TransportVisualsManager();
  const job = {
    id: 81, resource: 'wheat', amount: 2,
    fromCubeId: idAt(from[0], from[1]),
    toCubeId: idAt(to[0], to[1]),
    departTick: 0, arriveTick: 60, phase: 'unloading',
    carrierCitizenId: carrier.id,
  };
  tm.sync([job as never], cubesWithShops([from, to]) as never,
    55, [], [carrier] as never, 0, false, []);
  const v = (tm as unknown as {
    visuals: Map<number, {
      group: { rotation: { y: number } };
      points: Array<{ x: number; z: number }>;
    }>;
  }).visuals.get(81)!;
  const end = v.points[v.points.length - 1];
  const prev = v.points[v.points.length - 2];
  const dx = end.x - prev.x, dz = end.z - prev.z;
  const len = Math.hypot(dx, dz) || 1;
  const rotY = v.group.rotation.y;
  return (Math.sin(rotY) * dx + Math.cos(rotY) * dz) / len;
}
for (const [name, from, to] of [
  ['east-route unloading spawn faces final approach',
    [5, 2], [5, 10]],
  ['north-route unloading spawn faces final approach',
    [10, 5], [2, 5]],
] as Array<[string, [number, number], [number, number]]>) {
  const align = unloadingAlign(from, to);
  ok(name, align > 0.95, `align=${align.toFixed(3)}`);
}

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32661: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
