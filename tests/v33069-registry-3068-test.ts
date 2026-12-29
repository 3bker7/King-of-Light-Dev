
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3069', Number(GAME_VERSION.replace('V3.',''))>=3069, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33069-registry-3068-test.ts'"));
const r=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
for(const t of ['V3.3066','V3.3067','V3.3068','disease','HUD','night']) ok('registry records '+t, r.includes(t));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
