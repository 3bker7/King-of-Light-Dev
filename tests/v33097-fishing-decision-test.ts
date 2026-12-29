import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3097', Number(GAME_VERSION.replace('V3.',''))>=3097, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33097-fishing-decision-test.ts'"));
const f=(D as any).fishingDecision;
ok('fishingDecision exists', typeof f==='function');
const base={id:1,money:50,needs:{hunger:0,thirst:0,energy:0.2,safety:0.2,hunger:0.6,belonging:0}};
const places=[{id:'shore',satisfies:{hunger:0.7},cost:5,feasible:true}];
if(typeof f==='function'){
 ok('hungry rested fishes', f(base,places)?.id==='shore');
 ok('fed stays', f({...base,needs:{...base.needs,hunger:0.2}},places)===null);
 ok('critical thirst first', f({...base,needs:{...base.needs,thirst:0.9}},places)===null);
 ok('exhausted rests first', f({...base,needs:{...base.needs,energy:0.9}},places)===null);
 ok('no invented money', f({...base,money:0},places)===null);
 ok('deterministic', JSON.stringify(f(base,places))===JSON.stringify(f(base,places)));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
