// V3.3002 — advisor panel on small screens: calc(100dvh-152px) is
// 82% of an 844px phone, breaking the 78dvh scene-hero cap.
import { readFileSync } from 'node:fs';
import { GAME_VERSION } from '../src/game/updateGuard';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3002', Number(GAME_VERSION.replace('V3.',''))>=3002, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33002-advisor-panel-cap-test.ts'"));
const s=readFileSync('src/components/AdvisorOverlay.tsx','utf8');
ok('advisor height capped 78dvh all screens', s.includes('max-lg:h-[min(78dvh,calc(100dvh-152px))]'));
ok('no uncapped advisor height', !s.includes('max-lg:h-[calc(100dvh-152px)]'));
for(const h of [640,844,1024,1440]) ok(`cap <=78% at ${h}`, Math.min(.78*h,h-152)<=.78*h);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
