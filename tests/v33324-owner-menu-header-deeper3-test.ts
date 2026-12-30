import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3324', Number(GAME_VERSION.replace('V3.',''))>=3324, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33324-owner-menu-header-deeper3-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('build sheet capped 27dvh phone', dock.includes('max-h-[27dvh] bg-[#FBF3DF]')); // healed to V3.3332 smaller menu law
ok('search results capped 27dvh', dock.includes('max-h-[27dvh] overflow-y-auto space-y-1'));
ok('no 30dvh menu wall', !dock.includes('max-h-[30dvh]'));
ok('header livelier bright gradient', top.includes('bg-gradient-to-l from-[#14524A] via-[#249B7E] to-[#0E3A34]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
