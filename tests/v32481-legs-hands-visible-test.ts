// V3.2481 — owner defect 2026-12-23 + Instinct
// live 14:13 on V3.2478: legs and hands still
// not visible, galabeya to the ground, feet are
// points, hand tucked in sleeve. Team audit
// proved projection occlusion: camera elevation
// 32deg, so the front hem edge projects to
// s = hemY*cos32 - hemR*build*sin32 and a leg
// shows only below y < s/cos32. V3.2478 raised
// the dress hem in world height but ignored the
// camera angle: woman visible leg ~1.0px at
// 390x844 default, man ~6.1px of 2.4px-wide leg,
// hand inner edge inside the garment silhouette,
// left hand inside the basket geometry. Fix is
// geometry only (narrower/shorter garment, belt
// and apron follow, thicker separated legs,
// shoulder pivot out + outward tilt, bigger hand
// below the cuff, basket below the gripping
// hand). Swing amplitudes/frequency untouched:
// raising them only adds foot slide.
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

ok('version at least V3.2485', Number(GAME_VERSION.replace('V3.', '')) >= 2485, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32481-legs-hands-visible-test.ts'));

// Garment geometry (local units, adult scale 1.6)
ok('dress lathe hem raised narrow',
  src.includes('this.dressConeGeo = lathe([[0.27,0.44]'));
ok('robe lathe hem raised narrow',
  src.includes('this.robeGeo = lathe([[0.25,0.54]'));
ok('belt follows robe, not the occluder',
  src.includes('new THREE.CylinderGeometry(0.265, 0.275, 0.09, 8)') &&
  src.includes('this.beltGeo.translate(0, 0.6, 0)'));
ok('apron no longer hides legs to ground',
  src.includes('new THREE.BoxGeometry(0.31, 0.34, 0.06)') &&
  src.includes('this.apronGeo.translate(0, 0.61, 0.26)'));
ok('legs thicker, shoes bigger, sole at zero',
  src.includes('new THREE.CapsuleGeometry(0.09, 0.13, 2, 10)') &&
  src.includes('new THREE.BoxGeometry(0.13, 0.07, 0.23)') &&
  src.includes('this.shoeGeo.translate(0, -0.545, 0.04)'));
ok('hip pivots separated',
  src.includes('pivot.position.set(side * 0.13, 0.58, 0)'));
ok('shoulder pivot out, arm taper, hand below cuff',
  src.includes('pivot.position.set(side * (neutralNeighbour ? 0.34 : 0.32), 1.08, 0)') &&
  src.includes('new THREE.CapsuleGeometry(0.052, 0.15, 2, 8)') &&
  src.includes('new THREE.SphereGeometry(0.068, 8, 6)') &&
  src.includes('this.handGeo.translate(0, -0.6, 0)'));
ok('outward arm tilt raised both sites',
  (src.match(/0\.14/g) || []).length >= 4 &&
  !src.includes('armL.rotation.z = -0.09'));
ok('basket below gripping hand',
  src.includes('new THREE.CylinderGeometry(0.15, 0.115, 0.24, 8)') &&
  src.includes('this.basketGeo.translate(-0.42, 0.36, 0.04)'));
ok('swing amplitudes untouched',
  src.includes('legAmp = 0.55,') && src.includes('armAmp = 0.38,'));

// Occlusion model at 32deg, build scale 1.12 worst.
// s = hemY*cos - hemR*build*sin; visible leg
// below y < s/cos (local). Before: dress hem
// 0.28 r0.36 -> s 0.047 (build1) ~1px; robe hem
// 0.51 r0.30 -> s 0.274. After must clear audit
// floors at build 1.12.
const cos = Math.cos(32 * Math.PI / 180);
const sin = Math.sin(32 * Math.PI / 180);
const sEdge = (hemY: number, hemR: number, build = 1.12) =>
  hemY * cos - hemR * build * sin;
ok('dress hem edge clears floor',
  sEdge(0.44, 0.27) >= 0.21, String(sEdge(0.44, 0.27)));
ok('robe hem edge clears floor',
  sEdge(0.54, 0.25) >= 0.30, String(sEdge(0.54, 0.25)));
ok('belt edge not below robe edge',
  sEdge(0.555, 0.275) >= sEdge(0.54, 0.25) - 0.01,
  `${sEdge(0.555, 0.275)} ${sEdge(0.54, 0.25)}`);
ok('apron edge clears floor',
  // apron front z=0.29, bottom y=0.44
  0.44 * cos - 0.29 * sin >= 0.20,
  String(0.44 * cos - 0.29 * sin));

// Visible leg px at 390x844 default (13.9px per
// world unit, adult scale 1.6): visible local
// height = s/cos at build 1.
const visPx = (hemY: number, hemR: number) =>
  (sEdge(hemY, hemR, 1) / cos) * 1.6 * 13.9 * cos;
ok('woman visible leg 1px -> ~5px',
  visPx(0.28, 0.36) < 1.5 && visPx(0.44, 0.27) > 4.5,
  `${visPx(0.28, 0.36)} ${visPx(0.44, 0.27)}`);
ok('man visible leg grows',
  visPx(0.54, 0.25) > visPx(0.51, 0.3) + 0.8,
  `${visPx(0.51, 0.3)} ${visPx(0.54, 0.25)}`);
// Landscape 844x390 (9.3px/unit): still >3px woman.
ok('woman leg visible landscape too',
  (sEdge(0.44, 0.27, 1) / cos) * 1.6 * 9.3 * cos > 3);

// Hand: pivot x0.32 + tilt 0.14 over 0.60 drop
// -> centre x ~0.404, inner edge 0.336, outside
// dress radius at hand height (~0.27) and robe.
const handX = 0.32 + Math.sin(0.14) * 0.6;
ok('hand fully outside garment silhouette',
  handX - 0.068 > 0.30, String(handX - 0.068));
ok('basket top below hand centre',
  0.36 + 0.12 < 1.08 - 0.6 * Math.cos(0.14));
ok('shoe sole stays at ground',
  Math.abs(0.58 - 0.545 - 0.035) < 0.001);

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
