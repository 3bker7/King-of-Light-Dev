import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3029', Number(GAME_VERSION.replace('V3.',''))>=3029, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33029-unit-calibration-promote-test.ts'"));

ok('unit calibration in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/unit-calibration-v382-test.ts'"));
const src=readFileSync('tests/unit-calibration-v382-test.ts','utf8');
ok('plain over-capacity wording anchor', src.includes('/فوق السعة/'));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
