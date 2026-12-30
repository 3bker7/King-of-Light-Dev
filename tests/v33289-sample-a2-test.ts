import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3289', Number(GAME_VERSION.replace('V3.',''))>=3289, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33289-sample-a2-test.ts'"));
const runner=readFileSync('scripts/run-tests.mjs','utf8');
ok('action animation named unlisted failing not promoted', !runner.includes("'tests/v31248-action-animation-test.ts'"));
ok('advisor food days curated listed named failing', runner.includes("'tests/v31004-advisor-food-days-arrears-face-promise-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
