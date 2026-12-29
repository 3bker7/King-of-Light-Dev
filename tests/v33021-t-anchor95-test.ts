import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3021', Number(GAME_VERSION.replace('V3.',''))>=3021, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33021-t-anchor95-test.ts'"));

for(const f of ['tests/tools-test.ts','tests/treasury-alert-test.ts','tests/text-audit-test.ts']){
  const s=readFileSync(f,'utf8');
  ok(f+' anchor 95', !s.includes('satisfaction EXACTLY 85')&&!s.includes('satisfaction is exactly 85')&&!s.includes('fresh satisfaction is exactly 85'));
}

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
