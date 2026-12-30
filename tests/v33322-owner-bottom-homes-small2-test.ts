import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3322', Number(GAME_VERSION.replace('V3.',''))>=3322, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33322-owner-bottom-homes-small2-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
ok('bottom rail 48px phone', dock.includes('h-[48px] w-full bg-[#0E3A34]')); // healed to V3.3330 smaller rail law
ok('build sheet sits on 48px rail', dock.includes('bottom-[48px] z-30 px-2 pb-1.5'));
ok('no 52px bottom rail', !dock.includes('h-[52px] w-full'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
