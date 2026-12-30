import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3316', Number(GAME_VERSION.replace('V3.',''))>=3316, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33316-owner-menu-header-deeper2-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('build sheet capped 30dvh phone', dock.includes('max-h-[30dvh] bg-[#FBF3DF]')); // healed to V3.3324 smaller menu law
ok('search results capped 30dvh', dock.includes('max-h-[30dvh] overflow-y-auto space-y-1'));
ok('no 34dvh menu wall', !dock.includes('max-h-[34dvh]'));
ok('header livelier bright gradient', top.includes('bg-gradient-to-l from-[#14524A] via-[#1F8A72] to-[#0E3A34]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
