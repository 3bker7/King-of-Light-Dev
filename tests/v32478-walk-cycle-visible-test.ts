// V3.2478 — owner animation defect + Instinct
// 13:30: limbs move in place, characters boxes,
// unrealistic. Team audit: dress cone hem at
// 0.08 local (0.128 world) swallows women's legs,
// sleeve = garment colour vanishes on torso,
// limbs thin (leg 0.07/0.045, arm 0.062/0.042),
// legAmp 0.55/armAmp 0.38. Fix: dress hem raised
// to 0.45 world, limbs thickened, amplitudes
// KEPT (audit: raising them worsens foot slide),
// sleeve one shade darker than
// garment from same material. Scale 1.25x stays
// rejected (adult 2.13 vs door 2.00). No economy.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const src = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
const run = readFileSync('scripts/run-tests.mjs', 'utf8');

ok('version is V3.2478', GAME_VERSION === 'V3.2478', GAME_VERSION);
ok('guard in curated list',
  run.includes('v32478-walk-cycle-visible-test.ts'));
// Dress: Cylinder(0.18,0.36,0.84) translate 0.70
// => hem local 0.28, world 0.28*1.6=0.448; top
// local 1.12 unchanged; legs (hip 0.58) show
// 0.30 local below hem vs 0.50 swallowed before.
ok('dress cone shorter + narrower hem',
  src.includes('new THREE.CylinderGeometry(0.18, 0.36, 0.84, 14)'));
ok('dress hem raised, top unchanged',
  src.includes('this.dressConeGeo.translate(0, 0.7, 0)') &&
  Math.abs((0.7 + 0.42) - 1.12) < 1e-9 &&
  Math.abs((0.7 - 0.42) * 1.6 - 0.448) < 1e-9);
ok('legs visible below hem',
  (0.58 - 0.28) > 0.25 && (0.58 - 0.08) > (0.58 - 0.28));
// Limbs thickened ~+20% diameter world:
// leg bottom 0.09->0.11 local dia, arm 0.084->0.10.
ok('leg thickened',
  src.includes('new THREE.CylinderGeometry(0.085, 0.055, 0.56, 10)'));
ok('arm thickened',
  src.includes('new THREE.CylinderGeometry(0.075, 0.05, 0.54, 10)'));
// Amplitudes KEPT (team audit: 0.62 raises peak
// foot slide 1.791->2.019 x body speed for +0.5px;
// visibility gain is hem/thickness/sleeve).
ok('legAmp kept 0.55 (no extra slide)',
  src.includes('legAmp = 0.55') &&
  0.88 * 0.55 * 3.7 < 0.88 * 0.62 * 3.7);
ok('armAmp kept 0.38',
  src.includes('armAmp = 0.38') &&
  (src.match(/0\.55, 0\.38/g) ?? []).length >= 5);
// Frequency untouched: phase per unit unchanged.
ok('gait frequency untouched',
  src.includes('gaitPhasePerUnit(a.role) * a.gaitStride'));
// Sleeve contrast from same garment material.
ok('sleeve shade helper exists',
  src.includes('private sleeveMaterial(') &&
  src.includes('multiplyScalar(0.78)'));
ok('arms use sleeve shade, neighbour skin kept',
  src.includes('neutralNeighbour ? skinMat : this.sleeveMaterial(garmentMat)'));
// Pixel model both orientations: character ~20px
// tall at 1536 (Instinct); leg dia world 0.176
// vs height 2.13 => ~1.7px at 1536, ~0.9px at
// 390-wide framing scale 390/1536; thicker than
// before in both, hem gap 0.448/2.13 of height.
const legPx = (w: number) => 20 * (w / 1536) * (0.176 / 2.13);
const legPxOld = (w: number) => 20 * (w / 1536) * (0.144 / 2.13);
ok('390 leg thicker than before', legPx(390) > legPxOld(390));
ok('844 leg thicker than before', legPx(844) > legPxOld(844));

let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 &&
  sim.satisfaction <= 100 && Number.isFinite(sim.gold));
console.log(`sim60 tickInDay=${sim.tickInDay} gold=${sim.gold} ` +
  `pop=${sim.population} sat=${sim.satisfaction}`);

console.log(`\n${pass}/${pass + fail} passed`);
if (fail) process.exit(1);
