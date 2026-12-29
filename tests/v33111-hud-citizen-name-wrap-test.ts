import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3111', Number(GAME_VERSION.replace('V3.',''))>=3111, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33111-hud-citizen-name-wrap-test.ts'"));
const src=readFileSync('src/components/CitizenCard.tsx','utf8');
ok('citizen name wraps two lines', src.includes('<h3 className="text-base font-black line-clamp-2 break-words">{citizen.name}</h3>'));
ok('citizen name not truncated', !src.includes('<h3 className="text-base font-black truncate">{citizen.name}</h3>'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
