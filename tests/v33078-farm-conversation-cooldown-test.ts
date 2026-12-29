import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import { conversationCooldownSeconds, conversationTalkSeconds } from '../src/world3d/peopleAgents';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3078', Number(GAME_VERSION.replace('V3.',''))>=3078, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33078-farm-conversation-cooldown-test.ts'"));
// remeasure 2026-12-29 after 5s talk: moving 51.2 statue 16.1
// overlap 794.0 frame 5.785, farm 39/4 named, thresholds kept
ok('talk still at most 5s', conversationTalkSeconds()<=5, String(conversationTalkSeconds()));
ok('cooldown at least 60s', conversationCooldownSeconds()>=60, String(conversationCooldownSeconds()));
const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('cooldown used both sides', (src.match(/conversationCooldown = conversationCooldownSeconds\(\)/g)||[]).length>=2);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
