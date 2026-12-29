import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3019', Number(GAME_VERSION.replace('V3.',''))>=3019, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33019-health-decision-test.ts'"));

const D=await import('../src/ai/noor-brain/Decide');
const cit=(safety:number,energy=0.2)=>({id:1,needs:{hunger:0.1,thirst:0.1,energy,safety,belonging:0.1},money:10});
const acts=[{id:'clinic',feasible:true,cost:2,satisfies:{safety:0.9}},{id:'far',feasible:false,cost:0,satisfies:{safety:1}}];
ok('sick citizen chooses clinic', D.healthDecision?.(cit(0.9),acts)?.id==='clinic');
ok('healthy citizen no clinic', D.healthDecision?.(cit(0.2),acts)===null);
ok('no invented money', D.healthDecision?.({...cit(0.9),money:0},acts)===null);

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
