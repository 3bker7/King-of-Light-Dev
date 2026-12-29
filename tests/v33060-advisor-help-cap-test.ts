import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as D from '../src/ai/noor-brain/Decide';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3060', Number(GAME_VERSION.replace('V3.',''))>=3060, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33060-advisor-help-cap-test.ts'"));

const src=readFileSync('src/components/AdvisorOverlay.tsx','utf8');
ok('help popover capped 78dvh portrait too', src.includes('max-h-[min(78dvh,calc(100dvh-24px))] overflow-y-auto overscroll-contain'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
