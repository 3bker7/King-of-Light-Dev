import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3218', Number(GAME_VERSION.replace('V3.',''))>=3218, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33218-sample-r-test.ts'"));
const runner=readFileSync('scripts/run-tests.mjs','utf8');
ok('collision quality curated', runner.includes("'tests/collision-quality-test.ts'"));
ok('render diagnostics unlisted named not promoted', !runner.includes("'tests/render-diagnostics-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
