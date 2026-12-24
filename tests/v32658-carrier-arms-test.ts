// V3.2658 — the goods carrier has arms and carries his sack
// (owner law 2026-12-23: realistic movement/animation, real
// characters not box models). The carrier body was an armless
// capsule with legs: the sack floated beside him at x=0.34
// held by nothing, and empty-handed he walked with no arm
// swing at all. Fix smallest: shoulder-pivot arms that swing
// opposite the same-side leg (scaled by the V3.2656
// gaitBlend, so they settle like the legs), and the right arm
// cradles the sack whenever it is shown, ramped by a
// carryBlend stepped with the same gaitBlendStep law and the
// 0.1s visible-time cap so a phase edge never snaps the arm.
// Route, speed, heading, phases and economy untouched.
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

ok('version at least V3.2658', num(GAME_VERSION) >= 2658,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32658-carrier-arms-test.ts'"));

const src = readFileSync('src/world3d/transportVisuals.ts', 'utf8');
ok('shoulder-pivot arms built on the carrier body',
  src.includes('const armL = makeArm(-1);') &&
  src.includes('const armR = makeArm(1);') &&
  src.includes('pivot.position.set(0.2 * side, 0.36, 0);'));
ok('carryBlend stepped with 0.1s visible-time cap',
  src.includes('visual.carryBlend, visual.sack.visible ? 1 : 0,'));
ok('arms swing opposite the same-side leg, cradle by blend',
  src.includes('-0.69 * swing * (1 - 0.45 * visual.carryBlend)') &&
  src.includes(
    'visual.armR.rotation.x = 0.69 * swing * (1 - visual.carryBlend)') &&
  src.includes(
    'visual.armR.rotation.z = 0.12 + 0.18 * visual.carryBlend;'));

// Behavioural: empty-handed walk swings both arms opposite
// the legs; loading (sack shown) ramps the right arm into
// the cradle and damps its swing.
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
  id: 78, resource: 'wheat', amount: 2,
  fromCubeId: idAt(5, 2), toCubeId: idAt(5, 10),
  departTick: 0, arriveTick: 60, phase: 'to_source',
  carrierCitizenId: carrier.id,
};
type Visual = {
  legL: { rotation: { x: number } };
  legR: { rotation: { x: number } };
  armL?: { rotation: { x: number; z: number } };
  armR?: { rotation: { x: number; z: number } };
  carryBlend?: number;
  sack: { visible: boolean };
};
const tm = new TransportVisualsManager();
let fakeMs = 0;
const realNow = performance.now.bind(performance);
performance.now = () => fakeMs;
const visual = () => (tm as unknown as {
  visuals: Map<number, Visual>;
}).visuals.get(78)!;

tm.sync([job as never], cubes as never, 10, [],
  [carrier] as never, 0, false, []);
ok('carrier visual has both arms',
  Boolean(visual().armL) && Boolean(visual().armR));
ok('empty-handed: sack hidden, carryBlend 0',
  visual().sack.visible === false &&
  (visual().carryBlend ?? -1) === 0,
  `carry=${visual().carryBlend}`);

let maxArmSwing = 0, opposite = true;
for (let i = 0; i < 90; i++) {
  fakeMs += 16;
  tm.update();
  const v = visual();
  if (v.armL && v.armR) {
    maxArmSwing = Math.max(maxArmSwing,
      Math.abs(v.armL.rotation.x), Math.abs(v.armR.rotation.x));
    if (Math.abs(v.legL.rotation.x) > 0.2 &&
        Math.sign(v.armL.rotation.x) ===
          Math.sign(v.legL.rotation.x)) opposite = false;
    if (Math.abs(v.legR.rotation.x) > 0.2 &&
        Math.sign(v.armR.rotation.x) ===
          Math.sign(v.legR.rotation.x)) opposite = false;
  }
}
ok('empty-handed arms swing with the gait', maxArmSwing > 0.2,
  `maxArmSwing=${maxArmSwing.toFixed(3)}`);
ok('arm swing opposite the same-side leg', opposite);

// Loading: sack shown, right arm ramps into the cradle.
tm.sync([{ ...job, phase: 'loading' } as never], cubes as never,
  12, [], [carrier] as never, 0, false, []);
fakeMs += 16;
tm.update();
const carryFirst = visual().carryBlend ?? -1;
ok('first loading frame does not snap the arm',
  carryFirst > 0 && carryFirst < 0.5,
  `carry=${carryFirst.toFixed(3)}`);
for (let i = 0; i < 90; i++) {
  fakeMs += 16;
  tm.update();
}
const vLoaded = visual();
ok('carryBlend ramps to full cradle while loading',
  (vLoaded.carryBlend ?? -1) > 0.9,
  `carry=${(vLoaded.carryBlend ?? -1).toFixed(3)}`);
ok('right arm cradles the sack (tilt 0.30 rad, hand under it)',
  Math.abs((vLoaded.armR?.rotation.z ?? 0) - 0.3) < 0.03,
  `z=${(vLoaded.armR?.rotation.z ?? 0).toFixed(3)}`);
ok('cradling arm settles forward under the load',
  Math.abs((vLoaded.armR?.rotation.x ?? 9) + 0.1) < 0.03,
  `x=${(vLoaded.armR?.rotation.x ?? 9).toFixed(3)}`);
performance.now = realNow;

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32658: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
