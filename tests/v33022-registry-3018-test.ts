import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3022', Number(GAME_VERSION.replace('V3.',''))>=3022, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33022-registry-3018-test.ts'"));

const s=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('registry records V3.3018 farm statue', s.includes('V3.3018'));
ok('registry records healthDecision', s.includes('healthDecision'));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
