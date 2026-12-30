import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3381', Number(GAME_VERSION.replace('V3.',''))>=3381, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33381-owner-lag-mill-search-test.ts'"));
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('mill candidate angles trimmed for lag', src.includes('for (let k = 0; k < 5; k++)')); // healed V3.3389
ok('angle step covers full circle', src.includes('const ang = baseAng + (k * Math.PI * 2) / 5;'));
ok('no ten-angle mill search', !src.includes('for (let k = 0; k < 10; k++)'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
