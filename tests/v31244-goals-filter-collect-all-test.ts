// V3.1244 — goals filter (done/pending/ready) + collect-all-ready
// by one press only; never auto-claim, grant never from treasury.
import { readFileSync } from 'node:fs';
import { createFreshGameState, gameReducer } from '../src/game/gameState';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass = 0, fail = 0;
const ok = (n: string, c: boolean, d = '') => { c ? pass++ : fail++; console.log(`${c ? 'PASS' : 'FAIL'} ${n}${c ? '' : ' ' + d}`); };
const face = readFileSync('src/components/Objectives.tsx', 'utf8');
ok('filter all', face.includes("'الكل'"));
ok('filter done', face.includes("'مكتمل'"));
ok('filter pending', face.includes('اللي لسه'));
ok('filter ready', face.includes('محتاج استلام'));
ok('collect all button', face.includes('استلم كل الجاهز في كل الأهداف'));
ok('collect only ready ids', /readyClaimIds/.test(face));
ok('no auto claim effect', !/useEffect\([^)]*onClaimGoalReward/.test(face));
ok('version bumped', Number(GAME_VERSION.split('.')[1]) >= 1244, GAME_VERSION);
let sim: any = createFreshGameState(7);
const t0 = Date.now();
for (let i = 0; i < 60; i++) sim = gameReducer(sim, { type: 'TICK', now: t0 + i * 1000 } as never);
ok('60 ticks bounded', sim.satisfaction >= 0 && sim.satisfaction <= 100);
console.log(fail ? `${fail} FAIL (${pass} pass)` : `v31244 ok ${pass}/${pass}`);
if (fail) process.exit(1);
