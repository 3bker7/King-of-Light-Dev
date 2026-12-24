// V3.2629 — rig overlay legs (owner law 2026-12-23:
// movement/animation realistic, every action its real
// animation). Independent child source audit: the GLB
// overlay updater took the full actionPose but swung
// only UpperArm.R/L, discarding pose.legL/legR, so a
// playing child hopped and waved over idle legs that
// never stepped, while the procedural fallback steps
// +-0.28 rad in counter-phase with the hop. The same
// discard dropped the braced stance of every other
// overlay (fish/serve/tend/buy/rest/talk). Fix:
// UpperLeg.R/L swing by pose.legR/legL * overlayBlend
// after the arms, fading with the same blend.
import { readFileSync } from 'node:fs';
import { clipForCitizen } from '../src/world3d/citizenModel';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer }
  from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const num = (v: string) => Number(v.replace('V3.', ''));
ok('version at least V3.2629', num(GAME_VERSION) >= 2629,
  GAME_VERSION);
ok('guard listed', readFileSync('scripts/run-tests.mjs', 'utf8')
  .includes("'tests/v32629-rig-overlay-legs-test.ts'"));

const src = readFileSync('src/world3d/citizenModel.ts', 'utf8');
ok('rig resolves UpperLeg.R bone',
  src.includes("bone('UpperLeg.R')"));
ok('rig resolves UpperLeg.L bone',
  src.includes("bone('UpperLeg.L')"));
ok('overlay swings right leg by pose.legR * blend',
  /swingBone\(upperLegR,\s*pose\.legR \* overlayBlend\)/
    .test(src));
ok('overlay swings left leg by pose.legL * blend',
  /swingBone\(upperLegL,\s*pose\.legL \* overlayBlend\)/
    .test(src));
ok('arm swings unchanged',
  /swingBone\(upperArmR,\s*pose\.armR \* overlayBlend\)/
    .test(src) &&
  /swingBone\(upperArmL,\s*pose\.armL \* overlayBlend\)/
    .test(src));
// GLB actually carries the leg bones the fix drives.
const glb = readFileSync(
  'public/models/citizen-quaternius-pruned.glb');
ok('GLB carries UpperLeg.R/L nodes',
  glb.includes(Buffer.from('UpperLeg.R')) &&
  glb.includes(Buffer.from('UpperLeg.L')));
// Play pose legs really step in counter-phase.
{
  let maxL = 0, maxR = 0, counter = true;
  for (let p = 0; p < Math.PI * 4; p += 0.01) {
    const pose = actionPose('play', p);
    maxL = Math.max(maxL, Math.abs(pose.legL));
    maxR = Math.max(maxR, Math.abs(pose.legR));
    if (Math.abs(pose.legL + pose.legR) > 1e-9)
      counter = false;
  }
  ok('play legs step +-0.28 counter-phase',
    maxL > 0.27 && maxR > 0.27 && counter,
    `maxL=${maxL.toFixed(3)} maxR=${maxR.toFixed(3)}`);
}
// Every overlay pose braces legs off zero stance.
for (const a of ['fish', 'serve', 'tend', 'buy', 'rest',
  'talk'] as const) {
  const pose = actionPose(a, 1.0);
  ok(`${a} pose braces legs`,
    pose.legL !== 0 && pose.legR !== 0,
    `legL=${pose.legL} legR=${pose.legR}`);
}
ok('playing child still plays on rig',
  clipForCitizen({ speed: 0, state: 'PLAYING',
    role: 'child' } as any) === 'play');

let sim: any = createFreshGameState(1700000000000, 4242);
for (let i = 0; i < 60; i++)
  sim = gameReducer(sim, { type: 'TICK' } as any);
ok('60 tick simulation sound',
  Number.isFinite(sim.gold) && sim.population >= 0,
  `gold=${sim.gold} pop=${sim.population}`);

console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
