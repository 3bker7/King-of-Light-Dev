import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3040', Number(GAME_VERSION.replace('V3.',''))>=3040, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33040-side-menu-tablet-cap-test.ts'"));
const src=readFileSync('src/components/TopBar.tsx','utf8');
ok('tablet portrait side menu cap 78dvh', src.includes('portrait)]:max-h-[min(78dvh,calc(100dvh-200px))]'));
ok('no uncapped tablet height', !src.includes('portrait)]:max-h-[calc(100dvh-200px)]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
