import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3340', Number(GAME_VERSION.replace('V3.',''))>=3340, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33340-owner-menu-header-deeper5-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('build sheet capped 21dvh phone', dock.includes('max-h-[21dvh] bg-[#FBF3DF]')); // healed to V3.3348 smaller menu law
ok('search results capped 21dvh', dock.includes('max-h-[21dvh] overflow-y-auto space-y-1'));
ok('no 24dvh menu wall', !dock.includes('max-h-[24dvh]'));
ok('header livelier bright gradient', top.includes('bg-gradient-to-l from-[#14524A] via-[#2FBF9B] to-[#0E3A34]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
