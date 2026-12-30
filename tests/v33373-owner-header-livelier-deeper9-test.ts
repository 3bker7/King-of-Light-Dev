import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3373', Number(GAME_VERSION.replace('V3.',''))>=3373, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33373-owner-header-livelier-deeper9-test.ts'"));
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('header brighter lively gradient', top.includes('bg-gradient-to-l from-[#031714] via-[#0A302A] to-[#06221E]'));
ok('header gold edge kept', top.includes('border-b-2 border-[#C9962E]/70'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
