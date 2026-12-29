import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import { familyDecision } from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3014', Number(GAME_VERSION.replace('V3.',''))>=3014, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33014-family-decision-test.ts'"));

const base={id:1,money:10,needs:{hunger:.1,thirst:.1,energy:.2,safety:.1,belonging:.6}};
const place={id:'family',satisfies:{belonging:.6},cost:1,feasible:true};
ok('lonely visits family', familyDecision(base,[place])?.id==='family');
ok('content stays', familyDecision({...base,needs:{...base.needs,belonging:.2}},[place])===null);
ok('critical need first', familyDecision({...base,needs:{...base.needs,safety:.9}},[place])===null);
ok('no invented money', familyDecision({...base,money:0},[place])===null);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
