// V3.3007 — social choice: belonging urgency, never ahead of critical.
import { socialDecision } from '../src/ai/noor-brain/Decide';
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3007', Number(GAME_VERSION.replace('V3.',''))>=3007, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33007-social-decision-test.ts'"));
const c=(b:number,h=0.2)=>({id:1,money:5,needs:{hunger:h,thirst:.1,energy:.2,safety:.1,belonging:b}});
const v=[{id:'cafe',satisfies:{belonging:.6},cost:1,feasible:true},{id:'closed',satisfies:{belonging:1},cost:0,feasible:false}];
ok('lonely visits feasible', socialDecision(c(.6) as never,v as never)?.id==='cafe');
ok('content stays', socialDecision(c(.2) as never,v as never)===null);
ok('critical hunger first', socialDecision(c(.9,.9) as never,v as never)===null);
ok('no money no visit', socialDecision({...c(.6),money:0} as never,v as never)===null);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
