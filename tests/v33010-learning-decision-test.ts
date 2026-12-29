import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import { learningDecision } from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3010', Number(GAME_VERSION.replace('V3.',''))>=3010, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33010-learning-decision-test.ts'"));

const base={id:1,money:10,needs:{hunger:.1,thirst:.1,energy:.2,safety:.1,belonging:.5}};
const lesson={id:'lesson',satisfies:{belonging:.5},cost:2,feasible:true};
ok('rested fed learns', learningDecision(base,[lesson])?.id==='lesson');
ok('critical hunger first', learningDecision({...base,needs:{...base.needs,hunger:.9}},[lesson])===null);
ok('tired rests instead', learningDecision({...base,needs:{...base.needs,energy:.7}},[lesson])===null);
ok('no invented money', learningDecision({...base,money:1},[lesson])===null);
ok('infeasible never', learningDecision(base,[{...lesson,feasible:false}])===null);
ok('deterministic', JSON.stringify(learningDecision(base,[lesson]))===JSON.stringify(learningDecision(base,[lesson])));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
