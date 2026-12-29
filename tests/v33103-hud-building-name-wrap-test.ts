import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
const src=readFileSync('src/components/BuildingInfoCard.tsx','utf8');
ok('version at least V3.3103', Number(GAME_VERSION.replace('V3.',''))>=3103, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33103-hud-building-name-wrap-test.ts'"));
ok('building name wraps two lines', src.includes('<h2 className="text-sm font-extrabold line-clamp-2 break-words">{info.name}</h2>'));
ok('building name not truncated', !src.includes('<h2 className="text-sm font-extrabold truncate">{info.name}</h2>'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
