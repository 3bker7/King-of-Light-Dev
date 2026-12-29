import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3127', Number(GAME_VERSION.replace('V3.',''))>=3127, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33127-hud-owner-name-wrap-test.ts'"));
const src=readFileSync('src/components/Inspector.tsx','utf8');
ok('owner name wraps two lines', src.includes('<span className="text-xs font-extrabold text-[#2B2118] line-clamp-2 break-words min-w-0">'));
ok('owner name not truncated', !src.includes('<span className="text-xs font-extrabold text-[#2B2118] truncate">'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
