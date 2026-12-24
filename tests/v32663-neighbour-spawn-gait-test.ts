// V3.2663 — a neighbour visitor first seen mid-leg
// already walks. Owner law 2026-12-23: realistic
// movement/animation; visit truth (his people heard
// instantly, walking like the owner's citizens).
// makeWalker spawns mid-leg (t up to 0.7 of the leg,
// pause 0, speed 1.6..2.4 u/s) and resumed walkers keep
// their leg across rebuilds / clothes changes, but
// makeNeighbourPerson always built the body with
// gaitBlend 0 — so at first sight, and again on every
// rebuild, a visitor glided at full pace with still
// legs and no bob while the blend ramped in (rate
// 4.6/s, ~0.5s to 90%). Same family as the carrier
// spawn gait V3.2662. Fix smallest: spawn gaitBlend
// from the walker's own state — full only when he is
// already underway (pause <= 0 and a real leg ahead,
// mirroring stepNeighbourWalkers' 0.35 arrival cut,
// route continuation included); paused / at-target /
// no-route spawns stay still and ramp on resume.
// Route, speed, pauses, economy untouched.
import { readFileSync } from 'node:fs';
import {
  createNeighbourWalkers, neighbourSpawnGaitBlend,
  type NeighbourWalker,
} from '../src/world3d/neighbourPeopleWalk';
import { gaitBlendStep } from '../src/world3d/gaitMotion';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));

ok('version at least V3.2663', num(GAME_VERSION) >= 2663,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32663-neighbour-spawn-gait-test.ts'"));

// The body builder must use the walker-state spawn gait,
// never a blanket 0.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('makeNeighbourPerson spawns gait from walker state',
  /gaitBlend: neighbourSpawnGaitBlend\(walker\)/.test(engine));

// Behaviour on real spawns: mid-leg walkers exist in
// numbers (pause 0, leg ahead) and every one spawns
// walking; none spawns walking while paused/at target.
const steps = [
  { x: 20, z: 20 }, { x: 70, z: 25 },
  { x: 25, z: 70 }, { x: 70, z: 70 },
];
let midLeg = 0, midLegWalking = 0, wrongStill = 0;
for (let seed = 1; seed <= 12; seed++) {
  const walkers = createNeighbourWalkers(
    'audit', seed * 7919, 25, steps);
  for (const w of walkers) {
    const dist = Math.hypot(w.toX - w.x, w.toZ - w.z);
    const underway = w.pause <= 0 && dist >= 0.35;
    if (underway) {
      midLeg++;
      if (neighbourSpawnGaitBlend(w) === 1) midLegWalking++;
    } else if (neighbourSpawnGaitBlend(w) !== 0) wrongStill++;
  }
}
ok('mid-leg spawns exist in sample', midLeg > 100,
  `midLeg=${midLeg}`);
ok('every mid-leg spawn already walks',
  midLegWalking === midLeg, `${midLegWalking}/${midLeg}`);
ok('no paused/at-target spawn walks', wrongStill === 0,
  `wrong=${wrongStill}`);

// State table mirroring stepNeighbourWalkers.
const base: NeighbourWalker = {
  uid: 'audit', index: 0, x: 10, z: 10, toX: 30, toZ: 10,
  speed: 2, phase: 0, pause: 0, rngState: 1, heading: 0,
};
ok('underway leg spawns walking',
  neighbourSpawnGaitBlend(base) === 1);
ok('paused spawn still',
  neighbourSpawnGaitBlend({ ...base, pause: 1.2 }) === 0);
ok('at-target spawn still',
  neighbourSpawnGaitBlend({ ...base, toX: 10.2 }) === 0);
ok('no-route own-point spawn still',
  neighbourSpawnGaitBlend(
    { ...base, toX: 10, toZ: 10, pause: 2 }) === 0);
ok('route continuation past near waypoint walks',
  neighbourSpawnGaitBlend({ ...base, toX: 10.2,
    route: [{ x: 40, z: 10 }] }) === 1);

// The old blanket 0 really was a glide: after 0.25s of
// frames the blend is still under 70% at full pace.
{
  let blend = 0;
  for (let i = 0; i < 15; i++)
    blend = gaitBlendStep(blend, 1, 1 / 60);
  ok('old spawn glide quantified (blend<0.7 at 0.25s)',
    blend < 0.7, `blend=${blend.toFixed(3)}`);
}

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`v32663: ${pass}/${pass + fail}`);
if (fail) process.exit(1);
