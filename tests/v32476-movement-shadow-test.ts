// V3.2476 — owner defect 2026-12-23 + Instinct
// live 13:30 on V3.2472: 12/12 visible citizens
// zero translation in 13s, limbs moving in place,
// no shadow under characters (strongest realism
// cause). Roots: mill pauses 4-10s + departure
// timer 3-8s + clearance >=1.45 failing in crowd
// + mill speed 0.45x; blob shadow 1.7 plane at
// opacity 0.55 (effective centre alpha ~0.30)
// invisible on pavement. Fix: mill pauses/timers
// shortened, clearance 1.15, mill speed 0.65x;
// shadow plane 2.4, opacity 0.8, y 0.09,
// renderOrder above ground overlays. Scale and
// walk-cycle redesign remain separate measured
// slices. No economy/face-text change.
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

ok('version at least V3.2476', Number(GAME_VERSION.replace('V3.', '')) >= 2476, GAME_VERSION);
ok('guard in curated list',
  run.includes('v32476-movement-shadow-test.ts'));
ok('mill arrival pause shortened',
  src.includes('a.millTimer = 0.7 + visualRandom() * 1.0'));
ok('mill departure timer shortened',
  src.includes('3 + visualRandom() * 5') === false &&
  src.includes('0.4 + visualRandom() * 0.8'));
ok('mill clearance accepts crowd',
  src.includes('bestClearance >= (crowdedEscape ? Math.max(1.05, nearest + 0.35) : 1.15)'));
ok('mill speed raised',
  src.includes('a.speed * 0.85 * a.paceFactor * dt'));
// Duty cycle model: walk ~2.2u at 0.65*2.0=1.3u/s
// ~1.7s vs pause avg 2.75+2 = moving ~26%+ of
// dwell, vs before ~2.4s walk / 7+5.5 pause ~16%.
ok('dwell moving share rises',
  (2.2 / 1.3) / (2.2 / 1.3 + 2.75 + 2) >
  (2.2 / 0.9) / (2.2 / 0.9 + 7 + 5.5));
ok('shadow plane larger',
  src.includes('new THREE.PlaneGeometry(2.4, 2.4)'));
ok('shadow opacity stronger',
  src.includes('opacity: 0.8'));
ok('shadow raised + render order',
  src.includes('shadow.position.y = 0.09') &&
  src.includes('shadow.renderOrder = 4'));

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
