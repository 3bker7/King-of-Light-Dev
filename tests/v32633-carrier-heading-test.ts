// V3.2633 — goods carrier faces his direction of travel
// (owner law 2026-12-23: realistic movement/animation).
// The carrier body has a clear front (beard at z=+0.13,
// legs swinging on the z axis, sack at his side), but
// TransportVisualsManager.update never set group.rotation.y:
// east/west he crab-walked sideways with north-south steps,
// north he walked backwards. He now turns at the bounded
// human rate (turnToward) toward his actual displacement
// while walking, and keeps his last heading while loading
// or held — no fake spin, no route/speed/economy change.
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

ok('version at least V3.2633', num(GAME_VERSION) >= 2633,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32633-carrier-heading-test.ts'"));

const fresh = createFreshGameState(7);
const idAt = (r: number, c: number) =>
  fresh.cubes.find((x) => x.row === r && x.col === c)!.id;
const carrier = { ...fresh.citizens[0], gender: 'm' as const,
  birthMonth: -30, illness: null };

type Visual = {
  group: { position: { x: number; y: number; z: number };
    rotation: { y: number } };
  legL: { rotation: { x: number } };
  held: boolean;
};

function runRoute(
  from: [number, number], to: [number, number],
  phase: string, ticks = 24,
) {
  const cubes = fresh.cubes.map((c) => ({
    ...c, owner: 'player' as const,
    themeId: (c.row === from[0] && c.col === from[1])
      || (c.row === to[0] && c.col === to[1])
      ? 'shop' as const : null,
    secondThemeId: null, naturalFeature: null,
  }));
  const job = {
    id: 77, resource: 'wheat', amount: 2,
    fromCubeId: idAt(from[0], from[1]),
    toCubeId: idAt(to[0], to[1]),
    departTick: 0, arriveTick: 60, phase,
    carrierCitizenId: carrier.id,
  };
  const tm = new TransportVisualsManager();
  let fakeMs = 0;
  const realNow = performance.now.bind(performance);
  performance.now = () => fakeMs;
  let prev: { x: number; z: number } | null = null;
  let disp = { x: 0, z: 0 };
  let heading = 0, legSwing = 0, maxStep = 0;
  let start: { x: number; z: number } | null = null;
  let end = { x: 0, z: 0 };
  for (let tick = 0; tick <= ticks; tick++) {
    tm.sync([job as never], cubes as never, tick, [],
      [carrier] as never, 0, false, []);
    fakeMs += 125;
    tm.update();
    const v = (tm as unknown as {
      visuals: Map<number, Visual>;
    }).visuals.get(77)!;
    const pos = v.group.position;
    if (!start) start = { x: pos.x, z: pos.z };
    if (prev) {
      disp = { x: pos.x - prev.x, z: pos.z - prev.z };
      maxStep = Math.max(maxStep, Math.hypot(disp.x, disp.z));
    }
    prev = { x: pos.x, z: pos.z };
    end = { x: pos.x, z: pos.z };
    heading = v.group.rotation.y;
    legSwing = Math.max(legSwing, Math.abs(v.legL.rotation.x));
  }
  performance.now = realNow;
  const len = Math.hypot(disp.x, disp.z);
  // Body front is +z at rotation 0, so facing vector is
  // (sin(heading), cos(heading)) in (x, z).
  const align = len > 0
    ? (Math.sin(heading) * disp.x + Math.cos(heading) * disp.z)
      / len
    : 0;
  return { heading, disp, align, legSwing, maxStep,
    travelled: Math.hypot(end.x - (start?.x ?? 0),
      end.z - (start?.z ?? 0)) };
}

const east = runRoute([5, 2], [5, 10], 'to_dest');
ok('eastbound carrier faces east, not sideways',
  east.disp.x > 0.5 && east.align > 0.95,
  `disp=${east.disp.x.toFixed(2)},${east.disp.z.toFixed(2)} ` +
  `heading=${east.heading.toFixed(3)} align=${east.align.toFixed(3)}`);
const west = runRoute([5, 10], [5, 2], 'to_dest');
ok('westbound carrier faces west, not sideways',
  west.disp.x < -0.5 && west.align > 0.95,
  `disp=${west.disp.x.toFixed(2)},${west.disp.z.toFixed(2)} ` +
  `heading=${west.heading.toFixed(3)} align=${west.align.toFixed(3)}`);
const north = runRoute([10, 5], [2, 5], 'to_dest');
ok('northbound carrier faces north, not backwards',
  north.disp.z < -0.5 && north.align > 0.95,
  `disp=${north.disp.x.toFixed(2)},${north.disp.z.toFixed(2)} ` +
  `heading=${north.heading.toFixed(3)} align=${north.align.toFixed(3)}`);
const south = runRoute([2, 5], [10, 5], 'to_dest');
ok('southbound carrier still faces south',
  south.disp.z > 0.5 && south.align > 0.95
  && Math.abs(south.heading) < 0.35,
  `disp=${south.disp.x.toFixed(2)},${south.disp.z.toFixed(2)} ` +
  `heading=${south.heading.toFixed(3)} align=${south.align.toFixed(3)}`);
const returning = runRoute([5, 2], [5, 10], 'returning');
ok('returning carrier faces his westward return leg',
  returning.disp.x < -0.5 && returning.align > 0.95,
  `disp=${returning.disp.x.toFixed(2)},${returning.disp.z.toFixed(2)} ` +
  `heading=${returning.heading.toFixed(3)} ` +
  `align=${returning.align.toFixed(3)}`);
ok('legs still swing and route still travels, no teleport',
  east.legSwing > 0.2 && east.travelled > 10
  && east.maxStep < 4 && north.maxStep < 4,
  `swing=${east.legSwing.toFixed(2)} travelled=` +
  `${east.travelled.toFixed(1)} maxStep=${east.maxStep.toFixed(2)}`);

// Loading at the source: no travel, no fake spin. Since
// V3.2661 he spawns facing the road ahead (east here,
// heading pi/2) instead of the arbitrary south default,
// and keeps that heading through the phase.
const loading = runRoute([5, 2], [5, 10], 'loading');
ok('loading carrier keeps heading, does not spin or travel',
  Math.abs(loading.heading - Math.PI / 2) < 0.01
  && loading.travelled < 0.01,
  `heading=${loading.heading.toFixed(3)} ` +
  `travelled=${loading.travelled.toFixed(3)}`);

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
