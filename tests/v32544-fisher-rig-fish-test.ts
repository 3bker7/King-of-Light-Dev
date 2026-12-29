// V3.2544 — fisher rig fish overlay (owner defect:
// movement/animation unrealistic). Team audit proved the
// GLB fisher stood idle with no rod while WORKING: clip
// law returned idle for fish and the procedural rod was
// hidden under the model. Now fish is its own clip path:
// idle mixer base + actionPose('fish') arm overlay +
// visible rod in the rig, no new asset/download, walk
// still wins while moving, punch never renamed fishing.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const read = (p: string) => readFileSync(p, 'utf8');

ok('version at least V3.2550',
  Number(GAME_VERSION.replace('V3.', '')) >= 2550, GAME_VERSION);
ok('guard listed', read('scripts/run-tests.mjs').includes(
  "'tests/v32544-fisher-rig-fish-test.ts'"));

ok('working fisher fishes, not idle/punch',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'fisher',
    themeId: 'sea' }) === 'fish');
ok('moving fisher walks',
  clipForCitizen({ speed: 1, state: 'WORKING', role: 'fisher',
    themeId: 'sea' }) === 'walk');
ok('resting fisher rests (V3.2632)',
  clipForCitizen({ speed: 0, state: 'ON_BREAK', role: 'fisher',
    themeId: 'sea' }) === 'rest');
ok('miner still punches',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'miner' })
    === 'punch');
ok('shopkeeper serves overlay (V3.2550)',
  clipForCitizen({ speed: 0, state: 'WORKING', role: 'shopkeeper',
    themeId: 'shop' }) === 'serve');

let lo = Infinity, hi = -Infinity;
for (let i = 0; i <= 200; i++) {
  const p = actionPose('fish', (i / 200) * Math.PI * 4);
  lo = Math.min(lo, p.armR); hi = Math.max(hi, p.armR);
}
ok('fish cast arm range is real (>1.2 rad)', hi - lo > 1.2,
  `${lo}..${hi}`);

const model = read('src/world3d/citizenModel.ts');
ok('fish overlay drives arm bones after mixer',
  model.includes('actionPose(overlayAction, overlayPhase)') &&
  model.includes('fish: 5.0') &&
  model.includes("'UpperArm.R'") &&
  model.includes('mixer.update(dt)'));
ok('rod visible in rig for fisher only',
  model.includes('fisherRod') && model.includes('opts.fisher'));
ok('no new model asset', !model.includes('fish.glb') &&
  model.includes("CITIZEN_MODEL_URL =\n  '/models/citizen-quaternius-pruned.glb'"));
const agents = read('src/world3d/peopleAgents.ts');
ok('rig creation passes fisher truth',
  agents.includes("fisher: entry.role === 'fisher'"));

let sim: any = createFreshGameState(1_700_000_000_000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
