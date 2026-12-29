import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync, readdirSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
const runner=readFileSync('scripts/run-tests.mjs','utf8');
const listed=new Set([...runner.matchAll(/'(tests\/[^']+)'/g)].map(m=>m[1]));
const dTests=readdirSync('tests').filter(f=>f.startsWith('d')&&f.endsWith('-test.ts')).map(f=>'tests/'+f);
const unlisted=dTests.filter(f=>!listed.has(f));
ok('version at least V3.3106', Number(GAME_VERSION.replace('V3.',''))>=3106, GAME_VERSION);
ok('guard in curated', runner.includes("'tests/v33106-sample-d-test.ts'"));
ok('only difficulty unlisted d parked', JSON.stringify(unlisted)===JSON.stringify(['tests/difficulty-test.ts']), unlisted.join(','));
for(const f of ['destination-reservation-v383-test','determinism-resume-test','dissimilarity-test','dynamic-land-build-test','dynamic-quality-test'])
  ok(f+' in curated', listed.has('tests/'+f+'.ts'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
