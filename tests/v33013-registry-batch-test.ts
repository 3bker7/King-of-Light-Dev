import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';

let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3013', Number(GAME_VERSION.replace('V3.',''))>=3013, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33013-registry-batch-test.ts'"));

const s=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('registry records V3.3009 farm', s.includes('V3.3009'));
ok('registry records learning decision', s.includes('learningDecision'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
