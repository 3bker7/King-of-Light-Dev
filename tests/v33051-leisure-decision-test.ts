import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3051', Number(GAME_VERSION.replace('V3.',''))>=3051, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33051-leisure-decision-test.ts'"));

const f=(D as any).leisureDecision;
ok('leisureDecision exists', typeof f==='function');
const base={id:1,money:20,needs:{hunger:0,thirst:0,energy:0.2,safety:0,belonging:0.6}};
const venues=[{id:'cafe',satisfies:{belonging:0.8},cost:3,feasible:true}];
if(typeof f==='function'){
 ok('lonely rested seeks leisure', f(base,venues)?.id==='cafe');
 ok('content stays', f({...base,needs:{...base.needs,belonging:0.1}},venues)===null);
 ok('exhausted rests first', f({...base,needs:{...base.needs,energy:0.9}},venues)===null);
 ok('critical hunger first', f({...base,needs:{...base.needs,hunger:0.9}},venues)===null);
 ok('no invented money', f({...base,money:0},venues)===null);
 ok('deterministic', JSON.stringify(f(base,venues))===JSON.stringify(f(base,venues)));
}

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
