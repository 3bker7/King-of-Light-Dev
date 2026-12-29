import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3138', Number(GAME_VERSION.replace('V3.',''))>=3138, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33138-sample-h-test.ts'"));
const runner=readFileSync('scripts/run-tests.mjs','utf8');
ok('health houses-unify listed green', runner.includes("'tests/health-test.ts'") && runner.includes("'tests/houses-unify-test.ts'"));
ok('header-menus3 named unlisted failing 35/24 not promoted', !runner.includes("'tests/header-menus3-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
