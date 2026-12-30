import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3237', Number(GAME_VERSION.replace('V3.',''))>=3237, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33237-registry-3236-test.ts'"));
const reg=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('registry has V3.3236 copper', reg.includes('V3.3236 copperDecision'));
ok('owner defects open recorded', reg.includes('Batch V3.3230-V3.3237: owner defects open'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
