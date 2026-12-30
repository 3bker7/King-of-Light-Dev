import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3423', Number(GAME_VERSION.replace('V3.',''))>=3423, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33423-farm-conversation-cooldown1110-test.ts'"));
import { conversationCooldownSeconds, conversationTalkSeconds } from '../src/world3d/peopleAgents';
ok('cooldown spreads to 1110s', conversationCooldownSeconds()>=1110, String(conversationCooldownSeconds()));
ok('talk bounded', conversationTalkSeconds()>0);
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
