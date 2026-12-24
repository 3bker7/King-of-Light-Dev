// V3.2641 — rig overlay limbs swing in the body's
// own plane, not the world's. swingBone rotated
// every overlay bone (fish/serve/tend/buy/play/
// rest/talk arms and legs) around the fixed world
// X axis: a citizen facing east reaching to buy
// swung his arm south, sideways across his body,
// and facing north he reached backward — proven
// numerically with three (east + buy reach -1.0:
// arm dir (0,-0.54,+0.84) instead of (+0.84,-0.54,0)).
// Owner law 2026-12-23: real animation. Fix: the
// swing axis is the rig root's lateral axis in
// world space (root world quaternion x X), keeping
// the parent conjugation that bypasses bind axes.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2641', num(GAME_VERSION) >= 2641,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32641-rig-overlay-axis-test.ts'"));

const src = readFileSync('src/world3d/citizenModel.ts', 'utf8');
ok('swing axis follows rig root facing',
  src.includes('root.getWorldQuaternion(rootWorld)') &&
  src.includes('lateralAxis.set(1, 0, 0)') &&
  src.includes('.applyQuaternion(rootWorld)'));
ok('no fixed world X swing axis remains',
  !src.includes('setFromAxisAngle(xAxis, angle)'));
ok('parent conjugation kept (bind axes bypassed)',
  src.includes('localSwing.copy(parentInv)') &&
  src.includes('.multiply(swing).multiply(parentWorld)'));
ok('all four overlay limbs still swing by pose*blend',
  /swingBone\(upperArmR,\s*pose\.armR \* overlayBlend\)/
    .test(src) &&
  /swingBone\(upperArmL,\s*pose\.armL \* overlayBlend\)/
    .test(src) &&
  /swingBone\(upperLegR,\s*pose\.legR \* overlayBlend\)/
    .test(src) &&
  /swingBone\(upperLegL,\s*pose\.legL \* overlayBlend\)/
    .test(src));

// Numeric proof of the fixed formula: axis = facing
// lateral axis, conjugation as in swingBone. Arm
// hangs down (0,-1,0); buy reach angle -1.0 must
// carry it forward-down in the facing direction
// for every facing, never sideways/backward.
const reachDir = (yaw: number, angle: number) => {
  const group = new THREE.Group();
  group.rotation.y = yaw;
  const parent = new THREE.Object3D();
  group.add(parent);
  const bone = new THREE.Object3D();
  parent.add(bone);
  group.updateMatrixWorld(true);
  const rootWorld = new THREE.Quaternion();
  group.getWorldQuaternion(rootWorld);
  const axis = new THREE.Vector3(1, 0, 0)
    .applyQuaternion(rootWorld).normalize();
  const parentWorld = new THREE.Quaternion();
  bone.parent!.getWorldQuaternion(parentWorld);
  const swing = new THREE.Quaternion()
    .setFromAxisAngle(axis, angle);
  const localSwing = parentWorld.clone().invert()
    .multiply(swing).multiply(parentWorld);
  bone.quaternion.premultiply(localSwing);
  group.updateMatrixWorld(true);
  return new THREE.Vector3(0, -1, 0).applyQuaternion(
    bone.getWorldQuaternion(new THREE.Quaternion()));
};
const facings: Array<[string, number, number, number]> = [
  ['south', 0, 0, 1],
  ['east', Math.PI / 2, 1, 0],
  ['north', Math.PI, 0, -1],
  ['west', -Math.PI / 2, -1, 0],
];
for (const [name, yaw, fx, fz] of facings) {
  const d = reachDir(yaw, -1.0);
  const fwd = d.x * fx + d.z * fz;
  const side = Math.abs(d.x * fz - d.z * fx);
  ok(`buy reach forward facing ${name}`,
    fwd > 0.8 && side < 0.01 && d.y < -0.5,
    `dir=${d.toArray().map((v) => v.toFixed(3))}`);
}
// The old fixed world-X axis fails east (documented
// defect): same setup, axis (1,0,0) regardless.
{
  const group = new THREE.Group();
  group.rotation.y = Math.PI / 2;
  const parent = new THREE.Object3D();
  group.add(parent);
  const bone = new THREE.Object3D();
  parent.add(bone);
  group.updateMatrixWorld(true);
  const parentWorld = new THREE.Quaternion();
  bone.parent!.getWorldQuaternion(parentWorld);
  const swing = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(1, 0, 0), -1.0);
  bone.quaternion.premultiply(parentWorld.clone().invert()
    .multiply(swing).multiply(parentWorld));
  group.updateMatrixWorld(true);
  const d = new THREE.Vector3(0, -1, 0).applyQuaternion(
    bone.getWorldQuaternion(new THREE.Quaternion()));
  ok('old world-X axis swung east reach sideways',
    Math.abs(d.x) < 0.01 && d.z > 0.8,
    `dir=${d.toArray().map((v) => v.toFixed(3))}`);
}
// Buy pose itself unchanged: reach reaches -1.05.
const reaches = Array.from({ length: 64 },
  (_, i) => actionPose('buy', i * 0.37).armR);
ok('buy reach pose unchanged',
  Math.min(...reaches) < -1.0 && Math.max(...reaches) > -0.3);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
