import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3076', Number(GAME_VERSION.replace('V3.',''))>=3076, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33076-mentorship-decision-test.ts'"));
const f=(D as any).mentorshipDecision;
ok('mentorshipDecision exists', typeof f==='function');
const base={id:1,money:50,needs:{hunger:0,thirst:0,energy:0.2,safety:0,belonging:0.7}};
const places=[{id:'mentor',satisfies:{belonging:0.8},cost:0,feasible:true}];
if(typeof f==='function'){
 ok('lonely rested seeks mentor', f(base,places)?.id==='mentor');
 ok('belonging stays', f({...base,needs:{...base.needs,belonging:0.2}},places)===null);
 ok('exhausted rests first', f({...base,needs:{...base.needs,energy:0.9}},places)===null);
 ok('critical hunger first', f({...base,needs:{...base.needs,hunger:0.9}},places)===null);
 ok('deterministic', JSON.stringify(f(base,places))===JSON.stringify(f(base,places)));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
