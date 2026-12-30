import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3306', Number(GAME_VERSION.replace('V3.',''))>=3306, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33306-owner-menu-header-deeper-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('search results capped 34dvh', dock.includes('max-h-[34dvh] overflow-y-auto space-y-1')); // healed to V3.3316 smaller menu law
ok('no 50dvh search wall', !dock.includes('max-h-[50dvh]'));
ok('header gold glow not boring', top.includes('shadow-[0_2px_14px_rgba(201,150,46,0.45)]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
