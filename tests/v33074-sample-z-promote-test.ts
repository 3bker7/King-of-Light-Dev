import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3074', Number(GAME_VERSION.replace('V3.',''))>=3074, GAME_VERSION);
const r=readFileSync('scripts/run-tests.mjs','utf8');
for(const f of ['v33074-sample-z-promote','v3871-clinic-shop-card-short-lines','v3872-labor-header-short-lines','v3887-search-designs-tabs'])
  ok(f+' in curated', r.includes(`'tests/${f}-test.ts'`));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
