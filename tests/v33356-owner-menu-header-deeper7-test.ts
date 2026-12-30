import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3356', Number(GAME_VERSION.replace('V3.',''))>=3356, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33356-owner-menu-header-deeper7-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('build sheet capped 13dvh phone', dock.includes('max-h-[13dvh] bg-[#FBF3DF]')); // healed to V3.3364 smaller menu law
ok('search results capped 13dvh', dock.includes('max-h-[13dvh] overflow-y-auto space-y-1'));
ok('no 18dvh menu wall', !dock.includes('max-h-[18dvh]'));
ok('header livelier bright gradient', top.includes('bg-gradient-to-l from-[#0B332E] via-[#17685A] to-[#12473F]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
