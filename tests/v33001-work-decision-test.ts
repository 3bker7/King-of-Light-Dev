// V3.3001 — citizen work choice: feasible job, bounded wage pull,
// exhausted citizen rests instead; deterministic, no invented wage.
import { workDecision } from '../src/ai/noor-brain/Decide';
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3001', Number(GAME_VERSION.replace('V3.',''))>=3001, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33001-work-decision-test.ts'"));
const base={id:1,money:10,needs:{hunger:.5,thirst:.2,energy:.3,safety:.1,belonging:.2}};
const jobs=[{id:'farm',satisfies:{hunger:.5},cost:0,feasible:true,wage:2},{id:'mine',satisfies:{hunger:.5},cost:0,feasible:true,wage:6},{id:'closed',satisfies:{hunger:1},cost:0,feasible:false,wage:99}];
ok('higher bounded wage wins equal relief', workDecision(base as never,jobs as never)?.id==='mine');
ok('infeasible never chosen', workDecision(base as never,[jobs[2]] as never)===null);
ok('exhausted rests', workDecision({...base,needs:{...base.needs,energy:.95}} as never,jobs as never)===null);
ok('deterministic', JSON.stringify(workDecision(base as never,jobs as never))===JSON.stringify(workDecision(base as never,[...jobs].reverse() as never)));
ok('no relief no work', workDecision(base as never,[{id:'x',satisfies:{},cost:0,feasible:true,wage:5}] as never)===null);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
