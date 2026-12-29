import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3065', Number(GAME_VERSION.replace('V3.',''))>=3065, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33065-registry-3064-test.ts'"));

const r=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
for(const t of ['V3.3063','V3.3064','foodDecision']) ok('registry records '+t, r.includes(t));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
