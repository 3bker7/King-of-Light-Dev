import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3114', Number(GAME_VERSION.replace('V3.',''))>=3114, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33114-sample-e-test.ts'"));
const runner=readFileSync('scripts/run-tests.mjs','utf8');
for (const f of ['embassy-refusal','embassy-save','entry-landscape','entry-watchdog','exploits-test']) ok(f+' listed', runner.includes(f));
ok('economy e tests parked unlisted frozen', !runner.includes('economy-certification-test') && !runner.includes('economy-runtime-test'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
