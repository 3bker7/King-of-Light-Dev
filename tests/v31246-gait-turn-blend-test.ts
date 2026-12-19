// V3.1246 — owner: character animation «اسوء مما تتخيل». Root
// tells measured in code: group.rotation.y snapped instantly to
// the TARGET direction (not the steered/slid movement direction,
// so bodies slid sideways), and gaitBlend jumped 0->full in one
// frame. Turn is now rate-limited toward the actual movement
// heading and the gait blend ramps with pace.
import { readFileSync } from 'node:fs';
import { turnToward, gaitBlendStep, angleDelta } from '../src/world3d/gaitMotion';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };

// A 90-degree turn at 60fps must not snap: one frame moves only a
// bounded step, and the body still converges within half a second.
const one = turnToward(0, Math.PI / 2, 1 / 60);
ok('turn does not snap in one frame', one > 0 && one < 0.12, String(one));
let yaw = 0;
for (let i = 0; i < 30; i++) yaw = turnToward(yaw, Math.PI / 2, 1 / 60);
ok('turn converges in 0.5s', Math.abs(angleDelta(yaw, Math.PI / 2)) < 0.05, String(yaw));
// Shortest arc across the +-PI seam, never the long spin.
const seam = turnToward(3.1, -3.1, 1 / 60);
ok('turn takes shortest arc', seam > 3.1, String(seam));
// Standing still (dt 0 / same heading) changes nothing.
ok('no turn when aligned', turnToward(1, 1, 1 / 60) === 1);

// Gait blend ramps instead of jumping 0 -> full.
const b1 = gaitBlendStep(0, 1, 1 / 60);
ok('gait blend ramps up', b1 > 0 && b1 < 0.2, String(b1));
let b = 0;
for (let i = 0; i < 30; i++) b = gaitBlendStep(b, 1, 1 / 60);
ok('gait blend reaches pace', b > 0.9, String(b));
ok('gait blend eases down', gaitBlendStep(1, 0, 1 / 60) < 1);

// The walk faces its actual steered movement, smoothed.
const src = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
ok('walk faces movement heading', /turnToward\(a\.group\.rotation\.y, Math\.atan2\(moveX, moveZ\)/.test(src));
ok('no instant target snap in main walk', !/a\.group\.rotation\.y = Math\.atan2\(dx, dz\);/.test(src));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1246, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31246 ok ${pass}/${pass}`);
if (fail) process.exit(1);
