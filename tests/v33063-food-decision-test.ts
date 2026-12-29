import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3063', Number(GAME_VERSION.replace('V3.',''))>=3063, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33063-food-decision-test.ts'"));

const f=(D as any).foodDecision;
ok('foodDecision exists', typeof f==='function');
const base={id:1,money:50,needs:{hunger:0.7,thirst:0,energy:0,safety:0.1,belonging:0}};
const shops=[{id:'bakery',satisfies:{hunger:0.8},cost:3,feasible:true}];
if(typeof f==='function'){
 ok('hungry seeks food', f(base,shops)?.id==='bakery');
 ok('fed stays', f({...base,needs:{...base.needs,hunger:0.2}},shops)===null);
 ok('critical thirst first', f({...base,needs:{...base.needs,thirst:0.9}},shops)===null);
 ok('no invented money', f({...base,money:0},shops)===null);
 ok('deterministic', JSON.stringify(f(base,shops))===JSON.stringify(f(base,shops)));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
