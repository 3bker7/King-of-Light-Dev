import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3043', Number(GAME_VERSION.replace('V3.',''))>=3043, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33043-clothing-decision-test.ts'"));
const f=(D as any).clothingDecision;
ok('clothingDecision exists', typeof f==='function');
const base={id:1,money:10,needs:{hunger:0,thirst:0,energy:0,safety:0.6,belonging:0}};
const shops=[{id:'clothier',satisfies:{safety:0.8},cost:5,feasible:true}];
if(typeof f==='function'){
 ok('exposed seeks clothing', f(base,shops)?.id==='clothier');
 ok('covered stays', f({...base,needs:{...base.needs,safety:0.1}},shops)===null);
 ok('critical hunger first', f({...base,needs:{...base.needs,hunger:0.9}},shops)===null);
 ok('no invented money', f({...base,money:0},shops)===null);
 ok('deterministic', JSON.stringify(f(base,shops))===JSON.stringify(f(base,shops)));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
