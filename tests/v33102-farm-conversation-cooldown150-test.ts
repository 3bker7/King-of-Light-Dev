import { GAME_VERSION } from '../src/game/updateGuard';
import { conversationCooldownSeconds, conversationTalkSeconds } from '../src/world3d/peopleAgents';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3102', Number(GAME_VERSION.replace('V3.',''))>=3102, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33102-farm-conversation-cooldown150-test.ts'"));
ok('cooldown at least 150s spreads talk', conversationCooldownSeconds()>=150, String(conversationCooldownSeconds()));
ok('talk stays short 5s', conversationTalkSeconds()===5, String(conversationTalkSeconds()));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
