// V3.2656 — the goods carrier's legs settle like a person's
// (owner law 2026-12-23: realistic movement/animation).
// Independent source audit GO: `walking` was binary, so at
// every phase edge of the real restock cycle
// (to_source -> loading -> to_dest -> unloading) and at every
// catch-up stop the leg swing snapped between full phase value
// (up to 0.55 rad = 31.5 degrees, mean |value| ~0.35 rad) and
// zero in one presented frame, and the 0.05u bob dropped with
// it; the absolute-time phase also started mid-stride. Fix
// smallest: a gaitBlend on the visual, stepped with the same
// gaitBlendStep law citizens use (neighbour pause settle
// V3.2635), frame time capped at 0.1s like turnToward
// (V3.2645) so a stall cannot complete the ramp in one frame;
// swing and bob scale by the blend. Route, speed, heading,
// phases and economy untouched.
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

ok('version at least V3.2656', num(GAME_VERSION) >= 2656,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32656-carrier-gait-blend-test.ts'"));

const src = readFileSync('src/world3d/transportVisuals.ts', 'utf8');
ok('gaitBlendStep imported from gaitMotion',
  src.includes("import { turnToward, gaitBlendStep } from './gaitMotion';"));
ok('blend stepped with 0.1s visible-time cap',
  src.includes('gaitBlendStep(\n        visual.gaitBlend, walking ? 1 : 0, Math.min(frameDt, 0.1))') ||
  src.includes('visual.gaitBlend, walking ? 1 : 0, Math.min(frameDt, 0.1)'));
ok('swing and bob scale by the blend',
  src.includes('Math.sin(nowTick * Math.PI * 4) * 0.55 * visual.gaitBlend') &&
  src.includes('Math.abs(Math.sin(nowTick * Math.PI * 2)) * 0.05 * visual.gaitBlend'));
ok('no binary swing/bob snap remains',
  !src.includes('walking ? Math.sin(nowTick * Math.PI * 4) * 0.55 : 0') &&
  !src.includes('walking ? Math.abs(Math.sin(nowTick * Math.PI * 2)) * 0.05 : 0'));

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
  id: 77, resource: 'wheat', amount: 2,
  fromCubeId: idAt(5, 2), toCubeId: idAt(5, 10),
  departTick: 0, arriveTick: 60, phase: 'to_dest',
  carrierCitizenId: carrier.id,
};
type Visual = {
  group: { position: { x: number; y: number; z: number } };
  legL: { rotation: { x: number } };
  gaitBlend?: number;
};
const tm = new TransportVisualsManager();
let fakeMs = 0;
const realNow = performance.now.bind(performance);
performance.now = () => fakeMs;
const visual = () => (tm as unknown as {
  visuals: Map<number, Visual>;
}).visuals.get(77)!;

// V3.2662: spawn at the leg start (tick 0) — a mid-leg
// first sight now spawns already walking (v32662), while
// a leg starting under the player's eyes still ramps up.
tm.sync([job as never], cubes as never, 0, [],
  [carrier] as never, 0, false, []);
// First walking frame lands on a swing peak (nowTick 0.125):
// the old code showed the full 0.55 rad at once.
fakeMs += 125;
tm.update();
const firstSwing = Math.abs(visual().legL.rotation.x);
ok('first walking frame does not snap to full swing',
  firstSwing < 0.2, `swing=${firstSwing.toFixed(3)}`);

// Walk ~1.2s of presented frames: blend ramps to full stride.
let maxSwing = 0;
for (let i = 0; i < 75; i++) {
  fakeMs += 16;
  tm.update();
  maxSwing = Math.max(maxSwing, Math.abs(visual().legL.rotation.x));
}
const blendWalking = visual().gaitBlend ?? -1;
ok('blend ramps to full stride while walking',
  blendWalking > 0.9 && maxSwing > 0.4,
  `blend=${blendWalking.toFixed(3)} maxSwing=${maxSwing.toFixed(3)}`);

// Phase edge to loading: legs settle over frames, not one snap.
tm.sync([{ ...job, phase: 'loading' } as never], cubes as never,
  1, [], [carrier] as never, 0, false, []);
// nowTick was 1.325; land one 16ms presented frame later.
fakeMs += 341;
tm.update();
const blendFirstStop = visual().gaitBlend ?? -1;
ok('first stopped frame keeps most of the blend (no snap)',
  blendFirstStop > 0.7 && blendFirstStop < blendWalking,
  `blend=${blendFirstStop.toFixed(3)}`);
for (let i = 0; i < 75; i++) {
  fakeMs += 16;
  tm.update();
}
const blendSettled = visual().gaitBlend ?? -1;
ok('blend settles to rest while loading',
  blendSettled >= 0 && blendSettled < 0.05,
  `blend=${blendSettled.toFixed(3)}`);
performance.now = realNow;

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32656: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
