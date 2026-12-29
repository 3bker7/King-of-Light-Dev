// V3.2520 — no double bob, child cadence by stature.
// The GLB walk clip already bobs its root; the old
// procedural bodyPivot bob rode on top and lifted the
// planted foot up to ~0.12u. And walkTimeScale ignored
// stature: a child (0.6 scale, speed 2.6) cycled at
// adult cadence, feet sliding ~40% behind the ground.
// Neighbour rigs also assumed speed 2 whatever the
// walker actually travelled.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { walkTimeScale } from '../src/world3d/citizenModel';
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

ok('version at least V3.2520',
  Number(GAME_VERSION.replace('V3.', '')) >= 2520, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32520-walk-bob-child-cadence-test.ts'"));

// Adult cadence unchanged.
ok('adult authored pace', near(walkTimeScale(1.7, 1), 1));
ok('adult fast clamp', near(walkTimeScale(9, 1), 1.9));
ok('adult slow floor', near(walkTimeScale(0.2, 1), 0.5));
ok('default height is adult',
  near(walkTimeScale(1.7), walkTimeScale(1.7, 1)));
// Child: stride 0.6 of adult, speed 2.6 -> cadence
// 2.6/(1.7*0.6)=2.55, not the adult 1.53 (40% slide).
ok('child cadence by stature',
  near(walkTimeScale(2.6, 0.6), 2.6 / (1.7 * 0.6), 0.02),
  String(walkTimeScale(2.6, 0.6)));
ok('child same speed cycles faster',
  walkTimeScale(2.0, 0.6) > walkTimeScale(2.0, 1) * 1.5);
ok('child fast clamp scales',
  near(walkTimeScale(9, 0.6), 1.9 / 0.6, 0.02));
// Advisor 1.12 stature: longer stride, slower cadence.
ok('advisor cadence by stature',
  near(walkTimeScale(2.3, 1.12), 2.3 / (1.7 * 1.12), 0.02));
// Forged heights never break cadence.
ok('forged height safe',
  near(walkTimeScale(1.7, Number.NaN), 1) &&
  near(walkTimeScale(1.7, 0), 1) &&
  near(walkTimeScale(1.7, -2), 1));
ok('forged speed safe', walkTimeScale(Number.NaN, 0.6) === 1);

const people = read('src/world3d/peopleAgents.ts');
const engine = read('src/world3d/WorldEngine.ts');
const model = read('src/world3d/citizenModel.ts');
// Procedural walk bob yields to the clip when rigged.
ok('walk bob helper exists',
  people.includes('private walkBob(') &&
  people.includes('modelBodies.get(bodyPivot)?.rig ? 0'));
const bobSites = (people.match(/this\.walkBob\(/g) ?? []).length;
ok('all four walk bob sites gated', bobSites >= 4,
  String(bobSites));
ok('neighbour bob gated on rig',
  engine.includes('hasCitizenRig(p.bodyPivot)'));
// Rig cadence receives real stature from bodyPivot scale.
ok('rig update takes heightScale',
  model.includes('heightScale') &&
  people.includes('bodyPivot.scale.y / ADULT_MESH_SCALE'));
// Neighbour cadence follows travelled speed, not fixed 2.
ok('neighbour speed is travelled speed',
  engine.includes('moved / stepDt') &&
  !people.includes("moving ? 'walk' : 'idle', moving ? 2 : 0"));

// Camp/neighbour phase calibrated per role, not adult-fixed.
ok('camp phase per role',
  people.includes('gaitPhasePerUnit(c.role)'));
ok('neighbour phase per role',
  engine.includes('gaitPhasePerUnit(p.role)'));
ok('no adult-fixed phase coefficient left',
  !people.includes('step * (7.4 / 2.0)') &&
  !engine.includes('moved * (7.4 / 2.0)'));

// 60-tick sim stays bounded (no economy touched).
let sim = createFreshGameState();
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as never);
ok('60 ticks bounded',
  Number.isFinite(sim.gold) && sim.population >= 0);
console.log(`sim60 gold=${sim.gold} pop=${sim.population}`);
console.log(`${pass}/${pass + fail}`);
if (fail) process.exit(1);
