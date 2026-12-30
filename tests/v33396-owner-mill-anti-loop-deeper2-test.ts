import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3396', Number(GAME_VERSION.replace('V3.',''))>=3396, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33396-owner-mill-anti-loop-deeper2-test.ts'"));
import { millTargetBreaksLoop } from '../src/world3d/peopleAgents';
ok('near previous point rejected 1.6u', !millTargetBreaksLoop({x:0,z:0}, 1.6, 0));
ok('fresh point accepted 1.8u', millTargetBreaksLoop({x:0,z:0}, 2.7, 0));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
