import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3031', Number(GAME_VERSION.replace('V3.',''))>=3031, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33031-repair-decision-test.ts'"));

const D=await import('../src/ai/noor-brain/Decide');
const cit=(safety:number,hunger=0.1,money=10)=>({id:1,needs:{hunger,thirst:0.1,energy:0.1,safety,belonging:0.1},money});
const acts=[{id:'fix-roof',feasible:true,cost:3,satisfies:{safety:0.8}},{id:'paint',feasible:true,cost:1,satisfies:{belonging:0.5}}];
ok('unsafe home repaired', D.repairDecision?.(cit(0.7),acts)?.id==='fix-roof');
ok('safe home left alone', D.repairDecision?.(cit(0.1),acts)==null);
ok('critical hunger first', D.repairDecision?.(cit(0.7,0.9),acts)==null);
ok('no invented money', D.repairDecision?.(cit(0.7,0.1,0),acts)==null);

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
