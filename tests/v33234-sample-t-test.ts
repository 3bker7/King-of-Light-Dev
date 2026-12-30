import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3234', Number(GAME_VERSION.replace('V3.',''))>=3234, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33234-sample-t-test.ts'"));
const runner=readFileSync('scripts/run-tests.mjs','utf8');
ok('time-speed curated', runner.includes("'tests/time-speed-test.ts'"));
ok('time-speed ladder rungs unlisted named not promoted', !runner.includes("'tests/time-speed-ladder-rungs-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
