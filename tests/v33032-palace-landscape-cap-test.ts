import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3032', Number(GAME_VERSION.replace('V3.',''))>=3032, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33032-palace-landscape-cap-test.ts'"));

const src=readFileSync('src/components/PalaceOfficesOverlay.tsx','utf8');
ok('palace landscape card capped 78dvh', src.includes('max-lg:landscape:max-h-[min(78dvh,calc(100dvh-24px))]'));
ok('uncapped landscape height gone', !src.includes('max-lg:landscape:max-h-[calc(100dvh-24px)]'));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
