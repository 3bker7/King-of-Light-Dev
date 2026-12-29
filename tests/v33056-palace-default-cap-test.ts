import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';

let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3056', Number(GAME_VERSION.replace('V3.',''))>=3056, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33056-palace-default-cap-test.ts'"));

const s=readFileSync('src/components/PalaceOfficesOverlay.tsx','utf8');
ok('palace default landscape capped 78dvh', s.includes('max-lg:landscape:max-h-[min(78dvh,calc(100dvh-236px))]'));
ok('uncapped palace default gone', !s.includes('max-lg:landscape:max-h-[calc(100dvh-236px)]'));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
