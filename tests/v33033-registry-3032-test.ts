import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3033', Number(GAME_VERSION.replace('V3.',''))>=3033, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33033-registry-3032-test.ts'"));

const src=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('registry records 3031-3032', src.includes('V3.3031') && src.includes('V3.3032'));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
