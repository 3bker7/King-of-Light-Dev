import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3304', Number(GAME_VERSION.replace('V3.',''))>=3304, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33304-owner-bottom-homes-small-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
ok('bottom rail 52px phone', dock.includes('h-[52px] w-full bg-[#0E3A34]')); // healed to V3.3322 smaller rail law
ok('bottom buttons 46px', (dock.match(/h-\[46px\]/g)||[]).length>=3);
ok('no 64px rail wall', !dock.includes('h-[64px] w-full bg-[#0E3A34]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
