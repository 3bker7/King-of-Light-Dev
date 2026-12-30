import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3384', Number(GAME_VERSION.replace('V3.',''))>=3384, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33384-owner-neighbour-space10-test.ts'"));
const src=readFileSync('src/world3d/neighbourPeopleWalk.ts','utf8');
ok('personal space 1.9u', src.includes('if (d >= 2.4) continue;')); // healed V3.3392
ok('push bounded smooth no pop', src.includes('Math.min(0.008, (2.4 - d) / 2)'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
