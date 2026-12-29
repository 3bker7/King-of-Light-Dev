import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3055', Number(GAME_VERSION.replace('V3.',''))>=3055, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33055-charity-decision-test.ts'"));

const f=(D as any).charityDecision;
ok('charityDecision exists', typeof f==='function');
const base={id:1,money:50,needs:{hunger:0,thirst:0,energy:0,safety:0.1,belonging:0.6}};
const funds=[{id:'fund',satisfies:{belonging:0.8},cost:5,feasible:true}];
if(typeof f==='function'){
 ok('secure surplus gives', f(base,funds)?.id==='fund');
 ok('insecure keeps', f({...base,needs:{...base.needs,safety:0.6}},funds)===null);
 ok('critical hunger first', f({...base,needs:{...base.needs,hunger:0.9}},funds)===null);
 ok('no invented money', f({...base,money:0},funds)===null);
 ok('deterministic', JSON.stringify(f(base,funds))===JSON.stringify(f(base,funds)));
}

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
