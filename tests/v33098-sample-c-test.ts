import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3098', Number(GAME_VERSION.replace('V3.',''))>=3098, GAME_VERSION);
const r=readFileSync('scripts/run-tests.mjs','utf8');
ok('guard in curated', r.includes("'tests/v33098-sample-c-test.ts'"));
for (const f of ['capacity-ledger-test','causes-ui-test','chains-test','class-test','clock-test'])
  ok(f+' in curated', r.includes(`'tests/${f}.ts'`));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
