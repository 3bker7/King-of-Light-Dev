import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3064', Number(GAME_VERSION.replace('V3.',''))>=3064, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33064-portrait-panels-cap-test.ts'"));

for(const f of ['src/components/Objectives.tsx','src/components/ProvincePanel.tsx']){
 const src=readFileSync(f,'utf8');
 ok(f+' portrait cap 78dvh', src.includes('max-sm:portrait:max-h-[min(78dvh,calc(100dvh-var(--scene-top,158px)-128px))]'));
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
