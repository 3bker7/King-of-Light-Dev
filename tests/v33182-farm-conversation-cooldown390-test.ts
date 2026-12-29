import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3182', Number(GAME_VERSION.replace('V3.',''))>=3182, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33182-farm-conversation-cooldown390-test.ts'"));
import { conversationCooldownSeconds, conversationTalkSeconds } from '../src/world3d/peopleAgents';
ok('cooldown spreads to 390s', conversationCooldownSeconds()>=390, String(conversationCooldownSeconds()));
ok('talk stays 3s', conversationTalkSeconds()===3, String(conversationTalkSeconds()));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
