import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3095', Number(GAME_VERSION.replace('V3.',''))>=3095, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33095-hud-builddock-wrap-test.ts'"));
const s=readFileSync('src/components/BuildDock.tsx','utf8');
ok('build name wraps two lines not truncated', s.includes('text-xs font-extrabold text-[#2B2118] line-clamp-2 break-words'));
ok('category title wraps not truncated', s.includes('text-xs font-extrabold line-clamp-2 break-words'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
