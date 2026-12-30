import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3442', Number(GAME_VERSION.replace('V3.',''))>=3442, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33442-owner-map-calm-deeper14-test.ts'"));
const src=readFileSync('src/world3d/wilderness.ts','utf8');
ok('map scatter calmer 0.05', src.includes('if (roll > 0.03) continue;'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
