import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3025', Number(GAME_VERSION.replace('V3.',''))>=3025, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33025-registry-3024-test.ts'"));

const s=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('registry records commuteDecision', s.includes('commuteDecision'));
ok('registry records t sample named failures', s.includes('text-audit'));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
