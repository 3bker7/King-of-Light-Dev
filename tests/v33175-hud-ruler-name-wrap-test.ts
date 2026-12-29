import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3175', Number(GAME_VERSION.replace('V3.',''))>=3175, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33175-hud-ruler-name-wrap-test.ts'"));
const src=readFileSync('src/components/SharedWorldOverlay.tsx','utf8');
ok('ruler name wraps two lines', src.includes('line-clamp-2 break-words">\n                      {myKingdom?.rulerName ??'));
ok('ruler name not truncated', !src.includes('truncate">\n                      {myKingdom?.rulerName ??'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
