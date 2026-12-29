// V3.3005 — sample p promotion, current law verified green.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3005', Number(GAME_VERSION.replace('V3.',''))>=3005, GAME_VERSION);
const runner=readFileSync('scripts/run-tests.mjs','utf8');
ok('guard in curated', runner.includes("'tests/v33005-sample-s-signout-silver-test.ts'"));
for (const f of [
  'tests/signout-error-test.ts',
  'tests/silver-prices-test.ts',
]) ok(f+' in curated', runner.includes("'"+f+"'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
