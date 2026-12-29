import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3024', Number(GAME_VERSION.replace('V3.',''))>=3024, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33024-panels-cap78-test.ts'"));

import { readdirSync } from 'node:fs';
let bad:string[]=[];
for(const f of readdirSync('src/components')){
  if(!f.endsWith('.tsx'))continue;
  const s=readFileSync('src/components/'+f,'utf8');
  for(const m of s.matchAll(/(?:max-h|h)-\[min\((\d+)dvh/g)) if(Number(m[1])>78) bad.push(f+':'+m[1]);
}
ok('all component panels capped <=78dvh', bad.length===0, bad.join(','));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
