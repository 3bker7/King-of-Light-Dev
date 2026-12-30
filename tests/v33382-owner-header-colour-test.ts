import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3382', Number(GAME_VERSION.replace('V3.',''))>=3382, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33382-owner-header-colour-test.ts'"));
const top=readFileSync('src/components/TopBar.tsx','utf8');
ok('header balanced deep teal gold', top.includes('bg-gradient-to-l from-[#031714] via-[#0A302A] to-[#06221E]'));
ok('no neon header colour', !top.includes('via-[#4FE8C0]'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
