import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3044', Number(GAME_VERSION.replace('V3.',''))>=3044, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33044-side-menu-tall-cap-test.ts'"));
const s=readFileSync('src/components/TopBar.tsx','utf8');
ok('side menu tall screens capped 78dvh', s.includes('max-2xl:max-h-[min(78dvh,calc(100dvh-186px))]'));
ok('uncapped tall side menu gone', !s.includes('max-2xl:max-h-[calc(100dvh-186px)]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
