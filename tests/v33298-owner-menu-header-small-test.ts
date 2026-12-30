import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3298', Number(GAME_VERSION.replace('V3.',''))>=3298, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33298-owner-menu-header-small-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('build sheet capped 34dvh phone', dock.includes('max-h-[34dvh]')); // healed to V3.3316 smaller menu law
ok('build sheet no 45dvh wall', !dock.includes('max-h-[45dvh]'));
ok('header warm gradient gold edge', top.includes('bg-gradient-to-l from-[#14524A] via-[#1B7A67] to-[#0E3A34]') && top.includes('border-b-2 border-[#C9962E]/70'));
ok('header portrait tighter', top.includes('max-sm:portrait:pb-[2px]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
