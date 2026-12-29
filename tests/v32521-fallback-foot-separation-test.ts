// V3.2521 — fallback foot match + separation slide.
// Procedural body (pre-GLB / GLB failed): planted-foot
// speed ratio R = 2*L*sin(0.55)*k/PI, L = 0.55*scale.
// Child was 0.689 (feet 31% behind ground), elder 1.384
// (38% drag) because k came from old freq/speed, not leg
// length. Separation offset also slid bodies sideways up
// to 3.6 u/s (1.8 cap x 2 passes) invisible to walkPhase
// and to the GLB rig speed (logical x/z, before separation).
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { gaitPhasePerUnit } from '../src/world3d/peopleAgents';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');
const near = (a: number, b: number, e = 0.01) =>
  Math.abs(a - b) <= e;

ok('version at least V3.2521',
  Number(GAME_VERSION.replace('V3.', '')) >= 2521, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32521-fallback-foot-separation-test.ts'"));

const ratio = (role: never, scale: number) =>
  2 * (0.55 * scale) * Math.sin(0.55) *
  gaitPhasePerUnit(role) / Math.PI;
const childR = ratio('child' as never, 0.96);
const elderR = ratio('elder' as never, 1.6);
// V3.2749: k derived from the authored clip (2pi/(1.7 x
// 1.04)) instead of leg geometry — planted-foot ratio
// 1.041, inside per-citizen gaitStride variation 0.9-1.1,
// and procedural cadence now equals the GLB clip cadence.
ok('child planted foot matches ground',
  childR >= 1.02 && childR <= 1.06, String(childR));
ok('elder planted foot matches ground',
  elderR >= 1.02 && elderR <= 1.06, String(elderR));
ok('child k = elder k / stature 0.6',
  near(gaitPhasePerUnit('child' as never),
    gaitPhasePerUnit('elder' as never) / 0.6, 0.02));
// V3.2749: adult/manager k derived from authored clip.
ok('adult k derived from clip',
  near(gaitPhasePerUnit('man' as never),
    (2 * Math.PI) / (1.7 * 1.04), 0.001));
ok('manager k = adult k',
  near(gaitPhasePerUnit('manager' as never),
    gaitPhasePerUnit('man' as never), 0.001));

const people = read('src/world3d/peopleAgents.ts');
// Separation rate cap is total, not per pass.
ok('separation cap halved per pass',
  people.includes('const maxDelta = 0.9 * dt;') &&
  !people.includes('const maxDelta = 1.8 * dt;'));
// Rig speed reads rendered position incl. separation.
ok('rig speed uses rendered x+sep',
  people.includes('step(a.bodyPivot, a.x + a.sepX, a.z + a.sepZ') &&
  people.includes('step(c.bodyPivot, c.x + c.sepX, c.z + c.sepZ'));
// Rigs update after separation, not before.
const rigAt = people.lastIndexOf('this.updateModelRigs(dt);');
const sepAt = people.lastIndexOf('this.applySeparation(dt);');
ok('rigs update after separation', rigAt > sepAt && sepAt > 0,
  `${sepAt} ${rigAt}`);
// Procedural phase sees actual separation delta.
ok('separation delta advances walkPhase',
  people.includes('sepDelta') &&
  people.includes('gaitPhasePerUnit(a.role) * a.gaitStride'));
// Swing amplitude and GLB cadence law unchanged.
ok('swing amp 0.55 kept', people.includes('legAmp = 0.55'));
ok('walk bob still yields to rig',
  people.includes('modelBodies.get(bodyPivot)?.rig ? 0'));

let sim = createFreshGameState();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.population >= 0);
console.log(`sim60 gold=${sim.gold} pop=${sim.population}`);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
