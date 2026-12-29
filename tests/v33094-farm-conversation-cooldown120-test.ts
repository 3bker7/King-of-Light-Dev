import { GAME_VERSION } from '../src/game/updateGuard';
import { conversationCooldownSeconds, conversationTalkSeconds } from '../src/world3d/peopleAgents';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3094', Number(GAME_VERSION.replace('V3.',''))>=3094, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33094-farm-conversation-cooldown120-test.ts'"));
ok('cooldown at least 120s spreads talk', conversationCooldownSeconds()>=120, String(conversationCooldownSeconds()));
ok('talk stays short 5s', conversationTalkSeconds()===5, String(conversationTalkSeconds()));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
