// V3.2668 — a pasture animal rises into his walk instead of
// popping up (owner law 2026-12-23: realistic movement).
// Independent source audit: spawn/rest y is 0.24
// (buildings.ts) and V3.2657 eases him back down to rest
// while grazing, but the walking branch assigned y
// absolutely — 0.28 + |sin|*0.06 — so the first walking
// frame after spawn (pauseTimer can hash to ~0) or after
// every graze pause teleported him 0.04..0.10 straight up
// in one frame, the mirror of the hover V3.2657 fixed.
// Fix smallest: ease y toward the same bob target with
// the same capped frame time (0.1s, rate 6) as the graze
// settle; bob band, targets, speed, heading, pause law
// and economy untouched.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { pastureAnimalWalkY } from '../src/world3d/buildings';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2668', num(GAME_VERSION) >= 2668,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32668-pasture-walk-rise-test.ts'"));

const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('walk branch eases y via pastureAnimalWalkY',
  engine.includes('pastureAnimalWalkY(')
  && engine.includes('a.mesh.position.y'));
ok('no absolute walk-y pop remains',
  !engine.includes(
    'a.mesh.position.set(a.x, 0.28 + Math.abs(Math.sin(this.elapsedTime * 6 + i)) * 0.06, a.z)'));
ok('graze settle law untouched (V3.2657)',
  engine.includes(
    'a.mesh.position.y += (0.24 - a.mesh.position.y) * Math.min(1, Math.min(dt, 0.1) * 6);'));

// First walking frame from rest: at most the capped ease
// step toward the bob target, never the full 0.04..0.10 pop.
for (const t of [0, 0.13, 0.26, 1.7, 4.2]) {
  const target = 0.28 + Math.abs(Math.sin(t * 6 + 1)) * 0.06;
  const y = pastureAnimalWalkY(0.24, t, 1, 1 / 60);
  ok(`resume frame t=${t}: partial rise only`,
    y > 0.24 && y < target
    && y - 0.24 <= (target - 0.24) * 0.1001,
    `y=${y.toFixed(5)} target=${target.toFixed(5)}`);
}

// A stalled frame is capped like turnToward/settle: at
// most 60% of the gap, never a snap to the bob top.
{
  const y = pastureAnimalWalkY(0.24, Math.PI / 12, 0, 5);
  ok('stalled frame rises at most 60% of gap',
    y <= 0.24 + 0.10 * 0.6001 && y > 0.24, `y=${y.toFixed(5)}`);
}

// Sustained walking still reaches the bob band (the ease
// must not flatten the walk): after 2s at 60fps y tracks
// inside 0.27..0.345 and keeps moving with the bob.
{
  let y = 0.24, lo = Infinity, hi = -Infinity;
  for (let f = 0; f < 180; f++) {
    y = pastureAnimalWalkY(y, f / 60, 0, 1 / 60);
    if (f >= 120) { lo = Math.min(lo, y); hi = Math.max(hi, y); }
  }
  ok('sustained walk reaches bob band, still bobbing',
    lo >= 0.27 && hi <= 0.345 && hi - lo > 0.01,
    `lo=${lo.toFixed(4)} hi=${hi.toFixed(4)}`);
}

// Zero/negative dt never moves him (paused tab, first frame).
ok('zero dt holds y',
  pastureAnimalWalkY(0.24, 1, 0, 0) === 0.24
  && pastureAnimalWalkY(0.3, 1, 0, -1) === 0.3);

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32668: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
