import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
const reg=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('version at least V3.3109', Number(GAME_VERSION.replace('V3.',''))>=3109, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33109-registry-3108-test.ts'"));
ok('registry weaving', reg.includes('V3.3108 weavingDecision'));
ok('owner defects open batch', reg.includes('Batch V3.3102-V3.3109') && reg.includes('no owner closure without Ahmed phone proof'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
