import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3151', Number(GAME_VERSION.replace('V3.',''))>=3151, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33151-hud-relation-name-wrap-test.ts'"));
const src=readFileSync('src/components/CitizenCard.tsx','utf8');
ok('relation name wraps two lines', src.includes('<span className="line-clamp-2 break-words min-w-0">{entry.name}</span>'));
ok('relation name not truncated', !src.includes('<span className="truncate">{entry.name}</span>'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
