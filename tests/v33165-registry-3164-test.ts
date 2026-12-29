import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3165', Number(GAME_VERSION.replace('V3.',''))>=3165, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33165-registry-3164-test.ts'"));
const reg=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('registry has V3.3164 paper', reg.includes('V3.3164 paperDecision'));
ok('owner defects open recorded', reg.includes('Batch V3.3158-V3.3165: owner defects open'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
