import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import { conversationTalkSeconds } from '../src/world3d/peopleAgents';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3072', Number(GAME_VERSION.replace('V3.',''))>=3072, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33072-farm-conversation-short-test.ts'"));
// remeasure 2026-12-29: moving 48.3 statue 17.8 frame 3.413 named 40/3
ok('talk at most 5s', conversationTalkSeconds()<=5, String(conversationTalkSeconds()));
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('blocked approach drains full rate', !src.includes('conversationTimer -= dt * 0.5'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
