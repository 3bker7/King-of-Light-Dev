import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3117', Number(GAME_VERSION.replace('V3.',''))>=3117, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33117-registry-3116-test.ts'"));
const reg=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('registry V3.311', reg.includes("- V3.3116 bakingDecision \u0630\u0643\u0627\u0621 \u0645\u0648\u0627\u0637\u0646\u064a\u0646 \u0645\u062f\u0645\u062c. Batch V3.3110-V3"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
