import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3083', Number(GAME_VERSION.replace('V3.',''))>=3083, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33083-registry-3082-test.ts'"));
const reg=readFileSync('docs/team-code-registry/TEAM-CODE-REGISTRY.md','utf8');
for(const v of ['V3.3078','V3.3079','V3.3080','V3.3081','V3.3082'])
  ok(`registry ${v}`, reg.includes(v));
ok('owner defects open recorded', reg.includes('no owner closure without Ahmed phone'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
