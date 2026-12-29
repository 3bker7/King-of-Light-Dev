import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3159', Number(GAME_VERSION.replace('V3.',''))>=3159, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33159-hud-prayer-banner-wrap-test.ts'"));
const src=readFileSync('src/components/PrayerBanner.tsx','utf8');
ok('prayer banner title wraps two lines', src.includes('<div className="text-xs font-extrabold text-[#2B2118] line-clamp-2 break-words">'));
ok('prayer banner title not truncated', !src.includes('<div className="text-xs font-extrabold text-[#2B2118] truncate">'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
