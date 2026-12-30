import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3422', Number(GAME_VERSION.replace('V3.',''))>=3422, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33422-owner-header-colour-deeper5-test.ts'"));
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('header deep warm teal deeper5', top.includes('bg-gradient-to-l from-[#041C19] via-[#0C3830] to-[#082822]'));
ok('no neon header', !top.includes('via-[#4FE8C0]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
