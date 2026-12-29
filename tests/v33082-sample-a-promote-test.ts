import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3082', Number(GAME_VERSION.replace('V3.',''))>=3082, GAME_VERSION);
const r=readFileSync('scripts/run-tests.mjs','utf8');
ok('guard in curated', r.includes("'tests/v33082-sample-a-promote-test.ts'"));
// sample a: no unlisted a-tests; firestore-promo-denials green
// promoted. Named not promoted: gold-meter 32/1 (rc0 print),
// leather 9 fails, level2-grant 31/2 anchor85+grant-keys.
ok('firestore promo promoted', r.includes("'tests/firestore-promo-denials-test.ts'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
