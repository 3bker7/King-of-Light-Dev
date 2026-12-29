import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3154', Number(GAME_VERSION.replace('V3.',''))>=3154, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33154-sample-j-test.ts'"));
const runner=readFileSync('scripts/run-tests.mjs','utf8');
ok('justice stop lines promoted green', runner.includes("'tests/v3818-justice-stop-lines-under-12-words-test.ts'"));
ok('fajr jump named unlisted failing not promoted', !runner.includes("'tests/v3548-fajr-jump-selection-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
