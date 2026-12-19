// V3.1291 — owner: every movement needs a real animation. Visible
// playing children and citizens resting/waiting outdoors only had a
// 0.02rad torso sway with limbs settled to rest: statues. Play and
// rest now have their own bounded poses, wired into those dwells.
import { readFileSync } from 'node:fs';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';

let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => {
  c ? pass++ : fail++;
  console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`);
};
const range = (xs: number[]) => Math.max(...xs) - Math.min(...xs);

ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1291, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31291-play-rest-animation-test.ts'"));

const phases = [0, 0.7, 1.4, 2.1, 2.8, 3.5, 4.2, 4.9, 5.6];
const play = phases.map((p) => actionPose('play' as any, p));
const rest = phases.map((p) => actionPose('rest' as any, p));
const talk = phases.map((p) => actionPose('talk', p));

ok('play moves both arms visibly',
  range(play.map((p) => p.armL)) > 0.55 && range(play.map((p) => p.armR)) > 0.55,
  `${range(play.map((p) => p.armL))}/${range(play.map((p) => p.armR))}`);
ok('play hops and steps, not a renamed talk pose',
  range(play.map((p) => p.bob)) > 0.035 &&
  play.some((p) => Math.abs(p.legL - p.legR) > 0.35) &&
  play.some((p, i) => Math.abs(p.armR - talk[i].armR) > 0.25));
ok('rest shifts weight and breathes visibly',
  range(rest.map((p) => p.bodyZ)) > 0.07 &&
  range(rest.map((p) => p.armL)) > 0.18 &&
  range(rest.map((p) => p.armR)) > 0.18);
ok('rest is calmer than play and distinct from it',
  range(rest.map((p) => p.bob)) < range(play.map((p) => p.bob)) &&
  rest.some((p, i) => Math.abs(p.armR - play[i].armR) > 0.25));
ok('poses stay bounded',
  [...play, ...rest].every((p) =>
    Math.abs(p.armL) < 1.8 && Math.abs(p.armR) < 1.8 &&
    Math.abs(p.legL) < 0.8 && Math.abs(p.legR) < 0.8 && p.bob >= 0 && p.bob < 0.12));

const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('visible playing dwell uses play pose',
  agents.includes("a.state === 'PLAYING'") && agents.includes("actionPose('play'"));
ok('outdoor rest/wait dwell uses rest pose',
  agents.includes("actionPose('rest'") &&
  agents.includes("a.activeBreakSpot?.themeId === 'garden'") &&
  agents.includes("a.state === 'WAITING'"));
ok('shop and talk poses keep precedence',
  agents.indexOf("actionPose('buy'") < agents.indexOf("actionPose('play'") &&
  agents.indexOf("actionPose('talk'") < agents.indexOf("actionPose('play'"));

function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);

console.log(`\n==== V31291 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
