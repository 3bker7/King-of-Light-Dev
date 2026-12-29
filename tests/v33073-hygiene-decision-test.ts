import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3073', Number(GAME_VERSION.replace('V3.',''))>=3073, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33073-hygiene-decision-test.ts'"));

const f=(D as any).hygieneDecision;
ok('hygieneDecision exists', typeof f==='function');
const base={id:1,money:50,needs:{safety:0.7,thirst:0,energy:0,belonging:0}};
const shops=[{id:'bathhouse',satisfies:{safety:0.8},cost:3,feasible:true}];
if(typeof f==='function'){
 ok('unsafe seeks hygiene', f(base,shops)?.id==='bathhouse');
 ok('safe stays', f({...base,needs:{...base.needs,safety:0.2}},shops)===null);
 ok('critical thirst first', f({...base,needs:{...base.needs,thirst:0.9}},shops)===null);
 ok('no invented money', f({...base,money:0},shops)===null);
 ok('deterministic', JSON.stringify(f(base,shops))===JSON.stringify(f(base,shops)));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
