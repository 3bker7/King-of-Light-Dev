import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3075', Number(GAME_VERSION.replace('V3.',''))>=3075, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33075-registry-3074-test.ts'"));
const r=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
for(const v of ['V3.3070','V3.3071','V3.3072','V3.3073','V3.3074']) ok('registry '+v, r.includes(v));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
