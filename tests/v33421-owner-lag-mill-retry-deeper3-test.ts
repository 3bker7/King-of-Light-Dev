import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3421', Number(GAME_VERSION.replace('V3.',''))>=3421, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33421-owner-lag-mill-retry-deeper3-test.ts'"));
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('mill retry calmer against lag deeper3', src.includes('a.millTimer = crowdedEscape ? 0.3 : 2.8 + visualRandom() * 2.2;'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
