// V3.1289 — conversation partners stood as statues (idle sway only,
// limbs settled to zero). Talking now has its own gesture pose:
// alternating hands, nodding torso, braced stance.
import { readFileSync } from 'node:fs';
import { actionPose } from '../src/world3d/actionPose';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1289, GAME_VERSION);
const runTests = readFileSync('scripts/run-tests.mjs', 'utf8');
ok('guard in curated list', runTests.includes("'tests/v31289-talk-animation-test.ts'"));
const poses = [0, 1, 2, 3, 4, 5].map((p) => actionPose('talk' as any, p));
const armRRange = Math.max(...poses.map((p) => p.armR)) - Math.min(...poses.map((p) => p.armR));
const armLRange = Math.max(...poses.map((p) => p.armL)) - Math.min(...poses.map((p) => p.armL));
ok('talk gestures move both hands', armRRange > 0.4 && armLRange > 0.3, `${armRRange}/${armLRange}`);
ok('talk hands alternate, not mirror', poses.some((p) => Math.abs(p.armR - p.armL) > 0.25));
ok('talk torso nods', Math.max(...poses.map((p) => p.bodyX)) - Math.min(...poses.map((p) => p.bodyX)) > 0.05);
ok('talk stance braced', poses.every((p) => p.legL > 0 && p.legR < 0));
const tend = [0, 1, 2, 3, 4, 5].map((p) => actionPose('tend', p));
ok('talk is not renamed tend', poses.some((p, i) => Math.abs(p.armR - tend[i].armR) > 0.15));
const agents = readFileSync('src/world3d/peopleAgents.ts', 'utf8');
ok('conversation dwell uses talk pose', agents.includes("actionPose('talk'") && agents.includes('conversationPartnerId !== null'));
function lcg(seed: number): () => number { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
let sim: any = createFreshGameState(1_700_000_000_000, 4242, lcg(777));
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK' });
ok('60 ticks no crash', sim.clock.totalGameSeconds > 0);
console.log(`\n==== V31289 RESULT: ${pass} passed, ${fail} failed ====`);
if (fail > 0) process.exit(1);
