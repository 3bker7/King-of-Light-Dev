import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3410', Number(GAME_VERSION.replace('V3.',''))>=3410, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33410-owner-map-calm-deeper12-test.ts'"));
const w=readFileSync('src/world3d/wilderness.ts','utf8');
ok('scatter calmer 0.07', w.includes('if (roll > 0.07) continue;'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
