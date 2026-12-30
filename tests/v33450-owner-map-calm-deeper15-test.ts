import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3450', Number(GAME_VERSION.replace('V3.',''))>=3450, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33450-owner-map-calm-deeper15-test.ts'"));
const src=readFileSync('src/world3d/wilderness.ts','utf8');
ok('map scatter calmer 0.04', src.includes('if (roll > 0.04) continue;'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
