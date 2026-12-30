import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3333', Number(GAME_VERSION.replace('V3.',''))>=3333, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33333-owner-land-name-surfaces4-test.ts'"));
const strings=readFileSync('src/game/strings.ts','utf8');
ok('strings no cubeTitle land number', !strings.includes('cubeTitle'));
ok('land name helper exists', readFileSync('src/game/landName.ts','utf8').includes('landDisplayNameAr'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
