import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3039', Number(GAME_VERSION.replace('V3.',''))>=3039, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33039-worship-decision-test.ts'"));
const f=(D as any).worshipDecision;
ok('worshipDecision exists', typeof f==='function');
const base={id:1,money:0,needs:{hunger:0,thirst:0,energy:0,safety:0,belonging:0.6}};
const places=[{id:'mosque',satisfies:{belonging:0.8},cost:0,feasible:true}];
if(typeof f==='function'){
 ok('belonging seeks worship', f(base,places)?.id==='mosque');
 ok('content stays', f({...base,needs:{...base.needs,belonging:0.1}},places)===null);
 ok('critical hunger first', f({...base,needs:{...base.needs,hunger:0.9}},places)===null);
 ok('infeasible excluded', f(base,[{...places[0],feasible:false}])===null);
 ok('deterministic', JSON.stringify(f(base,places))===JSON.stringify(f(base,places)));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
