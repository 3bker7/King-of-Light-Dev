import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3383', Number(GAME_VERSION.replace('V3.',''))>=3383, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33383-owner-mill-settle-test.ts'"));
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('arrival settles before next mill step', src.includes('a.millTimer = 2.4 + visualRandom() * 1.4;'));
ok('search retry calmer', src.includes('a.millTimer = crowdedEscape ? 0.3 : 2.5 + visualRandom() * 2.0;')); // healed V3.3405
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
