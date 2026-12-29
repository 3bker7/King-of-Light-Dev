import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};

ok('version at least V3.3121', Number(GAME_VERSION.replace('V3.',''))>=3121, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33121-carpentry-decision-test.ts'"));
import * as D from '../src/ai/noor-brain/Decide';
const cit=(needs:any,money=10)=>({id:1,money,needs:{hunger:0,thirst:0,energy:0,safety:0,belonging:0,...needs}});
const act=[{id:'workshop',satisfies:{safety:0.8},cost:1,feasible:true}];
const fn=(D as any).carpentryDecision;
ok('safety rested seeks workshop', typeof fn==='function' && fn(cit({safety:0.6}),act)?.id==='workshop');
ok('critical need first', typeof fn==='function' && fn(cit({safety:0.6,thirst:0.9}),act)===null);
ok('exhausted rests first', typeof fn==='function' && fn(cit({safety:0.6,energy:0.9}),act)===null);
ok('no invented money', typeof fn==='function' && fn(cit({safety:0.6},0),act)===null);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
