import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3110', Number(GAME_VERSION.replace('V3.',''))>=3110, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33110-farm-conversation-cooldown180-test.ts'"));
import { conversationCooldownSeconds, conversationTalkSeconds } from '../src/world3d/peopleAgents';
ok('cooldown at least 180s spreads talk', conversationCooldownSeconds()>=180, String(conversationCooldownSeconds()));
ok('talk stays short 5s', conversationTalkSeconds()===5, String(conversationTalkSeconds()));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
