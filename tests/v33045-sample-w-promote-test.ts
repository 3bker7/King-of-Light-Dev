import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3045', Number(GAME_VERSION.replace('V3.',''))>=3045, GAME_VERSION);
const r=readFileSync('scripts/run-tests.mjs','utf8');
ok('guard in curated', r.includes("'tests/v33045-sample-w-promote-test.ts'"));
for(const f of ['wage-floor-field-test.ts','world-demand-wage-test.ts','world-placement-test.ts'])
 ok(f+' promoted', r.includes(`'tests/${f}'`));
ok('placement anchor current 95', readFileSync('tests/world-placement-test.ts','utf8').includes('fresh.satisfaction === 95'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
