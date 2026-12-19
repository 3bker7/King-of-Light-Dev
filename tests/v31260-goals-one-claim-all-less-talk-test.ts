// V3.1260 — owner screenshot: goals panel = many menus + a wall of
// «تفاصيل الاستلام» text, and the collect button only gathered the
// OPEN tab, so ready rewards in other tabs stayed unclaimed.
// One clear button «استلم كل اللي خلص» collects every ready reward
// across all periods + objectives + personal goal, press only.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const face = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('one clear claim-all button', face.includes('استلم كل الجاهز في كل الأهداف'));
ok('collects across all periods not open tab', /readyClaimIdsFromCards\(goalCards\)/.test(face));
ok('objectives not tab-gated', !/tab === 'challenge'\s*\n?\s*\? currentObjectives/.test(face) && /state\.objectives\.filter\(\(o\) => o\.rewardReady\)/.test(face));
ok('personal goal not tab-gated', !face.includes("tab === 'challenge' && state.personalGoal?.readyClaim"));
ok('no claim-details wall', !face.includes('تفاصيل الاستلام'));
ok('no login-details wall', !face.includes('تفاصيل الدخول والساعة'));
ok('no monthly-details wall', !face.includes('تفاصيل الجوائز الشهرية'));
ok('one short grant line', face.includes('الجوائز منحة، تستلمها بضغطك بس.'));
ok('no auto claim effect', !/useEffect\([^)]*onClaimGoalReward/.test(face));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1260, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31260 ok ${pass}/${pass}`);
if (fail) process.exit(1);
