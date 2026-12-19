// V3.1248 — owner: «كل حركه ليها انميشن حقيقي... صيد وحفر
// ومشي وجري وشراء وعمل». Before: only farmer/miner/woodcutter
// swung one arm, fisher bobbed the rod, everyone else swayed the
// torso; buying was idle breathing; running looked like walking.
// Now each action has a distinct two-arm/stance waveform.
import { readFileSync } from 'node:fs';
import { actionPose, runFactorForSpeed } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };

const range = (action: Parameters<typeof actionPose>[0], key: 'armL'|'armR'|'legL'|'bodyX'|'bob') => {
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < 200; i++) {
    const v = actionPose(action, i / 200 * Math.PI * 4)[key];
    lo = Math.min(lo, v); hi = Math.max(hi, v);
  }
  return hi - lo;
};
// Digging: both arms chop overhead with a wide asymmetric swing.
ok('dig uses both arms wide', range('dig', 'armR') > 1.4 && range('dig', 'armL') > 1.0);
ok('dig body drives down', range('dig', 'bodyX') > 0.35);
// Fishing: cast cycle — rod arm sweeps wide, body rocks.
ok('fish cast sweeps', range('fish', 'armR') > 1.2 && range('fish', 'bodyX') > 0.15);
// Hoeing/sawing/hammering/kneading/serving/buying all move arms.
for (const a of ['hoe', 'saw', 'hammer', 'knead', 'serve', 'buy'] as const) {
  ok(`${a} animates arms`, range(a, 'armR') > 0.35 && range(a, 'armL') > 0.2, `${range(a,'armR')}/${range(a,'armL')}`);
}
// Actions are distinct from each other, not one sway renamed.
const sig = (a: Parameters<typeof actionPose>[0]) =>
  [0.4, 1.7, 3.1].map((p) => actionPose(a, p).armR.toFixed(2)).join(',');
ok('dig != fish != buy', sig('dig') !== sig('fish') && sig('fish') !== sig('buy'));
// Stance: working legs brace apart, not glued together.
ok('dig stance braced', Math.abs(actionPose('dig', 1).legL - actionPose('dig', 1).legR) > 0.15);
// Run is a different gait from walk, by actual speed.
ok('walk speed not running', runFactorForSpeed(2.0) === 0);
ok('child pace runs', runFactorForSpeed(2.6) > 0.5);
ok('fast is full run', runFactorForSpeed(3.2) === 1);

const src = readFileSync(new URL('../src/world3d/peopleAgents.ts', import.meta.url), 'utf8');
ok('work pose applied', /actionPose\(/.test(src));
ok('buy pose at shop break', /'buy'/.test(src) && /activeBreakSpot/.test(src));
ok('run gait by speed', /runFactorForSpeed\(/.test(src));

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1248, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31248 ok ${pass}/${pass}`);
if (fail) process.exit(1);
