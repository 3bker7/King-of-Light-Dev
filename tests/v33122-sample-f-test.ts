import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};

ok('version at least V3.3122', Number(GAME_VERSION.replace('V3.',''))>=3122, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33122-sample-f-test.ts'"));
const runner=readFileSync('scripts/run-tests.mjs','utf8');
for (const f of ['family-test','flax-test','food-causes-save','food-channel','foundations-test','frame-pacing','fullscreen-first-tap']) ok(f+' listed', runner.includes(f));
ok('farm free-space fullscreen-mobile named unlisted', !runner.includes("'tests/farm-spacing-vision-test.ts'") && !runner.includes("'tests/free-space-layout-test.ts'") && !runner.includes("'tests/fullscreen-mobile-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
