import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3215', Number(GAME_VERSION.replace('V3.',''))>=3215, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33215-hud-housing-queue-name-wrap-test.ts'"));
const src=readFileSync('src/components/PalaceOfficesOverlay.tsx','utf8');
ok('housing queue name wraps two lines', src.includes('line-clamp-2 break-words">\n                            <span className="text-[#8A5F12] tabular-nums-latin">'));
ok('housing queue name not truncated', !src.includes('truncate">\n                            <span className="text-[#8A5F12] tabular-nums-latin">'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
