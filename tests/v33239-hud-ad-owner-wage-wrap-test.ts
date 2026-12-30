import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3239', Number(GAME_VERSION.replace('V3.',''))>=3239, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33239-hud-ad-owner-wage-wrap-test.ts'"));
const src=readFileSync('src/components/PalaceOfficesOverlay.tsx','utf8');
ok('ad owner wage wraps two lines', src.includes('line-clamp-2 break-words">\n                              المالك: {owner?.name'));
ok('ad owner wage not truncated', !src.includes('truncate">\n                              المالك: {owner?.name'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
