import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
import * as P from '../src/world3d/peopleAgents';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3058', Number(GAME_VERSION.replace('V3.',''))>=3058, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33058-farm-conversation-dwell-test.ts'"));
const f=(P as any).conversationTalkSeconds;
ok('conversationTalkSeconds exists', typeof f==='function');
if(typeof f==='function'){
 ok('talk bounded under statue window', f()>3 && f()<20, String(f()));
 ok('deterministic', f()===f());
}
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
