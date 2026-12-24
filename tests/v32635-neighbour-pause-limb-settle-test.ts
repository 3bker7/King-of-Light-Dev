// V3.2635 — neighbour visitor limbs froze at short
// pauses. The walker's doorstep pause is 0.4-2.0s
// (neighbourPeopleWalk stepNeighbourWalkers; 1-3s when
// no lawful route, plus bridge-queue holds), and
// swingNeighbourLimbs answered !moving with an instant
// resetLimbs: legs/arms snapped to exact rest in one
// frame and stayed frozen for the whole pause. The
// owner's citizens settle instead (gaitBlend decays
// ~0.2s, settleLimbs) and then breathe in the 'rest'
// pose; the rigged neighbour gets the idle clip, so
// the freeze showed on the fallback body mainly.
// Owner law 2026-12-23: real animation, nobody reads
// as a statue. Fix: neighbour limbs carry the same
// gaitBlend — ramp in on resume, settle on pause,
// then the owner's rest breathing, fisher rod / elder
// cane arm preserved. Walker positions, pauses,
// routes and speeds untouched: nobody moves.
import { readFileSync } from 'node:fs';
import { PeopleAgentsManager }
  from '../src/world3d/peopleAgents';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2635', num(GAME_VERSION) >= 2635,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes(
    "'tests/v32635-neighbour-pause-limb-settle-test.ts'"));

const mgr = new PeopleAgentsManager(null, true);
const body = mgr.createNeighbourBody(null, 0);
const limbs = body.limbs as unknown as Record<
  string, { rotation: { x: number; z: number } }>;
const swing = mgr.swingNeighbourLimbs.bind(mgr) as (
  l: unknown, role: string, phase: number, moving: boolean,
  dt?: number, blend?: number, idlePhase?: number,
) => number;
const DT = 1 / 60;
const PHASE = Math.PI / 2; // legL at full forward swing

// Walk a full second: blend ramps to full, legs swing
// counterphase at owner amplitude.
let blend = 0;
for (let i = 0; i < 60; i++)
  blend = swing(limbs, body.role, PHASE, true, DT, blend, 0);
ok('walk blend reaches full', blend > 0.95, String(blend));
ok('legs swing counterphase at full blend',
  limbs.legL.rotation.x > 0.4 && limbs.legR.rotation.x < -0.3,
  `${limbs.legL.rotation.x} ${limbs.legR.rotation.x}`);
ok('arms swing counterphase at full blend',
  limbs.armL.rotation.x < -0.25 && limbs.armR.rotation.x > 0.25,
  `${limbs.armL.rotation.x} ${limbs.armR.rotation.x}`);

// Pause begins: limbs settle, never snap to rest in
// one frame, and the settle is monotone at first.
const walkLeg = limbs.legL.rotation.x;
blend = swing(limbs, body.role, PHASE, false, DT, blend, DT * 1.6);
ok('first pause frame keeps most of the stride (no snap)',
  limbs.legL.rotation.x > walkLeg * 0.6,
  `${walkLeg} -> ${limbs.legL.rotation.x}`);
let prev = limbs.legL.rotation.x;
let monotone = true;
for (let i = 0; i < 10; i++) {
  blend = swing(limbs, body.role, PHASE, false, DT, blend,
    (i + 2) * DT * 1.6);
  if (limbs.legL.rotation.x > prev + 1e-9) monotone = false;
  prev = limbs.legL.rotation.x;
}
ok('settle decays monotonically', monotone);
ok('blend decays during pause', blend < 0.6, String(blend));

// Rest of a 2s pause: not frozen — the owner's rest
// breathing moves arms and legs through the pause.
const armSamples: number[] = [];
const legSamples: number[] = [];
for (let i = 0; i < 110; i++) {
  blend = swing(limbs, body.role, PHASE, false, DT, blend,
    (12 + i) * DT * 1.6);
  armSamples.push(limbs.armL.rotation.x);
  legSamples.push(limbs.legL.rotation.x);
}
const spread = (a: number[]) => Math.max(...a) - Math.min(...a);
ok('blend fully settled by pause end', blend < 0.05,
  String(blend));
ok('arms breathe through the pause, not frozen',
  spread(armSamples.slice(30)) > 0.05,
  String(spread(armSamples.slice(30))));
ok('legs shift weight through the pause, not frozen',
  spread(legSamples.slice(30)) > 0.02,
  String(spread(legSamples.slice(30))));

// Resume: swing ramps back in, no instant full stride.
blend = swing(limbs, body.role, PHASE, true, DT, blend, 0);
ok('resume ramps in below full stride',
  blend < 0.5 && limbs.legL.rotation.x < 0.35,
  `${blend} ${limbs.legL.rotation.x}`);
for (let i = 0; i < 60; i++)
  blend = swing(limbs, body.role, PHASE, true, DT, blend, 0);
ok('resumed walk returns to full swing',
  blend > 0.95 && limbs.legL.rotation.x > 0.4,
  `${blend} ${limbs.legL.rotation.x}`);

// Fisher rod arm and elder cane arm keep their built
// pose through the rest breathing.
for (const [role, want] of [['fisher', -0.55],
  ['elder', -0.3]] as const) {
  let b = 0;
  for (let i = 0; i < 90; i++)
    b = swing(limbs, role, PHASE, false, DT, b, i * DT * 1.6);
  ok(`${role} arm keeps built pose at rest`,
    Math.abs(limbs.armR.rotation.x - want) < 1e-9,
    String(limbs.armR.rotation.x));
}

// Legacy no-dt call (v351/v352 guards) keeps the old
// instant contract exactly.
swing(limbs, body.role, PHASE, true);
ok('legacy walk call swings full',
  limbs.legL.rotation.x > 0.4, String(limbs.legL.rotation.x));
swing(limbs, body.role, PHASE, false);
ok('legacy pause call rests instantly',
  Math.abs(limbs.legL.rotation.x) < 0.01
  && Math.abs(limbs.armL.rotation.x) < 0.01,
  `${limbs.legL.rotation.x} ${limbs.armL.rotation.x}`);

// Engine wiring: per-person blend state, wall-clock dt
// and a per-person idle phase reach the animator; the
// fallback bob settles with the same blend.
const engine = readFileSync('src/world3d/WorldEngine.ts', 'utf8');
ok('engine carries per-neighbour gaitBlend',
  engine.includes('gaitBlend: number')
  && engine.includes('p.gaitBlend = this.peopleAgents'
    + '.swingNeighbourLimbs'));
ok('engine passes stepDt and idle phase',
  engine.includes('moving, stepDt, p.gaitBlend')
  && engine.includes('this.neighbourElapsed * 1.6 + w.phase'));
ok('fallback bob settles with blend, no vertical snap',
  engine.includes('* 0.12 * 0.6 * p.gaitBlend'));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
