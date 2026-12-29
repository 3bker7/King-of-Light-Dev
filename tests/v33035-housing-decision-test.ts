import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3035', Number(GAME_VERSION.replace('V3.',''))>=3035, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33035-housing-decision-test.ts'"));
const f=(D as any).housingDecision;
ok('housingDecision exists', typeof f==='function');
const base={id:1,money:10,needs:{hunger:0,thirst:0,energy:0,safety:0.7,belonging:0}};
const homes=[{id:'hut',satisfies:{safety:0.8},cost:5,feasible:true},{id:'palace',satisfies:{safety:1},cost:99,feasible:true}];
if(typeof f==='function'){
 ok('unsafe seeks affordable home', f(base,homes)?.id==='hut');
 ok('safe stays', f({...base,needs:{...base.needs,safety:0.2}},homes)===null);
 ok('no invented money', f({...base,money:0},homes)===null);
 ok('critical hunger first', f({...base,needs:{...base.needs,hunger:0.9}},homes)===null);
 ok('deterministic', JSON.stringify(f(base,homes))===JSON.stringify(f(base,homes)));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
