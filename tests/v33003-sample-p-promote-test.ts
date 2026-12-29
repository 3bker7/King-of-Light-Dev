// V3.3003 — sample p promotion, current law verified green.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3003', Number(GAME_VERSION.replace('V3.',''))>=3003, GAME_VERSION);
const runner=readFileSync('scripts/run-tests.mjs','utf8');
ok('guard in curated', runner.includes("'tests/v33003-sample-p-promote-test.ts'"));
for (const f of [
  'tests/probabilities-visual-rng-test.ts',
  'tests/production-cycle-truth-test.ts',
]) ok(f+' in curated', runner.includes("'"+f+"'"));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
