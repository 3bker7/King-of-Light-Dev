import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3027', Number(GAME_VERSION.replace('V3.',''))>=3027, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33027-market-decision-test.ts'"));

const D=await import('../src/ai/noor-brain/Decide');
const cit=(hunger:number,money=10)=>({id:1,needs:{hunger,thirst:0.1,energy:0.1,safety:0.1,belonging:0.1},money});
const acts=[{id:'bread',feasible:true,cost:2,satisfies:{hunger:0.8}},{id:'sweets',feasible:true,cost:1,satisfies:{belonging:0.5}}];
ok('hungry citizen buys bread', D.marketDecision?.(cit(0.9),acts)?.id==='bread');
ok('fed citizen does not shop', D.marketDecision?.(cit(0.1),acts)==null);
ok('no invented money', D.marketDecision?.(cit(0.9,0),acts)==null);

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
