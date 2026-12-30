import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3413', Number(GAME_VERSION.replace('V3.',''))>=3413, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33413-owner-lag-mill-retry-deeper2-test.ts'"));
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('mill retry calmer against lag deeper2', src.includes('a.millTimer = crowdedEscape ? 0.3 : 3.1 + visualRandom() * 2.4;'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
