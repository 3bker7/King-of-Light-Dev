import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';

let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3053', Number(GAME_VERSION.replace('V3.',''))>=3053, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33053-sample-x-promote-test.ts'"));

const cur=readFileSync('scripts/run-tests.mjs','utf8');
for(const t of ['tests/v3877-search-offices-test.ts','tests/v3878-boot-version-stamp-test.ts','tests/v3879-search-panels-test.ts'])
 ok('promoted '+t, cur.includes("'"+t+"'"));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
