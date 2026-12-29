import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3146', Number(GAME_VERSION.replace('V3.',''))>=3146, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33146-sample-i-test.ts'"));
const runner=readFileSync('scripts/run-tests.mjs','utf8');
ok('inheritance listed green', runner.includes("'tests/inheritance-test.ts'"));
ok('v3848 inheritance short-lines named unlisted failing 10/12 not promoted', !runner.includes("'tests/v3848-inheritance-short-lines-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
