import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3207', Number(GAME_VERSION.replace('V3.',''))>=3207, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33207-hud-ad-theme-name-wrap-test.ts'"));
const src=readFileSync('src/components/PalaceOfficesOverlay.tsx','utf8');
ok('ad theme name wraps two lines', src.includes('line-clamp-2 break-words">\n                              {STRINGS.themes[ad.themeId].name}'));
ok('ad theme name not truncated', !src.includes('truncate">\n                              {STRINGS.themes[ad.themeId].name}'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
