import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import { millAcceptClearance } from '../src/world3d/peopleAgents';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3050', Number(GAME_VERSION.replace('V3.',''))>=3050, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33050-farm-mill-clearance-test.ts'"));

ok('dense frontage accepts 0.8 clearance', millAcceptClearance(false,0.5)===0.8, String(millAcceptClearance(false,0.5)));
ok('crowded escape still emptier', millAcceptClearance(true,0.5)>=1.05);

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
