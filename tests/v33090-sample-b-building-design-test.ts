import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3090', Number(GAME_VERSION.replace('V3.',''))>=3090, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33090-sample-b-building-design-test.ts'"));
const s=readFileSync('tests/building-design-test.ts','utf8');
ok('building-design night band current owner law', s.includes('V3.3090') && !s.includes('sunIntensity <= 0.38'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
