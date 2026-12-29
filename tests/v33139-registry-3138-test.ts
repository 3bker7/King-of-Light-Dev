import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3139', Number(GAME_VERSION.replace('V3.',''))>=3139, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33139-registry-3138-test.ts'"));
const reg=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
for(const v of ['V3.3134','V3.3135','V3.3136','V3.3137','V3.3138']) ok(`registry has ${v}`, reg.includes(v));
ok('owner defects open recorded', reg.includes('Batch V3.3134-V3.3141: owner defects open'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
