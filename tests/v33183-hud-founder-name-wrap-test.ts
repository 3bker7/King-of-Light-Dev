import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3183', Number(GAME_VERSION.replace('V3.',''))>=3183, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33183-hud-founder-name-wrap-test.ts'"));
const src=readFileSync('src/components/Inspector.tsx','utf8');
ok('founder name wraps two lines', src.includes('line-clamp-2 break-words">\n                        {row.founderNameAr}'));
ok('founder name not truncated', !src.includes('truncate">\n                        {row.founderNameAr}'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
