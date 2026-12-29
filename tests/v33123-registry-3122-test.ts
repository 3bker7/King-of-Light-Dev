import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};

ok('version at least V3.3123', Number(GAME_VERSION.replace('V3.',''))>=3123, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33123-registry-3122-test.ts'"));
const reg=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
ok('registry 3118-3122', reg.includes('- V3.3118 farm remeasure') && reg.includes('- V3.3122 sample f'));
ok('owner defects open', reg.includes('Batch V3.3118-V3.3125: owner defects open'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
