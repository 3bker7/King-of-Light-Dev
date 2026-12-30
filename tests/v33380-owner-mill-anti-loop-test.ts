import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3380', Number(GAME_VERSION.replace('V3.',''))>=3380, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33380-owner-mill-anti-loop-test.ts'"));
import { millTargetBreaksLoop } from '../src/world3d/peopleAgents';
ok('no previous point allows target', millTargetBreaksLoop(null, 1, 1));
ok('return to previous point rejected', !millTargetBreaksLoop({x:0,z:0}, 0.4, 0.3));
ok('fresh point accepted', millTargetBreaksLoop({x:0,z:0}, 3.3, 0)); // healed V3.3396
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('arrival remembers previous mill point', src.includes('a.prevMillTarget = a.millTarget;'));
ok('candidate loop check wired', src.includes('millTargetBreaksLoop(a.prevMillTarget, cx, cz)'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
