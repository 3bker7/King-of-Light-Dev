import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3141', Number(GAME_VERSION.replace('V3.',''))>=3141, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33141-registry-3140-test.ts'"));
const reg=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('registry has V3.3140 dyeing', reg.includes('V3.3140 dyeingDecision'));
ok('owner defects open recorded', reg.includes('Batch V3.3134-V3.3141: owner defects open'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
