// V3.3008 — team code registry records this batch on GitHub.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3008', Number(GAME_VERSION.replace('V3.',''))>=3008, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33008-registry-update-test.ts'"));
const s=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
for(const k of ['V3.3000','workDecision','socialDecision','V3.3002','V3.3003']) ok('registry '+k, s.includes(k));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
