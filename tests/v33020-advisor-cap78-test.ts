import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3020', Number(GAME_VERSION.replace('V3.',''))>=3020, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33020-advisor-cap78-test.ts'"));

const src=readFileSync('src/components/AdvisorOverlay.tsx','utf8');
ok('advisor panel capped 78dvh', src.includes('h-[min(78dvh,calc(100dvh-152px))]'));
ok('no 86dvh panel remains', !src.includes('h-[min(86dvh'));

console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
