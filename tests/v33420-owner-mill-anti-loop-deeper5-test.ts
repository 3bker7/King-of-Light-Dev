import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3420', Number(GAME_VERSION.replace('V3.',''))>=3420, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33420-owner-mill-anti-loop-deeper5-test.ts'"));
import { millTargetBreaksLoop } from '../src/world3d/peopleAgents';
ok('near previous point rejected 2.5u', !millTargetBreaksLoop({x:0,z:0}, 2.5, 0));
ok('fresh point accepted 2.7u', millTargetBreaksLoop({x:0,z:0}, 2.7, 0));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
