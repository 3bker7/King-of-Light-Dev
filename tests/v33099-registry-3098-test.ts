import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3099', Number(GAME_VERSION.replace('V3.',''))>=3099, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33099-registry-3098-test.ts'"));
const s=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
for (const v of ['V3.3094','V3.3095','V3.3096','V3.3097','V3.3098']) ok('registry '+v, s.includes(v));
ok('owner defects open', s.includes('owner defects open'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
