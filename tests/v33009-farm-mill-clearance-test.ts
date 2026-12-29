// V3.3009 farm remeasure: overlap 808.6 -> ~20 pair-sec after
// millAcceptClearance 1.15->0.95 and larger mill radii; statue
// 18% remains named (TO_WORK/WAITING/camp-advisor breakdown).
import { millAcceptClearance, millRadii } from '../src/world3d/peopleAgents';
import { GAME_VERSION } from '../src/game/updateGuard';
import { readFileSync } from 'node:fs';
let pass=0,fail=0; const ok=(n:string,c:boolean,d='')=>{c?pass++:fail++;console.log(`${c?'PASS':'FAIL'} ${n}${c?'':' '+d}`);};
ok('version at least V3.3009', Number(GAME_VERSION.replace('V3.',''))>=3009, GAME_VERSION);
ok('guard in curated', readFileSync('scripts/run-tests.mjs','utf8').includes("'tests/v33009-farm-mill-clearance-test.ts'"));
ok('mill accept clearance 0.95', millAcceptClearance(false, 2)===0.95);
ok('crowded escape unchanged', millAcceptClearance(true, 0.5)===1.05 && Math.abs(millAcceptClearance(true,1.2)-1.55)<1e-9);
const r=millRadii('ON_BREAK',false);
ok('mill radii displace past statue band', r[0]>=1.3 && r[r.length-1]<=3.4, JSON.stringify(r));
ok('working radii unchanged', JSON.stringify(millRadii('WORKING',false))==='[0.45,0.7,0.95]');
console.log(`\n${pass} pass, ${fail} FAIL`); if(fail)process.exit(1);
