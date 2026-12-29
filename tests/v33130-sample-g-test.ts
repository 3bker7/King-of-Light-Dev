import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3130', Number(GAME_VERSION.replace('V3.',''))>=3130, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33130-sample-g-test.ts'"));
const runner=readFileSync('scripts/run-tests.mjs','utf8');
ok('gold-test listed', runner.includes("'tests/gold-test.ts'"));
ok('gemini-priorities gold-meter golden-save guards-as-citizens named unlisted failing not promoted',
  !runner.includes("'tests/gemini-priorities-test.ts'") && !runner.includes("'tests/gold-meter-test.ts'") &&
  !runner.includes("'tests/golden-save-test.ts'") && !runner.includes("'tests/guards-as-citizens-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
