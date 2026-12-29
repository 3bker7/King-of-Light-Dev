import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3061', Number(GAME_VERSION.replace('V3.',''))>=3061, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33061-sample-y-promote-test.ts'"));

const r=readFileSync('scripts/run-tests.mjs','utf8');
for(const t of ['v3882-search-advisor-tabs-test.ts','v3883-search-goals-tabs-test.ts','v3884-search-world-names-test.ts','v3886-search-market-tabs-test.ts'])
 ok('promoted '+t, r.includes("'tests/"+t+"'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
