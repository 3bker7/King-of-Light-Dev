import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3023', Number(GAME_VERSION.replace('V3.',''))>=3023, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33023-commute-decision-test.ts'"));

const D=await import('../src/ai/noor-brain/Decide');
const cit=(energy:number)=>({id:1,needs:{hunger:0.1,thirst:0.1,energy,safety:0.1,belonging:0.1},money:10});
const acts=[{id:'walk',feasible:true,cost:0,satisfies:{energy:0.1}},{id:'cart',feasible:true,cost:3,satisfies:{energy:0.8}}];
ok('tired citizen chooses cart', D.commuteDecision?.(cit(0.8),acts)?.id==='cart');
ok('rested citizen walks free', D.commuteDecision?.(cit(0.1),acts)?.id==='walk');
ok('no invented money for cart', D.commuteDecision?.({...cit(0.8),money:0},acts)?.id==='walk');

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
