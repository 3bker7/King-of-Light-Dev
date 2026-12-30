import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3386', Number(GAME_VERSION.replace('V3.',''))>=3386, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33386-owner-menu-smaller-deeper10-test.ts'"));
const dock=readFileSync('src/components/BuildDock.tsx','utf8');
ok('build sheet capped 10dvh phone', dock.includes('max-h-[10dvh] bg-[#FBF3DF]')); // healed V3.3402
ok('search results capped 10dvh', dock.includes('max-h-[10dvh] overflow-y-auto space-y-1'));
ok('no 11dvh menu wall', !dock.includes('max-h-[11dvh]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
