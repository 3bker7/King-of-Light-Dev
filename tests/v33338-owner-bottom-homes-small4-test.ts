import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3338', Number(GAME_VERSION.replace('V3.',''))>=3338, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33338-owner-bottom-homes-small4-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
ok('bottom rail 42px phone', dock.includes('h-[42px] w-full bg-[#0E3A34]')); // healed to V3.3346 smaller rail law
ok('build sheet sits on 42px rail', dock.includes('bottom-[42px] z-30 px-2 pb-1.5'));
ok('no 45px bottom rail', !dock.includes('h-[45px] w-full'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
