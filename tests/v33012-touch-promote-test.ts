import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';

let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3012', Number(GAME_VERSION.replace('V3.',''))>=3012, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33012-touch-promote-test.ts'"));

ok('touch-buildings promoted', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/touch-buildings-update-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
