import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3018', Number(GAME_VERSION.replace('V3.',''))>=3018, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33018-farm-statue-wait-test.ts'"));

const P = await import('../src/world3d/peopleAgents');

const src=readFileSync('src/world3d/peopleAgents.ts','utf8');
ok('final waypoint arrival radius 0.6', src.includes('const arriveR = a.waypointIdx >= a.waypoints.length - 1 ? 0.6 : 0.35;'));
ok('arrival uses arriveR', src.includes('if (dist < arriveR) {'));
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);