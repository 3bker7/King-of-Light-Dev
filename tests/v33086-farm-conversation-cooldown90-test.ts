import { GAME_VERSION } from '../src/game/updateGuard';
import { conversationCooldownSeconds, conversationTalkSeconds } from '../src/world3d/peopleAgents';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3086', Number(GAME_VERSION.replace('V3.',''))>=3086, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33086-farm-conversation-cooldown90-test.ts'"));
ok('cooldown at least 90s spreads talk', conversationCooldownSeconds()>=90, String(conversationCooldownSeconds()));
ok('talk stays short 5s', conversationTalkSeconds()===5, String(conversationTalkSeconds()));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
