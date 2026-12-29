import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3091', Number(GAME_VERSION.replace('V3.',''))>=3091, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33091-registry-3090-test.ts'"));
const reg=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
for(const v of ['V3.3086','V3.3087','V3.3088','V3.3089','V3.3090']) ok('registry '+v, reg.includes(v));
ok('batch owner defects open', reg.includes('Batch V3.3086-V3.3093'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
