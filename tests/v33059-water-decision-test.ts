import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3059', Number(GAME_VERSION.replace('V3.',''))>=3059, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33059-water-decision-test.ts'"));

const f=(D as any).waterDecision;
ok('waterDecision exists', typeof f==='function');
const base={id:1,money:50,needs:{hunger:0,thirst:0.7,energy:0,safety:0.1,belonging:0}};
const wells=[{id:'well',satisfies:{thirst:0.8},cost:2,feasible:true}];
if(typeof f==='function'){
 ok('thirsty seeks water', f(base,wells)?.id==='well');
 ok('not thirsty stays', f({...base,needs:{...base.needs,thirst:0.2}},wells)===null);
 ok('critical hunger first', f({...base,needs:{...base.needs,hunger:0.9}},wells)===null);
 ok('no invented money', f({...base,money:0},wells)===null);
 ok('deterministic', JSON.stringify(f(base,wells))===JSON.stringify(f(base,wells)));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
